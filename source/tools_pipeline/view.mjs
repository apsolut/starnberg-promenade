import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import fs from "fs";
const [glb,out,optsJson]=process.argv.slice(2);
const opts=optsJson?JSON.parse(optsJson):{};
const js=fs.readFileSync(new URL("./viewer.js",import.meta.url),"utf8");
const b64=fs.readFileSync(glb).toString("base64");
const html=`<html><body style="margin:0"><script>window.__GLB="${b64}";window.__OPTS=${JSON.stringify(opts)};</script><script>${js}</script></body></html>`;
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const page=await browser.newPage({viewport:{width:1100,height:600}});
await page.setContent(html);
await page.waitForFunction(()=>window.__done,null,{timeout:60000});
const err=await page.evaluate(()=>window.__err);if(err){console.log("ERR",err);}
console.log(JSON.stringify(await page.evaluate(()=>window.__INFO)));
await page.locator("canvas").screenshot({path:out,type:"jpeg",quality:80});
await browser.close();
