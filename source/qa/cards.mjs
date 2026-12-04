import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import path from "path";
const file = path.resolve(process.argv[2]);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const shots = [];
for (const [lang, vp] of [["en", { width: 390, height: 844 }], ["zh", { width: 390, height: 844 }], ["es", { width: 360, height: 740 }]]) {
  const p = await browser.newPage({ viewport: vp }); await p.goto("file://" + file + "?test&lang=" + lang); await p.waitForFunction(() => window.__game);
  await p.evaluate(() => { window.__game.begin(); window.__game.step(120, 1 / 30, () => window.__game.bot()); const g = window.__game.game; g.stage = 2; if (!g.choice) g.levelUp(); g.render(); });
  await p.waitForTimeout(900); await p.screenshot({ path: `../qa/chk/c_${lang}.jpg`, type: "jpeg", quality: 70 });
  const fit = await p.evaluate(() => [...document.querySelectorAll(".card")].map((c) => { const r = c.getBoundingClientRect(); const nm = c.querySelector(".nm"); return { w: Math.round(r.width), over: nm.scrollWidth > nm.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1, vis: getComputedStyle(c).opacity }; }));
  console.log(lang, JSON.stringify(fit));
  if (lang === "zh") { await p.evaluate(() => { window.__game.game.pickCard(0); window.__game.game.hp = 0; window.__game.showEnd("lose"); }); await p.waitForTimeout(300); await p.screenshot({ path: `../qa/chk/lose_zh.jpg`, type: "jpeg", quality: 70 }); }
  await p.close();
}
await browser.close();
