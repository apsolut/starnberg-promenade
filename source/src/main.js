import { CONFIG, P, setParam, onParam, paramsSchema, readUrlParams, setLang, t } from "./config.js";
import { loadAll, STATUS } from "./assets.js";
import { Game } from "./game.js";
import { UI } from "./ui.js";
import { Audio } from "./audio.js";
import { LEVELS } from "./levels.js";

const root = document.getElementById("app");
const baked = window.__PARAMS__ || {}; for (const k in baked) setParam(k, baked[k]);
const opts = readUrlParams(); setLang(opts.lang || P("language"));
const loader = document.getElementById("loader"); if (loader) loader.querySelector("span").textContent = t("ui.loading");
// host contract: ready once, gameEnd, commands pause/resume/mute/unmute, live params without reload
const PL = (window.playable = window.playable || {});
const post = (m) => { try { if (window.parent && window.parent !== window) window.parent.postMessage(m, "*"); } catch (e) {} };
const HOST = {
  readySent: false,
  ready() { if (this.readySent) return; this.readySent = true; if (typeof PL.onReady === "function") PL.onReady(); post({ type: "playable:ready", title: CONFIG.meta.title }); },
  gameEnd(r) { if (typeof PL.onGameEnd === "function") PL.onGameEnd(r); post({ type: "playable:gameEnd", ...r }); },
};

