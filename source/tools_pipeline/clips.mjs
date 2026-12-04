import { chromium } from "/usr/local/lib/node_modules/playwright/index.mjs";
import fs from "fs";
const job=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));const out=process.argv[3];
const b=(f)=>fs.readFileSync(f).toString("base64");
const J={type:job.type,base:b(job.base),donors:job.donors.map(d=>({...d,b64:b(d.file)}))};
const js=fs.readFileSync(new URL("./clips.js",import.meta.url),"utf8");
const browser=await chromium.launch();const page=await browser.newPage();
await page.setContent(`<html><body><script>window.__JOB=${JSON.stringify(J)}</script><script>${js}</script></body></html>`);
await page.waitForFunction(()=>window.__done,null,{timeout:90000});
const err=await page.evaluate(()=>window.__err);if(err){console.log("ERR",err);process.exit(1);}
const o=await page.evaluate(()=>window.__OUT);fs.writeFileSync(out,o);console.log(out,o.length);await browser.close();
