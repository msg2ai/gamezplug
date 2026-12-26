// The things that stand in the streets of Doha. Every model faces +z.
import * as THREE from "three";
import { Geo, FX } from "./kit.js";
import { R } from "./atlas.js";
import { BRAND } from "./brand.js";
import { KIND, INK, MAROON } from "./route.js";
const { TINT, GLASS, CURTAIN, LAMP, GLOW, DIAGRID, DOOR, PUNCH, LATTICE } = FX, W = "#fbf5ea", IRON = "#1d1a1e", LIME = "#f0e3c8", WOOD = "#7a4c2a", PALM = "#5f9440", PANE = "#8fb4c8";
const PI = Math.PI, two = (f) => { for (const s of [1, -1]) f(s); };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

/** A flat opening with a round top. */
function arch(g, x, y, z, w, h, hex, fx = 0) { g.box(x, y, z - 0.03, w, h, 0.06, hex, fx, { faces: "f" }); g.add(new THREE.CircleGeometry(w / 2, 10, 0, PI), hex, fx, { x, y: y + h, z }); }
function archTrim(g, x, y, z, w, h, hex, t = 0.14) { two((s) => g.box(x + s * (w / 2 + t / 2), y, z, t, h, 0.14, hex, 0, { faces: "flr" })); g.add(new THREE.TorusGeometry(w / 2 + t / 2, t / 2, 4, 10, PI), hex, 0, { x, y: y + h, z }); }

/* buildings: the front stands on z = 0 */
/** A walled two-storey house of the old town. */
export function villa() {
  const g = new Geo(), w = 12; g.box(0, 0, -5, w, 8.4, 10, "#fff", TINT); g.box(2.4, 8.4, -5.5, 6.4, 3, 7, "#fff", TINT); g.box(0, 8.2, 0.05, w + 0.3, 0.3, 0.5, W); g.box(0, 4.1, 0.05, w, 0.22, 0.3, W);
  for (let i = 0; i < 9; i++) g.box(-5.6 + i * 1.4, 8.5, -0.15, 0.75, 0.75, 0.4, "#fff", TINT, { taper: 0.45 });
  for (const x of [-4.4, -1.5, 1.5, 4.4]) { arch(g, x, 5, 0.04, 1.15, 1.6, PANE, GLASS); archTrim(g, x, 5, 0.06, 1.15, 1.6, W); g.box(x, 4.86, 0.12, 1.7, 0.14, 0.3, W); if (x !== -1.5) { arch(g, x, 1, 0.04, 1.15, 1.6, PANE, GLASS); archTrim(g, x, 1, 0.06, 1.15, 1.6, W); } }
  arch(g, -1.5, 0, 0.05, 1.6, 2.4, WOOD, DOOR); archTrim(g, -1.5, 0, 0.08, 1.6, 2.4, W, 0.24); g.ball(-1.05, 1.3, 0.12, 0.08, "#e8b84a"); for (const x of [0.6, 2.4, 4.2]) arch(g, x, 9.2, -1.96, 0.9, 1.1, PANE, GLASS); return g;
}
/** The painted houses of the Mina district by the old port. */
export function mina(v = 0) {
  const g = new Geo(), w = 7, h = v ? 12.4 : 9.2, blue = v ? "#2c7f94" : "#8a4a2c"; g.box(0, 0, -5, w, h, 10, "#fff", TINT); g.box(0, h, 0.05, w + 0.2, 0.35, 0.5, W); g.box(0, 3.5, 0.05, w, 0.18, 0.24, W); for (let i = 0; i < 6; i++) g.box(-2.95 + i * 1.18, h + 0.35, -0.1, 0.6, 0.6, 0.35, W, 0, { taper: v ? 1 : 0.3 });
  arch(g, -1.7, 0, 0.05, 1.5, 2.1, "#222", DOOR); archTrim(g, -1.7, 0, 0.08, 1.5, 2.1, W, 0.2); arch(g, 1.45, 0.7, 0.05, 2.5, 1.0, PANE, GLASS); archTrim(g, 1.45, 0.7, 0.08, 2.5, 1.0, W, 0.2);
  for (let y = 4.4; y < h - 2; y += 3.3) for (const x of [-2.1, 0, 2.1]) { arch(g, x, y, 0.05, 0.9, 1.5, PANE, GLASS); archTrim(g, x, y, 0.07, 0.9, 1.5, W); two((s) => g.box(x + s * 0.74, y, 0.12, 0.36, 1.5, 0.05, blue, 0, { faces: "flr" })); }
  if (v) { g.box(0, 7.2, 0.6, 3, 0.2, 1.3, WOOD); g.box(0, 7.4, 1.2, 3, 0.95, 0.06, "#fff", LATTICE, { faces: "fb" }); two((s) => g.box(s * 1.48, 7.4, 0.6, 0.06, 0.95, 1.2, WOOD)); g.box(0, 8.35, 1.2, 3.1, 0.08, 0.12, WOOD); }
  else { const o = g.p.length; g.box(1.45, 2.5, 0.9, 3, 0.07, 1.6, KIND[2].color); for (let j = o; j < g.p.length; j += 3) if (g.p[j + 2] < 0.5) g.p[j + 1] += 0.5; }
  g.cyl(2.2, h, -3, 0.8, 0.8, 1.5, "#fff", 0, 10); return g;
}
/** Souq Waqif: mud plaster, roof poles sticking out of the walls, a shop under an awning. */
export function souq(v = 0) {
  const g = new Geo(), w = 9, h = v ? 8.6 : 6.2; g.box(0, 0, -5, w, h, 10, "#fff", TINT, { taper: 0.985 }); if (v) g.box(-2, h, -5.5, 4.6, 2.6, 6, "#fff", TINT);
  for (let i = 0; i < 9; i++) g.add(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 6), WOOD, 0, { x: -4 + i, y: h - 0.95, z: 0.3, rx: PI / 2 }); if (v) for (let i = 0; i < 9; i++) g.add(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6), WOOD, 0, { x: -4 + i, y: 4.5, z: 0.25, rx: PI / 2 });
  for (let i = 0; i < 8; i++) g.box(-3.95 + i * 1.13, h, -0.35, 0.8, 0.7, 0.5, "#fff", TINT, { taper: 0.35 });
  for (const [k, x] of [[v * 2, -2.2], [v * 2 + 1, 2.2]]) { g.sign(R["shop" + k], x, 3.02, 0.1, 3.7, 0.65); g.box(x, 0, 0.03, 3.2, 2.7, 0.04, "#2b1a12", 0, { faces: "f" }); g.box(x, 2.0, 0.06, 3.0, 0.65, 0.04, "#ffdf9a", GLOW, { faces: "f" }); g.box(x, 0, 0.35, 2.9, 0.75, 0.7, WOOD); for (let i = 0; i < 10; i++) g.ball(x - 1.2 + (i % 5) * 0.6, 0.85, i > 4 ? 0.5 : 0.2, 0.22, ["#d9481f", "#e7a81c", "#7d3b1a", "#c9c08a", "#8a9a3c"][(i * 3 + k) % 5], 0, { sy: 0.8 }, 6, 4);
    const o = g.p.length; for (let i = 0; i < 6; i++) g.box(x - 1.65 + i * 0.66, 2.35, 1.0, 0.66, 0.06, 1.8, [["#8a1538", "#f4ead6"], ["#1f7f86", "#f4ead6"], ["#c78a2a", "#f4ead6"], ["#8a1538", "#f4ead6"]][k][i % 2]); for (let j = o; j < g.p.length; j += 3) if (g.p[j + 2] < 0.6) g.p[j + 1] += 0.5; two((s) => g.cyl(x + s * 1.9, 0, 1.8, 0.06, 0.06, 2.4, WOOD, 0, 5)); }
  if (v) for (const x of [-2.9, 0, 2.9]) { arch(g, x, 5.2, 0.05, 1, 1.2, PANE, GLASS); g.box(x, 5.2, 0.1, 1.0, 0.85, 0.05, WOOD, 0, { faces: "f" }); } return g;
}
/** Government offices: white stone and an arcade. */
export function ministry() {
  const g = new Geo(), w = 14; g.box(0, 0, -6.5, w, 14, 11, W); g.box(0, 13.6, -6, w + 0.6, 0.9, 13, "#fff"); g.box(0, 0, -0.5, w, 0.4, 2, "#ddd0b4");
  for (let i = 0; i < 6; i++) g.box(-6.6 + i * 2.64, 0.4, 0, 0.55, 13.2, 0.9, "#fff"); for (let i = 0; i < 5; i++) { const x = -5.28 + i * 2.64; g.add(new THREE.TorusGeometry(1.1, 0.16, 4, 10, PI), "#fff", 0, { x, y: 10.6, z: 0.1, sy: 1.6 }); g.box(x, 0.6, -0.96, 1.9, 11, 0.06, PANE, GLASS, { faces: "f" }); for (const y of [4, 7.4]) g.box(x, y, -0.9, 2.1, 0.5, 0.1, "#fff", 0, { faces: "ftu" }); } return g;
}
/** Glass offices. h is in metres. */
export function tower(w, h, crown = 0) {
  const g = new Geo(); g.box(0, 5, -w / 2, w, h - 5, w, "#fff", CURTAIN); g.box(0, 0, -w / 2, w - 1.6, 5, w - 1.6, "#cfe6ea", GLASS); for (const x of [-1, -0.33, 0.33, 1]) g.box(x * (w / 2 - 0.4), 0, -0.4, 0.6, 5, 0.6, "#e8e2d8"); g.box(0, 4.8, -w / 2, w + 0.5, 0.5, w + 0.5, "#f2ece0");
  if (crown === 1) { g.box(0, h, -w / 2, w * 0.98, w * 0.55, w * 0.98, "#fff", CURTAIN, { taper: 0.1 }); g.cyl(0, h + w * 0.5, -w / 2, 0.3, 0.05, 9, "#e8e2d8", 0, 5); }
  else if (crown === 2) { two((s) => g.box(s * w * 0.36, h, -w / 2, w * 0.28, 10, w, "#fff", CURTAIN)); g.box(0, h + 9.4, -w / 2, w + 0.4, 0.8, w + 0.4, "#f2ece0"); }
  else { g.box(0, h, -w / 2, w * 0.8, 2.2, w * 0.8, "#a49c90"); two((s) => g.box(s * w * 0.5, 5, -w / 2, 0.5, h - 2, 1.4, "#f2ece0")); } return g;
}
export const block = () => new Geo().box(0, 0, 0, 20, 26, 20, "#fff", PUNCH).box(4, 26, 2, 7, 3, 7, "#fff", TINT).box(-5, 26, -4, 5, 5, 5, "#fff", TINT);

