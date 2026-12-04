import * as THREE from "three";
import { instance, SPEC } from "./assets.js";
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// One character on screen. The mixer is the only writer of the bones; everything the game adds lives on the group.
export class Unit {
  constructor(scene, type, tint) {
    this.type = type; this.inst = instance(type, tint); this.group = new THREE.Group(); this.group.add(this.inst.obj);
    scene.add(this.group); this.scene = scene; this.flash = 0; this.spawnT = 0; this.hitT = 0; this.yaw = 0; this.phase = Math.random() * 6;
    this.scaleBase = 1; this.state = "idle";
  }
  // state from the sim: dead -> death; attacking -> attack (layered over legs when moving); moving -> run; else idle
  pose(dt, { moving, attacking, dead, speed = 1, yaw, layered = true }) {
    this.yaw = yaw === undefined ? this.yaw : this.yaw + Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * (1 - Math.exp(-12 * dt));
    this.group.rotation.y = this.yaw;
    const I = this.inst; const tw = { idle: 0, run: 0, attack: 0, death: 0, runLegs: 0, attackUpper: 0, idleLegs: 0 };
    if (dead) { tw.death = 1; this.state = "death"; }
    else if (attacking && layered) { if (moving) { tw.runLegs = 1; } else { tw.idleLegs = 1; } tw.attackUpper = 1; this.state = "attack"; }
    else if (attacking) { tw.attack = 1; this.state = "attack"; }
    else if (moving) { tw.run = 1; this.state = "run"; }
    else { tw.idle = 1; this.state = "idle"; }
    if (I.mixer) {
      for (const k in I.act) {
        const rate = k === "attack" || k === "attackUpper" ? 18 : 10;
        I.w[k] = damp(I.w[k], tw[k] || 0, rate, dt); I.act[k].setEffectiveWeight(I.w[k]);
      }
      if (I.act.run) I.act.run.timeScale = 0.8 + 0.6 * Math.min(1.6, speed);
      if (I.act.runLegs) I.act.runLegs.timeScale = I.act.run.timeScale;
      if (dead && this.state === "death" && !this._deathStarted) { this._deathStarted = true; I.act.death.reset(); I.act.death.play(); }
      I.mixer.update(dt);
    } else if (I.parts) {
      // fallback part rig: legs and arms swing, death falls over
      this.phase += dt * (moving ? 9 * speed : 0);
      const sw = moving ? Math.sin(this.phase) * 0.55 : 0;
      I.parts.legs[0].rotation.x = sw; I.parts.legs[1].rotation.x = -sw;
      I.parts.arms[0].rotation.x = attacking ? -1.3 : -sw * 0.6; I.parts.arms[1].rotation.x = attacking ? -1.3 : sw * 0.6;
      this.inst.obj.rotation.x = dead ? Math.min(1.5, (this.inst.obj.rotation.x || 0) + dt * 3) : 0;
    }
    // overlays: spawn pop, hit squash, emissive flash
    this.spawnT = Math.min(1, this.spawnT + dt / 0.35); const k = this.spawnT;
    const pop = k < 1 ? 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) : 1;
    this.hitT = Math.max(0, this.hitT - dt * 6);
    const s = this.scaleBase * pop * (1 + 0.08 * this.hitT);
    this.group.scale.set(s, s * (1 - 0.04 * this.hitT), s);
    this.flash = Math.max(0, this.flash - dt * 7);
    const f = this.flash * (SPEC[this.type].h > 2 ? 0.05 : 0.28);
    const b = this.type === "hero" ? 0 : 0.045; for (const m of this.inst.mats) if (m.emissive) m.emissive.setRGB(f + b * 0.7, f * 0.85 + b, f * 0.7 + b * 0.8);
  }
  hit() { this.flash = 1; this.hitT = 1; }
  handWorld(out) { if (this.inst.hand) { this.inst.hand.updateWorldMatrix(true, false); return out.setFromMatrixPosition(this.inst.hand.matrixWorld); } return out.set(this.group.position.x, 0.62 * SPEC[this.type].h * this.scaleBase, this.group.position.z); }
  dispose() { this.scene.remove(this.group); }
  weights() { const o = {}; for (const k in this.inst.w) o[k] = +this.inst.w[k].toFixed(2); return o; }
}

