import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";

// window.__ASSETS__ = { models: {type: b64glb}, clips: {type: json}, audio: {id: b64mp3} }
const A = () => window.__ASSETS__ || { models: {}, clips: {}, audio: {} };
export const STATUS = { loaded: [], fallback: [] };
export const TYPES = {};
// display heights in hero heights
export const SPEC = {
  hero: { h: 1.0, tint: null }, ztracht: { h: 1.0 }, zdirndl: { h: 0.96 }, zbrass: { h: 1.02 }, boss: { h: 2.5 },
  cart: { h: 0.75, prop: true }, barrel: { h: 0.9, prop: true, tint: 0xc0814a },
  bschloss: { h: 2.6 }, bbog: { h: 2.7 },
  stjoseph: { h: 12, prop: true, rotY: Math.PI, lazy: true }, schloss: { h: 9.5, prop: true, rotY: -Math.PI / 2, lazy: true }, stmichael: { h: 11, prop: true, rotY: 0, lazy: true }, steamer: { len: 10, prop: true, rotY: 0, lazy: true },
};

function b64ToU8(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function u8ToB64(u) { let s = ""; const C = 0x8000; for (let i = 0; i < u.length; i += C) s += String.fromCharCode.apply(null, u.subarray(i, i + C)); return btoa(s); }
// GLB -> glTF JSON with data: URIs (no blob: URLs, safe under strict CSP)
function glbToGltfJson(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let off = 12, json = null, bin = null;
  while (off < u8.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const chunk = u8.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk)); else if (type === 0x004e4942) bin = chunk;
    off += 8 + len;
  }
  if (json.images) for (const img of json.images) {
    if (img.bufferView === undefined) continue;
    const bv = json.bufferViews[img.bufferView];
    const bytes = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    img.uri = "data:" + (img.mimeType || "image/png") + ";base64," + u8ToB64(bytes);
    delete img.bufferView;
  }
  if (json.buffers && json.buffers[0]) json.buffers[0].uri = "data:application/octet-stream;base64," + u8ToB64(bin);
  return JSON.stringify(json);
}
function parseGlb(b64) {
  return new Promise((res, rej) => { try { new GLTFLoader().parse(glbToGltfJson(b64ToU8(b64)), "", res, rej); } catch (e) { rej(e); } });
}
function unpackClip(c, prefixMap) {
  const tracks = [];
  const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / c.fps;
  for (const tr of c.tracks) {
    const name = prefixMap[tr.b]; if (!name) continue;
    if (tr.k === "q") { const u = b64ToU8(tr.v); const i16 = new Int16Array(u.buffer, u.byteOffset, u.byteLength / 2); const v = new Float32Array(i16.length); for (let i = 0; i < v.length; i++) v[i] = i16[i] / 10000; tracks.push(new THREE.QuaternionKeyframeTrack(name + ".quaternion", times, v)); }
    else if (tr.k === "p") tracks.push(new THREE.VectorKeyframeTrack(name + ".position", times, new Float32Array(tr.f)));
  }
  const clip = new THREE.AnimationClip(c.name, (c.n - 1) / c.fps, tracks);
  clip.uuid = THREE.MathUtils.generateUUID();
  return clip;
}
const UPPER = /Spine|neck|Head|head|Shoulder|Arm|Hand/;
function filterClip(clip, re, keep, name) {
  const c = new THREE.AnimationClip(name, clip.duration, clip.tracks.filter((t) => re.test(t.name.split(".")[0]) === keep));
  c.uuid = THREE.MathUtils.generateUUID(); return c;
}

async function loadType(type) {
  const b64 = A().models[type]; if (!b64) throw new Error("missing " + type);
  const g = await parseGlb(b64);
  const scene = g.scene;
  // measure rest bounds, normalise height to the display size, feet on y=0
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const spec = SPEC[type];
  const holder = new THREE.Group();
  const s = spec.len ? spec.len / Math.max(size.x, size.z) : spec.h / (size.y || 1);
  if (spec.rotY) holder.rotation.y = 0;
  scene.scale.multiplyScalar(s);
  scene.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  if (spec.rotY) { const inner = new THREE.Group(); inner.rotation.y = spec.rotY; inner.add(scene); holder.add(inner); } else holder.add(scene);
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (spec.tint && o.material) { o.material = o.material.clone(); o.material.color.setHex(spec.tint); } if (o.material) { o.material.roughness = 0.85; o.material.metalness = 0; } } });
  const T = { type, glb: true, proto: holder, clips: {} };
  if (!spec.prop) {
    const names = {}; scene.traverse((o) => { if (o.isBone) names[o.name] = o.name; });
    T.clips.idle = g.animations[0]; if (T.clips.idle) T.clips.idle.uuid = THREE.MathUtils.generateUUID();
    const cj = A().clips[type];
    if (cj) for (const c of cj.clips) T.clips[c.name] = unpackClip(c, names);
    if (T.clips.run) T.clips.runLegs = filterClip(T.clips.run, UPPER, false, "runLegs");
    if (T.clips.attack) T.clips.attackUpper = filterClip(T.clips.attack, UPPER, true, "attackUpper");
    if (T.clips.idle) T.clips.idleLegs = filterClip(T.clips.idle, UPPER, false, "idleLegs");
    for (const k of ["idle", "run", "attack", "death"]) if (!T.clips[k]) throw new Error(type + " lacks clip " + k);
  }
  return T;
}