/* street furniture */
export function palm() {
  const g = new Geo(); for (let i = 0; i < 6; i++) g.cyl(Math.sin(i * 0.5) * 0.1, i * 1.05, 0, 0.27 - i * 0.012, 0.2 - i * 0.012, 1.08, i % 2 ? "#8b6b48" : "#9c7a54", 0, 7);
  for (let i = 0; i < 15; i++) { const a = i * 2.4, up = 0.9 - (i / 15) * 1.1, co = Math.cos(a), si = Math.sin(a); let r = 0.1, y = 6.3, t = up; const n = 5; for (let k = 0; k < n; k++) { const r1 = r + 0.62 * Math.cos(t), y1 = y + 0.62 * Math.sin(t), b0 = 0.42 * Math.sin(PI * (k + 0.35) / (n + 0.4)), b1 = k === n - 1 ? 0.02 : 0.42 * Math.sin(PI * (k + 1.35) / (n + 0.4)), q = (d, s, h, b) => [co * d - si * s * b, h - Math.abs(s) * b * 0.55, si * d + co * s * b]; two((s) => g.face([[co * r, y, si * r], [co * r1, y1, si * r1], q(r1, s, y1, b1), q(r, s, y, b0)], "#fff", TINT, true)); r = r1; y = y1; t -= 0.42; } }
  for (let i = 0; i < 5; i++) g.ball(Math.cos(i * 1.26) * 0.38, 5.85, Math.sin(i * 1.26) * 0.38, 0.2, "#c9741d", 0, { sy: 1.5 }, 5, 4); return g;
}
export function shrub() { const g = new Geo(); for (const [x, y, z, r] of [[0, 0.5, 0, 0.75], [0.8, 0.4, 0.2, 0.55], [-0.8, 0.42, -0.1, 0.6]]) g.add(new THREE.SphereGeometry(r, 8, 6), "#fff", TINT, { x, y, z, sy: 0.8 }); for (let i = 0; i < 7; i++) g.ball(-1 + i * 0.33, 0.95 - Math.abs(i - 3) * 0.08, 0.4, 0.13, "#ff5f96", 0, {}, 5, 4); return g; }
export function lamp() { const g = new Geo(); g.cyl(0, 0, 0, 0.2, 0.16, 0.5, "#c9bda6", 0, 8); g.cyl(0, 0.5, 0, 0.08, 0.05, 5.6, "#e9e2d4", 0, 6); two((s) => { g.bar(0, 5.4, 0, s * 0.95, 6.1, 0, 0.06, "#e9e2d4"); g.box(s * 1.05, 6.0, 0, 0.8, 0.1, 0.3, "#fff6de", LAMP); }); return g; }
/** A banner on a pole, one colour of the summit each. */
export function banner() { const g = new Geo(); g.cyl(0, 0, 0, 0.07, 0.05, 5, "#e9e2d4", 0, 6); g.box(0.52, 2.2, 0, 0.95, 2.6, 0.05, "#fff", TINT); two((s) => g.sign(R.sadu, 0.52, 2.2, s * 0.03, 0.95, 0.09, s > 0 ? 0 : PI)); g.ball(0.52, 3.6, 0.03, 0.26, W, 0, { sz: 0.12 }, 8, 6); g.ball(0.52, 3.6, -0.03, 0.26, W, 0, { sz: 0.12 }, 8, 6); g.box(0.52, 4.8, 0, 1.05, 0.05, 0.05, "#e9e2d4"); return g; }
export function flag() { const g = new Geo(); g.cyl(0, 0, 0, 0.1, 0.06, 9, "#f2f2f2", 0, 6); g.ball(0, 9.05, 0, 0.13, "#e8b84a"); g.sign(R.flag, 1.5, 7, 0.01, 2.9, 1.8); const [a, b, c, d] = R.flag; g.sign([c, b, a, d], 1.5, 7, -0.01, 2.9, 1.8, PI); return g; }
export function bench() { const g = new Geo(); g.box(0, 0, 0, 2.6, 0.45, 0.8, LIME); g.box(0, 0.45, 0, 2.6, 0.1, 0.8, "#b98a5a"); two((s) => { g.box(s * 1.85, 0, 0, 0.9, 0.75, 0.9, "#d8c7a4"); g.ball(s * 1.85, 1, 0, 0.5, PALM, 0, { sy: 0.8 }, 7, 5); }); return g; }
export function stall() { // spices in sacks under a canopy
  const g = new Geo(); for (const x of [-1.4, 1.4]) for (const z of [-0.7, 0.7]) g.cyl(x, 0, z, 0.06, 0.06, 2.6, WOOD, 0, 5); for (let i = 0; i < 8; i++) { const o = g.p.length; g.box(-1.4 + i * 0.4, 2.5, 0.1, 0.4, 0.06, 2, "#fff", i % 2 ? 0 : TINT); for (let j = o; j < g.p.length; j += 3) if (g.p[j + 2] > 0.5) g.p[j + 1] -= 0.35; }
  for (let i = 0; i < 8; i++) { const x = -1.2 + (i % 4) * 0.8, z = i > 3 ? 0.45 : -0.35, y = i > 3 ? 0 : 0.35; g.cyl(x, y, z, 0.32, 0.36, 0.55, "#d8c39a", 0, 8); g.add(new THREE.ConeGeometry(0.33, 0.36, 8), ["#d9481f", "#e7a81c", "#7d3b1a", "#b5202e", "#8a9a3c"][(i * 3) % 5], 0, { x, y: y + 0.72, z }); } return g;
}
/** Side on to the street, looking along it. */
export function camel() {
  const g = new Geo(), c = "#fff", k = TINT; g.ball(0, 1.75, 0, 0.62, c, k, { sz: 1.75, sy: 0.9 }, 10, 7); g.ball(0, 2.3, 0.05, 0.42, c, k, { sz: 1.1, sy: 1.05 }, 8, 6); for (const x of [-0.28, 0.28]) for (const z of [-0.72, 0.72]) { g.cyl(x, 0.75, z, 0.1, 0.15, 0.85, c, k, 6); g.cyl(x, 0.08, z, 0.08, 0.1, 0.7, c, k, 6); g.box(x, 0, z + 0.04, 0.24, 0.1, 0.32, "#6b5236"); }
  g.bar(0, 1.8, 0.9, 0, 1.75, 1.45, 0.34, c, k); g.bar(0, 1.7, 1.4, 0, 2.75, 1.75, 0.27, c, k); g.ball(0, 2.85, 1.95, 0.2, c, k, { sz: 1.9 }, 8, 6); two((s) => { g.ball(s * 0.13, 2.95, 1.9, 0.04, IRON, 0, {}, 5, 4); g.ball(s * 0.13, 3.05, 1.7, 0.07, c, k, {}, 5, 4); }); g.bar(0, 1.9, -1, 0, 1.1, -1.2, 0.06, c, k);
  g.box(0, 2.02, 0, 1.12, 0.12, 1.05, MAROON, 0, { taper: 0.8 }); g.box(0, 1.55, 0, 1.2, 0.5, 0.9, MAROON, 0, { taper: 0.96 }); for (let i = 0; i < 4; i++) two((s) => g.box(s * 0.61, 1.62, -0.33 + i * 0.22, 0.02, 0.2, 0.12, i % 2 ? "#fff" : KIND[0].color)); return g;
}
function strand(n, y0, sag, each) { const g = new Geo(); let px, py; for (let i = 0; i <= n; i++) { const t = i / n, x = -9 + 18 * t, y = y0 - Math.sin(t * PI) * sag; if (i) g.bar(px, py, 0, x, y, 0, 0.03, IRON); each(g, i, x, y); px = x; py = y; } return g; }
export const pennants = () => strand(22, 8.4, 1.5, (g, i, x, y) => { if (i < 22) g.face([[x + 0.1, y, 0], [x + 0.4, y - 0.75, 0], [x + 0.7, y, 0]], i % 4 === 3 ? "#fff" : KIND[i % 4].color, 0, true); });
export const lanterns = () => strand(12, 7.2, 1.1, (g, i, x, y) => { if (!i || i === 12) return; const c = ["#ffcf70", KIND[2].color, "#ffcf70", KIND[1].color][i % 4]; g.cyl(x, y - 0.28, 0, 0.05, 0.05, 0.28, IRON, 0, 4); g.cyl(x, y - 0.55, 0, 0.24, 0.1, 0.28, c, GLOW, 6); g.cyl(x, y - 0.9, 0, 0.1, 0.24, 0.35, c, GLOW, 6); g.ball(x, y - 0.95, 0, 0.06, "#e8b84a", 0, {}, 5, 4); });
/** The sea wall: 12 m of it. */
export function seawall() { const g = new Geo(); g.box(0, -6, 0, 0.7, 6, 12, "#d8c7a4", 0, { faces: "lr" }); g.box(0, 0, 0, 0.7, 0.75, 12, LIME); g.box(0, 0.75, 0, 0.95, 0.14, 12, "#fff7e6"); for (const z of [-3, 3]) { g.box(0, 0.85, z, 0.6, 0.5, 0.6, LIME); g.ball(0, 1.55, z, 0.24, "#fff6de", LAMP); } return g; }
export const land = () => { const g = new Geo(); for (let i = 0; i < 3; i++) g.box(0, -0.09, -4 + i * 4, 150, 0.06, 4, "#fff", TINT, { faces: "t" }); return g; };
export function street(i) { const g = new Geo(); for (const x of [-0.8, 0.8]) g.cyl(x, 0, 0, 0.05, 0.05, 2.6, "#c9ced6", 0, 6); g.box(0, 1.95, 0, 2.3, 0.62, 0.07, "#1557a8"); g.sign(R["street" + i], 0, 1.97, 0.045, 2.26, 0.58); return g; }
/** A wooden dhow, at rest or under sail. */
export function dhow(sail = false) {
  const g = new Geo(), n = 10, L = 17, ring = (i) => { const t = i / n * 2 - 1, w = 2.3 * Math.sqrt(Math.max(0.004, 1 - Math.abs(t) ** 2.6)), y = 1.3 + (t > 0 ? 2.6 * t ** 3 : 1.2 * t ** 4), z = t * L / 2; return [[-w, y, z], [-w * 0.7, 0.1, z * 0.94], [0, -0.5, z * 0.84], [w * 0.7, 0.1, z * 0.94], [w, y, z]]; };
  for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1); for (let k = 0; k < 4; k++) g.face([a[k], a[k + 1], b[k + 1], b[k]], k === 0 || k === 3 ? "#8a5530" : "#5f3a20", 0, true); g.bar(...a[0], ...b[0], 0.2, "#e9d9b8"); g.bar(...a[4], ...b[4], 0.2, "#e9d9b8"); g.face([[a[0][0], 1.1, a[0][2]], [b[0][0], 1.1, b[0][2]], [b[4][0], 1.1, b[4][2]], [a[4][0], 1.1, a[4][2]]], "#c79a62", 0, true); }
  g.bar(0, 3, L / 2 - 0.4, 0, 4.6, L / 2 + 1.4, 0.24, "#8a5530"); g.box(0, 1.1, -5, 3, 2, 3.6, "#c79a62"); g.box(0, 3.1, -5, 3.6, 0.16, 4.2, "#fff"); g.box(0, 1.9, -3.18, 2.2, 0.8, 0.04, "#ffdf9a", GLOW); g.bar(0, 1, 0.6, 0, 11, 2, 0.24, "#6b4426");
  if (sail) { g.bar(0, 3.2, 6.8, 0, 14.4, -2.6, 0.18, "#6b4426"); g.face([[0, 3.2, 6.8], [0.9, 7.5, 2.6], [0, 14.4, -2.6], [0.6, 2.8, -4.6]], "#fff8ea", 0, true); } else for (let i = 0; i <= 12; i++) { const t = i / 12, z = i < 6 ? 8.6 - t * 13.2 : 2 - (t - 0.5) * 18, y = i < 6 ? 4.4 + t * 13.2 : 11 - (t - 0.5) * 14; g.ball(0, y - Math.sin((t * 2 % 1) * PI) * 0.7, z, 0.13, "#ffe2a0", GLOW, {}, 5, 4); }
  return g;
}