// camera-facing additive sprites and tumbling chunks
export class FX {
  constructor(scene, glowTex) {
    this.scene = scene; const max = 600; this.max = max;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexColors: false }), max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.ps = [];
    const cmax = 300; this.chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), cmax);
    this.chunks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cmax * 3), 3); this.chunks.frustumCulled = false; this.chunks.count = 0; this.chunks.castShadow = true; scene.add(this.chunks); this.cs = []; this.cmax = cmax;
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.rings = [];
  }
  spark(x, y, z, o = {}) {
    if (this.ps.length >= this.max) this.ps.shift();
    this.ps.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, life: 0, max: o.life || 0.4, s0: o.s0 || 0.5, s1: o.s1 ?? 0.1, c: o.c || [1, 0.6, 0.2], drag: o.drag || 0 });
  }
  chunk(x, y, z, col, n = 8, sp = 3) {
    for (let i = 0; i < n; i++) { if (this.cs.length >= this.cmax) this.cs.shift(); const a = Math.random() * 6.28; this.cs.push({ x, y, z, vx: Math.cos(a) * sp * (0.4 + Math.random()), vy: 2 + Math.random() * 3, vz: Math.sin(a) * sp * (0.4 + Math.random()), r: Math.random() * 6, w: (Math.random() - 0.5) * 12, s: 0.06 + Math.random() * 0.08, life: 0, max: 0.9 + Math.random() * 0.5, col }); }
  }
  burst(x, y, z, col = [1, 0.55, 0.15], n = 18, sp = 4, size = 0.35) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.2; this.spark(x, y, z, { vx: Math.cos(a) * sp * Math.cos(e) * Math.random(), vy: Math.sin(e) * sp, vz: Math.sin(a) * sp * Math.cos(e) * Math.random(), g: -6, drag: 1.5, life: 0.5 + Math.random() * 0.5, s0: size, s1: 0.05, c: col }); }
    this.spark(x, y, z, { life: 0.22, s0: size * 4, s1: size * 7, c: col });
  }
  ring(x, z, r0, r1, life, col = [1, 0.6, 0.25]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.set(x, 0.05, z); this.scene.add(m); this.rings.push({ m, r0, r1, t: 0, life });
  }
  update(dt, camera) {
    const o = this.o; let n = 0; const keep = [];
    for (const p of this.ps) { p.life += dt; if (p.life >= p.max) continue; keep.push(p); p.vy += p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.life / p.max, s = p.s0 + (p.s1 - p.s0) * t; o.position.set(p.x, p.y, p.z); o.quaternion.copy(camera.quaternion); o.scale.set(s, s, s); o.updateMatrix(); this.mesh.setMatrixAt(n, o.matrix); const a = 1 - t; this.mesh.instanceColor.setXYZ(n, p.c[0] * a, p.c[1] * a, p.c[2] * a); n++; }
    this.ps = keep; this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
    let m = 0; const kc = [];
    for (const p of this.cs) { p.life += dt; if (p.life >= p.max) continue; kc.push(p); p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s / 2) { p.y = p.s / 2; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; } p.r += p.w * dt;
      const s = p.s * Math.min(1, (p.max - p.life) / 0.3); o.position.set(p.x, p.y, p.z); o.rotation.set(p.r, p.r * 0.7, 0); o.scale.set(s, s, s); o.updateMatrix(); this.chunks.setMatrixAt(m, o.matrix); this.c.setRGB(...p.col); this.chunks.instanceColor.setXYZ(m, this.c.r, this.c.g, this.c.b); m++; }
    this.cs = kc; this.chunks.count = m; this.chunks.instanceMatrix.needsUpdate = true; this.chunks.instanceColor.needsUpdate = true;
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt; const k = r.t / r.life; if (k >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); continue; } const s = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 2)); r.m.scale.set(s, 1, s); r.m.material.opacity = 1 - k; }
  }
}
