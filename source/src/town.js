import * as THREE from "three";
import { RA, rimPoint, inArcs } from "./world.js";
import { instance, TYPES } from "./assets.js";
const D2R = Math.PI / 180;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
function facadeTexture(base, R) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 192; const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 128, 192);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.05})`; g.fillRect(R() * 128, R() * 192, 3, 3); }
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const lit = R() < 0.6; g.fillStyle = "#3a3440"; g.fillRect(16 + col * 38, 26 + row * 52, 22, 30); g.fillStyle = lit ? "#ffc070" : "#59607a"; g.fillRect(18 + col * 38, 28 + row * 52, 18, 26); g.fillStyle = "#efe6d8"; g.fillRect(14 + col * 38, 56 + row * 52, 26, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildTown(scene, glowTex, L) {
  const R = rng(1793459503 % 100000 + L.id.length * 31); const d = L.dress;
  const T = { bob: [], blockers: [], spots: [] }; const o = new THREE.Object3D();
  const castAll = (g) => g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const place = (obj, a, r, face = true) => { const p = rimPoint(a, r); obj.position.set(p.x, obj.position.y, p.z); if (face) obj.lookAt(0, obj.position.y, 0); scene.add(obj); return p; };
  // pastel gabled houses
  const pastels = ["#a9c9b8", "#e8d9b0", "#d99a84", "#c8b8d8", "#9fb8d0", "#e4c08a", "#bcd4a0"]; const roofMat = std(0x7a3a2e, { roughness: 0.9 });
  for (const [a0, a1] of d.houses || []) for (const [r0, step, hMul] of [[RA + 2.6, 13, 1], [RA + 7, 11, 1.35]]) for (let a = a0; a < a1; a += step + R() * 4) {
    const w = 2.4 + R() * 1.2, h = (2.6 + R() * 1.4) * hMul, dd = 2.2; const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), std(0xffffff, { map: facadeTexture(pastels[Math.floor(R() * pastels.length)], R) })); body.position.y = h / 2; grp.add(body);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.15, 0); sh.lineTo(0, w * 0.55); sh.lineTo(w / 2 + 0.15, 0); sh.closePath();
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: dd + 0.3, bevelEnabled: false }), roofMat); roof.position.set(0, h, -dd / 2 - 0.15); grp.add(roof);
    castAll(grp); place(grp, a, r0 + R() * 0.8);
  }
  // iron railing with jack-o'-lanterns
  const rail = std(0x1f262e, { roughness: 0.6, metalness: 0.4 }); const pumpG = new THREE.SphereGeometry(0.22, 12, 9); pumpG.scale(1, 0.78, 1);
  const pumpMat = std(0xff7a18, { emissive: 0xff5a00, emissiveIntensity: 0.9, roughness: 0.6 });
  for (const [a0, a1] of d.railing || []) {
    const n = Math.round((a1 - a0) / 2.1), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), rail, n + 1), bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), rail, n * 5), pumps = new THREE.InstancedMesh(pumpG, pumpMat, Math.ceil(n / 3) + 1);
    let ib = 0, ip = 0; const step = (a1 - a0) / n;
    for (let i = 0; i <= n; i++) { const a = a0 + i * step, p = rimPoint(a, RA + 0.35); o.position.set(p.x, 0.45, p.z); o.rotation.set(0, -a * D2R, 0); o.scale.set(1, 1, 1); o.updateMatrix(); posts.setMatrixAt(i, o.matrix);
      if (i < n) for (let k = 1; k < 6; k++) { const q = rimPoint(a + (k / 6) * step, RA + 0.35); o.position.set(q.x, 0.45, q.z); o.updateMatrix(); bars.setMatrixAt(ib++, o.matrix); }
      if (i % 3 === 0) { o.position.set(p.x, 0.98, p.z); o.rotation.set(0, -a * D2R + Math.PI / 2, 0); o.updateMatrix(); pumps.setMatrixAt(ip++, o.matrix); T.spots.push(new THREE.Vector3(p.x, 1.05, p.z)); } }
    bars.count = ib; pumps.count = ip; posts.castShadow = true; scene.add(posts, bars, pumps);
  }
  // castle wall (Schlossberg): low stone wall with crenels along the rim
  const wallM = std(0x8a8478, { roughness: 0.95 });
  for (const [a0, a1] of d.wall || []) { const n = Math.round((a1 - a0) / 1.6); const seg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.75, 0.5), wallM, n * 2);
    let k = 0; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * ((a1 - a0) / n), p = rimPoint(a, RA + 0.4); o.position.set(p.x, 0.37, p.z); o.rotation.set(0, -a * D2R + Math.PI / 2, 0); o.scale.set(1, 1, 1); o.updateMatrix(); seg.setMatrixAt(k++, o.matrix); if (i % 2 === 0) { o.position.y = 0.85; o.scale.set(0.7, 0.4, 1); o.updateMatrix(); seg.setMatrixAt(k++, o.matrix); } }
    seg.count = k; seg.castShadow = seg.receiveShadow = true; scene.add(seg); }
  // lamp posts and benches
  const lampMat = std(0x222830, { metalness: 0.5 }), bulb = new THREE.MeshBasicMaterial({ color: 0xffd28a });
  for (const a of d.lamps || []) { const lp = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 6), lampMat); s.position.y = 1.2; lp.add(s); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulb); b.position.y = 2.45; lp.add(b); const p = place(lp, a, RA - 1.4, false); T.blockers.push({ x: p.x, z: p.z, r: 0.15 }); T.spots.push(new THREE.Vector3(p.x, 2.45, p.z)); }
  const benchM = std(0x5a3c26);
  for (const a of d.benches || []) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.45), benchM); b.position.y = 0.22; b.castShadow = true; const p = place(b, a, RA - 2.2); T.blockers.push({ x: p.x, z: p.z, r: 0.5 }); }
  // piers, bathing jetty, steamer, rowboats
  const plank = std(0x6a4e36, { roughness: 0.95 });
  if (d.pier !== undefined) { const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 9), plank); pier.position.y = -0.05; const p = rimPoint(d.pier, RA + 4.6); pier.position.set(p.x, -0.05, p.z); pier.rotation.y = -d.pier * D2R + Math.PI / 2; pier.receiveShadow = true; scene.add(pier); }
  if (d.jetty !== undefined) { const j = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 7), plank); const p = rimPoint(d.jetty, RA + 3.5); j.position.set(p.x, -0.1, p.z); j.rotation.y = -d.jetty * D2R + Math.PI / 2; j.receiveShadow = true; scene.add(j); }
  if (d.steamer) { const [a, ex] = d.steamer; const st = instance("steamer").obj; const p = rimPoint(a, RA + ex); st.position.set(p.x, -0.6, p.z); st.rotation.y = -a * D2R; st.scale.setScalar(TYPES.steamer.glb ? 1 : 1); scene.add(st); st.userData.y0 = -0.6; st.userData.ph = 0; T.bob.push(st); }
  const boatMat = std(0x7a4a2a);
  for (const [a0, a1] of d.boats || []) for (let a = a0 + 8; a < a1; a += 24 + R() * 10) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 2), boatMat); const p = rimPoint(a, RA + 2.2 + R() * 2.5); b.position.set(p.x, -0.4, p.z); b.rotation.y = R() * 3; b.userData.y0 = -0.4; b.userData.ph = R() * 6; scene.add(b); T.bob.push(b); }
  // reeds along the shore or around ponds
  const reedG = new THREE.ConeGeometry(0.04, 1.1, 4), reedM = std(0x6a7a40);
  const reedPts = []; for (const [a0, a1] of d.reeds || []) for (let i = 0; i < (a1 - a0) / 2; i++) { const a = a0 + R() * (a1 - a0), p = rimPoint(a, RA + 0.6 + R() * 1.6); reedPts.push([p.x, p.z]); }
  for (const [x, z, r] of d.ponds || []) for (let i = 0; i < 26; i++) { const a = R() * 6.283, rr = r + 0.1 + R() * 0.4; reedPts.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]); }
  if (reedPts.length) { const reeds = new THREE.InstancedMesh(reedG, reedM, reedPts.length); reedPts.forEach(([x, z], i) => { o.position.set(x, 0.2, z); o.rotation.set((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3); o.scale.set(1, 0.7 + R() * 0.6, 1); o.updateMatrix(); reeds.setMatrixAt(i, o.matrix); }); scene.add(reeds); }
  // trees on the rim: round crowns, conifers, birches
  const trunkM = std(0x4a3426), crownM = std(0x2e4a32), conM = std(0x24402c), birchM = std(0xe8e4dc), birchCrown = std(0x8a9a4a);
  const tree = (kind, s = 1) => { const tr = new THREE.Group();
    if (kind === "conifer") { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 6), trunkM); tk.position.y = 0.4; tr.add(tk); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.22, 1.3, 8), conM); c.position.y = 1.2 + i * 0.75; tr.add(c); } }
    else if (kind === "birch") { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 6), birchM); tk.position.y = 1.2; tr.add(tk); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), birchCrown); c.position.y = 2.5; c.scale.set(0.9, 1.3, 0.9); tr.add(c); }
    else { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 6), trunkM); tk.position.y = 0.6; tr.add(tk); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), crownM); c.position.y = 1.8; c.scale.set(1, 1.15, 1); tr.add(c); }
    tr.scale.setScalar(s); castAll(tr); return tr; };
  for (const [a0, a1, n, kind] of d.trees || []) for (let i = 0; i < n; i++) { const a = a0 + ((i + R()) / n) * (a1 - a0); place(tree(kind, 0.9 + R() * 0.4), a, RA + 0.7 + R() * 1.4, false); }
  for (const [x, z] of d.bigtrees || []) { const t = tree("round", 1.8); t.position.set(x, 0, z); scene.add(t); T.blockers.push({ x, z, r: 0.45 }); }
  // Schlosspark: fountain and low box hedges around the lawn parterres
  if (d.fountain) { const f = new THREE.Group(); const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.45, 28), std(0xd8d2c4)); basin.position.y = 0.22; f.add(basin); const w = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28).rotateX(-Math.PI / 2), std(0x4a6a8a, { roughness: 0.2, metalness: 0.3 })); w.position.y = 0.42; f.add(w); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 10), std(0xd8d2c4)); col.position.y = 0.8; f.add(col); castAll(f); scene.add(f); T.blockers.push({ x: 0, z: 0, r: 1.25 }); T.spots.push(new THREE.Vector3(0, 1.5, 0)); }
  if (d.hedges) { const hm = std(0x2c4a2a, { roughness: 0.95 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [len, ang] of [[4.2, 0], [4.2, 90]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.42), hm); const cx = sx * (ang ? 9.4 : 5.4), cz = sz * (ang ? 5.4 : 9.4); h.position.set(cx, 0.21, cz); h.rotation.y = ang * D2R; h.castShadow = true; scene.add(h); } }
  // maypole, summit cross
  if (d.maypole) { const [x, z] = d.maypole; const c = document.createElement("canvas"); c.width = 8; c.height = 64; const g = c.getContext("2d"); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#3a70c8"; g.fillRect(0, i * 8, 8, 8); }
    const st = new THREE.CanvasTexture(c); st.wrapT = THREE.RepeatWrapping; st.repeat.set(1, 4); st.colorSpace = THREE.SRGBColorSpace; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9, 10), std(0xffffff, { map: st })); pole.position.set(x, 4.5, z); pole.castShadow = true; scene.add(pole); T.blockers.push({ x, z, r: 0.3 }); }
  if (d.cross) { const [x, z] = d.cross; const wood = std(0x5a3e28); const cr = new THREE.Group(); const v = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.2), wood); v.position.y = 1.7; cr.add(v); const hh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.2), wood); hh.position.y = 2.6; cr.add(hh); cr.position.set(x, 0, z); castAll(cr); scene.add(cr); T.blockers.push({ x, z, r: 0.25 }); }
  // Osterseen: bog ponds and boardwalk planks
  for (const [x, z, r] of d.ponds || []) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), std(0x1e3038, { roughness: 0.15, metalness: 0.4 })); p.position.set(x, 0.015, z); scene.add(p); T.blockers.push({ x, z, r: r * 0.92 }); }
  for (const [x1, z1, x2, z2] of d.boards || []) { const len = Math.hypot(x2 - x1, z2 - z1); const n = Math.floor(len / 0.5); const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.08, 0.38), plank, n); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; o.position.set(x1 + (x2 - x1) * k, 0.04, z1 + (z2 - z1) * k); o.rotation.set(0, Math.atan2(x2 - x1, z2 - z1), 0); o.scale.set(1, 1, 1); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); } bm.receiveShadow = true; scene.add(bm); }
  // landmark (generated model) beyond the up-screen rim
  if (d.landmark) { const { type, a, r, rot } = d.landmark; const lm = instance(type).obj; const p = rimPoint(a, r); lm.position.set(p.x, 0, p.z); lm.rotation.y = rot || 0; scene.add(lm); T.landmark = lm; T.spots.push(new THREE.Vector3(p.x, 1.2, p.z + 2.5)); }
  // warm glow sprites on lanterns
  const n = Math.max(1, T.spots.length); const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff8a30, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), n); glow.count = T.spots.length; glow.frustumCulled = false; scene.add(glow);
  T.update = (dt, time, camera) => {
    let i = 0; for (const s of T.spots) { o.position.copy(s); o.quaternion.copy(camera.quaternion); const k = 1.4 + Math.sin(time * 9 + i * 1.7) * 0.12 + Math.sin(time * 23 + i) * 0.06; o.scale.set(k, k, k); o.updateMatrix(); glow.setMatrixAt(i++, o.matrix); }
    glow.instanceMatrix.needsUpdate = true;
    for (const b of T.bob) { b.position.y = b.userData.y0 + Math.sin(time * 1.1 + b.userData.ph) * 0.04; }
  };
  return T;
}
