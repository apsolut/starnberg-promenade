import * as THREE from "three";
export const RA = 13; // arena radius (hero heights)
const D2R = Math.PI / 180;
export const angOf = (x, z) => Math.atan2(z, x) / D2R; // east 0, up-screen (-z) -90
export function rimPoint(aDeg, r = RA) { return { x: Math.cos(aDeg * D2R) * r, z: Math.sin(aDeg * D2R) * r }; }
export let LEVEL = null;
export function surfaceAt(x, z) { return LEVEL ? LEVEL.ground(Math.hypot(x, z), angOf(x, z)) : "cobble"; }
export function inArcs(a, arcs) { return arcs.some(([a0, a1]) => a >= a0 && a <= a1); }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const BASE = { cobble: [138, 128, 116], slate: [92, 104, 122], sand: [206, 180, 134], grass: [86, 112, 62], lawn: [74, 110, 58], meadow: [96, 118, 60], gravel: [178, 168, 148], boards: [124, 92, 62], peat: [70, 62, 46] };
// ground: one canvas bake per level, baked once at load
function groundTexture(L) {
  const S = 1536, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d");
  const R = rng(91 + L.id.length), U = S / (2 * (RA + 1));
  const at = (px, py) => { const x = px / U - RA - 1, z = py / U - RA - 1; return L.ground(Math.hypot(x, z), angOf(x, z)); };
  const B = 4, grid = [];
  for (let y = 0; y < S; y += B) for (let x = 0; x < S; x += B) { const s = at(x + B / 2, y + B / 2); grid.push(s); const b = BASE[s], v = (R() - 0.5) * 18; g.fillStyle = `rgb(${b[0] + v},${b[1] + v},${b[2] + v})`; g.fillRect(x, y, B, B); }
  const sAt = (x, y) => grid[Math.min(S / B - 1, Math.floor(y / B)) * (S / B) + Math.min(S / B - 1, Math.floor(x / B))];
  for (let i = 0; i < 70000; i++) {
    const x = R() * S, y = R() * S, s = sAt(x, y);
    if (s === "cobble") { const v = 112 + R() * 46; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 6})`; g.beginPath(); g.ellipse(x, y, U * (0.08 + R() * 0.05), U * (0.065 + R() * 0.04), R() * 3, 0, 6.283); g.fill(); }
    else if (s === "grass" || s === "lawn" || s === "meadow") { const v = R() * 40; g.strokeStyle = `rgba(${60 + v},${100 + v},${40 + v * 0.5},0.8)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 3 - R() * 5); g.stroke();
      if (s === "meadow" && R() < 0.05) { g.fillStyle = ["#e8e0a0", "#d0a0d8", "#f4f0f0", "#e8c060"][Math.floor(R() * 4)]; g.fillRect(x, y, 3, 3); } }
    else if (s === "gravel" || s === "sand") { const v = R() * 50 - 25, b = BASE[s]; g.fillStyle = `rgb(${b[0] + v},${b[1] + v},${b[2] + v})`; g.fillRect(x, y, 2.5, 2.5); }
    else if (s === "peat") { if (R() < 0.4) { g.fillStyle = `rgba(${80 + R() * 40},${100 + R() * 40},${50},0.7)`; g.beginPath(); g.arc(x, y, 2 + R() * 4, 0, 6.283); g.fill(); } }
  }
  // flagstones and planks over their masks
  const cell = U * 0.85;
  for (let y = 0; y < S; y += cell) for (let x = 0; x < S; x += cell * 1.4) { if (sAt(x + cell * 0.7, y + cell * 0.5) !== "slate") continue; const v = 84 + R() * 26; g.fillStyle = `rgb(${v - 4},${v + 8},${v + 22})`; g.fillRect(x + 1.5, y + 1.5, cell * 1.4 - 3, cell - 3); g.fillStyle = "rgba(200,220,255,0.07)"; g.fillRect(x + 3, y + 3, cell * 0.6, cell * 0.25); }
  for (let y = 0; y < S; y += U * 0.32) for (let x = 0; x < S; x += U * 1.8) { if (sAt(x + U, y + 3) !== "boards") continue; const v = R() * 30; g.fillStyle = `rgb(${120 + v},${88 + v},${58 + v * 0.6})`; g.fillRect(x + ((y / (U * 0.32)) % 2) * U * 0.9, y + 1, U * 1.75, U * 0.28); }
  // wet rim band and lantern pools
  const grd = g.createRadialGradient(S / 2, S / 2, (RA - 1.2) * U, S / 2, S / 2, (RA + 1) * U); grd.addColorStop(0, "rgba(20,26,40,0)"); grd.addColorStop(1, "rgba(20,26,40,0.45)"); g.fillStyle = grd; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { const a = R() * 360, r = RA - 1.5 - R() * 3; const px = (Math.cos(a * D2R) * r + RA + 1) * U, py = (Math.sin(a * D2R) * r + RA + 1) * U; const gl = g.createRadialGradient(px, py, 0, px, py, U * 1.4); gl.addColorStop(0, "rgba(255,150,60,0.22)"); gl.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = gl; g.fillRect(px - U * 1.5, py - U * 1.5, U * 3, U * 3); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
function landTexture(col) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); const R = rng(5);
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = R() * 50 - 25; g.fillStyle = `rgba(${60 + v},${90 + v},${45 + v},0.6)`; g.fillRect(R() * 256, R() * 256, 2, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const SKY = {
  dusk: { top: 0x2c2a5a, mid: 0x9a6a9a, hor: 0xf4a46e, fog: 0x8a6c86, water: 0x3e5f80, sun: 0xffb070, hemi: 1.15, land: "#4e5e3a", exp: 1.3 },
  night: { top: 0x0c1030, mid: 0x2a2a58, hor: 0x6a4a70, fog: 0x2a2a46, water: 0x22324e, sun: 0xb8a8ff, hemi: 0.95, land: "#2c3a28", exp: 1.12 },
  misty: { top: 0x5a6080, mid: 0x9a90a4, hor: 0xe0b498, fog: 0x9c94a2, water: 0x5a7088, sun: 0xffc090, hemi: 1.2, land: "#4a5a3c", exp: 1.25 },
};

export function buildWorld(scene, L, lookOverride) {
  LEVEL = L; const look = lookOverride && lookOverride !== "auto" ? lookOverride : L.look;
  const K = SKY[look] || SKY.dusk; const W = { update: null, look, exp: K.exp };
  scene.fog = new THREE.Fog(K.fog, 30, 110);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color(K.top) }, mid: { value: new THREE.Color(K.mid) }, hor: { value: new THREE.Color(K.hor) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: "uniform vec3 top,mid,hor; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0); vec3 c=mix(hor,mid,smoothstep(0.0,0.18,h)); c=mix(c,top,smoothstep(0.18,0.6,h)); gl_FragColor=vec4(c,1.0);} " });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), skyMat));
  const R = rng(7);
  for (const [dist, hgt, col, snow] of [[118, 26, 0x34466a, 0.62], [96, 16, 0x26344e, 0.8]]) {
    const n = 120, pos = [], cols = [], idx = []; const c0 = new THREE.Color(col), cs = new THREE.Color(0xe6e2f0), cw = new THREE.Color(); let h = 0;
    for (let i = 0; i <= n; i++) { const a = (-160 + (140 * i) / n) * D2R; const x = Math.cos(a) * dist, z = Math.sin(a) * dist; h = Math.max(2, Math.min(hgt, h * 0.6 + (R() * hgt) * 0.4 + (i % 9 === 0 ? hgt * 0.4 : 0)));
      pos.push(x, -2, z, x, h, z); cols.push(c0.r * 0.6, c0.g * 0.6, c0.b * 0.6); cw.copy(c0).lerp(cs, h > hgt * snow ? 0.85 : 0.1); cols.push(cw.r, cw.g, cw.b); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide })));
  }
  const lakeY = L.hill ? -7 : -0.45;
  const waterMat = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, deep: { value: new THREE.Color(K.water) }, sky: { value: new THREE.Color(K.hor) } }]),
    vertexShader: "#include <fog_pars_vertex>\nvarying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}",
    fragmentShader: "#include <fog_pars_fragment>\nuniform float t; uniform vec3 deep, sky; varying vec3 vW; void main(){ float r=sin(vW.x*1.7+t*1.1)*sin(vW.z*1.3-t*0.9)+sin(vW.x*0.6-vW.z*0.8+t*0.6); float far=smoothstep(10.0,80.0,-vW.z); vec3 c=mix(deep, sky*0.9, far*0.7+0.08*r); float streak=pow(max(0.0,1.0-abs(vW.x+4.0)/30.0),3.0)*far*0.25; c+=vec3(1.0,0.6,0.35)*streak*(0.7+0.3*r); gl_FragColor=vec4(c,1.0);\n#include <fog_fragment>\n}" });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), waterMat); lake.position.y = lakeY; scene.add(lake); W.water = waterMat;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(RA + 1, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: groundTexture(L), roughness: 0.78, metalness: 0.03 }));
  disc.receiveShadow = true; scene.add(disc);
  // stone kerb only where the lake meets the rim
  for (const [a0, a1] of L.shore) { const k = new THREE.Mesh(new THREE.CylinderGeometry(RA + 1, RA + 1.15, 0.6, 48, 1, true, (90 - a1) * D2R, (a1 - a0) * D2R), new THREE.MeshStandardMaterial({ color: 0x4a4e58, roughness: 0.9, side: THREE.DoubleSide })); k.position.y = -0.3; scene.add(k); }
  // outer meadow on the land side (a slope down to the lake on the hilltop level)
  const landMat = new THREE.MeshStandardMaterial({ map: landTexture(K.land), roughness: 0.95 });
  for (const [a0, a1] of L.land) {
    const outer = L.hill ? 34 : 70; const g = new THREE.RingGeometry(RA + 0.95, outer, Math.max(8, Math.round((a1 - a0) / 4)), 12, -a1 * D2R, (a1 - a0) * D2R); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, L.hill ? -Math.pow(Math.max(0, r - RA - 1) / (outer - RA - 1), 1.4) * 7.2 : -0.02); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, landMat); m.receiveShadow = true; scene.add(m);
  }
  // floating candle lanterns on the lake
  const glowTex = glowTexture(); W.glowTex = glowTex;
  const nC = L.shore.length ? 70 : L.hill ? 40 : 0;
  const candles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0xffb35a }), Math.max(1, nC));
  const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff9a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), Math.max(1, nC));
  candles.count = glows.count = nC; const cd = [];
  for (let i = 0; i < nC; i++) { let a, tries = 0; do { a = -180 + R() * 360; tries++; } while (L.shore.length && !inArcs(a, L.shore) && tries < 20); const r = (L.hill ? 36 : RA + 2.5) + R() * 26; cd.push({ x: Math.cos(a * D2R) * r, z: Math.sin(a * D2R) * r, p: R() * 6 }); }
  scene.add(candles, glows); glows.frustumCulled = candles.frustumCulled = false; const o = new THREE.Object3D();
  W.update = (dt, time, camera) => {
    waterMat.uniforms.t.value = time; let i = 0;
    for (const c of cd) { const y = lakeY + 0.07 + Math.sin(time * 1.3 + c.p) * 0.03; o.position.set(c.x, y, c.z); o.quaternion.identity(); o.scale.setScalar(1); o.updateMatrix(); candles.setMatrixAt(i, o.matrix);
      o.position.y = y + 0.18; o.quaternion.copy(camera.quaternion); const s = 0.9 + Math.sin(time * 7 + c.p * 3) * 0.08; o.scale.set(s, s, s); o.updateMatrix(); glows.setMatrixAt(i, o.matrix); i++; }
    candles.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = true;
  };
  scene.add(new THREE.HemisphereLight(0xc8c4f0, 0x6a5662, K.hemi * 1.25));
  const sun = new THREE.DirectionalLight(K.sun, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target); W.sun = sun; W.sunDir = new THREE.Vector3(-0.35, 0.55, -0.75).normalize();
  const fill = new THREE.DirectionalLight(0x8a9ad8, 0.55); fill.position.set(2, 6, 8); scene.add(fill);
  return W;
}
export function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,220,170,0.6)"); gr.addColorStop(1, "rgba(255,160,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
