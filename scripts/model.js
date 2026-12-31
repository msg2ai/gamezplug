#!/usr/bin/env node
// Turns a 3D model into text for kit.d3.model: OBJ (with its .mtl), glTF (.gltf, .glb) and MagicaVoxel (.vox).
//
//   npm run model -- <file> [--game my-game] [--name ship] [--faces 400] [--size 2] [--floor] [--digits 3]
//
//   var SHIP = kit.d3.model(kit.part(ctx.data, "ship"), { or: kit.d3.box(0, 0, 0, 1, 1, 1, "#8899aa") });   // once, outside draw
//
//   --game    puts the model in games/<id>/data.txt as the part [name]; left out, the text is printed
//   --name    the part's name (the file's own name)
//   --faces   the most faces it may have (600): a model with more is made simpler
//   --size    its longest side, in the game's units (left out, the size in the file)
//   --floor   its lowest point at height 0 (left out, its middle is at 0, 0, 0)
//   --digits  how many decimals the points keep (3)
//
// Colours come from the materials (or from colours painted on the points); pictures wrapped on a model are left out,
// because kit.d3 has none. Each material becomes a group ("g name"), so a game can paint it anew. No dependencies.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import "../framework/kit.js";

const kit = globalThis.GamesKit;
const GREY = "#c8ccd8";
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hex = (rgb) => "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
// Materials hold a colour as light; what was picked on the screen is its sRGB value.
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const mean = (list) => [0, 1, 2].map((k) => list.reduce((n, c) => n + c[k], 0) / list.length);
const label = (name) => String(name || "").trim().replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 32) || "main";

// Every reader gives { points: [[x, y, z]], faces: [{ idx, colour, group }], notes: [] } with the kit's axes: x to the
// right, y up, z away, and faces that go clockwise seen from outside.

/** A Wavefront .obj file's text, with the text of its .mtl. */
export function readObj(text, mtl = "") {
  const tints = new Map();
  let name = null;
  for (const line of mtl.split(/\r?\n/)) {
    const w = line.trim().split(/\s+/);
    if (w[0] === "newmtl") name = w.slice(1).join(" ");
    else if (w[0] === "Kd" && name !== null) tints.set(name, hex(w.slice(1, 4).map((v) => srgb(Number(v) || 0))));
  }
  const points = [], painted = [], faces = [];
  let group = "main", colour = GREY;
  for (const line of text.replace(/\\\r?\n/g, " ").split(/\r?\n/)) {
    const w = line.trim().split(/\s+/);
    if (w[0] === "v") {
      points.push([Number(w[1]) || 0, Number(w[2]) || 0, -(Number(w[3]) || 0)]);
      painted.push(w.length >= 7 ? w.slice(4, 7).map(Number) : null);
    } else if (w[0] === "usemtl") {
      const m = w.slice(1).join(" ");
      group = label(m);
      colour = tints.get(m) ?? GREY;
    } else if (w[0] === "f") {
      const idx = w.slice(1).map((c) => {
        const n = parseInt(c, 10);
        return n < 0 ? points.length + n : n - 1;
      });
      if (idx.length < 3 || idx.some((i) => !points[i])) continue;
      const own = idx.map((i) => painted[i]);
      faces.push({ idx: idx.reverse(), colour: own.every(Boolean) ? hex(mean(own)) : colour, group });
    }
  }
  return { points, faces, notes: [] };
}

