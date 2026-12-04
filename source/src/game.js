import * as THREE from "three";
import { P, t } from "./config.js";
import { RA, buildWorld, rimPoint, surfaceAt, angOf } from "./world.js";
import { LEVELS } from "./levels.js";
import { buildTown } from "./town.js";
import { Unit, FX } from "./units.js";
import { instance, STATUS, SPEC } from "./assets.js";
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const rnd = (a, b) => a + Math.random() * (b - a);
const ZT = { ztracht: { hp: 38, sp: 1.25, r: 0.3, xp: 1 }, zdirndl: { hp: 34, sp: 2.2, r: 0.28, xp: 1 }, zbrass: { hp: 64, sp: 0.8, r: 0.3, xp: 2, ranged: true }, boss: { hp: 1, sp: 0.85, r: 0.9, xp: 0 }, bschloss: { hp: 1, sp: 0.95, r: 0.9, xp: 0 }, bbog: { hp: 1, sp: 0.9, r: 0.9, xp: 0 } };
const SLOTS = [[-0.95, 0.55], [0.95, 0.55], [0, 1.15], [-1.75, 0.15], [1.75, 0.15], [-0.9, 1.75], [0.9, 1.75], [-1.8, 1.25], [1.8, 1.25], [0, 2.3], [-2.5, 0.8]];

