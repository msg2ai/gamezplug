#!/usr/bin/env node
// Pre-renders a game's pictures: every artwork/<id>/<name>.svg becomes games/<id>/images/<name>.webp.
//
//   npm run art -- <id> [--quality 82] [--scale 2]
//
// The sources in artwork/ may use everything SVG has (gradients, blurs, lighting, noise): they are drawn once here,
// in a headless browser with no network, and only the finished picture ships. The pictures are then checked like any
// other file of the game (npm run check): few, small, and really PNG or WebP.
//
// This needs Playwright with Chromium on your machine (`npm i -D playwright`, or a global one). It is not a
// dependency of this repository: nothing else here needs installing.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(name) ? args[args.indexOf(name) + 1] : dflt);
const id = args.find((a) => /^[a-z][a-z0-9-]{1,39}$/.test(a));
if (!id) {
  console.error("Name the game: npm run art -- <id>");
  process.exit(1);
}
const from = join(root, "artwork", id);
if (!existsSync(from)) {
  console.error(`There is no artwork/${id}/ folder with .svg sources.`);
  process.exit(1);
}
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error("Playwright is not installed. Install it for yourself (npm i -D playwright && npx playwright install chromium) and run this again.");
  process.exit(1);
}
const quality = Math.min(100, Math.max(1, Number(opt("--quality", 82)) || 82)) / 100;
const scale = Math.min(4, Math.max(1, Number(opt("--scale", 2)) || 2));
const out = join(root, "games", id, "images");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await (await browser.newContext({ offline: true })).newPage();
for (const file of readdirSync(from).filter((n) => /^[a-z][a-z0-9-]{0,23}\.svg$/.test(n)).sort()) {
  const svg = readFileSync(join(from, file), "utf8");
  // The picture is drawn at the SVG's own width and height, times the scale, and written as WebP.
  const data = await page.evaluate(
    async ({ svg, scale, quality }) => {
      const img = new Image();
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
      await img.decode();
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return { url: c.toDataURL("image/webp", quality), w: c.width, h: c.height };
    },
    { svg, scale, quality },
  );
  const bytes = Buffer.from(data.url.split(",")[1], "base64");
  const name = file.replace(/\.svg$/, ".webp");
  writeFileSync(join(out, name), bytes);
  console.log(`games/${id}/images/${name}  ${data.w} x ${data.h}, ${Math.round(bytes.length / 1024)} KB`);
}
await browser.close();
console.log(`\nNow run: node scripts/check.js games/${id}`);