/** A glTF file: its bytes, whether it is a .glb, and load(uri), which gives the bytes of a file beside it. */
export function readGltf(bytes, load = () => null) {
  let json, body = null;
  if (bytes.length > 12 && bytes.readUInt32LE(0) === 0x46546c67) {
    for (let at = 12; at + 8 <= bytes.length; ) {
      const size = bytes.readUInt32LE(at), kind = bytes.readUInt32LE(at + 4), chunk = bytes.subarray(at + 8, at + 8 + size);
      if (kind === 0x4e4f534a) json = JSON.parse(chunk.toString("utf8"));
      else if (kind === 0x004e4942 && !body) body = chunk;
      at += 8 + size;
    }
  } else json = JSON.parse(bytes.toString("utf8"));
  if (!json || !json.asset) throw new Error("This is not a glTF file.");
  const packed = (json.extensionsRequired ?? []).filter((x) => /draco|meshopt|quantization/i.test(x));
  if (packed.length) throw new Error(`This glTF is packed with ${packed.join(", ")}: export it without compression.`);
  const buffers = (json.buffers ?? []).map((b) => {
    if (!b.uri) return body;
    const inside = /^data:[^,]*;base64,/.exec(b.uri);
    return inside ? Buffer.from(b.uri.slice(inside[0].length), "base64") : load(decodeURIComponent(b.uri));
  });
  const KINDS = { 5120: ["readInt8", 1, 127], 5121: ["readUInt8", 1, 255], 5122: ["readInt16LE", 2, 32767], 5123: ["readUInt16LE", 2, 65535], 5125: ["readUInt32LE", 4, 1], 5126: ["readFloatLE", 4, 1] };
  const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function values(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    if (!view || a.sparse) throw new Error("This glTF keeps its numbers in a way this script does not read (sparse).");
    const buffer = buffers[view.buffer];
    if (!buffer) throw new Error("The .bin file of this glTF is not beside it.");
    const [read, size, top] = KINDS[a.componentType], n = WIDE[a.type], stride = view.byteStride || n * size, from = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => buffer[read](from + i * stride + k * size) / (a.normalized ? top : 1)));
  }
  const points = [], faces = [], notes = [];
  if ((json.textures ?? []).length) notes.push("its pictures are left out: only the materials' colours are kept");
  // Matrices are lists of 16 numbers, column after column, as in the file.
  const times = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((n, k) => n + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0));
  function matrixOf(node) {
    if (node.matrix) return node.matrix;
    const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1], s = node.scale ?? [1, 1, 1], t = node.translation ?? [0, 0, 0];
    return [
      (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
      2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
      t[0], t[1], t[2], 1,
    ];
  }
  function visit(index, above, depth) {
    const node = json.nodes[index], m = times(above, matrixOf(node));
    // A node turned inside out (a mirrored half) has its faces the other way round.
    const flipped = dot(cross(m.slice(0, 3), m.slice(4, 7)), m.slice(8, 11)) < 0;
    for (const prim of node.mesh === undefined ? [] : json.meshes[node.mesh].primitives) {
      if ((prim.mode ?? 4) !== 4) {
        if (!notes.includes("its lines, points and strips are left out")) notes.push("its lines, points and strips are left out");
        continue;
      }
      const first = points.length, at = values(prim.attributes.POSITION);
      for (const p of at) points.push([0, 1, 2].map((r) => (m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]) * (r === 2 ? -1 : 1)));
      const material = json.materials?.[prim.material], base = hex((material?.pbrMetallicRoughness?.baseColorFactor ?? [0.58, 0.6, 0.69]).slice(0, 3).map(srgb));
      const painted = prim.attributes.COLOR_0 === undefined ? null : values(prim.attributes.COLOR_0);
      const idx = prim.indices === undefined ? at.map((_, i) => i) : values(prim.indices).map((v) => v[0]);
      for (let i = 0; i + 2 < idx.length; i += 3) {
        const t = flipped ? [idx[i], idx[i + 1], idx[i + 2]] : [idx[i], idx[i + 2], idx[i + 1]];
        faces.push({ idx: t.map((k) => k + first), colour: painted ? hex(mean(t.map((k) => painted[k])).map(srgb)) : base, group: label(material?.name) });
      }
    }
    if (depth < 64) for (const child of node.children ?? []) visit(child, m, depth + 1);
  }
  const scene = json.scenes?.[json.scene ?? 0];
  for (const n of scene?.nodes ?? (json.nodes ?? []).map((_, i) => i)) visit(n, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 0);
  return { points, faces, notes };
}

