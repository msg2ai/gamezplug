// The things that stand in the streets of Charlotte. Every model faces +z.
import * as THREE from "three";
import { Geo, FX } from "./kit.js";
import { R } from "./atlas.js";
import { BRAND } from "./brand.js";
import { KIND, INK, GOLD } from "./route.js";
const { TINT, GLASS, CURTAIN, LAMP, GLOW, BRICK, DOOR, PUNCH, BLOOM } = FX, W = "#f8f3e8", IRON = "#1b1e24", LEAF = "#4f9a45", WOOD = "#8a5a34", PANE = "#8fb4c8";
const PI = Math.PI, two = (f) => { for (const s of [1, -1]) f(s); };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
/** The crown of the Queen City, flat. */
function crownShape(g, x, y, z, s, hex, fx = 0) { const p = (a, b) => [x + a * s, y + b * s, z]; g.face([p(-1, 0), p(1, 0), p(1, 0.35), p(-1, 0.35)], hex, fx, true); for (const [a, b, c, h] of [[-1, -1.15, -0.35, 1.1], [-0.6, 0, 0.6, 1.45], [0.35, 1.15, 1, 1.1]]) g.face([p(a, 0.3), p(c, 0.3), p(b, h)], hex, fx, true); }
/** A pair of leaves, on both sides of a flat sign. */
const leaves = (g, y, s, hex, fx, z = 0, d = 0.07) => two((q) => two((f) => g.face([[0, y, z + f * d], [q * 0.5 * s, y + 0.12 * s, z + f * d], [q * 0.85 * s, y + 0.75 * s, z + f * d], [q * 0.18 * s, y + 0.52 * s, z + f * d]], hex, fx, true)));

