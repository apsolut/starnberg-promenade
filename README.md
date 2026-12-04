# Pumpkin Promenade

A small 3D browser game: run along a round Starnberg on Halloween night (Seepromenade, Percha beach, steamer pier) and beat the Lake King.

Play: https://pumpkin.apsolut.dev

![Pumpkin Promenade v03](docs/v03-preview.jpg)

## What is in here

- `public/` is the live site. `index.html` is one self-contained file (about 4.8 MB, game code, models, music and sound inlined), plus icons, `og.jpg`, `robots.txt`, `sitemap.xml`, `site.webmanifest` and `health.txt` (served at `/health`).
- `source/` is the game source for v03 (`src/`, `assets/`, `build.mjs`, QA and asset pipeline scripts). See `source/README.md`.
- `docs/` holds the preview image and the files used to make `og.jpg`.
- `public/_headers` and `public/_redirects` are for Cloudflare Pages; `vercel.json` does the same on Vercel. Either host serves `public/` as is: no install, no build.

## Hosting

Static hosting on Cloudflare Pages (main) or Vercel (alternative), connected to this repo. Every push to `main` redeploys.

Cloudflare Pages settings: production branch `main`, framework preset None, build command empty, build output directory `public`.

## New game build

1. Build a new single HTML file from `source/` (`node build.mjs`, see `source/README.md`).
2. Copy the SEO head block (from `<title>` to the icon links) from the current `public/index.html` into the new file, replacing its `<title>` line.
3. Replace `public/index.html` with it, update `lastmod` in `public/sitemap.xml`, push to `main`.

## License

All rights reserved.