/** MagicaVoxel's own colours, for a file that brings none: 6 x 6 x 6 steps, then ten each of red, green, blue and grey. */
function voxPalette() {
  const steps = [255, 204, 153, 102, 51, 0], ramp = [238, 221, 187, 170, 136, 119, 85, 68, 34, 17], out = [];
  for (const r of steps) for (const g of steps) for (const b of steps) if (r || g || b) out.push([r, g, b]);
  for (const on of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]]) for (const v of ramp) out.push(on.map((k) => k * v));
  return out;
}
/** A MagicaVoxel .vox file's bytes. Its blocks go through kit.voxel, which leaves out the faces between them. */
export function readVox(bytes) {
  if (bytes.toString("latin1", 0, 4) !== "VOX ") throw new Error("This is not a MagicaVoxel file.");
  let palette = voxPalette(), size = null;
  const models = [], notes = [];
  for (let at = 20; at + 12 <= bytes.length; ) {
    const id = bytes.toString("latin1", at, at + 4), n = bytes.readUInt32LE(at + 4), from = at + 12;
    if (id === "SIZE") size = [0, 4, 8].map((k) => bytes.readUInt32LE(from + k));
    else if (id === "XYZI") models.push({ size, cells: Array.from({ length: bytes.readUInt32LE(from) }, (_, i) => [...bytes.subarray(from + 4 + i * 4, from + 8 + i * 4)]) });
    else if (id === "RGBA") palette = Array.from({ length: 255 }, (_, i) => [...bytes.subarray(from + i * 4, from + i * 4 + 3)]);
    at = from + n;
  }
  if (!models.length) throw new Error("This MagicaVoxel file holds no model.");
  if (models.length > 1) notes.push(`it holds ${models.length} models, and only the first is read: save the others on their own`);
  // Its z goes up and its y goes away. A character for each colour, well clear of the space.
  const [w, d, h] = models[0].size, colours = {};
  const layers = Array.from({ length: h }, () => Array.from({ length: d }, () => Array(w).fill(" ")));
  for (const [x, y, z, c] of models[0].cells) {
    const ch = String.fromCharCode(0x100 + c);
    layers[z][d - 1 - y][x] = ch;
    colours[ch] = hex(palette[c - 1].map((v) => v / 255));
  }
  const world = kit.voxel(layers.map((rows) => rows.map((row) => row.join(""))), colours, { merge: 8 });
  const points = [], faces = [];
  for (const m of world.group) {
    const first = points.length;
    points.push(...m.p);
    m.f.forEach((f, i) => faces.push({ idx: f.map((k) => k + first), colour: m.fc[i], group: "main" }));
  }
  return { points, faces, notes };
}

/** The same model with points in one place made one, and the faces that then have no area left out. */
function weld(model) {
  const lo = [0, 1, 2].map((k) => model.points.reduce((n, p) => Math.min(n, p[k]), Infinity)), hi = [0, 1, 2].map((k) => model.points.reduce((n, p) => Math.max(n, p[k]), -Infinity));
  const grain = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1e-5 || 1e-9;
  const known = new Map(), points = [];
  const to = model.points.map((p) => {
    const key = p.map((v) => Math.round(v / grain)).join();
    if (!known.has(key)) known.set(key, points.push(p) - 1);
    return known.get(key);
  });
  const faces = [];
  for (const f of model.faces) {
    const idx = f.idx.map((i) => to[i]).filter((i, k, all) => i !== all[(k + 1) % all.length]);
    if (idx.length >= 3 && new Set(idx).size === idx.length) faces.push({ ...f, idx });
  }
  return { ...model, points, faces };
}
const triangles = (faces) => faces.flatMap((f) => f.idx.slice(2).map((_, k) => ({ ...f, idx: [f.idx[0], f.idx[k + 1], f.idx[k + 2]] })));
function normal(points, idx) {
  const n = cross(sub(points[idx[1]], points[idx[0]]), sub(points[idx[2]], points[idx[0]])), l = Math.hypot(...n);
  return l > 0 ? n.map((v) => v / l) : null;
}
/** Two triangles side by side in one plane and one colour become one face with four corners. */
function pairs(points, tris) {
  const edges = new Map(), used = new Set(), out = [];
  tris.forEach((t, i) => t.idx.forEach((a, k) => edges.set(a + "/" + t.idx[(k + 1) % 3], i)));
  tris.forEach((t, i) => {
    if (used.has(i)) return;
    used.add(i);
    const n = normal(points, t.idx);
    let best = null;
    for (let k = 0; n && k < 3; k++) {
      const a = t.idx[k], b = t.idx[(k + 1) % 3], c = t.idx[(k + 2) % 3], j = edges.get(b + "/" + a), o = tris[j];
      if (!o || used.has(j) || o.colour !== t.colour || o.group !== t.group) continue;
      const m = normal(points, o.idx), d = o.idx.find((p) => p !== a && p !== b);
      if (!m || dot(n, m) < 0.9998) continue;
      const quad = [a, d, b, c];
      // Only a quad with no dent, and of those the one whose corners are nearest to square.
      let worst = 0, dented = false;
      quad.forEach((p, q) => {
        const e = sub(points[quad[(q + 1) % 4]], points[p]), f = sub(points[quad[(q + 2) % 4]], points[quad[(q + 1) % 4]]), l = Math.hypot(...e) * Math.hypot(...f);
        if (dot(cross(e, f), n) <= l * 1e-3) dented = true;
        worst = Math.max(worst, Math.abs(dot(e, f)) / l);
      });
      if (!dented && (!best || worst < best.worst)) best = { quad, j, worst };
    }
    if (best) used.add(best.j);
    out.push(best ? { ...t, idx: best.quad } : t);
  });
  return out;
}