/* buildings: the front stands on z = 0 */
function sash(g, x, y, z, w, h, arch = false) { // a white sash window with a sill
  g.box(x, y, z, w, h, 0.06, "#8fb4c8", GLASS, { faces: "f" });
  g.box(x - w / 2, y, z + 0.03, 0.12, h, 0.12, W, 0, { faces: "flr" }); g.box(x + w / 2, y, z + 0.03, 0.12, h, 0.12, W, 0, { faces: "flr" });
  g.box(x, y + h / 2 - 0.04, z + 0.02, w, 0.08, 0.1, W, 0, { faces: "ftu" }); g.box(x, y, z + 0.02, 0.06, h, 0.08, W, 0, { faces: "flr" });
  g.box(x, y + h, z + 0.05, w + 0.4, arch ? 0.34 : 0.2, 0.22, W, 0, { faces: "flrtu" }); g.box(x, y - 0.12, z + 0.08, w + 0.3, 0.12, 0.26, W, 0, { faces: "flrtu" });
}
/** A brick shop with homes above. */
export function shopflat(v = 0) {
  const g = new Geo(), w = 8; g.box(0, 0, -5, w, 13, 10, "#fff", BRICK); g.box(0, 0, 0.05, w, 3.7, 0.12, "#2a2430", 0, { faces: "ft" }); g.box(0, 3.55, 0.2, w, 0.25, 0.6, W); g.box(0, 12.7, 0.12, w, 0.5, 0.6, W);
  for (const [r, x] of [["shop" + v, -2], ["shop" + (v + 1), 2]]) {
    g.sign(R[r], x, 2.85, 0.16, 3.7, 0.65); g.box(x + 0.35, 0.55, 0.12, 2.6, 2.2, 0.04, "#cfe6ea", GLASS, { faces: "f" }); g.box(x - 1.35, 0.1, 0.12, 0.8, 2.6, 0.04, "#223", DOOR, { faces: "f" });
    const c = [["#d8452e", "#fff"], ["#f2b632", "#fff"], ["#2f86c9", "#fff"], ["#2e7d5b", "#fff"]][(v + (x > 0 ? 1 : 0)) % 4]; for (let i = 0; i < 6; i++) { const o = g.p.length; g.box(x - 1.55 + i * 0.62, 2.28, 0.85, 0.62, 0.07, 1.5, c[i % 2]); for (let j = o; j < g.p.length; j += 3) if (g.p[j + 2] < 0.5) g.p[j + 1] += 0.55; }
  }
  for (const x of [-2.8, -0.95, 0.95, 2.8]) for (const y of [4.5, 7.3, 10.1]) sash(g, x, y, 0.03, 1.0, 1.8, y < 5);
  g.box(-3.4, 13, -4, 0.8, 2.2, 2, "#a8623f", BRICK); g.box(1.5, 13.1, -5, 3.6, 0.2, 5, "#6aa84f"); return g;
}
/** New homes over shops: brick frame, deep balconies, plants. */
export function homes(v = 0) {
  const g = new Geo(), w = 14, F = 8; g.box(0, 0, -7, w, F * 3.2 + 1, 12, "#fff", BRICK); g.box(0, 0, -0.95, w, 3.3, 0.1, "#cfe6ea", GLASS, { faces: "f" }); g.box(0, 3.1, -0.4, w, 0.35, 1.3, "#efe8dc");
  g.sign(R["shop" + (v * 2)], -3, 3.0, 0.3, 4.4, 0.75); for (const x of [-7, -2.4, 2.4, 7]) g.box(x + (x < -6 ? 0.3 : x > 6 ? -0.3 : 0), 0, -0.5, 0.6, F * 3.2 + 1, 1, "#fff", BRICK);
  for (let f = 1; f < F; f++) { const y = f * 3.2; for (let k = 0; k < 3; k++) { const x = (k - 1) * 4.7; g.box(x, y + 0.35, -0.96, 3.2, 2.3, 0.05, "#9cc", GLASS, { faces: "f" }); g.box(x, y + 0.35, -0.9, 0.09, 2.3, 0.08, IRON, 0, { faces: "flr" });
    if ((f + k + v) % 2) { g.box(x, y, 0.25, 3.9, 0.16, 1.6, "#efe8dc"); g.box(x, y + 0.16, 1.0, 3.9, 0.95, 0.05, "#bfe0e6", GLASS, { faces: "fb" }); g.box(x, y + 1.1, 1.0, 3.9, 0.06, 0.09, IRON); g.box(x + 1.3, y + 0.16, 0.5, 0.5, 0.4, 0.5, "#c0633a"); g.ball(x + 1.3, y + 0.85, 0.5, 0.45, LEAF, 0, {}, 6, 5); if ((f * 3 + k) % 4 === 0) g.box(x - 0.9, y + 0.16, 0.4, 0.6, 0.8, 0.6, KIND[(f + k) % 3].color, 0, { faces: "flrt" }); } } }
  g.box(0, F * 3.2 + 1, -7, w + 0.4, 0.4, 12.4, "#efe8dc"); for (let i = 0; i < 5; i++) g.ball(-5 + i * 2.5, F * 3.2 + 2.1, -2.2 - (i % 2) * 2, 1, LEAF, 0, {}, 6, 5); return g;
}
/** An old textile mill: tall windows, a stepped roof line and a mural by the door. */
export function mill(v = 0) {
  const g = new Geo(), w = 18; g.box(0, 0, -6, w, 9.6, 12, "#fff", BRICK);
  for (let i = 0; i < 3; i++) { const x = -6 + i * 6; g.box(x, 9.6, -6, 5.9, 0.4, 12, "#cfc6b6"); g.face([[x - 2.9, 10, 0], [x + 2.9, 10, 0], [x + 2.9, 12.6, 0]], "#b9674a", 0, true); g.face([[x - 2.9, 10, 0], [x + 2.9, 12.6, 0], [x + 2.9, 12.6, -12], [x - 2.9, 10, -12]], "#8d979f", 0, true); g.face([[x + 2.9, 10, 0], [x + 2.9, 10, -12], [x + 2.9, 12.6, -12], [x + 2.9, 12.6, 0]], PANE, GLASS, true); }
  for (const x of [-8.65, -4.6, 8.65]) g.box(x, 0, 0.1, 0.7, 9.6, 0.4, "#fff", BRICK); g.box(-6.8, 0.8, 0.03, 3, 7.4, 0.06, PANE, GLASS, { faces: "f" }); for (let i = 1; i < 6; i++) g.box(-6.8, 0.8 + i * 1.24, 0.08, 3, 0.08, 0.05, IRON); for (const x of [-7.55, -6.05]) g.box(x, 0.8, 0.08, 0.08, 7.4, 0.05, IRON);
  g.sign(R["mural" + v], 2.2, 2.9, 0.08, 12.6, 5.9); g.box(2.2, 0, 0.1, 3.4, 2.6, 0.08, "#20303c", DOOR, { faces: "f" }); g.box(2.2, 2.6, 0.7, 4.4, 0.16, 1.5, IRON); two((s) => g.ball(2.2 + s * 4.5, 9.1, 0.5, 0.16, "#fff6de", LAMP, {}, 6, 5)); return g;
}
/** A mill worker's cottage with its porch. */
export function cottage() {
  const g = new Geo(), w = 8, x = w / 2 + 0.4, y = 4, m = -6.6, h = 2.6; g.box(0, 0, -6, w, 0.6, 9, "#a8623f"); g.box(0, 0.6, -6.6, w, 3.4, 7.8, "#fff", TINT); for (let i = 1; i < 9; i++) g.box(0, 0.6 + i * 0.38, -2.69, w, 0.03, 0.02, "#d8d2c4", 0, { faces: "f" });
  two((s) => { g.face([[-x, y, m + s * 4.4], [x, y, m + s * 4.4], [x, y + h, m], [-x, y + h, m]], "#5b6470", 0, true); g.face([[s * 4, y, m + 4], [s * 4, y, m - 4], [s * 4, y + h * 0.92, m]], "#fff", TINT, true); });
  g.box(0, 3.1, -1.6, w + 0.5, 0.2, 2.9, "#6b7480"); for (const q of [-3.7, -1.3, 1.3, 3.7]) g.box(q, 0.6, -0.4, 0.2, 2.5, 0.2, W); g.box(0, 0.6, -1.5, w, 0.1, 2.6, "#b98a5a"); two((s) => { for (let i = 0; i < 6; i++) g.box(s * 2.5 - 1 + i * 0.4, 0.7, -0.4, 0.06, 0.7, 0.06, W); g.box(s * 2.5, 1.4, -0.4, 2.4, 0.08, 0.12, W); sash(g, s * 2.4, 1.4, -2.68, 1.1, 1.4); });
  g.box(0, 0.7, -2.66, 1, 2.1, 0.06, "#222", DOOR, { faces: "f" }); g.box(0, 0, 0.2, 1.9, 0.3, 1.2, "#cfc6b6"); g.box(2.4, 4.4, -8.5, 0.8, 3.4, 0.8, "#a8623f", BRICK); return g;
}
/** The long sheds of Camp North End. */
export function shed(v = 0) {
  const g = new Geo(), w = 22, n = 8, at = (i) => { const a = PI * i / n; return [-Math.cos(a) * w / 2, 7.2 + Math.sin(a) * 2.7]; }; g.box(0, 0, -8, w, 7.2, 16, "#fff", v ? TINT : BRICK);
  for (let i = 0; i < n; i++) { const [a, b] = at(i), [c, d] = at(i + 1); g.face([[a, b, 0.4], [c, d, 0.4], [c, d, -16], [a, b, -16]], "#aab4ba", 0, true); g.face([[a, 7.2, 0.01], [c, 7.2, 0.01], [c, d, 0.01], [a, b, 0.01]], v ? "#f4efe4" : "#c7835f"); }
  g.sign(R.camp, 0, 7.3, 0.12, 10, 1.45); for (let i = 0; i < 4; i++) { const x = -8.1 + i * 5.4, door = (i + v) % 2; g.box(x, door ? 0 : 1, 0.03, 4.2, door ? 5 : 3.8, 0.06, door ? KIND[(i + v) % 3].color : PANE, door ? 0 : GLASS, { faces: "f" }); if (door) for (let k = 1; k < 7; k++) g.box(x, k * 0.7, 0.07, 4.2, 0.05, 0.04, "#20303c", 0, { faces: "f" }); else for (let k = 1; k < 5; k++) g.box(x - 2.1 + k * 0.84, 1, 0.08, 0.07, 3.8, 0.05, IRON); g.box(x, 5.2, 0.6, 4.6, 0.12, 1.2, "#3a4650"); } return g;
}
export function tower(w, h, crown = 0) {
  const g = new Geo(); g.box(0, 5, -w / 2, w, h - 5, w, "#fff", CURTAIN); g.box(0, 0, -w / 2, w - 1.6, 5, w - 1.6, "#cfe6ea", GLASS); for (const x of [-1, -0.33, 0.33, 1]) g.box(x * (w / 2 - 0.4), 0, -0.4, 0.6, 5, 0.6, "#dfe4e8"); g.box(0, 4.8, -w / 2, w + 0.5, 0.5, w + 0.5, "#e8edf0");
  if (crown === 1) { g.box(0, h, -w / 2, w * 0.98, w * 0.55, w * 0.98, "#fff", CURTAIN, { taper: 0.1 }); g.cyl(0, h + w * 0.5, -w / 2, 0.3, 0.05, 9, "#dfe4e8", 0, 5); }
  else if (crown === 2) { two((s) => g.box(s * w * 0.36, h, -w / 2, w * 0.28, 10, w, "#fff", CURTAIN)); g.box(0, h + 9.4, -w / 2, w + 0.4, 0.8, w + 0.4, "#e8edf0"); }
  else { g.box(0, h, -w / 2, w * 0.8, 2.2, w * 0.8, "#a49c90"); two((s) => g.box(s * w * 0.5, 5, -w / 2, 0.5, h - 2, 1.4, "#e8edf0")); } return g;
}
export const block = () => new Geo().box(0, 0, 0, 20, 26, 20, "#fff", PUNCH).box(4, 26, 2, 7, 3, 7, "#fff", TINT).box(-5, 26, -4, 5, 5, 5, "#fff", TINT);

