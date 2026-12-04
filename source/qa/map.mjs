import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import path from "path";
const file = path.resolve(process.argv[2]);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errs = [];
for (const lang of ["en", "zh"]) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("file://" + file + "?test&startLevel=6&lang=" + lang); await p.waitForFunction(() => window.__game);
  await p.evaluate(() => { window.__game.progress().best["starnberg-promenade"] = 58; window.__game.map(); });
  await p.waitForTimeout(500); await p.screenshot({ path: `qa/map_${lang}.jpg`, type: "jpeg", quality: 70 });
  await p.evaluate(() => { window.__game.level(3); const g = window.__game.game; g.won = true; window.__game.showEnd("win"); g.render(); });
  await p.waitForTimeout(300); await p.screenshot({ path: `qa/end3_${lang}.jpg`, type: "jpeg", quality: 70 });
  await p.close();
}
console.log("errors:", errs.join(" | ")); await browser.close();