(async function boot() {
  await loadAll();
  // saved progress: levels unlocked and best times (per-viewer convenience only)
  const KEY = "pumpkin-promenade-progress";
  let prog = { unlocked: 1, best: {} }; try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && v.unlocked) prog = { unlocked: Math.min(9, v.unlocked), best: v.best || {} }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {} };
  const urlLevel = P("startLevel") - 1; if (urlLevel > 0) prog.unlocked = Math.max(prog.unlocked, urlLevel + 1);
  const first = urlLevel > 0 ? urlLevel : Math.max(0, prog.unlocked - 1);
  const ui = new UI(root), audio = new Audio(), game = new Game(root, ui, audio, first);
  let paused = false, muted = false, lastInput = 0;
  // camera view + cinematic switch (per-viewer convenience only)
  const SKEY = "pumpkin-promenade-settings"; const CAMS = ["classic", "close", "wide", "auto"];
  let st = { cam: "classic", cine: true }; try { const v = JSON.parse(localStorage.getItem(SKEY) || "null"); if (v) st = { cam: CAMS.includes(v.cam) ? v.cam : "classic", cine: v.cine !== false }; } catch (e) {}
  const saveSt = () => { try { localStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) {} };
  const applySt = () => { game.camMode = st.cam; game.cineOn = st.cine; if (!st.cine) { game.cine = null; game.slowT = 0; } ui.settings({ ...st, muted }); };
  game.testMode = !!opts.test; applySt();
  ui.onCam = (c) => { audio.play("click"); st.cam = c; saveSt(); applySt(); };
  ui.onCine = () => { audio.play("click"); st.cine = !st.cine; saveSt(); applySt(); };
  const cycleCam = () => { st.cam = CAMS[(CAMS.indexOf(st.cam) + 1) % CAMS.length]; saveSt(); applySt(); ui.toast(t("cam.toast", { name: t("cam." + st.cam) })); };
  const resize = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; game.resize(); ui.resize(w, h, Math.min(devicePixelRatio || 1, 2)); };
  addEventListener("resize", resize); resize();
  const startLevel = (i) => { ui.hideMap(); game.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, i)); game.nextLevel = LEVELS[game.levelIdx + 1] || null; game.build(); resize(); };
  const openMap = () => { ui.showMap(LEVELS, prog, Math.min(prog.unlocked - 1, game.levelIdx + (game.won ? 1 : 0))); };
  game.nextLevel = LEVELS[game.levelIdx + 1] || null;
  game.onEnd = (outcome) => {
    if (outcome === "win") { const L = game.L, tm = Math.round(game.time); prog.unlocked = Math.max(prog.unlocked, Math.min(LEVELS.length, game.levelIdx + 2)); if (!prog.best[L.id] || tm < prog.best[L.id]) prog.best[L.id] = tm; save(); }
    HOST.gameEnd({ outcome, won: outcome === "win", level: game.levelIdx + 1, levelId: game.L.id, kills: game.kills, time: Math.round(game.time) });
  };
  ui.onReplay = () => { audio.play("click"); game.playIntro = false; startLevel(game.levelIdx); };
  ui.onNext = () => { audio.play("click"); if (game.won && !game.L.final) startLevel(game.levelIdx + 1); else openMap(); };
  ui.onMap = () => { audio.play("click"); openMap(); };
  ui.onPlay = (i) => { audio.unlock(); audio.play("click"); startLevel(i); };
  const setMute = (m) => { muted = m; audio.setMuted(m); ui.el.querySelector(".mute").style.opacity = m ? 0.45 : 1; ui.settings({ ...st, muted }); };
  ui.onMute = () => setMute(!muted);
  onParam((id, v) => { if (id === "uiAccent") ui.accent(v); if (id === "sfxVolume" || id === "musicVolume") audio.volumes(); if (id === "language") { setLang(v); ui.texts(); } });
  const command = (c) => { if (c === "pause") { paused = true; audio.suspend(); } else if (c === "resume") { paused = false; audio.resume(); } else if (c === "mute") setMute(true); else if (c === "unmute") setMute(false); };
  PL.onCommand = PL.onCommand || command; PL.command = command; PL.paramsSchema = paramsSchema;
  PL.setParams = (o) => { for (const k in o) setParam(k, o[k]); };
  addEventListener("message", (e) => { const d = e.data || {}; if (d.type === "playable:command") command(d.command); if (d.type === "playable:params") PL.setParams(d.values || {}); });
  document.addEventListener("visibilitychange", () => command(document.hidden ? "pause" : "resume"));
  // floating joystick: origin fixed at touch-down, knob clamped to 46 px
  const J = { on: false, ox: 0, oy: 0, x: 0, y: 0, id: null };
  root.addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest("[data-ui]")) return; audio.unlock(); J.on = true; J.id = e.pointerId; J.ox = J.x = e.clientX; J.oy = J.y = e.clientY; lastInput = game.time; e.preventDefault(); }, { passive: false });
  addEventListener("pointermove", (e) => { if (!J.on || e.pointerId !== J.id) return; J.x = e.clientX; J.y = e.clientY; lastInput = game.time; });
  const up = (e) => { if (e.pointerId === J.id) { J.on = false; ui.joy(false); } }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  const keys = {}; addEventListener("keydown", (e) => { const k = e.key.toLowerCase();
    if (k === "escape" || (k === "p" && !ui.mapOpen)) { if (!ui.mapOpen) ui.menu(!ui.menuOpen); return; }
    if (k === "c" && !ui.mapOpen && !e.repeat) cycleCam();
    keys[k] = true; audio.unlock(); lastInput = game.time; }); addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = false));
  const stick = () => {
    let x = 0, y = 0;
    if (J.on) { const r = root.getBoundingClientRect(); const dx = J.x - J.ox, dy = J.y - J.oy, d = Math.hypot(dx, dy), max = 46; const k = d > max ? max / d : 1; ui.joy(true, J.ox - r.left, J.oy - r.top, dx * k, dy * k); if (d > 6) { const m = Math.min(1, (d - 6) / 34); x = (dx / d) * m; y = (dy / d) * m; } }
    if (keys.a || keys.arrowleft) x -= 1; if (keys.d || keys.arrowright) x += 1; if (keys.w || keys.arrowup) y -= 1; if (keys.s || keys.arrowdown) y += 1;
    return { x, y };
  };
  window.__game = {
    info: () => game.info(), probe: () => game.probe(), bot: () => game.bot(), begin: () => game.begin(), paramsSchema, setParam,
    step: (n, dt, input) => game.step(n, dt, input === "bot" ? () => game.bot() : input), showEnd: (o) => game.toEnd(o || "win"), replay: () => ui.onReplay(), game,
    level: (n) => startLevel(n - 1), map: () => openMap(), levels: () => LEVELS.map((L) => L.id), progress: () => prog,
  };
  if (opts.tune) tunePanel(root);
  if (loader) loader.remove();
  game.render(); HOST.ready();
  if (opts.test) return; // stepped by the QA harness
  if (game.state === "intro") game.introCine();
  if (prog.unlocked > 1 && urlLevel <= 0) { game.cine = null; openMap(); }
  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (paused) return;
    if (ui.mapOpen) { game.W.update(dt, game.time += dt * 0, game.camera); game.render(); return; }
    if (ui.menuOpen) { J.on = false; ui.joy(false); game.placeCamera(dt, false, 0); game.render(); return; }
    const v = stick();
    if (game.state === "play" && !J.on && game.time - lastInput > P("hintDelay") && !game.choice && !ui.hintKey) ui.hint("hint.drag");
    if (J.on && ui.hintKey === "hint.drag") ui.hideHint();
    game.update(dt, v); game.render();
  };
  requestAnimationFrame(loop);
})();

function tunePanel(root) {
  const p = document.createElement("div"); p.style.cssText = "position:absolute;left:6px;top:110px;max-height:60%;overflow:auto;background:rgba(0,0,0,.75);color:#fff;font:11px system-ui;padding:6px;border-radius:8px;z-index:9;pointer-events:auto;width:200px"; p.setAttribute("data-ui", "");
  for (const s of paramsSchema()) { const row = document.createElement("label"); row.style.cssText = "display:flex;justify-content:space-between;gap:4px;margin:2px 0"; row.textContent = s.label;
    const i = document.createElement("input"); i.style.width = "70px"; i.value = s.value; i.type = s.type === "color" ? "color" : "text"; i.onchange = () => setParam(s.id, i.value); row.appendChild(i); p.appendChild(row); }
  root.appendChild(p);
}
