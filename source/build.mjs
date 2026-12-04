// node build.mjs  -> dist/<slug>-v<NN>.html (one self-contained file)
import fs from "fs"; import path from "path"; import { execSync } from "child_process";
const NM = process.env.NM || "/opt/npm-tools/node_modules"; const esb = NM + "/.bin/esbuild"; const ver = process.env.VER || "01";
fs.mkdirSync("dist", { recursive: true });
execSync(`${esb} src/main.js --bundle --minify --format=iife --target=es2019 --outfile=dist/game.js --alias:three=${NM}/three --legal-comments=none --log-level=warning`, { stdio: "inherit" });
const b64 = (f) => fs.readFileSync(f).toString("base64");
const models = {}; for (const f of fs.readdirSync("assets/models")) models[path.basename(f, ".glb")] = b64("assets/models/" + f);
const clips = {}; for (const f of fs.readdirSync("assets/clips")) clips[path.basename(f, ".json")] = JSON.parse(fs.readFileSync("assets/clips/" + f, "utf8"));
const audio = {}; for (const f of fs.readdirSync("assets").filter((f) => f.endsWith(".mp3"))) audio[path.basename(f, ".mp3").replace(/^sfx_/, "")] = b64("assets/" + f);
const icon = fs.existsSync("assets/icon64.png") ? "data:image/png;base64," + b64("assets/icon64.png") : "";
const game = fs.readFileSync("dist/game.js", "utf8").replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Pumpkin Promenade</title>${icon ? `<link rel="icon" href="${icon}">` : ""}
<style>html,body{margin:0;height:100%;background:#1a1830;overflow:hidden;overscroll-behavior:none}#app{position:fixed;inset:0;overflow:hidden;touch-action:none}#loader{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 60%,#f0a070,#3a2c5a 70%);color:#fff2dc;font:700 18px system-ui;letter-spacing:.04em}</style></head>
<body><div id="app"></div><div id="loader"><span>Lighting the lanterns...</span></div>
<script>window.__PARAMS__={};</script>
<script>window.__ASSETS__=${JSON.stringify({ models, clips, audio })};</script>
<script>${game}</script></body></html>`;
const out = `dist/pumpkin-promenade-v${ver}.html`; fs.writeFileSync(out, html); console.log(out, fs.statSync(out).size, "bytes");