/** A small heap: the cheapest first. */
function heap() {
  const h = [];
  return {
    push(x) {
      let i = h.push(x) - 1;
      for (let up; i && h[(up = (i - 1) >> 1)].cost > x.cost; i = up) [h[i], h[up]] = [h[up], h[i]];
    },
    pop() {
      const first = h[0], last = h.pop();
      if (h.length) {
        h[0] = last;
        for (let i = 0; ; ) {
          let k = 2 * i + 1;
          if (k + 1 < h.length && h[k + 1].cost < h[k].cost) k++;
          if (k >= h.length || h[k].cost >= h[i].cost) break;
          [h[i], h[k]] = [h[k], h[i]];
          i = k;
        }
      }
      return first;
    },
  };
}
/**
 * Fewer triangles that look much the same: edges are pulled together, the one that changes the shape least first
 * (Garland and Heckbert's quadrics). Open edges and the lines between two colours are held in place more firmly.
 */
function fewer(points, faces, most) {
  const P = points.map((p) => p.slice()), T = faces.map((f) => ({ ...f, idx: f.idx.slice() }));
  const Q = P.map(() => new Float64Array(10)), of = P.map(() => new Set()), turn = P.map(() => 0);
  const add = (q, n, d, w) => [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d].forEach((v, i) => (q[i] += v * w));
  const error = (q, r, [x, y, z]) => {
    const s = (i) => q[i] + r[i];
    return s(0) * x * x + 2 * s(1) * x * y + 2 * s(2) * x * z + 2 * s(3) * x + s(4) * y * y + 2 * s(5) * y * z + 2 * s(6) * y + s(7) * z * z + 2 * s(8) * z + s(9);
  };
  /** The place that changes the shape least, or null where many are as good (a plane, a straight edge) or it is far off. */
  const best = (q, r, a, b) => {
    const s = (i) => q[i] + r[i], X = [s(0), s(1), s(2)], Y = [s(1), s(4), s(5)], Z = [s(2), s(5), s(7)], D = [-s(3), -s(6), -s(8)];
    const det = dot(X, cross(Y, Z)), trace = X[0] + Y[1] + Z[2];
    if (Math.abs(det) < 1e-4 * trace * trace * trace) return null;
    const p = [dot(D, cross(Y, Z)) / det, dot(X, cross(D, Z)) / det, dot(X, cross(Y, D)) / det], middle = a.map((v, k) => (v + b[k]) / 2);
    return Math.hypot(...sub(p, middle)) <= Math.hypot(...sub(a, b)) ? p : null;
  };
  const edges = new Map();
  T.forEach((t, i) => {
    const c = cross(sub(P[t.idx[1]], P[t.idx[0]]), sub(P[t.idx[2]], P[t.idx[0]])), area = Math.hypot(...c) / 2, n = area > 0 ? c.map((v) => v / area / 2) : [0, 0, 0];
    t.idx.forEach((a, k) => {
      of[a].add(i);
      add(Q[a], n, -dot(n, P[a]), area);
      const b = t.idx[(k + 1) % 3], key = a < b ? a + "/" + b : b + "/" + a;
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push({ n, colour: t.colour });
    });
  });
  const q = heap();
  const offer = (a, b) => {
    const middle = P[a].map((v, k) => (v + P[b][k]) / 2);
    const [cost, at] = [P[a], P[b], middle, best(Q[a], Q[b], P[a], P[b])].filter(Boolean).map((p) => [error(Q[a], Q[b], p), p]).sort((x, y) => x[0] - y[0])[0];
    // Of edges that cost nothing, the short ones first.
    q.push({ cost: Math.max(0, cost) + Math.hypot(...sub(P[a], P[b])) * 1e-9, a, b, at: at.slice(), ta: turn[a], tb: turn[b] });
  };
  for (const [key, sides] of edges) {
    const [a, b] = key.split("/").map(Number);
    if (sides.length === 2 && sides[0].colour === sides[1].colour) continue;
    const e = sub(P[b], P[a]), n = cross(e, sides[0].n), l = Math.hypot(...n);
    if (l > 0) for (const p of [a, b]) add(Q[p], n.map((v) => v / l), -dot(n, P[p]) / l, dot(e, e) * 4);
  }
  for (const key of edges.keys()) offer(...key.split("/").map(Number));
  let left = T.length;
  while (left > most) {
    const c = q.pop();
    if (!c) break;
    if (turn[c.a] !== c.ta || turn[c.b] !== c.tb) continue;
    const { a, b, at } = c, gone = [...of[a]].filter((i) => of[b].has(i));
    // No face that stays may turn over.
    const turns = [a, b].some((p) => [...of[p]].some((i) => {
      if (gone.includes(i)) return false;
      const was = normal(P, T[i].idx), moved = T[i].idx.map((k) => (k === a || k === b ? at : P[k])), now = normal(moved, [0, 1, 2]);
      return !now || (was && dot(was, now) < 0.2);
    }));
    if (turns) continue;
    for (const i of gone) {
      for (const k of T[i].idx) of[k].delete(i);
      T[i] = null;
      left--;
    }
    P[a] = at;
    turn[a]++;
    turn[b]++;
    for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i];
    const near = new Set();
    for (const i of of[b]) {
      T[i].idx = T[i].idx.map((k) => (k === b ? a : k));
      of[a].add(i);
    }
    of[b].clear();
    for (const i of of[a]) for (const k of T[i].idx) if (k !== a) near.add(k);
    for (const k of near) offer(a, k);
  }
  return { points: P, faces: T.filter(Boolean) };
}