/* on the road */
export const BUS = { w: 2.45, h: 3.3, len: 10.4 }, CAB = { w: 1.95, h: 1.6, len: 4.5 }, SUV = { w: 2.05, h: 2.0, len: 4.9 };
const wheel = (g, x, z, r) => { g.add(new THREE.CylinderGeometry(r, r, 0.2, 12), "#16161b", 0, { x, y: r, z, rz: PI / 2 }); g.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.22, 8), "#b9bec6", 0, { x, y: r, z, rz: PI / 2 }); };
export function bus() { // an electric city bus; its front is +z, towards the runner
  const g = new Geo(), L = BUS.len, t = "#17a7a2"; g.box(0, 0.35, 0, 2.42, 1.0, L, t); g.box(0, 1.35, 0, 2.42, 1.75, L, "#f7f9f8"); g.box(0, 3.1, 0, 2.2, 0.2, L - 0.3, "#e6ece9"); g.box(0, 0.3, 0, 2.46, 0.16, L + 0.04, "#23232b"); for (const z of [-3.2, 0, 3.2]) g.box(0, 3.27, z, 1.7, 0.03, 2.1, "#2d4a63");
  two((s) => { const ry = s > 0 ? 0 : PI, f = (x, y, w, h, c, k, d = 0.012) => g.box(x, y, s * (L / 2 + d), w, h, 0.02, c, k, { faces: s > 0 ? "f" : "b" }); f(0, 1.15, 2.2, 1.3, PANE, GLASS); g.sign(R.blind, 0, 2.55, s * (L / 2 + 0.03), 2.1, 0.44, ry); for (const x of [-0.92, 0.92]) f(x, 0.6, 0.38, 0.22, s > 0 ? "#fff3cf" : "#ff4a3a", GLOW, 0.03); f(0, 0.55, 0.7, 0.18, "#fff", 0, 0.03);
    const F = s > 0 ? "r" : "l"; g.box(s * 1.215, 1.4, 0, 0.02, 1.05, L - 0.7, PANE, GLASS, { faces: F }); for (let i = 0; i < 6; i++) g.box(s * 1.23, 1.4, -4 + i * 1.6, 0.02, 1.05, 0.12, "#23232b", 0, { faces: F }); g.sign(R.ad, s * 1.24, 0.58, 0, 5, 0.62, s * PI / 2); for (const z of [-3.6, 3.5]) wheel(g, s * 1.15, z, 0.48); }); return g;
}
function car(len, h, w, wh, cabin, front, back) { const g = new Geo(), b = h * 0.52; g.box(0, 0.32, 0, w, b, len, "#fff", TINT); g.box(0, 0.32 + b, cabin, w * 0.9, h - b - 0.32, front - back, "#fff", TINT, { taper: 0.84 }); two((s) => { g.box(0, 0.36 + b, s > 0 ? cabin + (front - back) / 2 - 0.05 : cabin - (front - back) / 2 + 0.05, w * 0.78, h - b - 0.46, 0.14, PANE, GLASS, { faces: s > 0 ? "f" : "b", taper: 0.9 }); g.box(s * w * 0.435, 0.38 + b, cabin, 0.05, h - b - 0.52, (front - back) * 0.82, PANE, GLASS, { faces: s > 0 ? "r" : "l", taper: 0.9 }); for (const z of [-len * 0.31, len * 0.31]) wheel(g, s * w * 0.47, z, wh); g.box(s * w * 0.36, 0.62, len / 2, 0.42, 0.2, 0.06, "#fff3cf", GLOW, { faces: "f" }); g.box(s * w * 0.36, 0.66, -len / 2, 0.36, 0.2, 0.06, "#ff3a2a", GLOW, { faces: "b" }); }); g.box(0, 0.5, len / 2 + 0.01, w * 0.45, 0.28, 0.03, "#2a2a30", 0, { faces: "f" }); return g; }
export function cab() { const g = car(CAB.len, 1.42, 1.86, 0.34, -0.2, 1.25, -1.35); g.box(0, 1.42, 0, 0.72, 0.22, 0.2, "#0b3b3a"); two((s) => g.sign(R.taxi, 0, 1.43, s * 0.11, 0.68, 0.2, s > 0 ? 0 : PI)); return g; }
export function suv() { const g = car(SUV.len, 1.94, 2.0, 0.44, -0.4, 1.5, -1.6); two((s) => g.box(s * 0.72, 1.94, -0.4, 0.06, 0.06, 2.4, IRON)); g.add(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 12), "#16161b", 0, { y: 1.05, z: -SUV.len / 2 - 0.1, rx: PI / 2 }); return g; }
export function ramp() { // rises to the roof of a bus: low end at +z
  const g = new Geo(), L = 7, H = BUS.h; g.face([[-1.2, 0, L / 2], [1.2, 0, L / 2], [1.2, H, -L / 2], [-1.2, H, -L / 2]], KIND[0].color); for (let i = 1; i < 7; i++) { const t = i / 7; g.add(new THREE.BoxGeometry(i % 2 ? 2.0 : 1.2, 0.05, 0.28), "#fff", 0, { y: H * t + 0.03, z: L / 2 - L * t, rx: Math.atan2(H, L) }); }
  two((s) => g.face([[s * 1.2, 0, L / 2], [s * 1.2, 0, -L / 2], [s * 1.2, H, -L / 2]], INK, 0, true)); return g;
}
export function barrier() { const g = new Geo(); for (const x of [-1, 1]) { g.box(x, 0, 0, 0.1, 1.02, 0.1, "#dfe3e8"); g.box(x, 0, 0, 0.14, 0.08, 0.7, "#30303a"); g.ball(x, 1.13, 0, 0.12, "#ff9a2a", GLOW); } for (let i = 0; i < 7; i++) g.box(-0.99 + i * 0.33, 0.68, 0, 0.33, 0.28, 0.07, i % 2 ? "#fff" : "#e8202c"); g.box(0, 0.24, 0, 2.1, 0.32, 0.06, "#ffd21f"); g.sign(R.closed, 0, 0.245, 0.04, 1.6, 0.3); return g; }
export function beam() { const g = new Geo(); for (const x of [-1.22, 1.22]) { g.cyl(x, 0, 0, 0.07, 0.07, 2.0, "#c3cad3", 0, 6); g.box(x, 0, 0, 0.4, 0.06, 0.6, INK); g.ball(x, 2.05, 0, 0.12, "#ff9a2a", GLOW); } g.box(0, 1.25, 0, 2.6, 0.66, 0.16, "#ffd21f"); g.sign(R.low, 0, 1.31, 0.09, 2.5, 0.52); return g; }
/** An exhibition stand that never got unpacked. */
export function crates() { const g = new Geo(), c = "#c79a62"; const one = (y, ry, s) => { const b = new Geo(); b.box(0, 0, 0, 2.1, 1.6, 2.1, c); for (const x of [-0.95, 0.95]) for (const z of [-1, 1]) b.box(x, 0, z, 0.24, 1.66, 0.2, "#9a7040"); for (const y of [0, 1.4]) two((s) => b.box(0, y, s * 1.04, 2.2, 0.24, 0.12, "#9a7040")); b.sign(R.crate, 0, 0.5, 1.07, 1.55, 0.62); g.put(b, 0, y, 0, ry, s); }; one(0, 0.05, 1); one(1.66, -0.12, 0.98); return g; }

