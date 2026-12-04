# Pumpkin Promenade source (v03)

Standalone HTML5 3D game. Run around a round Starnberg on Halloween night: Seepromenade, Percha beach, steamer pier.

Rebuild: `node build.mjs` (needs three 0.186.0 and esbuild 0.28.2; set NM to their node_modules folder). Run it with VER=03 for dist/pumpkin-promenade-v03.html

- src/: game code (config + strings, assets loader, world, town, units, game, ui, audio, main)
- assets/models: compressed rigged GLBs (hero, 3 zombie types, Lake King) and 2 props
- assets/clips: retargeted animation clips (run, attack, death) per character, packed Int16
- assets/*.mp3: generated sound effects and music loop
- qa/: bot run, checks, card layout scripts (Playwright)
- tools_pipeline/: mesh turn, viewer, clip retarget tools used to prepare the assets

URL parameters: any id from CONFIG.params (e.g. ?heroSpeed=4&bossHp=2000), ?lang=en|es|zh, ?difficulty=easy|hard, ?tune (live panel), ?test (stepped QA mode).
