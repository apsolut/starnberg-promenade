import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import fs from "fs"; import path from "path";
const file = path.resolve(process.argv[2]); const shots = (process.argv[3] || "2,8,20").split(",").map(Number); const q = process.argv[4] || "test"; const out = process.argv[5] || "qa/out";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errs = []; page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text()); }); page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
await page.goto("file://" + file + "?" + q);
await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
await page.evaluate(() => window.__game.begin());
const t0 = Date.now(); let last = null; const tl = [];
for (let s = 1; s <= 110; s++) {
  await page.evaluate(() => window.__game.step(30, 1 / 30, "bot"));
  const i = await page.evaluate(() => { const i = window.__game.info(); return { t: i.t, st: i.st, stage: i.stage, hp: i.hp, kills: i.kills, lv: i.level, sq: i.squad, en: i.enemies, boss: i.bossHp, pay: i.payoffs.join(""), out: i.outcome, zone: i.objects.zone, on: i.objects.hero.onScreen, md: i.maxDanger }; });
  tl.push(i); last = i;
  if (shots.includes(s)) await page.screenshot({ path: `${out}/shot_${String(s).padStart(2, "0")}.jpg`, type: "jpeg", quality: 72 });
  if (i.st === "end") { await page.evaluate(() => window.__game.step(30, 1 / 30, null)); await page.screenshot({ path: `${out}/shot_end.jpg`, type: "jpeg", quality: 72 }); break; }
}
for (const i of tl) console.log(`t${i.t} ${i.st} s${i.stage} hp${i.hp} k${i.kills} lv${i.lv} sq${i.sq} en${i.en} boss${i.boss} pay[${i.pay}] ${i.zone} on${i.on}`);
const fin = await page.evaluate(() => { const i = window.__game.info(); return { outcome: i.outcome, maxDanger: i.maxDanger, assets: i.assets, events: i.events.filter((e) => !["card"].includes(e.name)).map((e) => e.t + ":" + e.name + (e.n ? e.n : "") + (e.kind || "")).join(" "), probe: window.__game.probe() }; });
console.log(JSON.stringify(fin)); console.log("wall s", ((Date.now() - t0) / 1000).toFixed(0)); console.log("errors:", errs.slice(0, 12).join("\n"));
await browser.close();