/* to collect */
function medal(g, i) { g.add(new THREE.TorusGeometry(0.52, 0.07, 6, 20), KIND[i].color, GLOW); g.add(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 20), "#fffaf0", GLOW, { rx: PI / 2 }); return g; }
export const TOKENS = [
  () => { const g = medal(new Geo(), 0), c = "#ef9a00"; g.ball(0, 0.08, 0, 0.23, c, GLOW, { sz: 0.55 }, 12, 8); g.box(0, -0.24, 0, 0.2, 0.16, 0.15, c, GLOW); for (const y of [-0.27, -0.35]) g.box(0, y, 0, 0.2, 0.05, 0.17, "#6b5a48", GLOW); return g; },
  () => { const g = medal(new Geo(), 1), c = "#0a8579"; g.box(0, -0.1, 0, 0.46, 0.32, 0.13, c, GLOW); two((s) => g.box(0, -0.06, s * 0.068, 0.37, 0.23, 0.01, "#d9fbf4", GLOW)); g.box(0, -0.21, 0, 0.62, 0.08, 0.18, c, GLOW); return g; },
  () => { const g = medal(new Geo(), 2), c = "#d8362a"; [0.18, 0.32, 0.5].forEach((h, i) => g.box(-0.2 + i * 0.2, -0.26, 0, 0.14, h, 0.14, c, GLOW)); return g; },
];
export function badge() { const g = new Geo(); two((s) => g.bar(s * 0.3, 0.75, 0, s * 0.06, 0.1, 0, 0.09, MAROON, GLOW)); g.box(0, -0.62, 0, 0.62, 0.72, 0.08, "#fff", GLOW); two((s) => g.sign(R.bag, 0, -0.55, s * 0.045, 0.5, 0.5, s > 0 ? 0 : PI)); return g; }
/** The falcon in two parts, so its wings can beat. It flies the way people run, towards -z. */
export function falconBody() { const g = new Geo(), b = "#7a5230"; g.ball(0, 0, 0, 0.2, b, 0, { sz: 2 }, 9, 7); g.ball(0, -0.05, -0.05, 0.17, "#f3e6cd", 0, { sz: 1.8 }, 8, 6); g.ball(0, 0.1, -0.42, 0.14, "#5a3a22", 0, {}, 8, 6); g.add(new THREE.ConeGeometry(0.05, 0.14, 5), "#ffc83d", 0, { y: 0.07, z: -0.58, rx: -PI / 2 }); two((s) => { g.ball(s * 0.1, 0.14, -0.49, 0.03, "#111", 0, {}, 5, 4); g.bar(s * 0.08, -0.12, 0.05, s * 0.12, -0.36, 0, 0.05, "#ffc83d"); }); g.face([[-0.1, 0.02, 0.3], [0.1, 0.02, 0.3], [0.24, 0, 0.85], [-0.24, 0, 0.85]], b, 0, true); return g; }
export function falconWing() { const g = new Geo(); g.face([[0.1, 0.04, -0.2], [0.75, 0.06, -0.32], [0.75, 0.04, 0.16], [0.1, 0.02, 0.26]], "#7a5230", 0, true); g.face([[0.75, 0.06, -0.32], [1.6, 0.02, 0.1], [1.2, 0.02, 0.2], [0.75, 0.04, 0.16]], "#4f331d", 0, true); return g; }
export const falcon = () => { const g = new Geo(); g.put(falconBody(), 0, 0, 0); g.put(falconWing(), 0, 0, 0); const w = falconWing(); for (let i = 0; i < w.p.length; i += 3) { w.p[i] *= -1; w.n[i] *= -1; } g.put(w, 0, 0, 0); return g; };
export const horn = () => { const g = new Geo(); g.add(new THREE.ConeGeometry(0.085, 0.5, 8), KIND[0].color, GLOW, { y: 0.25 }); for (let i = 0; i < 3; i++) g.add(new THREE.TorusGeometry(0.075 - i * 0.02, 0.014, 4, 8), "#fff", GLOW, { y: 0.08 + i * 0.13, rx: PI / 2 }); return g; };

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
  const g = new Geo(), H = 2.42, top = 6.75 + H + 0.35; for (const x of [-6.7, 6.7]) { g.box(x, 0, 0, 0.9, top + 0.3, 1.2, BRAND.strip); g.box(x, 0, 0, 1.6, 0.6, 1.8, INK); }
  g.box(0, 5.2, 0, 14.2, top - 5.2, 0.8, BRAND.ground); g.box(0, top, 0, 14.6, 0.3, 1.2, BRAND.strip); two((s) => { const ry = s > 0 ? 0 : PI; logo(g, 0, 6.75, s * 0.44, 12.4, H, ry); g.sign(R.day, 0, 5.3, s * 0.45, 12.4, 1.21, ry); g.box(0, 5.2, s * 0.42, 12.5, 1.4, 0.03, BRAND.strip); }); return g;
}
/** A tall flag with the logo on it. */
export function eventFlag() { const g = new Geo(); g.cyl(0, 0, 0, 0.32, 0.26, 0.22, INK, 0, 10); g.cyl(0, 0, 0, 0.06, 0.05, 6.3, "#e9e9ee", 0, 6); g.box(0.72, 0.9, 0, 1.24, 5.3, 0.05, BRAND.ground); g.box(0.72, 0.9, 0, 1.24, 0.3, 0.07, BRAND.strip); two((s) => upright(g, 0.72, 1.3, s * 0.035, 0.94, 4.8, s > 0 ? 0 : PI)); g.box(0.68, 6.2, 0, 1.3, 0.07, 0.07, "#e9e9ee"); return g; }
/** A board beside the road. */
export function eventBoard() { const g = new Geo(), h = 1.15, w = h * ASPECT; for (const s of [-1, 1]) g.box(s * w * 0.36, 0, 0, 0.18, 1, 0.18, INK); g.box(0, 0.9, 0, w + 0.24, h + w * 0.098 + 0.24, 0.26, BRAND.strip); two((s) => { const ry = s > 0 ? 0 : PI; logo(g, 0, 1.02 + w * 0.098, s * 0.17, w, h, ry); g.sign(R.day, 0, 1.0, s * 0.16, w, w * 0.098, ry); }); return g; }
/** The logo on the road, read by the runner. */
export function roadMark() { const g = new Geo(), [u0, v0, u1, v1] = R.event, c = new THREE.Color("#fff"), w = 4.1, l = 2.7; [[-w, 0, u0, v0], [w, 0, u1, v0], [w, -l, u1, v1], [-w, -l, u0, v1]].forEach(([x, z, u, v]) => g.vert(x, 0.03, z, 0, 1, 0, c, u, v, 10)); g.i.push(0, 1, 2, 0, 2, 3); return g; }