export async function loadAll() {
  const list = Object.keys(SPEC);
  const timeout = new Promise((r) => setTimeout(() => r("timeout"), 8000));
  await Promise.race([Promise.all(list.map(async (type) => {
    try { TYPES[type] = await loadType(type); STATUS.loaded.push(type); }
    catch (e) { console.warn("asset fallback", type, e && e.message); TYPES[type] = fallbackType(type); STATUS.fallback.push(type); }
  })), timeout]);
  for (const type of list) if (!TYPES[type]) { TYPES[type] = fallbackType(type); STATUS.fallback.push(type); }
}

// ---------- procedural fallbacks (drawn when a GLB fails) ----------
function fallbackType(type) {
  const spec = SPEC[type];
  const g = new THREE.Group();
  const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  if (spec.prop) {
    if (type === "cart") { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.6), M(0x6b4a2e)); b.position.y = 0.4; g.add(b); for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), M(0xff8a1e)); p.position.set(-0.25 + i * 0.25, 0.7, 0); g.add(p); } }
    else if (type === "barrel") { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 14), M(0x8a5a32)); b.position.y = 0.45; g.add(b); }
    else if (type === "steamer") { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 10), M(0xf2f0ea)); b.position.y = 0.6; g.add(b); }
    else { const h = spec.h; const b = new THREE.Mesh(new THREE.BoxGeometry(h * 0.6, h * 0.55, h * 0.5), M(0xeee4d4)); b.position.y = h * 0.27; g.add(b); const r = new THREE.Mesh(new THREE.ConeGeometry(h * 0.45, h * 0.35, 4), M(0x8a3a2a)); r.position.y = h * 0.72; r.rotation.y = Math.PI / 4; g.add(r); }
    return { type, glb: false, proto: g, clips: {} };
  }
  const H = spec.h;
  const body = { hero: 0x2e4a8c, ztracht: 0x5e6b5a, zdirndl: 0x7a2e3a, zbrass: 0xb23a2e, boss: 0x34452f, bschloss: 0x24345a, bbog: 0x3a2e22 }[type];
  const skin = type === "hero" ? 0xe0b090 : 0x8fa084;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36 * H, 0.38 * H, 0.2 * H), M(body)); torso.position.y = 0.66 * H; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.2 * H, 0.22 * H, 0.2 * H), M(skin)); head.position.y = 0.97 * H; g.add(head);
  const legs = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.09 * H, 0.47 * H, 0); const l = new THREE.Mesh(new THREE.BoxGeometry(0.12 * H, 0.47 * H, 0.13 * H), M(0x3a2c22)); l.position.y = -0.235 * H; piv.add(l); g.add(piv); legs.push(piv); }
  const arms = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.24 * H, 0.82 * H, 0); const a = new THREE.Mesh(new THREE.BoxGeometry(0.1 * H, 0.4 * H, 0.1 * H), M(body)); a.position.y = -0.2 * H; piv.add(a); g.add(piv); arms.push(piv); }
  g.userData.parts = { legs, arms };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { type, glb: false, proto: g, clips: {} };
}

// one instance of a type: its own skeleton, its own mixer, cloned materials for the hit flash
export function instance(type, tintHex) {
  const T = TYPES[type];
  const obj = T.glb ? skClone(T.proto) : T.proto.clone(true);
  const mats = [];
  obj.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (tintHex) o.material.color.multiply(new THREE.Color(tintHex)); mats.push(o.material); } });
  const inst = { obj, mats, mixer: null, act: {}, w: {}, glb: T.glb, parts: obj.userData.parts, hand: null };
  if (T.glb && !SPEC[type].prop) {
    inst.mixer = new THREE.AnimationMixer(obj);
    for (const k of ["idle", "run", "attack", "death", "runLegs", "attackUpper", "idleLegs"]) {
      if (!T.clips[k]) continue;
      const a = inst.mixer.clipAction(T.clips[k]);
      if (k === "death") { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 1.4; }
      a.play(); a.setEffectiveWeight(k === "idle" ? 1 : 0); inst.act[k] = a; inst.w[k] = k === "idle" ? 1 : 0;
    }
    obj.traverse((o) => { if (o.isBone && o.name === "RightHand") inst.hand = o; });
  }
  return inst;
}
export function clipDur(type, k) { const c = TYPES[type].clips[k]; return c ? c.duration : 1; }
export function audioData() { return A().audio || {}; }