/** A model with at most `most` faces: as it is when it fits, else with its triangles paired, else made simpler. */
export function reduce(model, most) {
  const whole = weld(model);
  if (whole.faces.length <= most) return whole;
  const tris = triangles(whole.faces);
  let faces = pairs(whole.points, tris);
  if (faces.length <= most) return { ...whole, faces };
  // Triangles that pair up afterwards leave room for more of them: the most that still fits.
  let best = null;
  for (let share = 1.9; share > 0.95 && !best; share -= 0.15) {
    const less = fewer(whole.points, tris, Math.round(most * share));
    faces = pairs(less.points, less.faces);
    if (faces.length <= most) best = { ...whole, points: less.points, faces };
  }
  if (!best) throw new Error(`This model cannot be brought down to ${most} faces: ${faces.length} is as far as it goes. Allow more, or make it simpler in the program it comes from.`);
  return best;
}

/** The text of a model for kit.d3.model. Options: size (its longest side), floor, digits. */
export function write(model, { size, floor = false, digits = 3 } = {}) {
  const used = new Map(), points = [];
  const order = model.faces.map((f) => ({ ...f, idx: f.idx.map((i) => {
    if (!used.has(i)) used.set(i, points.push(model.points[i]));
    return used.get(i);
  }) })).sort((a, b) => (a.group < b.group ? -1 : a.group > b.group ? 1 : a.colour < b.colour ? -1 : a.colour > b.colour ? 1 : 0));
  const lo = [0, 1, 2].map((k) => points.reduce((n, p) => Math.min(n, p[k]), Infinity)), hi = [0, 1, 2].map((k) => points.reduce((n, p) => Math.max(n, p[k]), -Infinity));
  const s = size ? size / (Math.max(...hi.map((v, k) => v - lo[k])) || 1) : 1;
  const from = lo.map((v, k) => (floor && k === 1 ? v : (v + hi[k]) / 2));
  const out = ["model", ...points.map((p) => "v " + p.map((v, k) => String(Number(((v - from[k]) * s).toFixed(digits)) || 0)).join(" "))];
  let group = null, colour = null;
  for (const f of order) {
    if (f.group !== group) out.push("g " + (group = f.group));
    if (f.colour !== colour) out.push("c " + (colour = f.colour));
    out.push("f " + f.idx.join(" "));
  }
  return out.join("\n") + "\n";
}

