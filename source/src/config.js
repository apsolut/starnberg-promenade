// Central config: meta, live parameters, strings. Nothing reads a tunable except through P().
export const CONFIG = {
  meta: { title: "Pumpkin Promenade", slug: "pumpkin-promenade", version: "2.0.0", mode: "game", preset: "hero-defense", variant: "survivor-arena", seed: 1793459503815 },
  params: {
    maxPlayTime: { label: "Time cap, s", group: "Timing", type: "int", def: 90, min: 30, max: 300, apply: "restart" },
    stageCount: { label: "Stages", group: "Timing", type: "int", def: 3, min: 3, max: 3, apply: "restart" },
    stageScale: { label: "Stage size", group: "Timing", type: "float", def: 1, min: 0.5, max: 2, apply: "restart", dir: "low" },
    hintDelay: { label: "Hint delay, s", group: "Timing", type: "float", def: 4, min: 2, max: 12, apply: "live" },
    gameDuration: { label: "Game length, s", group: "Timing", type: "int", def: 60, min: 40, max: 120, apply: "restart" },
    killsPerLevel: { label: "Kills per level-up", group: "Economy", type: "int", def: 7, min: 3, max: 20, apply: "live", dir: "low" },
    enemySpeed: { label: "Zombie speed", group: "Enemies", type: "float", def: 1, min: 0.3, max: 3, apply: "live", dir: "low", marketer: true },
    enemyHpScale: { label: "Zombie toughness", group: "Enemies", type: "float", def: 1, min: 0.3, max: 3, apply: "restart", dir: "low" },
    waveSize: { label: "Zombies per wave", group: "Enemies", type: "int", def: 6, min: 2, max: 20, apply: "restart", dir: "low", marketer: true },
    bossHp: { label: "Lake King health", group: "Enemies", type: "int", def: 3000, min: 300, max: 6000, apply: "restart", dir: "low", marketer: true },
    contactDamage: { label: "Damage per bite", group: "Enemies", type: "int", def: 12, min: 2, max: 60, apply: "live", dir: "low" },
    fireInterval: { label: "Seconds between shots", group: "Player", type: "float", def: 0.38, min: 0.08, max: 0.8, apply: "live", dir: "low" },
    boltDamage: { label: "Seed damage", group: "Player", type: "int", def: 14, min: 1, max: 40, apply: "live", dir: "high", marketer: true },
    range: { label: "Targeting range", group: "Player", type: "float", def: 5.2, min: 3, max: 10, apply: "live", dir: "high" },
    heroSpeed: { label: "Run speed", group: "Player", type: "float", def: 3.1, min: 1, max: 6, apply: "live", marketer: true },
    squadHp: { label: "Squad health", group: "Player", type: "int", def: 100, min: 20, max: 400, apply: "restart", dir: "high" },
    maxShooters: { label: "Friends that fire", group: "Player", type: "int", def: 6, min: 1, max: 12, apply: "live", dir: "high" },
    recruitCount: { label: "Friends per card", group: "Player", type: "int", def: 1, min: 1, max: 4, apply: "live", dir: "high" },
    medkitShare: { label: "Pretzel heal share", group: "Player", type: "float", def: 0.45, min: 0.1, max: 1, apply: "live", dir: "high" },
    shieldHits: { label: "Gingerbread shield hits", group: "Player", type: "int", def: 4, min: 1, max: 10, apply: "live", dir: "high" },
    shotgunBolts: { label: "Spread shot seeds", group: "Player", type: "int", def: 3, min: 2, max: 7, apply: "live" },
    sfxVolume: { label: "Sound effects volume", group: "Visual", type: "float", def: 0.3, min: 0, max: 1, apply: "live" },
    musicVolume: { label: "Music volume", group: "Visual", type: "float", def: 0.2, min: 0, max: 1, apply: "live" },
    cameraDistance: { label: "Camera distance", group: "Visual", type: "float", def: 14, min: 10, max: 30, apply: "live" },
    cameraPitch: { label: "Camera angle", group: "Visual", type: "float", def: 40, min: 25, max: 70, apply: "live" },
    cameraYaw: { label: "Camera heading", group: "Visual", type: "float", def: 0, min: -40, max: 40, apply: "live" },
    cameraShake: { label: "Shake strength", group: "Visual", type: "float", def: 1, min: 0, max: 2, apply: "live" },
    background: { label: "Arena light", group: "Visual", type: "enum", def: "auto", options: ["auto", "dusk", "night", "misty"], apply: "restart", marketer: true },
    startLevel: { label: "Start level", group: "Timing", type: "int", def: 1, min: 1, max: 9, apply: "restart" },
    playerColor: { label: "Jacket colour", group: "Visual", type: "color", def: "#2e4a8c", apply: "restart" },
    uiAccent: { label: "Interface accent", group: "Visual", type: "color", def: "#e08a3c", apply: "live" },
    endTitle: { label: "End card title", group: "Branding", type: "text", def: "", maxLen: 22, apply: "live", marketer: true },
    endSub: { label: "End card subtitle", group: "Branding", type: "text", def: "", maxLen: 60, apply: "live" },
    language: { label: "Language", group: "Branding", type: "enum", def: "auto", options: ["auto", "en", "es", "zh"], apply: "live" },
  },
};
const VALUES = {};
const listeners = [];
export function P(id) { return id in VALUES ? VALUES[id] : CONFIG.params[id].def; }
export function setParam(id, v) {
  const d = CONFIG.params[id]; if (!d) return false;
  if (d.type === "int") v = Math.round(+v); if (d.type === "float") v = +v;
  if (d.type === "bool") v = v === true || v === "true" || v === "1";
  if ((d.type === "int" || d.type === "float") && !isFinite(v)) return false;
  if (d.min !== undefined && typeof v === "number") v = Math.max(d.min, Math.min(d.max, v));
  if (d.type === "text") v = String(v).slice(0, d.maxLen || 60);
  if (d.type === "enum" && !d.options.includes(v)) return false;
  VALUES[id] = v; listeners.forEach((f) => f(id, v)); return true;
}
export function onParam(f) { listeners.push(f); }
export function paramsSchema() {
  return Object.entries(CONFIG.params).map(([id, d]) => ({ id, ...d, value: P(id) }));
}
// Easy / Hard presets scale only the lines with a difficulty direction
export function applyDifficulty(level) {
  const k = level === "easy" ? 0.8 : level === "hard" ? 1.25 : 1;
  for (const [id, d] of Object.entries(CONFIG.params)) {
    if (!d.dir) continue;
    const f = d.dir === "low" ? k : 1 / k;
    setParam(id, d.def * f);
  }
}
export function readUrlParams() {
  let q; try { q = new URLSearchParams(location.search); } catch (e) { return {}; }
  for (const [k, v] of q) if (CONFIG.params[k]) setParam(k, v);
  if (q.get("difficulty")) applyDifficulty(q.get("difficulty"));
  return { test: q.has("test"), tune: q.has("tune"), lang: q.get("lang"), trailer: q.get("trailer") };
}