/* street furniture */
/** An oak or a dogwood. The crown grows as the city comes into bloom (FX.BLOOM). */
export function tree() { const g = new Geo(); g.cyl(0, 0, 0, 0.24, 0.15, 3.4, "#8a7a62", 0, 6); g.bar(0, 2.8, 0, 1, 4.4, 0.4, 0.14, "#8a7a62"); g.bar(0, 2.9, 0, -0.9, 4.5, -0.3, 0.14, "#8a7a62");
  [[0, 5.6, 0, 1.7], [1.1, 4.9, 0.5, 1.2], [-1.1, 5, -0.4, 1.25], [0.2, 4.7, -1.1, 1.1], [-0.3, 4.6, 1.1, 1.1], [0.3, 6.8, 0.2, 1.1]].forEach(([x, y, z, r]) => g.add(new THREE.SphereGeometry(r, 9, 7), "#fff", BLOOM, { x, y, z, sy: 0.88 })); return g; }
export function shrub() { const g = new Geo(); for (const [x, y, z, r] of [[0, 0.5, 0, 0.75], [0.8, 0.4, 0.2, 0.55], [-0.8, 0.42, -0.1, 0.6]]) g.add(new THREE.SphereGeometry(r, 8, 6), "#fff", TINT, { x, y, z, sy: 0.8 }); for (let i = 0; i < 7; i++) g.ball(-1 + i * 0.33, 0.95 - Math.abs(i - 3) * 0.08, 0.4, 0.13, "#ff7fb0", 0, {}, 5, 4); return g; }
/** What grows in a pot: leaves with flowers on them. */
function pot(g, x, y, z, r) { g.ball(x, y, z, r, LEAF, 0, { sy: 0.85 }, 7, 5); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.1 + (i % 3) * 0.33, q = Math.sqrt(1 - h * h) * r; g.ball(x + Math.sin(a) * q, y + h * r * 0.9, z + Math.cos(a) * q, r * 0.27, ["#ff7fb0", "#fff3f6", "#ffc531"][i % 3], 0, {}, 5, 4); } }
export function lamp() { const g = new Geo(); g.cyl(0, 0, 0, 0.2, 0.12, 0.7, IRON, 0, 8); g.cyl(0, 0.7, 0, 0.07, 0.05, 4.4, IRON, 0, 6); g.cyl(0, 5.05, 0, 0.16, 0.3, 0.55, "#fff6de", LAMP, 8); g.cyl(0, 5.6, 0, 0.34, 0.05, 0.24, IRON, 0, 8); g.box(0, 3.75, 0, 1.1, 0.05, 0.05, IRON); two((s) => { g.cyl(s * 0.5, 3.2, 0, 0.12, 0.24, 0.3, "#5a4632", 0, 7); pot(g, s * 0.5, 3.55, 0, 0.27); }); return g; }
export function banner() { const g = new Geo(); g.cyl(0, 0, 0, 0.07, 0.05, 5, "#e9e2d4", 0, 6); g.box(0.52, 2.2, 0, 0.95, 2.6, 0.05, "#fff", TINT); two((s) => g.sign(R.band, 0.52, 2.2, s * 0.03, 0.95, 0.09, s > 0 ? 0 : PI)); two((s) => crownShape(g, 0.52, 3.4, s * 0.04, 0.27, "#fff")); g.box(0.52, 4.8, 0, 1.05, 0.05, 0.05, "#e9e2d4"); return g; }
export function bench() { const g = new Geo(); for (const x of [-1, 1]) { g.box(x, 0, 0, 0.1, 0.5, 0.6, IRON); g.box(x, 0.5, -0.27, 0.1, 0.55, 0.08, IRON); } for (let i = 0; i < 3; i++) g.box(0, 0.5, -0.18 + i * 0.2, 2.4, 0.06, 0.16, WOOD); for (let i = 0; i < 2; i++) g.box(0, 0.68 + i * 0.22, -0.3, 2.4, 0.15, 0.05, WOOD); two((s) => { g.cyl(s * 1.75, 0, 0, 0.3, 0.42, 0.6, "#b5643c", 0, 9); pot(g, s * 1.75, 0.85, 0, 0.45); }); return g; }
export function bike() { const g = new Geo(), ring = new THREE.TorusGeometry(0.33, 0.035, 5, 12); for (const z of [-0.5, 0.5]) g.add(ring, IRON, 0, { y: 0.35, z, ry: Math.PI / 2 }); g.bar(0, 0.35, 0.5, 0, 0.85, 0.25, 0.05, "#fff", TINT); g.bar(0, 0.35, 0.05, 0, 0.8, 0.28, 0.05, "#fff", TINT); g.bar(0, 0.35, -0.5, 0, 0.85, -0.2, 0.05, "#fff", TINT); g.bar(0, 0.35, 0.05, 0, 0.85, -0.2, 0.05, "#fff", TINT); g.box(0, 0.86, -0.22, 0.14, 0.06, 0.26, IRON); g.box(0, 0.95, 0.3, 0.5, 0.05, 0.05, IRON); return g; }
/** A food truck with its hatch open to +z. */
export function truck() { const g = new Geo(); g.box(-0.4, 0.45, 0, 4.4, 2.2, 1.9, "#fff", TINT); g.box(2.35, 0.45, 0, 1.2, 1.4, 1.85, "#fff", TINT); g.box(2.5, 1.2, 0, 0.92, 0.6, 1.9, PANE, GLASS); g.box(-0.6, 1.3, 0.96, 2.6, 0.95, 0.04, "#ffdf9a", GLOW, { faces: "f" }); g.box(-0.6, 1.18, 1.12, 2.8, 0.07, 0.4, "#d8dde2"); g.face([[-1.95, 2.3, 0.96], [0.75, 2.3, 0.96], [0.75, 2.65, 1.9], [-1.95, 2.65, 1.9]], KIND[2].color, 0, true); g.sign(R.tea, -0.6, 0.55, 0.97, 1.8, 0.56); for (const x of [-1.8, 1.9]) two((s) => { g.add(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 12), "#16161b", 0, { x, y: 0.4, z: s * 0.88, rx: PI / 2 }); g.add(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 8), "#b9bec6", 0, { x, y: 0.4, z: s * 0.88, rx: PI / 2 }); }); return g; }
function strand(n, y0, sag, each) { const g = new Geo(); let px, py; for (let i = 0; i <= n; i++) { const t = i / n, x = -9 + 18 * t, y = y0 - Math.sin(t * PI) * sag; if (i) g.bar(px, py, 0, x, y, 0, 0.03, IRON); each(g, i, x, y); px = x; py = y; } return g; }
export const pennants = () => strand(22, 8.4, 1.5, (g, i, x, y) => { if (i < 22) g.face([[x + 0.1, y, 0], [x + 0.4, y - 0.75, 0], [x + 0.7, y, 0]], i % 4 === 3 ? "#fff" : KIND[i % 4].color, 0, true); });
export const bulbs = () => strand(18, 7.6, 1.2, (g, i, x, y) => g.ball(x, y - 0.18, 0, 0.14, ["#ffe2a0", "#ffe2a0", "#ffc9a0"][i % 3], GLOW, {}, 5, 4));
/** The railing along the creek: 12 m of it. */
export function railing() { const g = new Geo(); g.box(0, -6, 0, 0.7, 6, 12, "#a79c8a", 0, { faces: "lr" }); g.box(0, 0, 0, 0.6, 0.35, 12, "#c9bfad"); for (let z = -6; z < 6; z += 1) g.box(0, 0.35, z, 0.05, 0.75, 0.05, IRON); g.box(0, 1.08, 0, 0.14, 0.08, 12, WOOD); return g; }
export const land = () => { const g = new Geo(); for (let i = 0; i < 3; i++) g.box(0, -0.09, -4 + i * 4, 150, 0.06, 4, "#fff", TINT, { faces: "t" }); return g; };
export function street(i) { const g = new Geo(); g.cyl(0, 0, 0, 0.06, 0.05, 3.1, "#c9ced6", 0, 6); g.box(0, 2.45, 0, 2.3, 0.52, 0.06, "#0b6b3f"); two((s) => g.sign(R["street" + i], 0, 2.47, s * 0.04, 2.26, 0.48, s > 0 ? 0 : PI)); return g; }
/** 12 m of light rail track with its wires. */
export function rails() { const g = new Geo(); g.box(0, -0.05, 0, 4.4, 0.12, 12, "#8d8478"); for (let z = -5.5; z < 6; z += 1) g.box(0, 0.06, z, 2.6, 0.08, 0.3, "#6d6156"); two((s) => g.box(s * 0.75, 0.12, 0, 0.09, 0.12, 12, "#c9ced6")); g.cyl(-2.6, 0, 0, 0.12, 0.09, 6.4, "#7a848c", 0, 6); g.bar(-2.6, 6, 0, 0.2, 6, 0, 0.09, "#7a848c"); g.box(0, 5.7, 0, 0.03, 0.03, 12, IRON); return g; }
/** A light rail train of three cars. It runs along z. */
export function train() { const g = new Geo(); for (let c = -1; c <= 1; c++) { const z = c * 13.4; g.box(0, 0.4, z, 2.6, 1.1, 13, "#f7f9fa"); g.box(0, 1.5, z, 2.6, 1.2, 13, PANE, GLASS); g.box(0, 2.7, z, 2.6, 0.7, 13, "#f7f9fa"); g.box(0, 1.25, z, 2.64, 0.22, 13.02, "#1f6fc0"); for (let i = 0; i < 6; i++) g.box(0, 1.5, z - 5.6 + i * 2.24, 2.63, 1.2, 0.3, "#f7f9fa"); g.box(0, 3.4, z, 1.6, 0.35, 8, "#9aa4ac"); } two((s) => { const z = s * 19.92; g.box(0, 1.5, z, 2.2, 1.3, 0.06, "#16222c", GLASS); two((q) => g.box(q * 0.85, 0.75, z, 0.4, 0.22, 0.1, s > 0 ? "#fff3cf" : "#ff4a3a", GLOW)); }); g.bar(0, 3.7, 0, 0, 5.6, 1.2, 0.08, IRON); return g; }