/* the landmarks */
/** An eight-pointed star made of two square rings. */
const star = (g, r, t, hex, fx, o) => two((s) => g.add(new THREE.TorusGeometry(r, t, 4, 4), hex, fx, { ...o, rz: s > 0 ? 0 : PI / 4 }));
export function gate(i) { // over the whole street
  const g = new Geo(), c = KIND[i % 3].color; for (const x of [-5.3, 5.3]) { g.box(x, 0, 0, 1.1, 7.9, 1.1, MAROON); g.box(x, 0, 0, 1.7, 0.6, 1.7, INK); two((s) => { for (let y = 0; y < 7; y++) g.face([[x - 0.55, 0.8 + y * 0.75, s * 0.57], [x + 0.35, 1.17 + y * 0.75, s * 0.57], [x - 0.55, 1.55 + y * 0.75, s * 0.57]], "#fff", 0, true); }); g.ball(x, 8.35, 0, 0.5, c, GLOW, {}, 10, 8); }
  g.box(0, 5.9, 0, 12, 2.2, 1.0, INK); two((s) => { const ry = s > 0 ? 0 : PI; g.sign(R["gate" + i], 0, 6.35, s * 0.52, 11, 1.6, ry); g.sign(R.sadu, 0, 5.9, s * 0.53, 12, 0.45, ry); }); star(g, 1.5, 0.2, c, GLOW, { y: 9.6 }); star(g, 0.85, 0.14, "#fff", GLOW, { y: 9.6 }); return g;
}
/** The National Museum of Qatar: a desert rose of leaning discs, along the left of the road. Its length is z. */
export function museum() {
  const g = new Geo(), disc = (x, y, z, r, rx, rz, i) => { g.add(new THREE.CylinderGeometry(r, r * 0.93, r * 0.05, 30), i % 3 ? "#ecd9b6" : "#e2caa0", 0, { x, y: y + r * 0.02, z, rx, rz }); g.add(new THREE.CylinderGeometry(r * 0.93, r, r * 0.05, 30), i % 3 ? "#f3e4c6" : "#ead5ae", 0, { x, y: y - r * 0.02, z, rx, rz }); };
  for (let i = 0; i < 46; i++) { const z = -58 + (i / 45) * 116, k = 1 - Math.abs(z) / 80, r = 5.5 + rnd(i) * 8.5 * k, x = -(rnd(i + 90) * 17) + 1, flat = i % 3 === 0; disc(x, flat ? 4 + rnd(i + 30) * 12 * k : 2.5 + r * 0.42, z, r, flat ? (rnd(i + 9) - 0.5) * 0.5 : (rnd(i + 9) - 0.5) * 1.1, flat ? (rnd(i + 5) - 0.5) * 0.6 : PI / 2 + (rnd(i + 5) - 0.5) * 1.1, i); }
  g.box(-8, 0, 0, 14, 6, 90, "#d8bd92"); g.box(-0.9, 0.4, 0, 0.1, 3.4, 84, PANE, GLASS, { faces: "r" }); return g;
}
/** The Museum of Islamic Art on its island. */
export function islamicArt() {
  const g = new Geo(), s = "#f3e7cc", s2 = "#e9d9b6"; g.box(0, -6, 0, 74, 6.6, 74, "#cdbb94"); g.box(0, 0.6, 0, 62, 5, 62, s2); g.box(0, 5.6, 0, 46, 10, 46, s); two((a) => two((b) => g.box(a * 19, 5.6, b * 19, 13, 6, 13, s2))); g.box(0, 15.6, 0, 34, 8, 34, s2, 0, { ry: PI / 4, taper: 0.94 }); g.box(0, 23, 0, 25, 7, 25, s); g.box(0, 30, 0, 19, 6, 19, s2, 0, { ry: PI / 4 }); g.box(0, 36, 0, 13, 9, 13, s); g.box(0, 45, 0, 13.6, 0.8, 13.6, s2);
  for (let a = 0; a < 4; a++) { const ry = a * PI / 2, co = Math.cos(ry), si = Math.sin(ry); two((q) => { g.add(new THREE.CircleGeometry(1.9, 14, 0, PI), "#3a4a55", GLASS, { x: q * 2.7 * co + 6.56 * si, y: 40, z: -q * 2.7 * si + 6.56 * co, ry }); }); for (let i = -3; i <= 3; i++) g.box(i * 5.6 * co + 23.05 * si, 7.5, -i * 5.6 * si + 23.05 * co, 1.2, 5, 0.08, PANE, GLASS, { ry, faces: "f" }); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; g.cyl(Math.cos(a) * 34, 0.6, Math.sin(a) * 34, 0.25, 0.2, 5, "#9c7a54", 0, 5); g.add(new THREE.ConeGeometry(2, 1.4, 7), PALM, 0, { x: Math.cos(a) * 34, y: 6, z: Math.sin(a) * 34 }); } return g;
}
/** The spiral tower beside the souq. */
export function spiral() {
  const g = new Geo(), n = 150, s = "#ecd9b2"; g.box(0, 0, 0, 20, 9, 20, s); for (let i = 0; i < 8; i++) g.box(-8.75 + i * 2.5, 9, 9.7, 1.3, 1.2, 0.6, s, 0, { taper: 0.5 }); for (let i = 0; i < 7; i++) g.cyl(0, 9 + i * 4.6, 0, 6.2 - i * 0.62, 5.8 - i * 0.62, 4.7, i % 2 ? "#f3e4c6" : s, 0, 24);
  for (let i = 0; i < n; i++) { const t = i / n, a = t * PI * 2 * 5, r = 6.9 - t * 4.1, y = 9 + t * 31; g.box(Math.sin(a) * r, y, Math.cos(a) * r, 1.7, 1.5, 1.5, "#fff4da", 0, { ry: a }); } g.cyl(0, 41, 0, 1.7, 1.5, 4.4, s, 0, 12); g.add(new THREE.SphereGeometry(1.7, 14, 7, 0, PI * 2, 0, PI / 2), "#fff4da", 0, { y: 45.4, sy: 1.3 }); g.cyl(0, 47.4, 0, 0.12, 0.05, 2, "#e8b84a", 0, 5); return g;
}
/** The Pearl Monument on the Corniche: an open oyster with its pearl. */
export function pearl() {
  const g = new Geo(), shell = (o) => { const c = new THREE.SphereGeometry(4, 22, 7, 0, PI * 2, 0, 1.1); g.add(c, "#e6cfae", 0, o); const f = c.clone(), i = f.index.array, n = f.attributes.normal.array; for (let j = 0; j < i.length; j += 3) [i[j], i[j + 1]] = [i[j + 1], i[j]]; for (let j = 0; j < n.length; j++) n[j] *= -1; g.add(f, "#fff6ea", 0, o); };
  g.cyl(0, 0, 0, 7, 7, 0.7, LIME, 0, 28); g.cyl(0, 0.7, 0, 6.5, 6.5, 0.05, "#5fc4d6", GLASS, 28); g.cyl(0, 0.7, 0, 2.6, 1.6, 1.6, "#d8c7a4", 0, 14); shell({ y: 6.1, rx: PI, sx: 1.1 }); shell({ y: 6.74, z: -0.42, rx: -1.13, sx: 1.1 }); g.ball(0, 4.2, 0.4, 1.35, "#fffaf2", GLOW, {}, 16, 12); return g;
}
/** Doha Tower: a cylinder in a metal lattice, under a dome. */
export function dohaTower() { const g = new Geo(), h = 88, r = 11; g.add(new THREE.CylinderGeometry(r, r, h, 32, 1, true), "#fff", LATTICE, { y: h / 2, um: 1, vm: h }); g.add(new THREE.SphereGeometry(r, 32, 10, 0, PI * 2, 0, PI / 2), "#fff", LATTICE, { y: h, sy: 0.95, vm: 12 }); g.cyl(0, h + r * 0.9, 0, 0.5, 0.05, 15, "#e8e2d8", 0, 6); g.cyl(0, 0, 0, r + 3, r + 3, 2, "#e8e2d8", 0, 28); return g; }
/** Tornado Tower: wide, narrow, wide again. */
export function tornado() { const g = new Geo(), pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(8.6 + 5.4 * Math.pow(Math.abs(t - 0.52) / 0.52, 2), t * 86)); } g.add(new THREE.LatheGeometry(pts, 36), "#fff", DIAGRID, { vm: 86 }); g.cyl(0, 86, 0, 13, 12.4, 1.2, "#e8edf0", 0, 28); for (let i = 0; i < 5; i++) g.cyl(-4 + i * 2, 87, (i % 2) * 3 - 1.5, 0.14, 0.06, 6 + (i % 3) * 3, "#e8edf0", 0, 5); return g; }
/** A tower that turns as it climbs. */
export function twist() { const g = new Geo(), n = 26; for (let i = 0; i < n; i++) { const w = 19 - i * 0.16; g.box(0, i * 3.5, 0, w, 3.2, w, "#d6eef2", CURTAIN, { ry: i * 0.045 }); g.box(0, i * 3.5 + 3.1, 0, w + 0.5, 0.42, w + 0.5, "#f7f2e8", 0, { ry: i * 0.045 }); } return g; }
/** Two towers with slanted tops, joined at the foot. */
export function twins() { const g = new Geo(); two((s) => { g.box(s * 13, 0, 0, 15, 78, 15, "#cfe0f2", CURTAIN); g.face([[s * 5.5, 78, 7.5], [s * 20.5, 78, 7.5], [s * 20.5, 78, -7.5], [s * 5.5, 78, -7.5]], "#e8edf0"); const a = s * 5.5, b = s * 20.5; for (const z of [7.5, -7.5]) g.face([[a, 78, z], [b, 78, z], [b, 93, z]], "#cfe0f2", 0, true); g.face([[a, 78, 7.5], [b, 93, 7.5], [b, 93, -7.5], [a, 78, -7.5]], "#e8edf0", 0, true); g.face([[b, 78, 7.5], [b, 93, 7.5], [b, 93, -7.5], [b, 78, -7.5]], "#b7cbe0", 0, true); }); g.box(0, 0, 0, 44, 10, 20, "#f2ece0", PUNCH); return g; }
/** The Doha Exhibition and Convention Center: glass halls under one great flat roof, and the stage in front of it. */
export function venue() {
  const g = new Geo(), k = KIND.map((c) => c.color); g.box(0, 0, -24, 92, 17, 26, "#fff", CURTAIN); g.box(0, 17, -20, 112, 2.2, 44, "#f7f2e8"); g.box(0, 16.7, -20, 108, 0.3, 41, "#ffe2b0", GLOW, { faces: "u" }); for (let i = 0; i < 8; i++) { const x = -49 + i * 14; if (Math.abs(x) > 14) { g.bar(x, 0, -4, x - 3, 17, -1, 0.8, "#f7f2e8"); g.bar(x, 0, -4, x + 3, 17, -1, 0.8, "#f7f2e8"); } }
  two((s) => { logo(g, s * 31, 8, -10.6, 24, 6.1); g.sign(R.sadu, s * 31, 7.2, -10.6, 24, 0.9); });
  g.box(0, 0, -4, 24, 1.3, 9, INK); g.sign(R.sadu, 0, 0.1, 0.53, 23.8, 1.1); g.box(0, 1.3, -7.8, 24, 12, 0.6, "#5a1230"); for (let i = 0; i < 3; i++) star(g, 9.6 - i * 1.5, 0.42, k[i], GLOW, { y: 7.2, z: -7.2 + i * 0.35 }); g.box(0, 4.1, -5.4, 13.4, 3.6, 0.3, INK); logo(g, 0, 4.3, -5.22, 12.6, 3.2);
  for (const x of [-10.6, 10.6]) { g.box(x, 1.3, -2, 1.7, 3.4, 1.5, "#16161b"); for (const y of [2.1, 3.7]) g.add(new THREE.CircleGeometry(0.55, 14), "#5a5a68", 0, { x, y, z: -1.23 }); } for (let i = 0; i < 21; i++) g.ball(-11.5 + i * 1.15, 1.35, 0.45, 0.14, "#fff0c0", GLOW, {}, 5, 4);
  two((s) => { for (let i = 0; i < 3; i++) { const x = s * 16, z = 4 + i * 8; g.box(x, 0, z, 3.4, 1.05, 1.6, "#fff"); g.box(x, 0, z - 1.4, 3.4, 3, 0.15, k[i]); g.sign(R.sadu, x, 2.5, z - 1.31, 3.4, 0.4); g.box(x, 1.05, z, 1, 0.65, 0.08, "#23232b"); } }); return g;
}
export function finishArch() { const g = new Geo(); for (const x of [-5.2, 5.2]) g.box(x, 0, 0, 0.7, 6, 0.7, "#fff"); g.box(0, 5.4, 0, 11.2, 1.5, 0.6, INK); g.sign(R.finish, 0, 5.5, 0.32, 10.8, 1.3); return g; }
/** Doha far away: a haze of rooftops and well-known outlines that never gets closer. */
export function skyline() {
  const g = new Geo(), at = (a, r = 560) => [Math.sin(a) * r, -Math.cos(a) * r];
  for (let i = 0; i < 130; i++) { const a = -1.5 + 3 * (i / 130), [x, z] = at(a, 540 + rnd(i) * 60), near = Math.exp(-((a - 0.12) ** 2) * 9), w = 14 + rnd(i + 9) * 16, h = 86 + rnd(i + 50) * 14 + rnd(i + 70) ** 2 * 120 * near; g.box(x, -90, z, w, h, w, "#fff", 0, { ry: -a, faces: "fblrt" }); }
  const put = (f, a, s) => { const [x, z] = at(a, 520); g.put(f, x, -40, z, -a, s); }; put(dohaTower(), 0.05, 1.15); put(tornado(), 0.2, 1.15); put(twist(), -0.09, 1.2); put(twins(), 0.36, 1.05); put(tower(20, 104, 1), -0.22, 1.05); put(tower(18, 92, 2), 0.13, 1.1); put(tower(22, 98, 1), 0.47, 1); put(tower(18, 84, 0), -0.32, 1); return g;
}