export const STRINGS = {
  en: {
    "town.starnberg": "Starnberg", "town.tutzing": "Tutzing", "town.seeshaupt": "Seeshaupt",
    "lv.starnberg-promenade": "Seepromenade", "lv.starnberg-percha": "Percha Beach", "lv.starnberg-schlossberg": "Schlossberg and St. Joseph", "lv.tutzing-brahms": "Brahms Promenade", "lv.tutzing-schlosspark": "Schloss Tutzing Park", "lv.tutzing-ilkahoehe": "Ilkahöhe", "lv.seeshaupt-promenade": "Seeshaupt Pier", "lv.seeshaupt-stmichael": "St. Michael Square", "lv.seeshaupt-osterseen": "Osterseen",
    "boss.trumpeter": "Zombie Trumpeter", "boss.kellnerin": "The Waitress", "boss.kapellmeister": "The Bandmaster", "boss.wirt": "The Innkeeper", "boss.gaertner": "The Gardener", "boss.schlossherr": "The Lord of the Castle", "boss.moorgeist": "The Bog Spirit",
    "banner.horde": "HORDE INCOMING", "banner.boss": "{name} APPEARS", "banner.town": "{town} SAVED!", "banner.final": "THE LAKE IS SAFE!", "banner.wave": "WAVE CLEARED!",
    "end.town.title": "{town} SAVED!", "end.final.title": "THE LAKE IS SAFE!", "end.level.sub": "{place} is clear. Next: {next}.", "end.final.sub": "All nine spots from Starnberg to the Osterseen are safe.",
    "ui.map": "Lake map", "ui.nextlvl": "Next level", "ui.level": "Level {n}", "map.title": "Starnberger See", "map.sub": "Pick a level", "map.best": "Best {t} s", "map.locked": "Locked",
    "ui.loading": "Lighting the lanterns...", "hint.drag": "Drag to run", "hint.cart": "Push the pumpkin cart into the horde",
    "hint.beach": "Run to Percha beach", "hint.pick": "Pick an upgrade", "hud.level": "LV", "hud.kills": "Zombies",
    "stage.1": "Seepromenade", "stage.2": "Percha Beach", "stage.3": "Steamer Pier",
    "boss.leader": "Band Leader", "boss.king": "The Lake King",
    "banner.clear": "WAVE CLEARED!", "banner.beach": "BEACH HORDE INCOMING", "banner.blast": "PUMPKIN BLAST!",
    "banner.king": "THE LAKE KING RISES", "banner.levelup": "LEVEL UP", "banner.victory": "LEVEL CLEAR!",
    "card.unit": "A Friend Joins", "card.unit.d": "+{n} runner with a blaster", "card.x2": "Double Squad", "card.x2.d": "Every runner brings a friend",
    "card.spread": "Pumpkin Spread", "card.spread.d": "Fire {n} seeds per shot", "card.rate": "Quick Fire", "card.rate.d": "Shoot 25% faster",
    "card.heal": "Giant Pretzel", "card.heal.d": "Heal {n}% of your health", "card.reach": "Long Reach", "card.reach.d": "Range +30%",
    "card.shield": "Gingerbread Heart", "card.shield.d": "Block the next {n} bites",
    "toast.friend": "+1 FRIEND", "toast.heal": "+HEALTH",
    "end.win.title": "LEVEL CLEAR!", "end.win.sub": "Well run.",
    "end.lose.title": "OVERRUN!", "end.lose.sub": "Keep moving and push the carts into the horde.",
    "end.timeout.title": "DAWN BREAKS", "end.timeout.sub": "The zombies retreat to the lake. Try a faster run.",
    "end.result": "{k} zombies, {t} s", "ui.replay": "Replay", "ui.next": "Next Night", "ui.mute": "Sound",
  },
  es: {
    "town.starnberg": "Starnberg", "town.tutzing": "Tutzing", "town.seeshaupt": "Seeshaupt",
    "lv.starnberg-promenade": "Paseo del lago", "lv.starnberg-percha": "Playa de Percha", "lv.starnberg-schlossberg": "Schlossberg y St. Joseph", "lv.tutzing-brahms": "Paseo Brahms", "lv.tutzing-schlosspark": "Parque del castillo", "lv.tutzing-ilkahoehe": "Ilkahöhe", "lv.seeshaupt-promenade": "Muelle de Seeshaupt", "lv.seeshaupt-stmichael": "Plaza de St. Michael", "lv.seeshaupt-osterseen": "Osterseen",
    "boss.trumpeter": "Trompetista zombi", "boss.kellnerin": "La camarera", "boss.kapellmeister": "El director de banda", "boss.wirt": "El posadero", "boss.gaertner": "El jardinero", "boss.schlossherr": "El señor del castillo", "boss.moorgeist": "El espíritu del pantano",
    "banner.horde": "LLEGA LA HORDA", "banner.boss": "APARECE {name}", "banner.town": "¡{town} A SALVO!", "banner.final": "¡EL LAGO ESTÁ A SALVO!", "banner.wave": "¡OLEADA SUPERADA!",
    "end.town.title": "¡{town} A SALVO!", "end.final.title": "¡EL LAGO ESTÁ A SALVO!", "end.level.sub": "{place} está despejado. Siguiente: {next}.", "end.final.sub": "Los nueve lugares, de Starnberg a los Osterseen, están a salvo.",
    "ui.map": "Mapa del lago", "ui.nextlvl": "Siguiente nivel", "ui.level": "Nivel {n}", "map.title": "Lago de Starnberg", "map.sub": "Elige un nivel", "map.best": "Mejor {t} s", "map.locked": "Bloqueado",
    "ui.loading": "Encendiendo los faroles...", "hint.drag": "Arrastra para correr", "hint.cart": "Empuja el carro de calabazas contra la horda",
    "hint.beach": "Corre a la playa de Percha", "hint.pick": "Elige una mejora", "hud.level": "NV", "hud.kills": "Zombis",
    "stage.1": "Paseo del lago", "stage.2": "Playa de Percha", "stage.3": "Muelle del vapor",
    "boss.leader": "Director de banda", "boss.king": "El Rey del Lago",
    "banner.clear": "¡OLEADA SUPERADA!", "banner.beach": "LLEGA LA HORDA DE LA PLAYA", "banner.blast": "¡EXPLOSIÓN DE CALABAZAS!",
    "banner.king": "SURGE EL REY DEL LAGO", "banner.levelup": "SUBES DE NIVEL", "banner.victory": "¡NIVEL SUPERADO!",
    "card.unit": "Llega un amigo", "card.unit.d": "+{n} corredor con lanzador", "card.x2": "Escuadra doble", "card.x2.d": "Cada corredor trae un amigo",
    "card.spread": "Abanico de calabaza", "card.spread.d": "{n} semillas por disparo", "card.rate": "Fuego rápido", "card.rate.d": "Dispara un 25% más rápido",
    "card.heal": "Pretzel gigante", "card.heal.d": "Recupera el {n}% de salud", "card.reach": "Largo alcance", "card.reach.d": "Alcance +30%",
    "card.shield": "Corazón de jengibre", "card.shield.d": "Bloquea los próximos {n} mordiscos",
    "toast.friend": "+1 AMIGO", "toast.heal": "+SALUD",
    "end.win.title": "¡NIVEL SUPERADO!", "end.win.sub": "Bien corrido.",
    "end.lose.title": "¡TE ALCANZARON!", "end.lose.sub": "Sigue corriendo y empuja los carros contra la horda.",
    "end.timeout.title": "AMANECE", "end.timeout.sub": "Los zombis vuelven al lago. Prueba más rápido.",
    "end.result": "{k} zombis, {t} s", "ui.replay": "Repetir", "ui.next": "Otra noche", "ui.mute": "Sonido",
  },
  zh: {
    "town.starnberg": "施塔恩贝格", "town.tutzing": "图青", "town.seeshaupt": "塞斯豪普特",
    "lv.starnberg-promenade": "湖滨步道", "lv.starnberg-percha": "佩尔哈海滩", "lv.starnberg-schlossberg": "城堡山与圣约瑟夫教堂", "lv.tutzing-brahms": "勃拉姆斯步道", "lv.tutzing-schlosspark": "图青城堡公园", "lv.tutzing-ilkahoehe": "伊尔卡高地", "lv.seeshaupt-promenade": "塞斯豪普特码头", "lv.seeshaupt-stmichael": "圣米迦勒广场", "lv.seeshaupt-osterseen": "奥斯特湖群",
    "boss.trumpeter": "僵尸号手", "boss.kellnerin": "女侍者", "boss.kapellmeister": "乐队指挥", "boss.wirt": "旅店老板", "boss.gaertner": "园丁", "boss.schlossherr": "城堡领主", "boss.moorgeist": "沼泽之灵",
    "banner.horde": "尸群来袭", "banner.boss": "{name}现身", "banner.town": "{town}得救了！", "banner.final": "湖泊安全了！", "banner.wave": "波次清除！",
    "end.town.title": "{town}得救了！", "end.final.title": "湖泊安全了！", "end.level.sub": "{place}已清空。下一关：{next}。", "end.final.sub": "从施塔恩贝格到奥斯特湖群的九个地点都安全了。",
    "ui.map": "湖区地图", "ui.nextlvl": "下一关", "ui.level": "第{n}关", "map.title": "施塔恩贝格湖", "map.sub": "选择关卡", "map.best": "最佳 {t} 秒", "map.locked": "未解锁",
    "ui.loading": "正在点亮灯笼……", "hint.drag": "拖动奔跑", "hint.cart": "把南瓜车推向尸群",
    "hint.beach": "跑向佩尔哈海滩", "hint.pick": "选择一项升级", "hud.level": "级", "hud.kills": "僵尸",
    "stage.1": "湖滨步道", "stage.2": "佩尔哈海滩", "stage.3": "汽船码头",
    "boss.leader": "乐队指挥", "boss.king": "湖之王",
    "banner.clear": "波次清除！", "banner.beach": "海滩尸潮来袭", "banner.blast": "南瓜大爆炸！",
    "banner.king": "湖之王现身", "banner.levelup": "升级", "banner.victory": "关卡完成！",
    "card.unit": "好友加入", "card.unit.d": "增加{n}名持枪跑者", "card.x2": "小队翻倍", "card.x2.d": "每名跑者都带来一位朋友",
    "card.spread": "南瓜散射", "card.spread.d": "每次发射{n}颗种子", "card.rate": "急速射击", "card.rate.d": "射速提升25%",
    "card.heal": "巨型椒盐卷饼", "card.heal.d": "恢复{n}%生命", "card.reach": "远程射击", "card.reach.d": "射程提升30%",
    "card.shield": "姜饼之心", "card.shield.d": "抵挡接下来{n}次撕咬",
    "toast.friend": "+1 好友", "toast.heal": "+生命",
    "end.win.title": "关卡完成！", "end.win.sub": "跑得漂亮。",
    "end.lose.title": "被包围了！", "end.lose.sub": "保持移动，把南瓜车推向尸群。",
    "end.timeout.title": "天亮了", "end.timeout.sub": "僵尸退回湖中，下次跑快一点。",
    "end.result": "{k} 只僵尸，{t} 秒", "ui.replay": "再玩一次", "ui.next": "下一夜", "ui.mute": "声音",
  },
};
// camera menu and lake map strings (v03)
Object.assign(STRINGS.en, { "menu.title": "Paused", "menu.camera": "Camera", "cam.classic": "Classic", "cam.classic.d": "Top view", "cam.close": "Close", "cam.close.d": "Behind the hero", "cam.wide": "Wide", "cam.wide.d": "See the whole horde", "cam.auto": "Auto", "cam.auto.d": "Zooms out in a fight",
  "menu.cine": "Cinematic moments", "menu.cine.d": "Level intro, boss entrance, victory lap", "menu.sound": "Sound", "menu.sound.d": "Music and effects", "menu.resume": "Resume", "menu.restart": "Restart", "menu.keys": "Keys: C camera · Esc menu", "cam.toast": "Camera: {name}",
  "map.roseninsel": "Roseninsel", "map.osterseen": "Osterseen", "map.alps": "Alps", "map.progress": "{d} of {n} saved", "ui.play": "Play" });