/* on the road */
export const BUS = { w: 2.45, h: 3.4, len: 10.4 }, CAB = { w: 1.95, h: 1.24, len: 4.7 }, SUV = { w: 2.05, h: 1.9, len: 5.2 };
const wheel = (g, x, z, r) => { g.add(new THREE.CylinderGeometry(r, r, 0.2, 12), "#16161b", 0, { x, y: r, z, rz: PI / 2 }); g.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.22, 8), "#b9bec6", 0, { x, y: r, z, rz: PI / 2 }); };
/** The streetcar; its front is +z, towards the runner. */
export function bus() {
  const g = new Geo(), L = BUS.len, gold = GOLD, blue = "#1d4f91"; g.box(0, 0.25, 0, 2.42, 1.05, L, blue); g.box(0, 1.3, 0, 2.42, 1.6, L, W); g.box(0, 2.9, 0, 2.42, 0.4, L, gold); g.box(0, 3.3, 0, 2.1, 0.1, L - 0.5, "#dfe4e8"); g.box(0, 1.22, 0, 2.46, 0.12, L + 0.04, gold); g.box(0, 0.1, 0, 2.2, 0.18, L - 0.8, "#23232b"); for (const z of [-2.8, 2.8]) g.box(0, 3.37, z, 1.5, 0.03, 2.6, "#9aa4ac");
  two((s) => { const ry = s > 0 ? 0 : PI, f = (x, y, w, h, c, k, d = 0.012) => g.box(x, y, s * (L / 2 + d), w, h, 0.02, c, k, { faces: s > 0 ? "f" : "b" }); f(0, 1.4, 2.1, 1.1, PANE, GLASS); g.sign(R.blind, 0, 2.5, s * (L / 2 + 0.03), 2.1, 0.42, ry); f(0, 0.82, 0.42, 0.34, s > 0 ? "#fff3cf" : "#ff4a3a", GLOW, 0.03); for (const x of [-0.95, 0.95]) f(x, 0.6, 0.26, 0.2, s > 0 ? "#fff3cf" : "#ff4a3a", GLOW, 0.03);
    const F = s > 0 ? "r" : "l"; g.box(s * 1.215, 1.4, 0, 0.02, 1.25, L - 0.9, PANE, GLASS, { faces: F }); for (let i = 0; i < 7; i++) g.box(s * 1.23, 1.4, -4.2 + i * 1.4, 0.02, 1.25, 0.16, W, 0, { faces: F }); g.sign(R.ad, s * 1.24, 0.42, 0, 5, 0.68, s * PI / 2); }); return g;
}
function car(len, h, w, wh, cabin, front, back) { const g = new Geo(), b = h * 0.52; g.box(0, 0.32, 0, w, b, len, "#fff", TINT); g.box(0, 0.32 + b, cabin, w * 0.9, h - b - 0.32, front - back, "#fff", TINT, { taper: 0.84 }); two((s) => { g.box(0, 0.36 + b, s > 0 ? cabin + (front - back) / 2 - 0.05 : cabin - (front - back) / 2 + 0.05, w * 0.78, h - b - 0.46, 0.14, PANE, GLASS, { faces: s > 0 ? "f" : "b", taper: 0.9 }); g.box(s * w * 0.435, 0.38 + b, cabin, 0.05, h - b - 0.52, (front - back) * 0.82, PANE, GLASS, { faces: s > 0 ? "r" : "l", taper: 0.9 }); for (const z of [-len * 0.31, len * 0.31]) wheel(g, s * w * 0.47, z, wh); g.box(s * w * 0.36, 0.62, len / 2, 0.42, 0.2, 0.06, "#fff3cf", GLOW, { faces: "f" }); g.box(s * w * 0.36, 0.66, -len / 2, 0.36, 0.2, 0.06, "#ff3a2a", GLOW, { faces: "b" }); }); g.box(0, 0.5, len / 2 + 0.01, w * 0.45, 0.28, 0.03, "#2a2a30", 0, { faces: "f" }); return g; }
/** A stock car: low, wide and loud. */
export function cab() { const g = car(CAB.len, 1.24, 1.95, 0.36, -0.25, 1.05, -1.45); g.box(0, 1.12, -CAB.len / 2 + 0.12, 1.85, 0.06, 0.34, IRON); two((s) => { g.box(s * 0.75, 0.9, -CAB.len / 2 + 0.12, 0.06, 0.24, 0.2, IRON); g.sign(R.num, s * 0.985, 0.42, -0.2, 1.0, 0.5, s * PI / 2); g.box(s * 0.28, 0.968, 1.5, 0.22, 0.012, 1.6, "#fff"); }); g.box(0, 0.12, CAB.len / 2 - 0.05, 1.8, 0.22, 0.22, IRON); return g; }
/** A pickup with seedlings in the back. */
export function suv() {
  const g = new Geo(), n = SUV.len, w = 2; g.box(0, 0.42, 0, w, 0.62, n, "#fff", TINT); g.box(0, 1.04, 0.35, w * 0.92, 0.86, 1.9, "#fff", TINT, { taper: 0.84 }); two((s) => { g.box(0, 1.1, 0.35 + s * 0.92, w * 0.78, 0.62, 0.14, PANE, GLASS, { faces: s > 0 ? "f" : "b", taper: 0.9 }); g.box(s * w * 0.44, 1.12, 0.35, 0.05, 0.58, 1.5, PANE, GLASS, { faces: s > 0 ? "r" : "l", taper: 0.9 }); g.box(s * 0.94, 1.04, -1.65, 0.12, 0.34, 1.85, "#fff", TINT); for (const z of [-1.65, 1.6]) wheel(g, s * 0.95, z, 0.45); g.box(s * 0.72, 0.68, n / 2, 0.42, 0.22, 0.06, "#fff3cf", GLOW, { faces: "f" }); g.box(s * 0.82, 0.66, -n / 2, 0.24, 0.32, 0.06, "#ff3a2a", GLOW, { faces: "b" }); });
  g.box(0, 1.04, -n / 2 + 0.06, w * 0.9, 0.34, 0.12, "#fff", TINT); g.box(0, 0.55, n / 2 + 0.01, 0.9, 0.36, 0.03, "#2a2a30", 0, { faces: "f" }); for (let i = 0; i < 3; i++) { g.cyl(-0.5 + i * 0.5, 1.04, -1.6, 0.2, 0.24, 0.3, "#5a4632", 0, 7); g.ball(-0.5 + i * 0.5, 1.6, -1.6, 0.3, i === 1 ? "#ff7fb0" : LEAF, 0, {}, 6, 5); } return g;
}
export function ramp() { // rises to the roof of a bus: low end at +z
  const g = new Geo(), L = 7, H = BUS.h; g.face([[-1.2, 0, L / 2], [1.2, 0, L / 2], [1.2, H, -L / 2], [-1.2, H, -L / 2]], KIND[0].color); for (let i = 1; i < 7; i++) { const t = i / 7; g.add(new THREE.BoxGeometry(i % 2 ? 2.0 : 1.2, 0.05, 0.28), "#fff", 0, { y: H * t + 0.03, z: L / 2 - L * t, rx: Math.atan2(H, L) }); }
  two((s) => g.face([[s * 1.2, 0, L / 2], [s * 1.2, 0, -L / 2], [s * 1.2, H, -L / 2]], INK, 0, true)); return g;
}
export function barrier() { const g = new Geo(); for (const x of [-1, 1]) { g.box(x, 0, 0, 0.1, 1.02, 0.1, "#dfe3e8"); g.box(x, 0, 0, 0.14, 0.08, 0.7, "#30303a"); g.ball(x, 1.13, 0, 0.12, "#ff9a2a", GLOW); } for (let i = 0; i < 7; i++) g.box(-0.99 + i * 0.33, 0.68, 0, 0.33, 0.28, 0.07, i % 2 ? "#fff" : "#ff7a1a"); g.box(0, 0.24, 0, 2.1, 0.32, 0.06, "#ff8a1f"); g.sign(R.closed, 0, 0.245, 0.04, 1.6, 0.3); return g; }
export function beam() { const g = new Geo(); for (const x of [-1.22, 1.22]) { g.cyl(x, 0, 0, 0.07, 0.07, 2.0, "#c3cad3", 0, 6); g.box(x, 0, 0, 0.4, 0.06, 0.6, INK); g.ball(x, 2.05, 0, 0.12, "#ff9a2a", GLOW); } g.box(0, 1.25, 0, 2.6, 0.66, 0.16, "#ffd21f"); g.sign(R.low, 0, 1.31, 0.09, 2.5, 0.52); return g; }
/** Paperwork, stacked. */
export function crates() { const g = new Geo(), c = "#c79a62"; const one = (y, ry, s) => { const b = new Geo(); b.box(0, 0, 0, 2.1, 1.6, 2.1, c); for (const x of [-0.95, 0.95]) for (const z of [-1, 1]) b.box(x, 0, z, 0.24, 1.66, 0.2, "#9a7040"); for (const y of [0, 1.4]) two((s) => b.box(0, y, s * 1.04, 2.2, 0.24, 0.12, "#9a7040")); b.sign(R.crate, 0, 0.5, 1.07, 1.55, 0.62); g.put(b, 0, y, 0, ry, s); }; one(0, 0.05, 1); one(1.66, -0.12, 0.98); return g; }