/** data.txt with the part [name] put in, or put in place of the one it had. */
export function putPart(data, name, text) {
  const kept = [];
  let skip = false;
  for (const line of data.split(/\r?\n/)) {
    const head = /^\[([A-Za-z0-9_-]{1,32})\]\s*$/.exec(line);
    if (head) skip = head[1] === name;
    if (!skip) kept.push(line);
  }
  while (kept.length && kept[kept.length - 1].trim() === "") kept.pop();
  return [...kept, `[${name}]`, text.trimEnd()].join("\n") + "\n";
}

function main(args) {
  const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const file = args.find((a, i) => !a.startsWith("--") && !(i && /^--(game|name|faces|size|digits)$/.test(args[i - 1])));
  if (!file) throw new Error("Name a model: npm run model -- <file.obj | .gltf | .glb | .vox> [--game my-game] [--name ship] [--faces 400] [--size 2] [--floor]");
  if (!existsSync(file)) throw new Error(`There is no file ${file}.`);
  const kind = extname(file).toLowerCase(), beside = (name) => (existsSync(join(dirname(file), name)) ? readFileSync(join(dirname(file), name)) : null);
  const number = (name, dflt, lo, hi) => {
    const v = opt(name) === undefined ? dflt : Number(opt(name));
    if (v !== undefined && !(v >= lo && v <= hi)) throw new Error(`${name} is a number from ${lo} to ${hi}.`);
    return v;
  };
  const most = Math.round(number("--faces", 600, 4, kit.d3.maxFaces)), size = number("--size", undefined, 0.001, 10000), digits = Math.round(number("--digits", 3, 0, 6));
  const name = opt("--name") ?? label(basename(file, extname(file)).toLowerCase());
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(name)) throw new Error("--name is up to 32 letters, digits, - and _.");
  let model;
  if (kind === ".obj") {
    const text = readFileSync(file, "utf8"), lib = /^mtllib\s+(.+?)\s*$/m.exec(text)?.[1];
    const mtl = (lib && beside(lib)) ?? beside(basename(file, extname(file)) + ".mtl");
    model = readObj(text, mtl ? mtl.toString("utf8") : "");
    if (lib && !mtl) model.notes.push(`its colours are not here: ${lib} is not beside it`);
  } else if (kind === ".gltf" || kind === ".glb") model = readGltf(readFileSync(file), beside);
  else if (kind === ".vox") model = readVox(readFileSync(file));
  else throw new Error("This reads .obj, .gltf, .glb and .vox files.");
  if (!model.faces.length) throw new Error("This model has no faces.");
  const small = reduce(model, most), text = write(small, { size, floor: args.includes("--floor"), digits });
  // The report goes to stderr, so the text alone can be sent to a file.
  console.error(`[${name}]  ${model.faces.length} faces in the file, ${small.faces.length} here, ${text.length} characters`);
  for (const note of model.notes) console.error("  Note: " + note + ".");
  const game = opt("--game");
  if (game === undefined) return void process.stdout.write(text);
  const dir = resolve(import.meta.dirname, "..", "games", game);
  if (!/^[a-z][a-z0-9-]{1,39}$/.test(game) || !existsSync(dir)) throw new Error(`There is no games/${game}/.`);
  const path = join(dir, "data.txt"), data = putPart(existsSync(path) ? readFileSync(path, "utf8") : "", name, text);
  if (data.startsWith("gamezplug-page")) throw new Error("This game's data.txt is a packed page: it takes no models.");
  if (data.length > 256000) throw new Error(`games/${game}/data.txt would be ${data.length} characters; at most 256000. Allow the model fewer faces.`);
  writeFileSync(path, data);
  console.error(`  Now in games/${game}/data.txt. Read it with kit.d3.model(kit.part(ctx.data, "${name}")), then: npm run check -- games/${game}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
