import * as THREE from "three";
import { t, P } from "./config.js";
const CSS = `
.pp{position:absolute;inset:0;z-index:2;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;color:#f4ecdd;user-select:none;-webkit-user-select:none}
.pp *{box-sizing:border-box}
.pp .disp{font-family:Impact,"Haettenschweiler","Arial Narrow Bold","Franklin Gothic Heavy","PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:.04em;font-weight:900}
.pp .top{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 10px);padding:0 12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.pp .plate{background:linear-gradient(180deg,rgba(38,44,64,.92),rgba(24,28,42,.92));border:2px solid var(--acc);border-radius:12px;box-shadow:0 3px 0 rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.12);padding:6px 9px}
.pp .hpw{width:150px}.pp .hpl{display:flex;justify-content:space-between;font-size:11px;opacity:.85;margin-bottom:4px}
.pp .bar{height:11px;border-radius:6px;background:#141824;overflow:hidden;border:1px solid rgba(255,255,255,.12)}
.pp .bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#e0432b,#ff8a1e);transition:width .15s}
.pp .lv{display:flex;align-items:center;gap:7px;font-size:12px}.pp .lv b{font-size:22px;line-height:1}
.pp .xp{width:64px;height:6px;border-radius:4px;background:#141824;overflow:hidden}.pp .xp i{display:block;height:100%;background:#ffc451;width:0}
.pp .mid{position:absolute;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 62px);text-align:center;width:min(80%,340px)}
.pp .stg{display:inline-block;font-size:13px;padding:4px 12px;border-radius:999px;background:rgba(24,28,42,.78);border:1px solid var(--acc)}
.pp .boss{margin-top:8px;display:none}.pp .boss .bn{font-size:15px;margin-bottom:3px;text-shadow:0 2px 0 #000}.pp .boss .bar{height:13px}.pp .boss .bar i{background:linear-gradient(90deg,#7bd36a,#c9f27a)}
.pp .banner{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:clamp(26px,8.4vw,44px);color:#ffe2a8;text-shadow:0 3px 0 #6a2a10,0 0 18px rgba(255,140,40,.7);opacity:0;transform:scale(.7);transition:opacity .2s,transform .25s cubic-bezier(.2,1.6,.4,1);padding:0 16px}
.pp .banner.on{opacity:1;transform:scale(1)}
.pp .toast{position:absolute;left:50%;top:46%;transform:translate(-50%,0);font-size:22px;color:#c9f27a;opacity:0;transition:all .5s;text-shadow:0 2px 0 #1a2a10}
.pp .toast.on{opacity:1;transform:translate(-50%,-30px)}
.pp .hint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 18%);text-align:center;transition:opacity .3s}
.pp .hint .tx{display:inline-block;font-size:18px;padding:7px 16px;border-radius:12px;background:rgba(24,28,42,.85);border:2px solid var(--acc)}
.pp .hand{width:46px;height:46px;margin:0 auto 10px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#f4ecdd 40%,rgba(244,236,221,.0) 72%);animation:f8 1.8s ease-in-out infinite}
@keyframes f8{0%{transform:translate(0,0)}25%{transform:translate(38px,-14px)}50%{transform:translate(0,0)}75%{transform:translate(-38px,-14px)}100%{transform:translate(0,0)}}
.pp .joy{position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:2px solid rgba(244,236,221,.35);background:rgba(24,28,42,.25);display:none}
.pp .joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffcf8a,var(--acc));box-shadow:0 2px 8px rgba(0,0,0,.4)}
.pp .cards{position:absolute;inset:0;display:none;flex-direction:column;justify-content:flex-end;align-items:center;padding:0 12px calc(env(safe-area-inset-bottom,0px) + 64px);background:linear-gradient(180deg,rgba(10,10,20,0) 30%,rgba(10,10,20,.7));pointer-events:auto}
.pp .cards h3{font-size:22px;margin:0 0 10px;color:#ffe2a8;text-shadow:0 2px 0 #000}
.pp .crow{display:flex;gap:8px;width:100%;max-width:420px}
.pp .card{flex:1;min-width:0;border-radius:14px;padding:10px 8px 12px;background:linear-gradient(180deg,#323a56,#1e2336);border:2px solid var(--acc);text-align:center;cursor:pointer;box-shadow:0 5px 0 #0d1018;animation:rise .35s cubic-bezier(.2,1.4,.4,1) both}
.pp .card:active{transform:translateY(3px);box-shadow:0 2px 0 #0d1018}
.pp .card .ic{font-size:30px;line-height:1.1;height:40px}.pp .card .nm{font-size:15px;margin:4px 0 4px;color:#ffe2a8;line-height:1.1;min-height:34px;display:flex;align-items:center;justify-content:center}.pp .card .ds{font-size:12px;opacity:.88;line-height:1.25}
@keyframes rise{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
.pp .mute{position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);width:40px;height:40px;border-radius:50%;pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:16px}
.pp .hurt{position:absolute;inset:0;box-shadow:inset 0 0 80px rgba(224,40,30,.7);opacity:0;transition:opacity .25s}
.pp .end{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;pointer-events:auto;padding:16px}
.pp .end .dim{position:absolute;inset:0;background:rgba(14,12,26,.55)}
.pp .end .rays{position:absolute;left:50%;top:42%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;background:repeating-conic-gradient(rgba(255,170,80,.12) 0 9deg,rgba(255,170,80,0) 9deg 22deg);animation:spin 18s linear infinite;mask:radial-gradient(circle,#000 10%,transparent 60%);-webkit-mask:radial-gradient(circle,#000 10%,transparent 60%)}
@keyframes spin{to{transform:rotate(360deg)}}
.pp .panel{position:relative;width:min(100%,340px);text-align:center;border-radius:18px;padding:18px 16px 16px;background:linear-gradient(180deg,rgba(44,50,74,.96),rgba(26,30,46,.96));border:2px solid var(--acc);box-shadow:0 8px 0 rgba(0,0,0,.35)}
.pp .panel .tt{font-size:clamp(28px,9vw,40px);color:#ffe2a8;line-height:1.05;text-shadow:0 3px 0 #6a2a10}.pp .panel .sb{font-size:14px;opacity:.9;margin:8px 0 12px;line-height:1.35}
.pp .panel .rs{display:inline-block;font-size:17px;padding:6px 14px;border-radius:10px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.15)}
.pp .btns{position:relative;display:flex;flex-direction:column;gap:10px;width:min(100%,300px)}
.pp .btn{pointer-events:auto;cursor:pointer;border:none;border-radius:14px;padding:14px;font-size:20px;color:#2a1608;background:linear-gradient(180deg,#ffc76a,var(--acc));box-shadow:0 5px 0 #7a3a10}
.pp .btn.sec{background:linear-gradient(180deg,#4a5478,#30385a);color:#f4ecdd;box-shadow:0 5px 0 #141824;font-size:17px;padding:11px}
:lang(zh) .pp .panel .tt{font-size:clamp(24px,7vw,34px)}
.pp .btns.lost{flex-direction:column-reverse}
.pp .map{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;pointer-events:auto;background:radial-gradient(circle at 50% 30%,#3a3c6a,#141428 75%);padding:calc(env(safe-area-inset-top,0px) + 14px) 12px calc(env(safe-area-inset-bottom,0px) + 14px)}
.pp .map h2{margin:0;font-size:28px;color:#ffe2a8;text-shadow:0 3px 0 #6a2a10}.pp .map .msub{font-size:13px;opacity:.8;margin:2px 0 6px}
.pp .map .svgw>svg{flex:1;min-height:0;width:100%;max-width:420px;border-radius:18px;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 10px 30px rgba(0,0,0,.35)}
.pp .map .pin{cursor:pointer}.pp .map .pin.locked{cursor:default;opacity:.55}
.pp .map .pin.sel circle.ring{stroke:#ffe2a8;stroke-width:3;animation:pulse 1.2s ease-in-out infinite}
@keyframes pulse{50%{stroke-opacity:.3}}
.pp .map .foot{width:min(100%,360px);display:flex;flex-direction:column;gap:8px;margin-top:6px}
.pp .map .info{font-size:15px;padding:8px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);min-height:44px}
.pp .map .info b{display:block;font-size:19px;color:#ffe2a8}
.pp .lnk{background:none;border:none;color:#f4ecdd;opacity:.85;font-size:15px;text-decoration:underline;cursor:pointer;pointer-events:auto;padding:6px}
.pp .menub{position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);width:40px;height:40px;border-radius:50%;pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:17px}
.pp .menu{position:absolute;inset:0;display:none;align-items:center;justify-content:center;pointer-events:auto;padding:16px;background:rgba(12,10,24,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.pp .menu .panel{width:min(100%,360px);text-align:left;padding:16px}
.pp .menu h2{margin:0 0 12px;font-size:28px;color:#ffe2a8;text-shadow:0 3px 0 #6a2a10;text-align:center}
.pp .menu .lb{font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.75;margin:4px 2px 6px}
.pp .cams{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.pp .cam{display:flex;align-items:center;gap:8px;padding:8px;border-radius:12px;background:rgba(0,0,0,.28);border:2px solid rgba(255,255,255,.12);cursor:pointer;color:#f4ecdd;font:inherit;text-align:left}
.pp .cam svg{flex:none}.pp .cam b{display:block;font-size:15px}.pp .cam span{display:block;font-size:11px;opacity:.75;line-height:1.2}
.pp .cam.on{border-color:var(--acc);background:rgba(224,138,60,.16)}.pp .cam.on b{color:#ffe2a8}
.pp .tg{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 4px;border-top:1px solid rgba(255,255,255,.1);cursor:pointer}
.pp .tg b{display:block;font-size:15px}.pp .tg span{display:block;font-size:11px;opacity:.75}
.pp .sw{flex:none;width:46px;height:26px;border-radius:13px;background:#141824;border:1px solid rgba(255,255,255,.2);position:relative;transition:background .2s}
.pp .sw i{position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#9a9eb4;transition:all .2s}
.pp .sw.on{background:var(--acc)}.pp .sw.on i{left:22px;background:#fff2dc}
.pp .menu .btns{width:100%;margin-top:12px}.pp .menu .row2{display:flex;gap:8px}.pp .menu .row2 .btn{flex:1}
.pp .menu .keys{font-size:11px;opacity:.6;text-align:center;margin-top:10px}
@media (hover:none){.pp .menu .keys{display:none}}
.pp .map .pin .halo{transition:opacity .2s}.pp .map .pin.sel .halo{animation:halo 1.4s ease-in-out infinite}
@keyframes halo{0%,100%{opacity:.08}50%{opacity:.32}}
.pp .map .info{display:flex;align-items:center;gap:10px;text-align:left}.pp .map .info .gl{flex:none;width:44px;height:44px;background:rgba(255,255,255,.06);border-radius:10px}
.pp .map .info .tx{min-width:0}
@media (min-aspect-ratio:1/1){.pp .map{display:none;flex-direction:row;flex-wrap:wrap;justify-content:center;align-content:center;gap:0 28px}.pp .map>h2,.pp .map>.msub{width:100%;text-align:center}.pp .map .svgw{flex:0 1 auto!important;height:calc(100% - 70px);width:auto!important}.pp .map .svgw>svg{height:100%;width:auto;max-width:none;flex:none}.pp .map .foot{align-self:center;width:320px}}
@media (orientation:landscape) and (max-height:520px){.pp .end{flex-direction:row}.pp .btns{width:200px}.pp .mid{top:10px}.pp .banner{top:22%}}
`;
const ICON = {unit: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="9" r="5" fill="#ffc76a"/><path d="M20 15v12M13 21l7-4 7 4M14 36l6-9 6 9"/></svg>',x2: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="10" r="4.5" fill="#ffc76a"/><circle cx="27" cy="10" r="4.5" fill="#ffc76a"/><path d="M13 16v9M27 16v9M8 34l5-9 5 9M22 34l5-9 5 9"/></svg>',spread: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="30" r="5" fill="#ff8a1e" stroke="#ff8a1e"/><path d="M20 24V7M15 25L7 12M25 25l8-13"/></svg>',rate: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4L10 22h9l-3 14 14-19h-9z" fill="#ffc76a"/></svg>',heal: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20c-6-8-15-6-13 2s11 9 13 0c2 9 11 8 13 0s-7-10-13-2z"/><path d="M12 30l8-10 8 10"/></svg>',reach: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="7"/><circle cx="20" cy="20" r="2" fill="#ffc76a"/></svg>',shield: '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#ffc76a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 34S6 25 6 15a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 19-14 19z" fill="#c8813a"/></svg>'};
// ---------- lake map (Starnberger See, north up) ----------
const MAP = (() => {
  const S = 20.5, y0 = 70, cx = 190; // px per km, north tip row, x of 11.31 E
  const pr = (lat, lon) => [+(cx + (lon - 11.31) * 74.6 * S).toFixed(1), +(y0 + (48.0 - lat) * 111.2 * S).toFixed(1)];
  const smooth = (pts, closed) => { const n = pts.length; let d = "M" + pts[0].join(",");
    for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const a = closed || i > 0 ? p0 : p1, b = closed || i < n - 2 ? p3 : p2;
      d += ` C${(p1[0] + (p2[0] - a[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - a[1]) / 6).toFixed(1)} ${(p2[0] - (b[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (b[1] - p1[1]) / 6).toFixed(1)} ${p2[0]},${p2[1]}`; }
    return d + (closed ? " Z" : ""); };
  const shore = [[48.0, 11.342], [47.999, 11.35], [47.9945, 11.359], [47.985, 11.3625], [47.97, 11.3595], [47.952, 11.355], [47.93, 11.353], [47.91, 11.345], [47.892, 11.336], [47.872, 11.329], [47.85, 11.323], [47.833, 11.318], [47.822, 11.312], [47.8185, 11.304], [47.821, 11.296], [47.833, 11.293], [47.85, 11.296], [47.864, 11.301], [47.872, 11.296], [47.885, 11.288], [47.9, 11.283], [47.915, 11.284], [47.93, 11.293], [47.945, 11.301], [47.96, 11.311], [47.972, 11.322], [47.985, 11.332], [47.995, 11.338]].map(([a, b]) => pr(a, b));
  const lake = smooth(shore, true);
  const steamer = smooth([[47.996, 11.345], [47.97, 11.34], [47.94, 11.33], [47.905, 11.315], [47.87, 11.312], [47.84, 11.307], [47.826, 11.305]].map(([a, b]) => pr(a, b)), false);
  const oster = [[47.809, 11.309, 6, 4], [47.802, 11.314, 5, 7], [47.795, 11.318, 7, 5], [47.788, 11.312, 4, 4], [47.786, 11.323, 6, 4], [47.779, 11.327, 5, 6]].map(([a, b, rx, ry]) => [...pr(a, b), rx, ry]);
  const rosen = pr(47.9585, 11.316);
  // true spot of each level + where its pin sits (callout)
  const spots = [[47.9985, 11.3435], [47.9925, 11.3575], [48.0005, 11.3405], [47.9065, 11.2835], [47.9115, 11.2855], [47.8985, 11.2555], [47.8245, 11.3025], [47.8215, 11.2985], [47.795, 11.317]].map(([a, b]) => pr(a, b));
  const pins = [[284, 48], [230, 26], [176, 46], [62, 268], [100, 232], [62, 330], [118, 486], [250, 496], [262, 560]];
  const villages = [["Berg", 47.97, 11.3595, 1], ["Possenhofen", 47.962, 11.311, -1], ["Leoni", 47.95, 11.355, 1], ["Ammerland", 47.892, 11.336, 1], ["Bernried", 47.866, 11.297, -1], ["St. Heinrich", 47.835, 11.319, 1]].map(([n, a, b, s]) => [n, ...pr(a, b), s]);
  const towns = { starnberg: [314, 96], tutzing: [58, 204], seeshaupt: [118, 532] };
  return { lake, steamer, oster, rosen, spots, pins, villages, towns };
})();
function alps() { // two ridge lines with snow caps, seeded so the map never changes
  let r = 7; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  let back = "M0,660 L0,622", front = "M0,660 L0,640", snow = "";
  for (let x = 0; x <= 360; x += 24) { const h = 592 + rnd() * 22; back += ` L${x + 12},${h.toFixed(0)} L${x + 24},${(h + 18 + rnd() * 10).toFixed(0)}`;
    if (h < 604) snow += `M${x + 4},${(h + 10).toFixed(0)} L${x + 12},${h.toFixed(0)} L${x + 20},${(h + 10).toFixed(0)} L${x + 15},${(h + 8).toFixed(0)} L${x + 12},${(h + 12).toFixed(0)} L${x + 9},${(h + 8).toFixed(0)} Z `; }
  for (let x = -10; x <= 370; x += 30) { const h = 614 + rnd() * 16; front += ` L${x + 15},${h.toFixed(0)} L${x + 30},${(h + 16 + rnd() * 8).toFixed(0)}`; }
  return { back: back + " L360,660 Z", front: front + " L360,660 Z", snow };
}
const GLYPH = { // tiny landmark drawings for the info card, 40x40
  steamer: '<path d="M6 26h28l-4 6H10z" fill="#ffe2a8"/><rect x="12" y="18" width="16" height="8" rx="1" fill="#f4ecdd"/><rect x="18" y="10" width="4" height="8" fill="#e08a3c"/><path d="M4 35q4-2 8 0t8 0 8 0 8 0" stroke="#9fb8d0" stroke-width="2" fill="none"/>',
  beach: '<path d="M8 34h26" stroke="#e8c98a" stroke-width="3"/><path d="M20 34V12" stroke="#f4ecdd" stroke-width="2"/><path d="M6 14q14-10 28 0z" fill="#e08a3c"/>',
  church: '<path d="M14 36V18l6-10 6 10v18z" fill="#f4ecdd"/><path d="M20 4v6M17 6h6" stroke="#ffe2a8" stroke-width="2"/><rect x="26" y="24" width="10" height="12" fill="#cfc4b4"/><path d="M18 36v-6a2 2 0 0 1 4 0v6" fill="#2c3250"/>',
  castle: '<path d="M6 36V16h6v4h4v-4h8v4h4v-4h6v20z" fill="#f4ecdd"/><path d="M17 36v-7a3 3 0 0 1 6 0v7" fill="#2c3250"/><path d="M9 16V9l3-3 3 3v7" fill="#e08a3c"/>',
  hill: '<path d="M2 36q10-22 18-22t18 22z" fill="#7aa06a"/><path d="M20 14v-8M17 9h6" stroke="#f4ecdd" stroke-width="2"/>',
  reeds: '<ellipse cx="20" cy="30" rx="16" ry="6" fill="#3e6a8a"/><path d="M10 30V14M14 30V10M26 30V12M30 30V16" stroke="#9ab070" stroke-width="2"/><ellipse cx="14" cy="10" rx="1.6" ry="4" fill="#7a5a3a"/><ellipse cx="26" cy="12" rx="1.6" ry="4" fill="#7a5a3a"/>',
};
const LV_GLYPH = ["steamer", "beach", "church", "steamer", "castle", "hill", "steamer", "church", "reeds"];
export class UI {
  constructor(root) {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement("div"); this.el.className = "pp"; root.appendChild(this.el);
    this.labels = document.createElement("canvas"); this.labels.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; this.el.appendChild(this.labels); this.lg = this.labels.getContext("2d");
    this.el.insertAdjacentHTML("beforeend", `<div class="hurt"></div>
<div class="top"><div class="plate hpw"><div class="hpl"><span class="hpn">♥ 100</span><span class="sh"></span></div><div class="bar hpb"><i></i></div></div>
<div class="plate lv"><span class="disp lvt"></span><b class="disp lvn">1</b><div class="xp"><i></i></div></div></div>
<div class="mid"><div class="stg disp"></div><div class="boss"><div class="bn disp"></div><div class="bar"><i></i></div></div></div>
<div class="banner disp"></div><div class="toast disp"></div>
<div class="hint"><div class="hand"></div><div class="tx disp"></div></div>
<div class="joy"><i></i></div>
<div class="cards"><h3 class="disp"></h3><div class="crow"></div></div>
<div class="plate mute" data-ui>♪</div>
<div class="plate menub" data-ui aria-label="menu">☰</div>
<div class="menu" data-ui><div class="panel"><h2 class="disp mh"></h2><div class="lb lcam"></div><div class="cams"><button class="cam" data-cam="classic" data-ui><svg viewBox="0 0 40 40" width="34" height="34" fill="none"><path d="M6 34h28" stroke="#9a9eb4" stroke-width="2"/><circle cx="14" cy="30" r="3.5" fill="#ffe2a8"/><rect x="25" y="6" width="10" height="7" rx="1.5" fill="#f4ecdd"/><path d="M28 13 L15 27" stroke="#f4ecdd" stroke-dasharray="2 2"/></svg><div><b class="disp"></b><span></span></div></button><button class="cam" data-cam="close" data-ui><svg viewBox="0 0 40 40" width="34" height="34" fill="none"><path d="M6 34h28" stroke="#9a9eb4" stroke-width="2"/><circle cx="14" cy="30" r="3.5" fill="#ffe2a8"/><rect x="24" y="20" width="10" height="7" rx="1.5" fill="#f4ecdd"/><path d="M24 25 L17 29" stroke="#f4ecdd" stroke-dasharray="2 2"/></svg><div><b class="disp"></b><span></span></div></button><button class="cam" data-cam="wide" data-ui><svg viewBox="0 0 40 40" width="34" height="34" fill="none"><path d="M4 34h32" stroke="#9a9eb4" stroke-width="2"/><circle cx="12" cy="30" r="3" fill="#ffe2a8"/><circle cx="20" cy="31" r="2" fill="#7bd36a"/><circle cx="6" cy="31" r="2" fill="#7bd36a"/><circle cx="27" cy="31" r="2" fill="#7bd36a"/><rect x="26" y="2" width="10" height="7" rx="1.5" fill="#f4ecdd"/><path d="M28 9 L8 28 M33 9 L28 28" stroke="#f4ecdd" stroke-dasharray="2 2"/></svg><div><b class="disp"></b><span></span></div></button><button class="cam" data-cam="auto" data-ui><svg viewBox="0 0 40 40" width="34" height="34" fill="none"><path d="M6 34h28" stroke="#9a9eb4" stroke-width="2"/><circle cx="14" cy="30" r="3.5" fill="#ffe2a8"/><rect x="24" y="12" width="10" height="7" rx="1.5" fill="#f4ecdd"/><path d="M36 6 v20 M33 9 l3-3 3 3 M33 23 l3 3 3-3" stroke="#e08a3c" stroke-width="2" fill="none"/></svg><div><b class="disp"></b><span></span></div></button></div>
<div class="tg tcine" data-ui><div><b></b><span></span></div><div class="sw"><i></i></div></div>
<div class="tg tsnd" data-ui><div><b></b><span></span></div><div class="sw"><i></i></div></div>
<div class="btns"><button class="btn disp mres" data-ui></button><div class="row2"><button class="btn sec disp mmap" data-ui></button><button class="btn sec disp mrst" data-ui></button></div></div><div class="keys"></div></div></div>
<div class="end"><div class="dim"></div><div class="rays"></div><div class="panel"><div class="tt disp"></div><div class="sb"></div><div class="rs disp"></div></div>
<div class="btns"><button class="btn disp nx" data-ui></button><button class="btn sec disp rp" data-ui></button><button class="lnk mp" data-ui></button></div></div>
<div class="map" data-ui><h2 class="disp mt"></h2><div class="msub"></div><div class="svgw" style="flex:1;min-height:0;width:100%;display:flex;justify-content:center"></div><div class="foot"><div class="info"></div><button class="btn disp play" data-ui></button></div></div>`);
    this.$ = (s) => this.el.querySelector(s);
    this.nums = []; this.orbs = []; this.onReplay = null; this.onNext = null;
    this.$(".rp").onclick = () => this.onReplay && this.onReplay(); this.$(".nx").onclick = () => this.onNext && this.onNext(); this.$(".mp").onclick = () => this.onMap && this.onMap();
    this.$(".play").onclick = () => this.onPlay && this.mapSel !== undefined && this.onPlay(this.mapSel);
    this.$(".mute").onclick = (e) => { e.stopPropagation(); this.onMute && this.onMute(); };
    this.$(".menub").onclick = (e) => { e.stopPropagation(); this.menu(true); };
    this.$(".menu").onclick = (e) => { if (e.target === this.$(".menu")) this.menu(false); };
    this.el.querySelectorAll(".cam").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); this.onCam && this.onCam(b.dataset.cam); }));
    this.$(".tcine").onclick = (e) => { e.stopPropagation(); this.onCine && this.onCine(); };
    this.$(".tsnd").onclick = (e) => { e.stopPropagation(); this.onMute && this.onMute(); };
    this.$(".mres").onclick = (e) => { e.stopPropagation(); this.menu(false); };
    this.$(".mmap").onclick = (e) => { e.stopPropagation(); this.menu(false); this.onMap && this.onMap(); };
    this.$(".mrst").onclick = (e) => { e.stopPropagation(); this.menu(false); this.onReplay && this.onReplay(); };
    this.accent(P("uiAccent"));
  }
  accent(c) { this.el.style.setProperty("--acc", c); }
  texts() { this.$(".mp").textContent = t("ui.map"); this.$(".mt").textContent = t("map.title"); this.$(".msub").textContent = t("map.sub"); this.$(".lvt").textContent = t("hud.level"); this.$(".nx").textContent = t("ui.next"); this.$(".rp").textContent = "↻ " + t("ui.replay"); this.$(".cards h3").textContent = t("hint.pick");
    this.$(".mh").textContent = t("menu.title"); this.$(".lcam").textContent = t("menu.camera");
    this.el.querySelectorAll(".cam").forEach((b) => { b.querySelector("b").textContent = t("cam." + b.dataset.cam); b.querySelector("span").textContent = t("cam." + b.dataset.cam + ".d"); });
    this.$(".tcine b").textContent = t("menu.cine"); this.$(".tcine span").textContent = t("menu.cine.d"); this.$(".tsnd b").textContent = t("menu.sound"); this.$(".tsnd span").textContent = t("menu.sound.d");
    this.$(".mres").textContent = "▶ " + t("menu.resume"); this.$(".mmap").textContent = t("ui.map"); this.$(".mrst").textContent = "↻ " + t("menu.restart"); this.$(".keys").textContent = t("menu.keys"); }
  menu(on) { const m = this.$(".menu"); if (!m) return; m.style.display = on ? "flex" : "none"; this.menuOpen = !!on; if (on) this.texts(); if (this.onMenu) this.onMenu(!!on); }
  settings(st) { this.el.querySelectorAll(".cam").forEach((b) => b.classList.toggle("on", b.dataset.cam === st.cam)); this.$(".tcine .sw").classList.toggle("on", !!st.cine); this.$(".tsnd .sw").classList.toggle("on", !st.muted); }
  reset(g) { this.texts(); this.bossBar(null); this.hideCards(); this.$(".end").style.display = "none"; this.el.querySelectorAll(".top,.mid").forEach((e) => (e.style.display = "")); this.hint("hint.drag"); this.nums = []; this.orbs = []; this.stageShown = 0; }
  resize(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.labels.width = Math.round(w * dpr); this.labels.height = Math.round(h * dpr); }
  tick(dt, g) {
    this.$(".hpb i").style.width = (100 * g.hp) / g.hpMax + "%"; this.$(".hpn").textContent = "♥ " + Math.ceil(g.hp); this.$(".sh").textContent = g.shield ? "◆ " + g.shield : "";
    this.$(".lvn").textContent = g.level; const need = Math.round(P("killsPerLevel") * (1 + 0.4 * (g.level - 1))); this.$(".xp i").style.width = Math.min(100, (100 * g.xp) / need) + "%";
    if (this.stageShown !== g.L.id) { this.stageShown = g.L.id; this.$(".stg").textContent = (g.levelIdx + 1) + ". " + t("town." + g.L.town) + " · " + t("lv." + g.L.id); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.$(".banner").classList.remove("on"); }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.$(".toast").classList.remove("on"); }
  }
  bossBar(name, f) { const b = this.$(".boss"); if (!name) { b.style.display = "none"; return; } b.style.display = "block"; this.$(".boss .bn").textContent = name; this.$(".boss .bar i").style.width = 100 * f + "%"; }
  banner(text, d) { const b = this.$(".banner"); b.textContent = text; b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); this.bannerT = d; }
  toast(text) { const b = this.$(".toast"); b.textContent = text; b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); this.toastT = 1.1; }
  hint(key) { this.hintKey = key; this.$(".hint .tx").textContent = t(key); this.$(".hint .hand").style.display = key === "hint.drag" ? "" : "none"; this.$(".hint").style.opacity = 1; }
  hideHint() { this.$(".hint").style.opacity = 0; this.hintKey = null; }
  hintShown() { return this.$(".hint").style.opacity !== "0"; }
  hurt() { const h = this.$(".hurt"); h.style.opacity = 1; clearTimeout(this._ht); this._ht = setTimeout(() => (h.style.opacity = 0), 140); }
  joy(on, x, y, kx, ky) { const j = this.$(".joy"); j.style.display = on ? "block" : "none"; if (on) { j.style.left = x + "px"; j.style.top = y + "px"; j.firstChild.style.transform = `translate(${kx}px,${ky}px)`; } }
  cards(kinds, onPick) {
    this.hideHint(); const row = this.$(".crow"); row.innerHTML = "";
    kinds.forEach((k, i) => { const n = { unit: P("recruitCount"), spread: P("shotgunBolts"), heal: Math.round(P("medkitShare") * 100), shield: P("shieldHits") }[k];
      const c = document.createElement("div"); c.className = "card"; c.setAttribute("data-ui", ""); c.style.animationDelay = i * 0.07 + "s";
      c.innerHTML = `<div class="ic">${ICON[k]}</div><div class="nm disp"></div><div class="ds"></div>`; c.querySelector(".nm").textContent = t("card." + k); c.querySelector(".ds").textContent = t("card." + k + ".d", { n });
      c.onclick = (e) => { e.stopPropagation(); onPick(i); }; row.appendChild(c); });
    this.$(".cards").style.display = "flex";
  }
  hideCards() { this.$(".cards").style.display = "none"; }
  number(x, y, z, v, big) { if (this.nums.length > 40) this.nums.shift(); this.nums.push({ p: new THREE.Vector3(x + (Math.random() - 0.5) * 0.4, y, z), v: Math.round(v), t: 0, big }); }
  orb(x, z) { if (this.orbs.length > 30) this.orbs.shift(); this.orbs.push({ p: new THREE.Vector3(x, 0.6, z), t: 0 }); }
  drawLabels(camera, g) {
    const c = this.lg, d = this.dpr || 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.labels.width, this.labels.height); c.setTransform(d, 0, 0, d, 0, 0);
    const v = new THREE.Vector3(); c.textAlign = "center"; c.lineJoin = "round"; const dt = 1 / 60;
    for (let i = this.nums.length - 1; i >= 0; i--) { const n = this.nums[i]; n.t += dt; if (n.t > 0.7) { this.nums.splice(i, 1); continue; }
      v.copy(n.p); v.y += n.t * 0.9; v.project(camera); const x = (v.x * 0.5 + 0.5) * this.w, y = (0.5 - v.y * 0.5) * this.h; const s = (n.big ? 20 : 14) * (n.t < 0.1 ? 0.6 + n.t * 4 : 1);
      c.globalAlpha = Math.min(1, (0.7 - n.t) * 4); c.font = `900 ${s}px Impact,"Arial Narrow Bold",sans-serif`; c.lineWidth = 4; c.strokeStyle = "#2a1406"; c.strokeText(n.v, x, y); c.fillStyle = n.big ? "#ffe066" : "#fff2dc"; c.fillText(n.v, x, y); }
    const hv = new THREE.Vector3(g.hero.x, 0.6, g.hero.z).project(camera); const hx = (hv.x * 0.5 + 0.5) * this.w, hy = (0.5 - hv.y * 0.5) * this.h;
    for (let i = this.orbs.length - 1; i >= 0; i--) { const o = this.orbs[i]; o.t += dt * 1.8; if (o.t >= 1) { this.orbs.splice(i, 1); continue; } v.copy(o.p).project(camera); const x0 = (v.x * 0.5 + 0.5) * this.w, y0 = (0.5 - v.y * 0.5) * this.h; const k = o.t * o.t;
      const x = x0 + (hx - x0) * k, y = y0 + (hy - y0) * k - Math.sin(o.t * Math.PI) * 30; c.globalAlpha = 1; const gr = c.createRadialGradient(x, y, 0, x, y, 7); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(1, "rgba(255,170,40,0)"); c.fillStyle = gr; c.fillRect(x - 7, y - 7, 14, 14); }
    c.globalAlpha = 1;
  }
  showEnd(outcome, g) {
    this.hideCards(); this.hideHint(); this.el.querySelectorAll(".top,.mid").forEach((e) => (e.style.display = "none")); this.$(".banner").classList.remove("on");
    const L = g.L, won = outcome === "win", next = g.nextLevel;
    let title = t("end." + outcome + ".title"), sub = t("end." + outcome + ".sub");
    if (won) { title = L.final ? t("end.final.title") : L.town_finale ? t("end.town.title", { town: t("town." + L.town).toUpperCase() }) : t("end.win.title");
      sub = L.final ? t("end.final.sub") : t("end.level.sub", { place: t("lv." + L.id), next: next ? t("town." + next.town) + " · " + t("lv." + next.id) : "" });
      if (P("endTitle")) title = P("endTitle"); if (P("endSub")) sub = P("endSub"); }
    this.$(".panel .tt").textContent = title; this.$(".panel .sb").textContent = sub; this.$(".panel .rs").textContent = t("end.result", { k: g.kills, t: Math.round(g.time) });
    this.$(".btns").classList.toggle("lost", !won);
    this.$(".nx").textContent = won ? (L.final ? t("ui.map") : t("ui.nextlvl")) : t("ui.map"); this.$(".mp").style.display = won && !L.final ? "" : "none";
    this.$(".nx").className = "btn disp nx" + (won ? "" : " sec"); this.$(".rp").className = "btn disp rp" + (won ? " sec" : "");
    this.$(".end").style.display = "flex";
  }
  // lake map: Starnberger See with nine level pins, route, villages, Osterseen and the Alps
  showMap(levels, prog, sel) {
    this.$(".end").style.display = "none"; this.hideCards(); this.hideHint(); this.menu(false);
    const M = MAP, A = alps(), n = levels.length;
    const seg = (p, i) => (i ? (i === 5 ? "Q126,292 " : "L") : "M") + p.join(",");
    const route = M.pins.map(seg).join(" ");
    const doneN = Math.min(n, prog.unlocked); const routeDone = M.pins.slice(0, doneN).map(seg).join(" ");
    let svg = `<svg viewBox="0 0 360 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t("map.title")}"><defs>
      <radialGradient id="mland" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#26374a"/><stop offset="1" stop-color="#121a28"/></radialGradient>
      <linearGradient id="mlake" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#4f7fa8"/><stop offset=".55" stop-color="#355f88"/><stop offset="1" stop-color="#26466c"/></linearGradient>
      <radialGradient id="mmoon" cx="70%" cy="30%" r="45%"><stop offset="0" stop-color="#fff2c8" stop-opacity=".22"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
      <pattern id="mforest" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r="2.4" fill="#1b2a24"/><circle cx="10" cy="10" r="2.1" fill="#1d2e26"/></pattern>
      <filter id="mglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
      <clipPath id="mclip"><path d="${M.lake}"/></clipPath></defs>
      <rect width="360" height="660" fill="url(#mland)"/>
      <rect width="360" height="600" fill="url(#mforest)" opacity=".55"/>
      <ellipse cx="60" cy="380" rx="70" ry="40" fill="#2f4636" opacity=".5"/><ellipse cx="300" cy="300" rx="60" ry="90" fill="#2c4234" opacity=".45"/><ellipse cx="96" cy="150" rx="50" ry="30" fill="#2f4636" opacity=".35"/>
      <path d="${M.lake}" fill="#7fb0d8" opacity=".35" filter="url(#mglow)"/>
      <path d="${M.lake}" fill="url(#mlake)" stroke="#a8c8e4" stroke-opacity=".7" stroke-width="1.5"/>
      <g clip-path="url(#mclip)"><rect width="360" height="660" fill="url(#mmoon)"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${150 + (i % 3) * 22},${100 + i * 46} h${14 + (i % 2) * 10}" stroke="#d8ecff" stroke-width="1.4" stroke-linecap="round" opacity=".0"><animate attributeName="opacity" values="0;.55;0" dur="${3 + (i % 3)}s" begin="${i * 0.4}s" repeatCount="indefinite"/></path>`).join("")}</g>
      <ellipse cx="${M.rosen[0]}" cy="${M.rosen[1]}" rx="4.5" ry="3" fill="#4e6b40" stroke="#a8c8e4" stroke-width=".8"/>
      <text x="${M.rosen[0] + 7}" y="${M.rosen[1] + 3}" font-size="8" font-style="italic" fill="#cfe0ef" opacity=".85">${t("map.roseninsel")}</text>
      ${M.oster.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#mlake)" stroke="#a8c8e4" stroke-opacity=".6" stroke-width="1"/>`).join("")}
      <text x="${M.oster[5][0] + 10}" y="${M.oster[5][1] + 4}" font-size="8" font-style="italic" fill="#cfe0ef" opacity=".85">${t("map.osterseen")}</text>
      <text transform="translate(200,292) rotate(95)" font-size="13" letter-spacing="4" fill="#d8ecff" opacity=".45" class="disp">${t("map.title").toUpperCase()}</text>
      <g opacity=".9"><path d="M0,0 h14 l-3,4 h-8z M4,-5 h6 v5 h-6z" fill="#ffe2a8"><animateMotion dur="38s" repeatCount="indefinite" path="${M.steamer}" rotate="auto"/></path></g>
      ${M.villages.map(([nm, x, y, s]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#cfc4b4" opacity=".7"/><text x="${x + s * 5}" y="${y + 3}" font-size="8.5" fill="#cfc4b4" opacity=".7" text-anchor="${s > 0 ? "start" : "end"}">${nm}</text>`).join("")}
      <path d="${A.back}" fill="#3a3f62"/><path d="${A.snow}" fill="#e6ecf6" opacity=".85"/><path d="${A.front}" fill="#262a46"/>
      <text x="300" y="650" font-size="9" letter-spacing="3" fill="#b8bedc" opacity=".7" text-anchor="middle">${t("map.alps").toUpperCase()}</text>
      <g transform="translate(34,44)" opacity=".8"><circle r="15" fill="none" stroke="#cfc4b4" stroke-opacity=".5"/><path d="M0,-12 L4,2 L0,0 L-4,2 Z" fill="#ffe2a8"/><path d="M0,12 L4,-2 L0,0 L-4,-2 Z" fill="#6a6e84"/><text y="-17" font-size="9" text-anchor="middle" fill="#ffe2a8" font-weight="700">N</text></g>
      ${Object.entries(M.towns).map(([k, [x, y]]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="16" fill="#ffe2a8" class="disp" style="paint-order:stroke" stroke="#141428" stroke-width="3">${t("town." + k)}</text>`).join("")}
      <path d="${route}" fill="none" stroke="#f4ecdd" stroke-opacity=".28" stroke-width="2" stroke-dasharray="3 5"/>
      <path d="${routeDone}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 4"><animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite"/></path>`;
    levels.forEach((L, i) => { const [x, y] = M.pins[i], [sx, sy] = M.spots[i]; const locked = i >= prog.unlocked, done = !!prog.best[L.id];
      svg += `<line x1="${x}" y1="${y}" x2="${sx}" y2="${sy}" stroke="#f4ecdd" stroke-opacity="${locked ? 0.2 : 0.5}" stroke-width="1"/><circle cx="${sx}" cy="${sy}" r="2.6" fill="${locked ? "#6a6e84" : "#ffe2a8"}"/>
        <g class="pin${locked ? " locked" : ""}${done ? " done" : ""}" data-i="${i}"><circle cx="${x}" cy="${y}" r="24" fill="transparent"/><circle class="halo" cx="${x}" cy="${y}" r="22" fill="var(--acc)" opacity="0"/>
        <circle class="ring" cx="${x}" cy="${y}" r="16" fill="${locked ? "#3a3e54" : done ? "var(--acc)" : "#2c3250"}" stroke="${locked ? "#6a6e84" : "var(--acc)"}" stroke-width="2.5"/>
        ${locked ? `<path d="M${x - 5},${y - 1} h10 v8 h-10z M${x - 3},${y - 1} v-3 a3,3 0 0 1 6,0 v3" fill="none" stroke="#9a9eb4" stroke-width="1.8"/>` : `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="900" fill="${done ? "#2a1608" : "#f4ecdd"}">${i + 1}</text>`}
        ${done ? `<circle cx="${x + 12}" cy="${y - 12}" r="6.5" fill="#7bd36a" stroke="#141428" stroke-width="1.5"/><path d="M${x + 9},${y - 12} l2,2.4 l4,-4.6" fill="none" stroke="#141428" stroke-width="1.8"/>` : ""}</g>`; });
    svg += "</svg>";
    const w = this.$(".map .svgw"); w.innerHTML = svg;
    const done = levels.filter((L) => prog.best[L.id]).length; this.$(".msub").textContent = t("map.sub") + "  ·  " + t("map.progress", { d: done, n });
    const pick = (i) => { this.mapSel = i; const L = levels[i]; w.querySelectorAll(".pin").forEach((p) => p.classList.toggle("sel", +p.dataset.i === i));
      const best = prog.best[L.id]; const info = this.$(".map .info");
      info.innerHTML = `<svg class="gl" viewBox="0 0 40 40" width="44" height="44">${GLYPH[LV_GLYPH[i]] || ""}</svg><div class="tx"><b class="disp"></b><span></span></div>`;
      info.querySelector("b").textContent = t("ui.level", { n: i + 1 }) + " · " + t("town." + L.town);
      info.querySelector("span").textContent = t("lv." + L.id) + (best ? "  ·  " + t("map.best", { t: best }) : "");
      this.$(".play").textContent = "▶ " + t("ui.play"); };
    w.querySelectorAll(".pin").forEach((p) => { p.onclick = (e) => { e.stopPropagation(); const i = +p.dataset.i; if (i < prog.unlocked) pick(i); }; });
    pick(Math.min(sel, prog.unlocked - 1)); this.$(".map").style.display = "flex"; this.mapOpen = true;
  }
  hideMap() { this.$(".map").style.display = "none"; this.mapOpen = false; }

}
