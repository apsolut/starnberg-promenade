import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import path from "path"; import fs from "fs";
const file = path.resolve(process.argv[2]); const out = "../qa/chk"; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
async function open(q, vp = { width: 390, height: 844 }) { const p = await browser.newPage({ viewport: vp }); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); await p.goto("file://" + file + "?test&" + q); await p.waitForFunction(() => window.__game, null, { timeout: 60000 }); p.errs = errs; return p; }
const res = {};
for (const lang of ["es", "zh"]) {
  const p = await open("lang=" + lang); await p.evaluate(() => window.__game.begin());
  for (let i = 0; i < 40; i++) { const c = await p.evaluate(() => { window.__game.step(15, 1 / 30, () => window.__game.bot()); return window.__game.info().choice; }); if (c) break; }
  // force a choice screen through a level-up and screenshot it
  await p.evaluate(() => { const g = window.__game.game; if (!g.choice) g.levelUp(); g.render(); });
  await p.screenshot({ path: `${out}/cards_${lang}.jpg`, type: "jpeg", quality: 70 });
  await p.evaluate(() => { const g = window.__game.game; g.pickCard(0); window.__game.showEnd("win"); g.render(); });
  await p.screenshot({ path: `${out}/end_${lang}.jpg`, type: "jpeg", quality: 70 });
  const txt = await p.evaluate(() => document.body.innerText); res[lang] = { english: /Replay|Next Night|Zombies|Drag to run/.test(txt), rawKey: /\b(end|card|hud|hint|stage|banner)\.[a-z]/.test(txt), errs: p.errs.length }; await p.close();
}
{ const p = await open("contactDamage=60"); await p.evaluate(() => window.__game.begin()); let i; for (i = 0; i < 60; i++) { const s = await p.evaluate(() => { window.__game.step(30, 1 / 30, () => window.__game.bot()); return window.__game.info(); }); if (s.st === "end") { res.lose = s.outcome + "@" + s.t; break; } } await p.screenshot({ path: `${out}/end_lose.jpg`, type: "jpeg", quality: 70 });
  // replay after a loss, then the lose->replay->idle check
  await p.evaluate(() => window.__game.replay()); await p.evaluate(() => window.__game.step(60, 1 / 30, null)); res.replay = await p.evaluate(() => window.__game.info().st + " hp" + window.__game.info().hp); res.loseErrs = p.errs.length; await p.close(); }
{ const p = await open("maxPlayTime=30"); let s; for (let i = 0; i < 40; i++) { s = await p.evaluate(() => { window.__game.step(30, 1 / 30, null); return window.__game.info(); }); if (s.st === "end") break; } res.idle = s.outcome + "@" + s.t + " won=" + s.won; await p.screenshot({ path: `${out}/end_timeout.jpg`, type: "jpeg", quality: 70 }); await p.close(); }
{ const p = await open("", { width: 844, height: 390 }); await p.evaluate(() => window.__game.begin()); await p.evaluate(() => window.__game.step(240, 1 / 30, () => window.__game.bot())); await p.screenshot({ path: `${out}/land_play.jpg`, type: "jpeg", quality: 70 });
  await p.evaluate(() => { window.__game.showEnd("win"); window.__game.game.render(); }); await p.screenshot({ path: `${out}/land_end.jpg`, type: "jpeg", quality: 70 });
  res.host = await p.evaluate(() => { const P = window.playable; P.command("pause"); P.command("resume"); P.command("mute"); P.command("unmute"); P.setParams({ heroSpeed: 4.2, uiAccent: "#33aaff" }); return { schema: P.paramsSchema().length, speed: window.__game.paramsSchema().find((s) => s.id === "heroSpeed").value }; });
  res.landErrs = p.errs; await p.close(); }
console.log(JSON.stringify(res, null, 1)); await browser.close();