Object.assign(STRINGS.es, { "menu.title": "Pausa", "menu.camera": "Cámara", "cam.classic": "Clásica", "cam.classic.d": "Vista desde arriba", "cam.close": "Cerca", "cam.close.d": "Detrás del héroe", "cam.wide": "Amplia", "cam.wide.d": "Ve toda la horda", "cam.auto": "Auto", "cam.auto.d": "Se aleja en la pelea",
  "menu.cine": "Momentos de cine", "menu.cine.d": "Intro del nivel, jefe, vuelta de victoria", "menu.sound": "Sonido", "menu.sound.d": "Música y efectos", "menu.resume": "Seguir", "menu.restart": "Reiniciar", "menu.keys": "Teclas: C cámara · Esc menú", "cam.toast": "Cámara: {name}",
  "map.roseninsel": "Roseninsel", "map.osterseen": "Osterseen", "map.alps": "Alpes", "map.progress": "{d} de {n} a salvo", "ui.play": "Jugar" });
Object.assign(STRINGS.zh, { "menu.title": "暂停", "menu.camera": "镜头", "cam.classic": "经典", "cam.classic.d": "俯视", "cam.close": "近景", "cam.close.d": "英雄身后", "cam.wide": "广角", "cam.wide.d": "看清整个尸群", "cam.auto": "自动", "cam.auto.d": "战斗时自动拉远",
  "menu.cine": "电影镜头", "menu.cine.d": "关卡开场、首领登场、胜利环绕", "menu.sound": "声音", "menu.sound.d": "音乐和音效", "menu.resume": "继续", "menu.restart": "重来", "menu.keys": "按键：C 镜头 · Esc 菜单", "cam.toast": "镜头：{name}",
  "map.roseninsel": "玫瑰岛", "map.osterseen": "奥斯特湖群", "map.alps": "阿尔卑斯山", "map.progress": "已解救 {d}/{n}", "ui.play": "开始" });
let LANG = "en";
export function setLang(l) {
  if (!l || l === "auto") { const n = ((navigator.language || "en") + "").toLowerCase(); l = n.startsWith("es") ? "es" : n.startsWith("zh") ? "zh" : "en"; }
  LANG = STRINGS[l] ? l : "en"; document.documentElement.lang = LANG; return LANG;
}
export function lang() { return LANG; }
export function t(key, vars) {
  let s = (STRINGS[LANG] && STRINGS[LANG][key]) || STRINGS.en[key] || key;
  if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
  return s;
}
