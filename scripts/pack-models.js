#!/usr/bin/env node
// Packs a game's 3D models: every artwork/<id>/<name>.obj (saved from Blender or any 3D program, with its
// <name>.mtl when there is one) becomes a part of games/<id>/data.txt, which the game reads with kit.three.obj.
//
//   npm run models -- <id> [--digits 4]
//
//   var LANDER = T.obj(kit.part(ctx.data, "lander"), { mtl: kit.part(ctx.data, "lander-mtl") });   // once, outside draw
//
// In Blender: File > Export > Wavefront (.obj), with the export's own settings (forward -Z, up Y). Tick "Colors" to
// keep colours painted on the points, "Triangulated Mesh" if a face has holes or dents. Only what a game can use is
// kept: the points, their normals, picture places and colours, the faces, and each material's colour. Numbers are
// rounded (four decimals unless you say otherwise), which makes the text about half the size. Parts of data.txt that
// are not models are left as they are.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import "../framework/kit.js";

const T = globalThis.GamesKit.three;
const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(name) ? args[args.indexOf(name) + 1] : dflt);
const id = args.find((a) => /^[a-z][a-z0-9-]{1,39}$/.test(a));
if (!id) {
  console.error("Name the game: npm run models -- <id>");
  process.exit(1);
}
const from = join(root, "artwork", id);
const game = join(root, "games", id);
if (!existsSync(from) || !existsSync(game)) {
  console.error(`This needs both artwork/${id}/ (with .obj files) and games/${id}/.`);
  process.exit(1);
}
const digits = Math.min(6, Math.max(1, Math.round(Number(opt("--digits", 4))) || 4));
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? String(Number(n.toFixed(digits))) : "0";
};
// The lines a game can use, with their numbers rounded.
const slim = (text, keep) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter((w) => keep.includes(w[0]))
    .map((w) => (w[0] === "f" || w[0] === "o" || w[0] === "usemtl" || w[0] === "newmtl" ? w.join(" ") : [w[0], ...w.slice(1).map(num)].join(" ")))
    .join("\n");

const files = readdirSync(from).filter((n) => /^[a-z][a-z0-9-]{0,23}\.obj$/.test(n)).sort();
if (!files.length) {
  console.error(`artwork/${id}/ has no .obj files (names: small letters, digits and dashes).`);
  process.exit(1);
}
const made = new Map();
let failed = false;
for (const file of files) {
  const name = file.replace(/\.obj$/, "");
  const obj = slim(readFileSync(join(from, file), "utf8"), ["v", "vt", "vn", "f", "o", "usemtl"]);
  const mtlFile = join(from, name + ".mtl");
  const mtl = existsSync(mtlFile) ? slim(readFileSync(mtlFile, "utf8"), ["newmtl", "Kd"]) : "";
  const g = T.obj(obj, { mtl });
  const wrong = T.problem(T.view(0, 0, 16, 16, T.camera(), [T.mesh(g, "#ffffff")]), []);
  const faces = obj.split("\n").filter((l) => l.startsWith("f ")).length;
  console.log(`${file}  ${g.p.length / 3} points, ${g.i.length / 3} triangles, ${Math.round((obj.length + mtl.length) / 1024)} KB${mtl ? ", colours from " + name + ".mtl" : g.c ? ", colours painted on its points" : ""}`);
  if (!g.i.length) {
    console.error(`  ${file} has no faces a game can draw.`);
    failed = true;
  } else if (wrong) {
    console.error(`  ${wrong}`);
    failed = true;
  } else if (g.i.length / 3 >= T.max.triangles || g.p.length / 3 >= T.max.points) {
    console.error(`  ${file} is too big (${faces} faces): a frame holds at most ${T.max.triangles} triangles. Make it simpler in Blender (the Decimate modifier).`);
    failed = true;
  }
  made.set(name, obj);
  if (mtl) made.set(name + "-mtl", mtl);
}
if (failed) process.exit(1);

// data.txt, with every part that is not one of these models kept as it was.
const path = join(game, "data.txt");
const old = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : [];
const kept = [];
let skip = false;
for (const line of old) {
  const head = /^\[([^\]]+)\]\s*$/.exec(line);
  if (head) skip = made.has(head[1]);
  if (!skip) kept.push(line);
}
while (kept.length && kept[kept.length - 1].trim() === "") kept.pop();
const out = [...kept];
for (const [name, text] of made) out.push(`[${name}]`, text);
const text = out.join("\n") + "\n";
writeFileSync(path, text);
console.log(`\ngames/${id}/data.txt  ${text.length} characters${text.length > 256000 ? "  (too many: at most 256,000)" : ""}`);
console.log(`Now run: node scripts/check.js games/${id}`);
if (text.length > 256000) process.exit(1);