export class Game {
  constructor(root, ui, audio, levelIdx = 0) {
    this.levelIdx = levelIdx;
    this.root = root; this.ui = ui; this.audio = audio;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block"; r.domElement.setAttribute("data-game-scene", "");
    root.appendChild(r.domElement);
    this.camera = new THREE.PerspectiveCamera(50, 0.46, 0.1, 400);
    this.events = []; this.seen = {};
    this.build();
  }
  ev(name, data) { this.events.push({ t: +this.time.toFixed(2), name, ...(data || {}) }); }
  build() {
    if (this.scene) this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    const scene = (this.scene = new THREE.Scene());
    this.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, this.levelIdx || 0)); const L = (this.L = LEVELS[this.levelIdx]); this.lv = 1 + 0.035 * this.levelIdx;
    this.W = buildWorld(scene, L, P("background")); this.town = buildTown(scene, this.W.glowTex, L); this.renderer.toneMappingExposure = this.W.exp;
    this.fx = new FX(scene, this.W.glowTex);
    this.time = 0; this.stageT = 0; this.stage = 1; this.state = "intro"; this.won = false; this.outcome = null; this.events = [];
    this.hp = this.hpMax = P("squadHp") * 1; this.shield = 0; this.kills = 0; this.stageKills = 0; this.coins = 0; this.level = 1; this.xp = 0; this.maxDanger = [0, 0, 0, 0];
    this.fireMul = 1; this.rangeMul = 1; this.spread = 1; this.choice = null; this.payoffs = []; this.endT = -1; this.shake = 0; this.zoom = 0; this.banner = null;
    this.enemies = []; this.bolts = []; this.rings = []; this.slams = []; this.carts = []; this.spawnT = 0.6; this.leader = null; this.boss = null; this.finale = 0; this.blastQ = [];
    this.squad = []; this.addMember(L.start[0], L.start[1], true);
    this.hero = this.squad[0];
    this.emk = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a1410, transparent: true, opacity: 0.55, depthWrite: false, fog: false }), 80); this.emk.frustumCulled = false; this.emk.count = 0; scene.add(this.emk);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(this.marker);
    // bolt pool: glowing pumpkin seeds
    const bg = new THREE.SphereGeometry(0.075, 8, 6); bg.scale(1, 1, 1.9);
    this.boltMesh = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0xffb040, fog: false }), 300); this.boltMesh.frustumCulled = false; this.boltMesh.count = 0; scene.add(this.boltMesh);
    // lantern barrel pedestal near the start: the first reward
    const bp = { x: 1.7, z: this.hero.z - 1.8 };
    this.barrel = { ...bp, hp: 30, maxHp: 30, alive: true, inst: instance("barrel") }; this.barrel.inst.obj.position.set(bp.x, 0, bp.z); scene.add(this.barrel.inst.obj);
    // pumpkin carts: one on the promenade, three on Percha beach
    for (const [a, r] of L.carts) { const p = rimPoint(a, r); this.addCart(p.x, p.z); }
    this.cine = null; this.slowT = 0; this.ts = 1; this.pushIn = 0; this.placeCamera(1, true);
    if (this.playIntro !== false) this.introCine(); this.playIntro = true;
    this.ui.reset(this);
    for (let i = 0; i < 4; i++) this.spawn(L.mix[0][0], this.spawnA(1));
  }
  addMember(x, z, leader = false) {
    const tint = leader ? null : [0xffd0a0, 0xa0e0ff, 0xd0ffa0, 0xffa0d0, 0xe0e0ff][this.squad.length % 5];
    const u = new Unit(this.scene, "hero", tint); if (leader) u.spawnT = 1;
    const m = { u, x, z, vx: 0, vz: 0, cool: rnd(0, 0.3), face: Math.PI, lag: rnd(8, 14), drift: rnd(0, 6), shooting: 0, target: null };
    m.u.group.position.set(x, 0, z); this.squad.push(m); return m;
  }
  addCart(x, z) { const inst = instance("cart"); inst.obj.position.set(x, 0, z); inst.obj.rotation.y = rnd(0, TAU); this.scene.add(inst.obj); this.carts.push({ x, z, vx: 0, vz: 0, alive: true, inst, roll: 0, fuse: -1 }); }
  spawnA(st) { const arcs = this.L.spawn[st - 1]; const [a0, a1] = arcs[Math.floor(Math.random() * arcs.length)]; return rnd(a0, a1); }
  pickType(st) { const m = this.L.mix[st - 1]; let ty = m[Math.floor(Math.random() * m.length)]; if (ty === "zbrass" && Math.random() < 0.5) ty = m[0]; return ty; }
  spawn(type, aDeg, opts = {}) {
    const d = ZT[type]; const p = rimPoint(aDeg, RA + 0.6);
    const u = new Unit(this.scene, type); u.scaleBase = opts.scale || 1;
    const hp = Math.round((opts.hp || d.hp * this.lv) * P("enemyHpScale"));
    const e = { type, u, x: p.x, z: p.z, hp, maxHp: hp, sp: d.sp * (opts.spMul || 1) * (1 + 0.012 * this.levelIdx), r: d.r * (opts.scale || 1), ranged: d.ranged, atk: rnd(0, 0.5), attacking: 0, dead: false, deadT: 0, leader: !!opts.leader, boss: !!opts.boss, climb: opts.noClimb ? 0 : 0.6, cast: 0, xp: d.xp };
    u.group.position.set(e.x, -0.4, e.z); u.yaw = Math.atan2(-e.x, -e.z);
    this.enemies.push(e); return e;
  }
  // ---------- camera ----------
  resize() {
    const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight; this.w = w; this.h = h;
    this.renderer.setSize(w, h, false); const aspect = w / h; const hf = 25.6 * 1.62 * D2R;
    let vf = 2 * Math.atan(Math.tan(hf / 2) / aspect); vf = Math.max(36 * D2R, Math.min(56 * D2R, vf));
    this.camera.fov = vf / D2R; this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); this.placeCamera(1, true);
  }
  // camera views: classic (default), close, wide, auto (pulls out when the horde grows)
  camTarget() {
    const m = this.camMode || "classic", D0 = P("cameraDistance"), p0 = P("cameraPitch");
    if (m === "close") return [D0 * 0.62, p0 - 14];
    if (m === "wide") return [D0 * 1.5, p0 + 16];
    if (m === "auto") { const h = this.hero; let n = 0; for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - h.x, e.z - h.z) < 9) n++;
      const f = Math.min(1, n / 22 + (this.boss && !this.boss.dead ? 0.35 : 0)); return [D0 * (0.8 + 0.6 * f), p0 - 6 + 18 * f]; }
    return [D0, p0];
  }
  normalPose(dt, snap) {
    const h = this.hero, yaw = P("cameraYaw") * D2R, [Dt, Pt] = this.camTarget();
    if (snap || this.cD === undefined) { this.cD = Dt; this.cP = Pt; } else { this.cD = damp(this.cD, Dt, 2.5, dt); this.cP = damp(this.cP, Pt, 2.5, dt); }
    const pitch = this.cP * D2R; const D = this.cD * (1 + this.zoom * 0.35) * (1 - (this.pushIn || 0) * 0.3) * (this.state === "intro" ? 0.92 : 1);
    if (!this.camT) this.camT = new THREE.Vector3(h.x, 0, h.z);
    const lead = 1.0; const tx = h.x - Math.sin(yaw) * lead, tz = h.z - Math.cos(yaw) * lead;
    if (snap) this.camT.set(tx, 0, tz); else { this.camT.x = damp(this.camT.x, tx, 5, dt); this.camT.z = damp(this.camT.z, tz, 5, dt); }
    const T = this.camT.clone(); const sk = this.shake * P("cameraShake"); if (sk > 0) { T.x += rnd(-1, 1) * sk * 0.3; T.z += rnd(-1, 1) * sk * 0.3; }
    return { pos: new THREE.Vector3(T.x + Math.sin(yaw) * Math.cos(pitch) * D, Math.sin(pitch) * D, T.z + Math.cos(yaw) * Math.cos(pitch) * D), look: T };
  }
  // cinematic moments: level intro flyover, boss entrance, victory orbit
  cineStart(type, dur, extra) { if (!this.cineOn || this.testMode) return; this.cine = { type, t: 0, dur, skip: false, ...(extra || {}) }; }
  cinePose(c, u) {
    const h = this.hero;
    if (c.type === "intro") { const F = c.F, th = c.th0 + (u - 0.5) * c.sweep, R = c.R0 + c.R1 * u;
      return { pos: new THREE.Vector3(F.x + Math.cos(th) * R, c.y0 + c.y1 * u, F.z + Math.sin(th) * R), look: new THREE.Vector3(F.x, c.ly, F.z) }; }
    if (c.type === "boss") { const b = c.e; const dx = h.x - b.x, dz = h.z - b.z, d = Math.hypot(dx, dz) || 1; const nx = dx / d, nz = dz / d; const R = 5.2 + 1.2 * (b.u.scaleBase || 1);
      return { pos: new THREE.Vector3(b.x + nx * R - nz * 2.8, 2.1, b.z + nz * R + nx * 2.8), look: new THREE.Vector3(b.x, 1.6 + 0.45 * (b.u.scaleBase || 1), b.z) }; }
    if (c.type === "win") { const th = c.th0 + c.t * 0.32; return { pos: new THREE.Vector3(h.x + Math.cos(th) * 5.6, 2.9, h.z + Math.sin(th) * 5.6), look: new THREE.Vector3(h.x, 1.0, h.z) }; }
    return null;
  }
  introCine() {
    const L = this.L, d = L.dress || {}; let F, ly, R0 = 8, R1 = 3, y0 = 3.5, y1 = 2.5, sweep = 0.9;
    if (d.landmark) { const p = rimPoint(d.landmark.a, d.landmark.r); F = { x: p.x, z: p.z }; ly = (d.landmark.h || 10) * 0.42; R0 = 25; R1 = -5; y0 = 2.6; y1 = 3.4; sweep = 0.5; }
    else if (d.steamer) { const p = rimPoint(d.steamer[0], RA + d.steamer[1]); F = { x: p.x, z: p.z }; ly = 1.8; R0 = 12; R1 = -2; y0 = 2.4; y1 = 2; sweep = 0.7; }
    else { F = { x: 0, z: 0 }; ly = 0; R0 = 20; R1 = -4; y0 = 13; y1 = -3; sweep = 2.2; }
    const th0 = d.landmark || d.steamer ? Math.atan2(-F.z, -F.x) : -Math.PI / 2;
    this.cineStart("intro", 3.8, { F, ly, R0, R1, y0, y1, sweep, th0 });
  }
  placeCamera(dt, snap, rdt) {
    const h = this.hero; const N = this.normalPose(dt, snap); let pos = N.pos, look = N.look;
    const c = this.cine;
    if (c) { const step = snap ? 0 : rdt === undefined ? dt : rdt; c.t += step * (c.skip ? 3.5 : 1); const u = c.dur ? Math.min(1, c.t / c.dur) : 0;
      const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
      let w = 1; if (c.type === "intro") w = 1 - sm(0.5, 1, u); else if (c.type === "boss") w = Math.min(sm(0, 0.14, u), 1 - sm(0.68, 1, u)); else if (c.type === "win") w = sm(0, 1.4, c.t);
      const C = this.cinePose(c, u); if (C) { pos = pos.clone().lerp(C.pos, w); look = look.clone().lerp(C.look, w); }
      if (c.dur && u >= 1) this.cine = null; }
    this.camera.position.copy(pos); this.camera.lookAt(look);
    const s = this.W.sun; s.target.position.set(h.x, 0, h.z - 2); s.position.copy(s.target.position).addScaledVector(this.W.sunDir, 30);
  }
  cineName() { return this.cine ? this.cine.type : null; }
  // screen-space joystick vector -> world move
  toWorld(v) { const yaw = P("cameraYaw") * D2R; const rx = Math.cos(yaw), rz = -Math.sin(yaw), ux = -Math.sin(yaw), uz = -Math.cos(yaw); return { x: rx * v.x - ux * v.y, z: rz * v.x - uz * v.y }; }
  // ---------- stage flow ----------
  stageSpawner(dt) {
    const sc = P("stageScale"), pace = 60 / P("gameDuration"), L = this.L;
    if (this.finale > 0 || this.choice) return;
    this.spawnT -= dt * pace; if (this.spawnT > 0) return;
    const alive = this.enemies.filter((e) => !e.dead).length;
    if (this.stage === 1) {
      if (this.stageT > 6.5 && !this.leader) { const ld = L.leader; this.leader = this.spawn(ld.type, this.spawnA(1), { leader: true, scale: ld.scale, hp: ld.hp * sc * 0.72, spMul: ld.type === "zdirndl" ? 0.5 : 0.85 }); this.ev("leader"); this.ui.bossBar(t(ld.key), 1); }
      if (alive < 18) { const n = Math.ceil(P("waveSize") * 0.38 * (1 + this.stageT / 14)); for (let i = 0; i < n; i++) this.spawn(this.pickType(1), this.spawnA(1)); }
      this.spawnT = 2.2;
    } else if (this.stage === 2) {
      if (this.stageT < 2.5) { this.spawnT = 0.5; return; }
      if (alive < 30) { const n = Math.ceil(P("waveSize") * (1.15 + this.stageT / 11)); for (let i = 0; i < n; i++) this.spawn(this.pickType(2), this.spawnA(2)); }
      this.spawnT = 1.8;
    } else if (this.stage === 3) {
      if (!this.boss && this.stageT > 0.8) { const B = L.boss; const dps = Math.min(this.squad.length, P("maxShooters")) * this.spread * P("boltDamage") / (P("fireInterval") * this.fireMul);
        const hp = Math.round(B.hp * (P("bossHp") / 3000) * sc * Math.max(1, dps / 110) * 0.36 * (B.town ? 1 : 1.25));
        this.boss = this.spawn(B.type, B.a, { hp, boss: true, scale: B.scale, spMul: B.town ? 1 : B.type === "zdirndl" ? 0.4 : 0.6 }); this.boss.slamT = 2.5; this.boss.phase = 0; this.ev("boss");
        this.ui.bossBar(t(B.key), 1); this.audio.play("roar"); this.shake = 0.5; this.zoom = 1; this.ui.banner(t("banner.boss", { name: t(B.key).toUpperCase() }), 2.2); this.cineStart("boss", 2.8, { e: this.boss }); if (this.cine) this.slowT = 2.1; }
      if (this.boss && alive < 14) { const n = Math.ceil(P("waveSize") * 0.45); for (let i = 0; i < n; i++) this.spawn(this.pickType(3), this.spawnA(3)); }
      this.spawnT = 3.2;
    }
  }
  payoff(n) {
    if (this.payoffs.includes(n)) return; this.payoffs.push(n); this.ev("payoff", { n }); const h = this.hero;
    if (n === 1) {
      this.ui.banner(t("banner.clear"), 2.2); this.audio.play("levelup"); this.coins += 120; this.ui.bossBar(null);
      for (const e of this.enemies) if (!e.dead) this.blastQ.push({ e, t: rnd(0.1, 0.9) });
      this.finale = 2.6; this.next = () => { this.stage = 2; this.stageT = 0; this.stageKills = 0; this.ui.banner(t("banner.horde"), 2); this.ui.hint("hint.cart"); this.hintT = 5; this.ev("stage", { n: 2 }); };
    } else if (n === 2) {
      this.ui.banner(t("banner.blast"), 2.4); this.audio.play("blast"); this.coins += 200; this.shake = 0.6; if (this.cineOn && !this.testMode) { this.slowT = 0.9; this.pushIn = 1; }
      let k = 0; for (const c of this.carts) if (c.alive) { c.fuse = 0.15 + k * 0.22; k++; }
      const cx = { x: h.x, z: h.z }; const list = this.enemies.filter((e) => !e.dead).sort((a, b) => Math.hypot(a.x - cx.x, a.z - cx.z) - Math.hypot(b.x - cx.x, b.z - cx.z));
      list.forEach((e, i) => this.blastQ.push({ e, t: 0.3 + i * 0.06 }));
      this.finale = 2.6; this.next = () => { this.stage = 3; this.stageT = 0; this.ev("stage", { n: 3 }); };
    } else if (n === 3) {
      this.won = true; const L = this.L; this.ui.banner(L.final ? t("banner.final") : L.town_finale ? t("banner.town", { town: t("town." + L.town).toUpperCase() }) : t("banner.victory"), 3); this.audio.play("win"); this.coins += 400; this.ui.bossBar(null);
      for (const e of this.enemies) if (!e.dead && !e.boss) this.blastQ.push({ e, t: rnd(0.2, 1.2) });
      this.fireworks = 3.6; this.endT = 4.2; this.cineStart("win", 0, { th0: Math.atan2(this.camera.position.z - this.hero.z, this.camera.position.x - this.hero.x) });
    }
  }
  // ---------- per-frame ----------
  update(dt, moveIn) {
    if (this.choice) { this.ui.tick(dt, this); return; }
    const rdt = dt; this.slowT = Math.max(0, (this.slowT || 0) - rdt); this.ts = damp(this.ts || 1, this.slowT > 0 ? 0.3 : 1, 10, rdt); dt *= this.ts; this.pushIn = Math.max(0, (this.pushIn || 0) - rdt * 1.1);
    this.time += dt; if (this.state === "play") this.stageT += dt;
    const h = this.hero, sp = P("heroSpeed");
    let mv = this.state === "end" || this.hp <= 0 ? { x: 0, z: 0 } : this.toWorld(moveIn || { x: 0, y: 0 });
    if (moveIn && moveIn.x === undefined) mv = { x: 0, z: 0 };
    if (moveIn && moveIn.world) mv = { x: moveIn.x, z: moveIn.z };
    const ml = Math.hypot(mv.x, mv.z); if (ml > 1) { mv.x /= ml; mv.z /= ml; }
    if (ml > 0.1 && this.cine && this.cine.type === "intro") this.cine.skip = true;
    if (this.state === "intro" && ml > 0.1) { this.state = "play"; this.ui.hideHint(); this.ev("firstInput"); }
    // leader: velocity follows the joystick, damp rate 14
    h.vx = damp(h.vx, mv.x * sp, 14, dt); h.vz = damp(h.vz, mv.z * sp, 14, dt);
    h.x += h.vx * dt; h.z += h.vz * dt; this.clampArena(h, 0.35);
    for (const b of this.town.blockers) this.push(h, b.x, b.z, b.r + 0.25);
    const moving = Math.hypot(h.vx, h.vz) > 0.35;
    // followers damp toward their staggered slots, each with its own rate
    this.squad.forEach((m, i) => {
      if (i > 0) { const s = SLOTS[(i - 1) % SLOTS.length]; const k = 1.15; const tx = h.x + s[0] * k + Math.sin(this.time * 0.8 + m.drift) * 0.05, tz = h.z + s[1] * k;
        const px = m.x, pz = m.z; m.x = damp(m.x, tx, m.lag * 0.45, dt); m.z = damp(m.z, tz, m.lag * 0.45, dt); this.clampArena(m, 0.35);
        for (const o of this.squad) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { m.x += dx / d * (0.5 - d) * 0.5; m.z += dz / d * (0.5 - d) * 0.5; } }
        m.vx = (m.x - px) / dt; m.vz = (m.z - pz) / dt; }
      this.memberFire(m, i, dt);
      const mm = Math.hypot(m.vx, m.vz) > 0.35;
      const yaw = m.target ? Math.atan2(m.target.x - m.x, m.target.z - m.z) : mm ? Math.atan2(m.vx, m.vz) : undefined;
      m.u.group.position.set(m.x, 0, m.z);
      m.u.pose(dt, { moving: mm, attacking: m.shooting > 0, dead: this.hp <= 0, speed: Math.hypot(m.vx, m.vz) / 3, yaw });
      m.shooting = Math.max(0, m.shooting - dt);
    });
    this.marker.position.set(h.x, 0.03, h.z); this.marker.material.opacity = 0.55 + Math.sin(this.time * 5) * 0.2;
    this.updateBolts(dt); this.updateEnemies(dt); this.updateCarts(dt); this.updateBoss(dt); this.updateBarrel(dt);
    // queued finale kills
    for (let i = this.blastQ.length - 1; i >= 0; i--) { const q = this.blastQ[i]; q.t -= dt; if (q.t <= 0) { if (!q.e.dead) { this.fx.burst(q.e.x, 0.6, q.e.z, [1, 0.5, 0.1], 10, 4, 0.4); this.kill(q.e, true); } this.blastQ.splice(i, 1); } }
    if (this.finale > 0) { this.finale -= dt; if (this.finale <= 0 && this.next) { const n = this.next; this.next = null; n(); } }
    if (this.fireworks > 0) { this.fireworks -= dt; if (Math.random() < dt * 7) { const a = rnd(-160, -20), p = rimPoint(a, RA + rnd(4, 14)); const col = [[1, 0.5, 0.1], [1, 0.85, 0.3], [0.6, 0.8, 1], [1, 0.3, 0.5]][Math.floor(rnd(0, 4))]; this.fx.burst(p.x, rnd(5, 9), p.z, col, 40, 5, 0.5); } }
    this.stageSpawner(dt);
    // stage triggers
    if (this.stage === 2 && this.stageKills >= Math.round(64 * P("stageScale")) && !this.payoffs.includes(2)) this.payoff(2);
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.ui.hideHint(); }
    // danger and lose
    const danger = 1 - this.hp / this.hpMax; this.maxDanger[this.stage] = Math.max(this.maxDanger[this.stage], danger);
    if (this.hp <= 0 && this.state !== "end" && this.endT < 0) { this.hp = 0; this.outcome = "lose"; this.endT = 1.6; this.audio.play("lose"); this.ev("lose"); }
    if (this.state !== "end" && this.time > P("maxPlayTime") && this.endT < 0 && !this.won) { this.outcome = "timeout"; this.endT = 0.3; this.ev("timeout"); }
    if (this.endT > 0) { this.endT -= dt; if (this.endT <= 0) this.toEnd(this.won ? "win" : this.outcome || "lose"); }
    this.shake = Math.max(0, this.shake - dt * 1.2); this.zoom = Math.max(0, this.zoom - dt * 0.25);
    this.fx.update(dt, this.camera); this.W.update(dt, this.time, this.camera); this.town.update(dt, this.time, this.camera);
    this.placeCamera(dt, false, rdt); this.ui.tick(dt, this);
  }
  clampArena(m, pad) { const r = Math.hypot(m.x, m.z), R = RA - pad; if (r > R) { m.x *= R / r; m.z *= R / r; } }
  push(m, x, z, rr) { const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz); if (d < rr && d > 1e-5) { m.x = x + dx / d * rr; m.z = z + dz / d * rr; } }
  nearestEnemy(x, z, range) {
    let best = null, bd = range * range, big = null;
    for (const e of this.enemies) { if (e.dead || e.climb > 0.3) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2 - e.r * e.r; if (d > range * range) continue; if (e.leader || e.boss) big = e; if (d < bd) { bd = d; best = e; } }
    if (big && best !== big && bd > 6.25) best = big;
    if (this.barrel.alive) { const d = (this.barrel.x - x) ** 2 + (this.barrel.z - z) ** 2; if (d < bd * 0.6 && d < (range * 0.8) ** 2) best = this.barrel; }
    return best;
  }
  memberFire(m, i, dt) {
    if (this.state !== "play" || this.hp <= 0 || this.finale > 0.5 && this.stage < 3 && !this.boss) { m.target = null; return; }
    const range = P("range") * this.rangeMul; m.target = this.nearestEnemy(m.x, m.z, range);
    if (i >= P("maxShooters")) return;
    m.cool -= dt; if (!m.target || m.cool > 0) return;
    m.cool = P("fireInterval") * this.fireMul * rnd(0.92, 1.08); m.shooting = 0.4;
    const from = m.u.handWorld(new THREE.Vector3()); from.y = Math.max(0.45, Math.min(0.85, from.y));
    const tg = m.target; const ty = tg.boss ? 1.4 : 0.55; const base = Math.atan2(tg.x - from.x, tg.z - from.z);
    for (let k = 0; k < this.spread; k++) {
      const off = this.spread > 1 ? (k - (this.spread - 1) / 2) * 0.16 : 0, a = base + off, sp = 15;
      const dist = Math.hypot(tg.x - from.x, tg.z - from.z);
      this.bolts.push({ x: from.x, y: from.y, z: from.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: (ty - from.y) / Math.max(0.1, dist / sp), life: (range * 1.25) / sp, dmg: P("boltDamage") });
    }
    this.fx.spark(from.x, from.y, from.z, { life: 0.08, s0: 0.35, s1: 0.15, c: [1, 0.7, 0.3] });
    if (i === 0) this.audio.play("shoot");
  }
  updateBolts(dt) {
    const o = new THREE.Object3D(); let n = 0; const keep = [];
    for (const b of this.bolts) {
      b.life -= dt; if (b.life <= 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; let hit = false;
      if (this.barrel.alive && Math.hypot(b.x - this.barrel.x, b.z - this.barrel.z) < 0.45) { this.barrel.hp -= b.dmg; this.barrel.flash = 1; hit = true; this.fx.spark(b.x, b.y, b.z, { life: 0.15, s0: 0.4, c: [1, 0.8, 0.4] }); }
      if (!hit) for (const e of this.enemies) { if (e.dead || e.climb > 0.3) continue; if (Math.hypot(b.x - e.x, b.z - e.z) < e.r + 0.12) { this.damage(e, b.dmg, b); hit = true; break; } }
      if (hit) continue; keep.push(b);
      o.position.set(b.x, b.y, b.z); o.rotation.set(0, Math.atan2(b.vx, b.vz), 0); o.updateMatrix(); if (n < 300) this.boltMesh.setMatrixAt(n++, o.matrix);
      if (Math.random() < 0.5) this.fx.spark(b.x, b.y, b.z, { life: 0.12, s0: 0.22, s1: 0.05, c: [1, 0.55, 0.15] });
    }
    this.bolts = keep; this.boltMesh.count = n; this.boltMesh.instanceMatrix.needsUpdate = true;
  }
  damage(e, dmg, b) {
    if (e.dead) return; e.hp -= dmg; e.u.hit(); if (e.boss || e.leader) this.ui.number(e.x, (e.boss ? 2.2 : 1.1) * e.u.scaleBase, e.z, dmg, true);
    this.fx.spark(b.x, b.y, b.z, { life: 0.16, s0: 0.45, s1: 0.1, c: [1, 0.75, 0.35] }); this.audio.play("hit");
    if (e.leader || e.boss) this.ui.bossBar(e.boss ? t("boss.king") : t("boss.leader"), Math.max(0, e.hp / e.maxHp));
    if (e.hp <= 0) this.kill(e);
  }
  kill(e, quiet) {
    if (e.dead) return; e.dead = true; e.deadT = 0; this.kills++; this.stageKills++; this.coins += e.boss ? 0 : 2;
    this.fx.chunk(e.x, 0.6, e.z, [0.56, 0.62, 0.5], 6, 2.5); if (!quiet) this.audio.play(Math.random() < 0.5 ? "zdeath" : "groan");
    if (e.leader) this.payoff(1); if (e.boss) { this.payoff(3); this.bossFall = 0; if (this.slamMesh) this.slamMesh.visible = false; }
    if (!quiet && !e.boss && this.state === "play" && this.hp > 0) { this.xp += e.xp; this.ui.orb(e.x, e.z); const need = Math.round(P("killsPerLevel") * (1 + 0.4 * (this.level - 1))); if (this.xp >= need) { this.xp -= need; this.levelUp(); } }
  }
  levelUp() {
    this.level++; this.ev("levelup", { level: this.level }); this.audio.play("levelup"); this.fx.ring(this.hero.x, this.hero.z, 0.3, 2.4, 0.8, [1, 0.8, 0.3]);
    const pool = ["unit", "spread", "rate", "heal"]; if (this.stage >= 2) pool.push("reach", "shield"); if (this.stage >= 2 && this.squad.length <= 3) pool.push("x2");
    if (this.squad.length >= 5) pool.splice(pool.indexOf("unit"), 1); if (this.spread >= P("shotgunBolts")) pool.splice(pool.indexOf("spread"), 1);
    const pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    this.choice = pick; this.ui.cards(pick, (i) => this.pickCard(i));
  }
  pickCard(i) {
    const k = this.choice && this.choice[i]; if (!k) return; this.choice = null; this.ui.hideCards(); this.audio.play("card"); this.ev("card", { kind: k }); const h = this.hero;
    if (k === "unit") for (let j = 0; j < P("recruitCount"); j++) this.addMember(h.x + rnd(-0.5, 0.5), h.z + 0.8);
    if (k === "x2") { const n = this.squad.length; for (let j = 0; j < n && this.squad.length < 5; j++) this.addMember(h.x + rnd(-0.6, 0.6), h.z + 0.9); }
    if (k === "spread") this.spread = Math.min(P("shotgunBolts"), this.spread + 2);
    if (k === "rate") this.fireMul *= 0.75; if (k === "reach") this.rangeMul *= 1.3; if (k === "shield") this.shield += P("shieldHits");
    if (k === "heal") { this.hp = Math.min(this.hpMax, this.hp + this.hpMax * P("medkitShare")); this.ui.toast(t("toast.heal")); }
    this.fx.burst(h.x, 0.8, h.z, [1, 0.8, 0.3], 24, 3, 0.3);
  }
  hurt(dmg) { if (this.state !== "play" || this.won || this.hp <= 0) return; if (this.shield > 0) { this.shield--; this.fx.ring(this.hero.x, this.hero.z, 0.2, 1.2, 0.35, [1, 0.6, 0.4]); return; } this.hp = Math.max(0, this.hp - dmg); this.ui.hurt(); this.shake = Math.max(this.shake, 0.18); }
  updateEnemies(dt) {
    const h = this.hero, spd = P("enemySpeed");
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) { e.deadT += dt; e.u.pose(dt, { dead: true }); if (e.deadT > 1.7) e.u.group.position.y -= dt * (e.boss ? 0.6 : 1.2); if (e.boss && this.bossFall !== undefined) { e.u.group.position.y -= dt * 0.5; if (Math.random() < dt * 12) this.fx.spark(e.x + rnd(-1, 1), 0.1, e.z + rnd(-1, 1), { vy: 2, g: -4, life: 0.6, s0: 0.5, c: [0.6, 0.8, 1] }); }
        if (e.deadT > (e.boss ? 6 : 2.5)) { e.u.dispose(); this.enemies.splice(i, 1); } continue; }
      if (e.climb > 0) { e.climb = Math.max(0, e.climb - dt * (e.boss ? 0.6 : 1)); e.u.group.position.y = -e.climb * (e.boss ? 2.2 : 0.7); }
      let tgt = h, bd = 1e9; for (const m of this.squad) { const d = (m.x - e.x) ** 2 + (m.z - e.z) ** 2; if (d < bd) { bd = d; tgt = m; } }
      const dx = tgt.x - e.x, dz = tgt.z - e.z, d = Math.sqrt(bd) || 1e-4;
      let want = e.ranged && !e.leader ? (d > 4.5 ? 1 : d < 3.2 ? -0.6 : 0) : d > e.r + 0.4 ? 1 : 0;
      if (e.boss && (e.slamWarn > 0 || e.cast > 0)) want = 0;
      let vx = (dx / d) * want * e.sp * spd, vz = (dz / d) * want * e.sp * spd;
      // separation
      for (const o of this.enemies) { if (o === e || o.dead) continue; const sx = e.x - o.x, sz = e.z - o.z, s = Math.hypot(sx, sz), rr = e.r + o.r; if (s < rr && s > 1e-4) { const f = (rr - s) / rr * 2.2; vx += sx / s * f; vz += sz / s * f; } }
      e.x += vx * dt; e.z += vz * dt; const r = Math.hypot(e.x, e.z); if (r > RA + 0.8) { e.x *= (RA + 0.8) / r; e.z *= (RA + 0.8) / r; }
      for (const b of this.town.blockers) this.push(e, b.x, b.z, b.r + e.r);
      // contact bite
      let attacking = false; e.atk -= dt;
      if (!e.ranged && !e.boss && d < e.r + 0.42 && e.climb <= 0) { attacking = true; if (e.atk <= 0) { e.atk = 0.9; this.hurt(P("contactDamage")); this.fx.spark(tgt.x, 0.7, tgt.z, { life: 0.2, s0: 0.6, c: [1, 0.25, 0.2] }); } }
      if (e.ranged && e.climb <= 0) { e.cast -= dt; if (e.cast <= -3.2 + (e.leader ? 1 : 0) && d < 7) { e.cast = 0.9; this.audio.play("trumpet"); const a = Math.atan2(dx, dz); for (const off of e.leader ? [-0.25, 0.25] : [0]) this.addRing(e.x, e.z, a + off); } attacking = e.cast > 0; }
      const moving = Math.hypot(vx, vz) > 0.15;
      e.u.group.position.x = e.x; e.u.group.position.z = e.z;
      e.u.pose(dt, { moving, attacking, speed: e.sp * spd, yaw: Math.atan2(dx, dz), layered: false });
    }
    { const o = this._mo || (this._mo = new THREE.Object3D()); let n = 0; for (const e of this.enemies) { if (e.dead || n >= 80) continue; o.position.set(e.x, 0.02, e.z); const s = e.u.scaleBase * (e.climb > 0 ? 1 - e.climb : 1); o.scale.set(s, 1, s); o.updateMatrix(); this.emk.setMatrixAt(n++, o.matrix); } this.emk.count = n; this.emk.instanceMatrix.needsUpdate = true; }
    // trumpet rings
    for (let i = this.rings.length - 1; i >= 0; i--) { const g = this.rings[i]; g.life -= dt; g.x += g.vx * dt; g.z += g.vz * dt; g.m.position.set(g.x, 0.7, g.z); g.m.rotation.z += dt * 6; const s = 1 + (1.4 - g.life) * 0.4; g.m.scale.set(s, s, s);
      if (Math.hypot(g.x - h.x, g.z - h.z) < 0.6) { this.hurt(10); g.life = 0; this.fx.burst(g.x, 0.7, g.z, [0.6, 1, 0.5], 8, 2, 0.3); }
      if (g.life <= 0) { this.scene.remove(g.m); this.rings.splice(i, 1); } }
  }
  addRing(x, z, a) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 16), new THREE.MeshBasicMaterial({ color: 0xb8ff70, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, 0.7, z); m.rotation.y = a; this.scene.add(m); this.rings.push({ m, x, z, vx: Math.sin(a) * 3.6, vz: Math.cos(a) * 3.6, life: 1.6 }); }
  updateCarts(dt) {
    for (const c of this.carts) {
      if (!c.alive) continue;
      for (const m of this.squad) { const dx = c.x - m.x, dz = c.z - m.z, d = Math.hypot(dx, dz); const mv = Math.hypot(m.vx, m.vz); if (d < 0.75 && mv > 0.5 && (dx * m.vx + dz * m.vz) > 0) { c.vx = m.vx * 1.7 + dx / d; c.vz = m.vz * 1.7 + dz / d; c.pushed = true; } }
      c.x += c.vx * dt; c.z += c.vz * dt; for (const b of this.town.blockers) this.push(c, b.x, b.z, b.r + 0.4); const k = Math.exp(-1.6 * dt); c.vx *= k; c.vz *= k; const r = Math.hypot(c.x, c.z); if (r > RA - 0.4) { c.x *= (RA - 0.4) / r; c.z *= (RA - 0.4) / r; c.vx *= -0.4; c.vz *= -0.4; }
      const v = Math.hypot(c.vx, c.vz); c.roll += v * dt; c.inst.obj.position.set(c.x, Math.abs(Math.sin(c.roll * 3)) * 0.04, c.z); if (v > 0.2) c.inst.obj.rotation.y = damp(c.inst.obj.rotation.y, Math.atan2(c.vx, c.vz) + Math.PI / 2, 6, dt);
      if (c.pushed && v > 0.8) for (const e of this.enemies) if (!e.dead && e.climb <= 0 && Math.hypot(e.x - c.x, e.z - c.z) < e.r + 0.5) { c.fuse = 0.01; break; }
      if (c.fuse > 0) { c.fuse -= dt; c.inst.obj.scale.setScalar(1 + Math.sin(this.time * 40) * 0.05); if (c.fuse <= 0) this.explodeCart(c); }
    }
  }
  explodeCart(c) {
    c.alive = false; this.scene.remove(c.inst.obj); this.ev("cart"); this.audio.play("blast"); this.shake = Math.max(this.shake, 0.45);
    this.fx.burst(c.x, 0.6, c.z, [1, 0.5, 0.08], 40, 6, 0.6); this.fx.chunk(c.x, 0.6, c.z, [1, 0.5, 0.1], 18, 5); this.fx.ring(c.x, c.z, 0.4, 3, 0.55, [1, 0.6, 0.2]);
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - c.x, e.z - c.z) < 2.6 + e.r) { this.damage(e, 90, { x: e.x, y: 0.7, z: e.z }); }
    for (const o of this.carts) if (o.alive && o.fuse <= 0 && Math.hypot(o.x - c.x, o.z - c.z) < 3.2) o.fuse = 0.22;
  }
  updateBoss(dt) {
    const b = this.boss; if (!b || b.dead) return; const h = this.hero; const f = b.hp / b.maxHp;
    if (b.climb > 0) return;
    const ph = f < 0.33 ? 2 : f < 0.66 ? 1 : 0;
    if (ph > b.phase) { b.phase = ph; b.sp = ZT.boss.sp * (1 + 0.25 * ph); this.audio.play("roar"); this.shake = 0.4; for (let i = 0; i < 6; i++) this.spawn("zdirndl", angOf(b.x, b.z) + rnd(-40, 40)); this.ev("bossPhase", { phase: ph }); }
    b.slamT -= dt;
    if (b.slamT <= 0 && !b.slamWarn) { b.slamWarn = 0.9; b.sx = h.x; b.sz = h.z; b.cast = 1.4; this.slamMesh = this.slamMesh || this.makeSlam(); this.slamMesh.visible = true; this.slamMesh.position.set(b.sx, 0.04, b.sz); }
    if (b.slamWarn > 0) { b.slamWarn -= dt; const k = 1 - b.slamWarn / 0.9; this.slamMesh.material.opacity = 0.25 + 0.5 * k; this.slamMesh.scale.setScalar(2.2 * (0.6 + 0.4 * k));
      if (b.slamWarn <= 0) { b.slamWarn = 0; this.slamMesh.visible = false; this.audio.play("slam"); this.shake = 0.55; this.fx.ring(b.sx, b.sz, 0.4, 2.6, 0.5, [0.6, 0.85, 1]); this.fx.chunk(b.sx, 0.2, b.sz, [0.4, 0.45, 0.5], 14, 4);
        if (Math.hypot(h.x - b.sx, h.z - b.sz) < 2.2) this.hurt(16); b.slamT = 3.1 - b.phase * 0.6; this.ev("slam"); } }
    b.cast = Math.max(0, b.cast - dt); b.attacking = b.cast > 0;
  }
  makeSlam() { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: 0.4, depthWrite: false })); this.scene.add(m); return m; }
  updateBarrel(dt) {
    const b = this.barrel; if (!b.alive) return; b.flash = Math.max(0, (b.flash || 0) - dt * 6); b.inst.obj.scale.setScalar(1 + b.flash * 0.08);
    if (b.hp <= 0) { b.alive = false; this.scene.remove(b.inst.obj); this.fx.chunk(b.x, 0.5, b.z, [0.55, 0.36, 0.2], 16, 4); this.fx.burst(b.x, 0.8, b.z, [1, 0.8, 0.3], 26, 4, 0.4); this.audio.play("card");
      this.addMember(b.x, b.z); this.ui.toast(t("toast.friend")); this.ev("reward", { kind: "friend" }); this.coins += 25; }
  }
  toEnd(outcome) { if (this.state === "end") return; this.state = "end"; this.outcome = outcome; this.ev("end", { outcome }); this.ui.showEnd(outcome, this); if (this.onEnd) this.onEnd(outcome); }
  render() { this.renderer.render(this.scene, this.camera); this.ui.drawLabels(this.camera, this); }
  // ---------- test contract ----------
  begin() { if (this.state === "intro") { this.state = "play"; this.ui.hideHint(); } }
  step(n, dt = 1 / 30, input = null) { for (let i = 0; i < n; i++) { const v = typeof input === "function" ? input(this) : input; if (this.choice && typeof input === "function") this.pickCard(this.botCard()); this.update(dt, v); } this.render(); }
  botCard() { const pref = ["x2", "unit", "spread", "rate", "shield", "heal", "reach"]; if (this.hp < this.hpMax * 0.45 && this.choice.includes("heal")) return this.choice.indexOf("heal"); let best = 0, bi = 99; this.choice.forEach((k, i) => { const p = pref.indexOf(k); if (p < bi) { bi = p; best = i; } }); return best; }
  bot() {
    if (this.state === "end") return { x: 0, z: 0, world: true };
    const h = this.hero; let ax = 0, az = 0;
    const goal = (x, z, w) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz) || 1; ax += dx / d * w; az += dz / d * w; };
    if (this.barrel.alive && this.stageT < 6) goal(this.barrel.x, this.barrel.z - 1.6, Math.hypot(this.barrel.x - h.x, this.barrel.z - h.z) > 2.6 ? 1.2 : 0);
    if (this.stage === 2) { const c = this.carts.find((c) => c.alive && Math.hypot(c.x, c.z) < RA - 1); const live = this.enemies.filter((e) => !e.dead && e.climb <= 0);
      if (c && live.length > 5 && Math.hypot(c.x - h.x, c.z - h.z) < 9) { let cx = 0, cz = 0; for (const e of live) { cx += e.x; cz += e.z; } cx /= live.length; cz /= live.length; const dx = cx - c.x, dz = cz - c.z, d = Math.hypot(dx, dz) || 1; const bx = c.x - dx / d * 0.9, bz = c.z - dz / d * 0.9; if (Math.hypot(bx - h.x, bz - h.z) > 0.5) goal(bx, bz, 1.3); else goal(cx, cz, 1.5); }
      }
    // keep the nearest zombie at shooting distance, flee bites, swirl
    let near = null, nd = 1e9;
    for (const e of this.enemies) { if (e.dead || e.climb > 0.2) continue; const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz) || 1e-3; if (d < nd) { nd = d; near = e; } const k = e.boss ? 4.2 : 2.4; if (d < k) { const w = (k - d) / k * (e.boss ? 3 : 2.2); ax += dx / d * w; az += dz / d * w; ax += -dz / d * w * 0.5; az += dx / d * w * 0.5; } }
    if (near && nd > P("range") * this.rangeMul * 0.85) goal(near.x, near.z, 0.8);
    const big = (this.leader && !this.leader.dead && this.leader.climb <= 0) ? this.leader : (this.boss && !this.boss.dead && this.boss.climb <= 0) ? this.boss : null;
    if (big) { const d = Math.hypot(big.x - h.x, big.z - h.z), want = P("range") * this.rangeMul * 0.85; if (d > want) goal(big.x, big.z, 0.9); }
    if (this.boss && this.boss.slamWarn > 0) { const dx = h.x - this.boss.sx, dz = h.z - this.boss.sz, d = Math.hypot(dx, dz) || 1; if (d < 3) { ax += dx / d * 4; az += dz / d * 4; } }
    for (const g of this.rings) { const dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz) || 1; if (d < 1.6) { ax += -g.vz / 3.6 * 1.5; az += g.vx / 3.6 * 1.5; } }
    for (const b of this.town.blockers) { if (b.r < 0.6) continue; const dx = h.x - b.x, dz = h.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < b.r + 1.2) { const w = (b.r + 1.2 - d) * 1.6; ax += dx / d * w - dz / d * w * 0.6; az += dz / d * w + dx / d * w * 0.6; } }
    const r = Math.hypot(h.x, h.z); if (r > RA - 2.5) { ax -= h.x / r * (r - RA + 2.5) * 1.2; az -= h.z / r * (r - RA + 2.5) * 1.2; }
    const l = Math.hypot(ax, az); if (l < 0.15) return { x: 0, z: 0, world: true }; return { x: ax / l, z: az / l, world: true };
  }
  onScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; }
  info() {
    const h = this.hero, live = this.enemies.filter((e) => !e.dead);
    return { t: +this.time.toFixed(1), st: this.state, lvl: this.levelIdx + 1, stage: this.stage, won: this.won, outcome: this.outcome, hp: Math.round(this.hp), hpMax: this.hpMax, kills: this.kills, level: this.level, squad: this.squad.length, enemies: live.length,
      bossHp: this.boss ? Math.max(0, Math.round(this.boss.hp)) : null, choice: this.choice, payoffs: this.payoffs.slice(), maxDanger: this.maxDanger.map((d) => +d.toFixed(2)),
      objects: { hero: { x: +h.x.toFixed(2), z: +h.z.toFixed(2), onScreen: this.onScreen(h.x, 0.5, h.z) }, boss: this.boss ? { onScreen: this.onScreen(this.boss.x, 1, this.boss.z) } : null, carts: this.carts.filter((c) => c.alive).length, barrel: this.barrel.alive, zone: surfaceAt(h.x, h.z), level: this.L.id },
      assets: { loaded: STATUS.loaded.slice(), fallback: STATUS.fallback.slice() }, events: this.events.slice(-40) };
  }
  probe() {
    const s = this.squad; let sum = 0, n = 0, overlap = 0; const yaws = s.map((m) => m.u.yaw);
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const d = Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z); sum += d; n++; if (d < 0.25) overlap++; }
    const my = yaws.reduce((a, b) => a + b, 0) / (yaws.length || 1); const ys = Math.sqrt(yaws.reduce((a, b) => a + (b - my) ** 2, 0) / (yaws.length || 1));
    return { squad: { count: s.length, spread: n ? +(sum / n).toFixed(2) : 0, overlap, yawSpread: +ys.toFixed(2) }, units: [s[0], ...this.enemies.slice(0, 6)].map((m) => ({ type: m.u.type, state: m.u.state, w: m.u.weights() })) };
  }
}