/* to collect */
function medal(g, i) { g.add(new THREE.TorusGeometry(0.52, 0.07, 6, 20), KIND[i].color, GLOW); g.add(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 20), "#fffaf0", GLOW, { rx: PI / 2 }); return g; }
export const TOKENS = [
  () => { const g = medal(new Geo(), 0), c = "#2f8f2f"; g.box(0, -0.3, 0, 0.06, 0.34, 0.14, c, GLOW); leaves(g, -0.04, 0.36, c, GLOW); g.ball(0, -0.3, 0, 0.1, "#8a5a34", GLOW, { sx: 1.5, sz: 0.8 }, 7, 5); return g; },
  () => { const g = medal(new Geo(), 1), c = "#0f7fc4"; g.ball(0, -0.1, 0, 0.21, c, GLOW, { sz: 0.45 }, 12, 8); g.add(new THREE.ConeGeometry(0.185, 0.36, 12), c, GLOW, { y: 0.16, sz: 0.45 }); return g; },
  () => { const g = medal(new Geo(), 2), c = "#e88a00"; g.add(new THREE.CylinderGeometry(0.16, 0.16, 0.15, 14), c, GLOW, { rx: PI / 2 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.bar(Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0, 0.08, c, GLOW); } return g; },
];
export function badge() { const g = new Geo(); two((s) => g.bar(s * 0.3, 0.75, 0, s * 0.06, 0.1, 0, 0.09, "#1d5fa8", GLOW)); g.box(0, -0.62, 0, 0.62, 0.72, 0.08, "#fff", GLOW); two((s) => g.sign(R.bag, 0, -0.55, s * 0.045, 0.5, 0.5, s > 0 ? 0 : PI)); return g; }
/** The hornet in two parts, so its wings can beat. It flies the way people run, towards -z. */
export function hornetBody() { const g = new Geo(), y = "#ffc531"; g.ball(0, 0.02, -0.5, 0.17, y, 0, {}, 9, 7); g.ball(0, 0.05, -0.2, 0.22, INK, 0, { sz: 1.15 }, 9, 7); for (let i = 0; i < 5; i++) g.ball(0, 0.02 - i * 0.035, 0.12 + i * 0.16, 0.25 - Math.abs(i - 1) * 0.045, i % 2 ? INK : y, 0, { sz: 0.55 }, 10, 7); g.add(new THREE.ConeGeometry(0.05, 0.28, 6), INK, 0, { y: -0.16, z: 0.98, rx: PI / 2 }); two((s) => { g.ball(s * 0.1, 0.07, -0.61, 0.065, IRON, 0, {}, 6, 5); g.bar(s * 0.06, 0.16, -0.58, s * 0.16, 0.34, -0.78, 0.025, IRON); for (const z of [-0.28, -0.12]) g.bar(s * 0.12, -0.1, z, s * 0.2, -0.36, z + 0.08, 0.035, IRON); }); return g; }
export function hornetWing() { const g = new Geo(); g.face([[0.08, 0.2, -0.24], [0.8, 0.26, -0.36], [1.25, 0.26, -0.1], [1.0, 0.24, 0.16], [0.08, 0.2, -0.08]], "#e9f7ff", 0, true); g.face([[0.08, 0.19, -0.06], [0.75, 0.22, 0.2], [0.62, 0.2, 0.44], [0.08, 0.18, 0.08]], "#cfe9f7", 0, true); return g; }
export const hornet = () => { const g = new Geo(), w = hornetWing(); g.put(hornetBody(), 0, 0, 0); g.put(w, 0, 0, 0); for (let i = 0; i < w.p.length; i += 3) { w.p[i] *= -1; w.n[i] *= -1; } g.put(w, 0, 0, 0); return g; };
export const crown = () => { const g = new Geo(); g.cyl(0, 0, 0, 0.2, 0.22, 0.12, GOLD, GLOW, 12); for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2; g.add(new THREE.ConeGeometry(0.075, 0.24, 4), GOLD, GLOW, { x, y: 0.22, z }); g.ball(x, 0.36, z, 0.035, "#fff", GLOW, {}, 5, 4); } return g; };

/* the event, at the start of the run */
const ASPECT = BRAND.sign[0] / BRAND.sign[1];
/** The event's logo on its own ground, as large as fits a board of w by h that faces +z before ry. */
function logo(g, x, y, z, w, h, ry = 0) { const b = Math.min(h, w / ASPECT), k = Math.cos(ry); g.box(x, y, z - 0.03 * k, w, h, 0.04, BRAND.ground); g.sign(R.event, x, y + (h - b) / 2, z + 0.01 * k, b * ASPECT, b, ry); }
/** The logo, turned to read upwards. */
function upright(g, x, y, z, w, h, ry = 0) {
  const [u0, v0, u1, v1] = R.event, c = new THREE.Color("#fff"), co = Math.cos(ry), si = Math.sin(ry), o = g.p.length / 3;
  [[-w / 2, 0, u0, v1], [w / 2, 0, u0, v0], [w / 2, h, u1, v0], [-w / 2, h, u1, v1]].forEach(([a, b, u, v]) => g.vert(x + a * co, y + b, z - a * si, si, 0, co, c, u, v, 10)); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
/** The gate every run starts under: the logo over the whole street. */
export function startGate() {
  const g = new Geo(), H = 5.2, top = 6.75 + H + 0.35; for (const x of [-6.7, 6.7]) { g.box(x, 0, 0, 0.9, top + 0.3, 1.2, BRAND.strip); g.box(x, 0, 0, 1.6, 0.6, 1.8, INK); }
  g.box(0, 5.2, 0, 14.2, top - 5.2, 0.8, BRAND.ground); g.box(0, top, 0, 14.6, 0.3, 1.2, BRAND.strip); two((s) => { const ry = s > 0 ? 0 : PI; logo(g, 0, 6.75, s * 0.44, 12.4, H, ry); g.sign(R.day, 0, 5.3, s * 0.45, 12.4, 1.21, ry); g.box(0, 5.2, s * 0.42, 12.5, 1.4, 0.03, BRAND.strip); }); return g;
}
/** A tall flag with the logo on it. */
export function eventFlag() { const g = new Geo(); g.cyl(0, 0, 0, 0.32, 0.26, 0.22, INK, 0, 10); g.cyl(0, 0, 0, 0.06, 0.05, 6.3, "#e9e9ee", 0, 6); g.box(1.12, 1.6, 0, 2.05, 4.6, 0.05, BRAND.ground); g.box(1.12, 1.6, 0, 2.05, 0.3, 0.07, BRAND.strip); two((s) => { for (const y of [2.2, 4.3]) g.sign(R.event, 1.12, y, s * 0.035, 2.0, 1.38, s > 0 ? 0 : PI); }); g.box(1.07, 6.2, 0, 2.1, 0.07, 0.07, "#e9e9ee"); return g; }
/** A board beside the road. */
export function eventBoard() { const g = new Geo(), h = 2.7, w = h * ASPECT; for (const s of [-1, 1]) g.box(s * w * 0.36, 0, 0, 0.18, 1, 0.18, INK); g.box(0, 0.9, 0, w + 0.24, h + w * 0.098 + 0.24, 0.26, BRAND.strip); two((s) => { const ry = s > 0 ? 0 : PI; logo(g, 0, 1.02 + w * 0.098, s * 0.17, w, h, ry); g.sign(R.day, 0, 1.0, s * 0.16, w, w * 0.098, ry); }); return g; }
/** The logo on the road, read by the runner. */
export function roadMark() { const g = new Geo(), [u0, v0, u1, v1] = R.event, c = new THREE.Color("#fff"), w = 4.1, l = 5.2; [[-w, 0, u0, v0], [w, 0, u1, v0], [w, -l, u1, v1], [-w, -l, u0, v1]].forEach(([x, z, u, v]) => g.vert(x, 0.03, z, 0, 1, 0, c, u, v, 10)); g.i.push(0, 1, 2, 0, 2, 3); return g; }

/* the landmarks */
export function gate(i) { // over the whole street
  const g = new Geo(), c = KIND[i % 3].color; for (const x of [-5.3, 5.3]) { g.box(x, 0, 0, 1.1, 7.7, 1.1, "#c4704a", BRICK); g.box(x, 0, 0, 1.6, 0.6, 1.6, W); g.box(x, 7.7, 0, 1.6, 0.4, 1.6, W); g.cyl(x, 8.1, 0, 0.4, 0.6, 0.6, "#8a4a30", 0, 9); for (const [a, b, r] of [[0, 9.2, 0.75], [0.5, 8.9, 0.5], [-0.5, 8.95, 0.5]]) g.ball(x + a, b, 0, r, x > 0 ? "#ffb3cf" : "#fff4f7", 0, {}, 8, 6); }
  g.box(0, 5.9, 0, 12, 2.2, 1.0, INK); two((s) => { const ry = s > 0 ? 0 : PI; g.sign(R["gate" + i], 0, 6.4, s * 0.52, 10.6, 1.55, ry); g.sign(R.band, 0, 5.9, s * 0.53, 12, 0.5, ry); }); crownShape(g, 0, 8.3, 0.1, 1.3, GOLD, GLOW); g.ball(0, 10.35, 0.1, 0.2, c, GLOW, {}, 8, 6); return g;
}
/** The water tower of Camp North End. */
export function waterTower() {
  const g = new Geo(), s = "#dfe6ea", k = "#9aa8b0"; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = Math.sin(a), z = Math.cos(a), b = a + PI / 3; g.bar(x * 6, 0, z * 6, x * 4.4, 26, z * 4.4, 0.5, k); for (const y of [8, 17]) { const r = 6 - y / 26 * 1.6; g.bar(x * r, y, z * r, Math.sin(b) * r, y, Math.cos(b) * r, 0.25, k); } }
  g.cyl(0, 0, 0, 0.7, 0.7, 26, k, 0, 8); g.add(new THREE.SphereGeometry(6, 20, 8, 0, PI * 2, PI / 2, PI / 2), s, 0, { y: 28, sy: 0.5 }); g.cyl(0, 28, 0, 6, 6, 7.4, s, 0, 24); g.cyl(0, 27.7, 0, 6.8, 6.8, 0.3, k, 0, 24); g.cyl(0, 35.4, 0, 6.3, 0.4, 3.4, "#c2503a", 0, 24);
  const [u0, v0, u1, v1] = R.camp, n = 6, u = (i) => u0 + (u1 - u0) * i / n; for (const a of [-0.5, 1.2, 2.9]) for (let i = 0; i < n; i++) { const p = a + (i - n / 2 + 0.5) * 0.21; g.sign([u(i), v0, u(i + 1), v1], Math.sin(p) * 6.06, 30.6, Math.cos(p) * 6.06, 1.29, 1.5, p); } return g;
}
export function chimney() { const g = new Geo(); g.cyl(0, 0, 0, 2.2, 1.4, 34, "#c4704a", 0, 14); g.cyl(0, 34, 0, 1.6, 1.6, 0.8, W, 0, 14); g.cyl(0, 27, 0, 1.75, 1.7, 1.6, W, 0, 14); return g; }
/** Bank of America Corporate Center: it steps in as it climbs, to a crown of spires. */
export function crownTower() {
  const g = new Geo(), c = "#f0dccb"; let y = 0; for (const [w, h] of [[26, 44], [23.5, 30], [20.5, 22], [16.5, 12]]) { g.box(0, y, 0, w, h, w * 0.62, c, CURTAIN); g.box(0, y, 0, w * 0.62, h, w, c, CURTAIN); g.box(0, y, 0, w * 0.86, h, w * 0.86, "#e2c9b6", CURTAIN); y += h; g.box(0, y - 0.3, 0, w * 0.88, 0.6, w * 0.88, "#fff3e6"); }
  for (let r = 0; r < 3; r++) { const n = 14 - r * 4, q = 6.6 - r * 2; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; g.box(Math.sin(a) * q, y, Math.cos(a) * q, 0.75, 6 + r * 5, 0.75, i % 2 ? "#fff3e6" : "#ffe9b0", GLOW, { ry: a, taper: 0.25 }); } } g.cyl(0, y, 0, 0.7, 0.1, 22, "#fff3e6", GLOW, 6); return g;
}
/** 550 South Tryon: glass, with the great handle at its top. */
export function handleTower() { const g = new Geo(), c = "#bcd9ee", k = "#e8f3fa"; g.box(0, 0, 0, 21, 92, 17, c, CURTAIN); g.box(-8.6, 92, 0, 3.8, 21, 17, c, CURTAIN); g.box(8.6, 92, 0, 3.8, 11, 17, c, CURTAIN); g.bar(-10, 112.5, 0, 10, 102.5, 0, 1.4, k, GLOW); for (const z of [-7.6, 7.6]) g.bar(-10.2, 113, z, 10.2, 103, z, 1.6, k); two((s) => g.box(s * 10.6, 0, 0, 0.5, 92, 3, k)); return g; }
/** Truist Center: it grows wider towards the top. */
export function flareTower() { const g = new Geo(), c = "#c6d4ea", k = "#f3f7fb"; g.box(0, 0, 0, 24, 12, 24, "#e6dccb", PUNCH); g.box(0, 12, 0, 17, 62, 17, c, CURTAIN, { taper: 1.3 }); two((s) => g.box(s * 5.6, 74, 0, 10, 8, 20, c, CURTAIN, { taper: 0.55 })); g.box(0, 73.6, 0, 22.6, 0.7, 22.6, k); for (let i = -2; i <= 2; i++) two((s) => g.bar(i * 3.6, 12, s * 8.7, i * 4.7, 73.6, s * 11.3, 0.4, k)); return g; }
/** One Wells Fargo Center: a tower with a round top. */
export function archTower() { const g = new Geo(), c = "#a9b7c6", n = 12; g.box(0, 0, 0, 24, 76, 15, c, CURTAIN); two((s) => g.add(new THREE.CircleGeometry(12, 22, 0, PI), c, CURTAIN, { y: 76, z: s * 7.5, ry: s > 0 ? 0 : PI, um: 24, vm: 24 })); for (let i = 0; i < n; i++) { const p = (q) => [-Math.cos(q / n * PI) * 12, 76 + Math.sin(q / n * PI) * 12]; const [a, b] = p(i), [d, e] = p(i + 1); g.face([[a, b, 7.5], [d, e, 7.5], [d, e, -7.5], [a, b, -7.5]], "#dfe7ee", 0, true); } two((s) => g.add(new THREE.TorusGeometry(12.1, 0.6, 5, 22, PI), "#f3f7fb", 0, { y: 76, z: s * 7.5 })); return g; }
/** A footbridge over the creek, beside the road. */
export function footbridge() { const g = new Geo(), n = 12, r = "#a8453a", y = (t) => Math.sin(t * PI) * 2.6, x = (t) => -15 + t * 30; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; g.face([[x(a), y(a), 1.4], [x(b), y(b), 1.4], [x(b), y(b), -1.4], [x(a), y(a), -1.4]], WOOD, 0, true); two((s) => { g.bar(x(a), y(a), s * 1.4, x(b), y(b), s * 1.4, 0.36, r); g.bar(x(a), y(a) + 1.1, s * 1.4, x(b), y(b) + 1.1, s * 1.4, 0.13, r); g.bar(x(a), y(a), s * 1.4, x(a), y(a) + 1.1, s * 1.4, 0.1, r); }); } return g; }
export function fountain() {
  const g = new Geo(), s = "#d9cfbd"; g.cyl(0, 0, 0, 6, 6, 0.8, s, 0, 26); g.cyl(0, 0.8, 0, 5.5, 5.5, 0.04, "#5fc4e6", GLASS, 26); g.cyl(0, 0.8, 0, 0.8, 0.5, 2.2, s, 0, 10); g.cyl(0, 3, 0, 0.6, 2.3, 0.6, s, 0, 18);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6, p = (q) => [Math.sin(a) * (2 + q * 2.6), 3.6 + q * 1.1 - q * q * 3.7, Math.cos(a) * (2 + q * 2.6)]; for (let k = 0; k < 4; k++) g.bar(...p(k / 4), ...p((k + 1) / 4), 0.13, "#dff5ff", GLOW); } crownShape(g, 0, 3.9, 0, 1.4, GOLD, GLOW); return g;
}
/** The stadium, and the stage of the summit in front of it. */
export function venue() {
  const g = new Geo(), k = KIND.map((c) => c.color), n = 44, cz = -66, at = (i, q = 1) => { const a = i / n * PI * 2; return [Math.sin(a) * 78 * q, cz + Math.cos(a) * 50 * q]; };
  for (let i = 0; i < n; i++) { const [x0, z0] = at(i), [x1, z1] = at(i + 1), [u0, v0] = at(i, 1.09), [u1, v1] = at(i + 1, 1.09), [mx, mz] = at(i + 0.5, 1.006), a = (i + 0.5) / n * PI * 2; g.face([[x0, 0, z0], [x1, 0, z1], [x1, 17, z1], [x0, 17, z0]], "#26364d", 0, true); g.face([[x0, 17, z0], [x1, 17, z1], [u1, 31, v1], [u0, 31, v0]], i % 2 ? "#dfe6ee" : "#c3ced9", 0, true); g.bar(x0, 0, z0, x0, 17, z0, 1.6, "#e9edf1"); g.bar(x0, 17, z0, u0, 31.5, v0, 0.8, "#1d5fa8"); g.bar(u0, 31.5, v0, u1, 31.5, v1, 1.0, k[1], GLOW); for (const y of [2, 9.5]) g.box(mx, y, mz, 4.6, 5.4, 0.3, "#ffdf9a", GLOW, { ry: Math.atan2(Math.sin(a) * 50, Math.cos(a) * 78), faces: "f" }); }
  two((s) => {
    for (const [x, z] of [[28, cz + 48], [62, cz + 34]]) { g.box(s * x, 0, z, 2.4, 46, 2.4, "#e9edf1"); g.box(s * x, 46, z, 11, 5, 1, "#2a3a52"); for (let i = 0; i < 8; i++) g.ball(s * x - 4 + (i % 4) * 2.7, 47.4 + (i >> 2) * 2.2, z + 0.7, 0.75, "#ffffff", GLOW, { sz: 0.4 }, 6, 5); }
    g.cyl(s * 19, 0, -14, 4.6, 4.6, 21, "#26364d", 0, 20); g.cyl(s * 19, 21, -14, 5.2, 5.2, 1, "#e9edf1", 0, 20); g.add(new THREE.SphereGeometry(4.8, 20, 8, 0, PI * 2, 0, PI / 2), "#1d5fa8", 0, { x: s * 19, y: 22, z: -14 }); for (const y of [4, 11]) g.box(s * 19, y, -9.7, 3.2, 5, 0.8, "#ffdf9a", GLOW, { faces: "f" });
    for (let i = 0; i < 3; i++) { const x = s * 16, z = 4 + i * 8; g.box(x, 0, z, 3.4, 1.05, 1.6, "#fff"); g.box(x, 0, z - 1.4, 3.4, 3, 0.15, k[i]); g.sign(R.band, x, 2.4, z - 1.31, 3.4, 0.5); g.cyl(x, 1.05, z, 0.2, 0.28, 0.4, "#b5643c", 0, 8); g.ball(x, 1.75, z, 0.36, LEAF, 0, {}, 7, 5); }
    g.box(s * 10.6, 1.3, -2, 1.7, 3.4, 1.5, "#16161b"); for (const y of [2.1, 3.7]) g.add(new THREE.CircleGeometry(0.55, 14), "#5a5a68", 0, { x: s * 10.6, y, z: -1.23 });
  });
  logo(g, 0, 16.6, -9.5, 27, 6.9); g.box(0, 16.2, -10.1, 28.4, 7.7, 0.8, "#e9edf1"); two((s) => g.box(s * 12, 0, -10.2, 0.8, 17, 0.8, "#e9edf1"));
  g.box(0, 0, -4, 24, 1.3, 9, INK); g.sign(R.band, 0, 0.05, 0.53, 23.8, 1.2); g.box(0, 1.3, -7.8, 24, 12, 0.6, "#17406e"); g.add(new THREE.CircleGeometry(5, 32), k[2], GLOW, { y: 7.6, z: -7.4 }); g.box(0, 1.3, -7, 0.7, 6, 0.4, "#2f8f2f", GLOW); leaves(g, 6.6, 6.6, k[0], GLOW, -6.7, 0.02); g.box(0, 2.4, -5.4, 13.4, 3.6, 0.3, INK); logo(g, 0, 2.6, -5.22, 12.6, 3.2); for (let i = 0; i < 21; i++) g.ball(-11.5 + i * 1.15, 1.35, 0.45, 0.14, "#fff0c0", GLOW, {}, 5, 4); return g;
}
export function finishArch() { const g = new Geo(); for (const x of [-5.2, 5.2]) g.box(x, 0, 0, 0.7, 6, 0.7, "#fff"); g.box(0, 5.4, 0, 11.2, 1.5, 0.6, INK); g.sign(R.finish, 0, 5.5, 0.32, 10.8, 1.3); return g; }
/** Uptown far away: a haze of rooftops and well-known outlines that never gets closer. */
export function skyline() {
  const g = new Geo(), at = (a, r = 560) => [Math.sin(a) * r, -Math.cos(a) * r];
  for (let i = 0; i < 130; i++) { const a = -1.5 + 3 * (i / 130), [x, z] = at(a, 540 + rnd(i) * 60), near = Math.exp(-((a - 0.05) ** 2) * 14), w = 14 + rnd(i + 9) * 16, h = 82 + rnd(i + 50) * 12 + rnd(i + 70) ** 2 * 95 * near; g.box(x, -90, z, w, h, w, "#fff", 0, { ry: -a, faces: "fblrt" }); }
  const put = (f, a, s) => { const [x, z] = at(a, 520); g.put(f, x, -40, z, -a, s); }; put(crownTower(), 0.02, 1.25); put(handleTower(), 0.16, 1.1); put(flareTower(), -0.1, 1.2); put(archTower(), 0.29, 1.05); put(tower(20, 92, 1), -0.21, 1.05); put(tower(18, 84, 2), -0.31, 1); put(tower(20, 86, 0), 0.4, 1); return g;
}
