// Every shape in the park is made here from a few numbers. No model files.
import * as THREE from "three";
import { noise3, rng, lerp } from "./util.js";

/** Joins geometries, each painted one colour (or [bottom, top]), into one with vertex colours. */
export function join(parts) {
  const pos = [], nor = [], col = [], idx = [], c0 = new THREE.Color(), c1 = new THREE.Color();
  for (const [g, colour, m] of parts) {
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal, base = pos.length / 3; g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, two = Array.isArray(colour); c0.set(two ? colour[0] : colour); c1.set(two ? colour[1] : colour);
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / Math.max(0.001, y1 - y0); pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(lerp(c0.r, c1.r, t), lerp(c0.g, c1.g, t), lerp(c0.b, c1.b, t)); }
    if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < p.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx); return out;
}
export const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r0, r1, h, n = 6, open = true) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, open); g.translate(0, h / 2, 0); return g; };

function ball(detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join(); if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(seen.get(k)); }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
}
function blob(seed, k = 1.8, amp = 0.5) { const g = ball(1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + amp * noise3(p.getX(i) * k + seed, p.getY(i) * k, p.getZ(i) * k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; }

// ---- plants, 1 high ----
export function treeGeo(seed) { const r = rng(seed), parts = [[cyl(0.045, 0.03, 0.6, 5), ["#4c3c2c", "#6b5842"]]]; for (let i = 0; i < 5; i++) { const a = i * 2.4; parts.push([blob(seed + i * 7), ["#1f4a1c", ["#6fa53a", "#8ab844", "#5b9434"][i % 3]], M(Math.cos(a) * 0.17 * (i > 0), 0.52 + r() * 0.3 + (i === 0 ? 0.12 : 0), Math.sin(a) * 0.17 * (i > 0), 0, 0, 0, 0.2 + r() * 0.07, 0.17 + r() * 0.05)]); } return join(parts); }
export function poplarGeo() { return join([[cyl(0.03, 0.02, 0.3, 5), "#5b4836"], [blob(4, 1.6, 0.35), ["#24501f", "#86a83c"], M(0, 0.54, 0, 0, 0, 0, 0.13, 0.46)]]); }
export function pineGeo() { const parts = [[cyl(0.035, 0.02, 0.4, 5), "#3a2a22"]]; for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.25 - i * 0.043, 0.3, 9, 1, true); parts.push([g, ["#1d3f38", i > 0 ? "#e6f0fa" : "#7f9f9c"], M(0, 0.27 + i * 0.155, 0, 0, i * 0.7)]); } return join(parts); }
export function palmGeo() {
  const parts = []; let x = 0; for (let i = 0; i < 5; i++) { parts.push([cyl(0.03 - i * 0.003, 0.027 - i * 0.003, 0.19, 5), "#7a6a4e", M(x, i * 0.175, 0, 0, 0, -0.05 * i)]); x += 0.009 * i * 1.2; }
  for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(0.13, 0.5, 2, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 0.5 + 0.5, wx = p.getX(k) * Math.sin(Math.PI * (0.12 + t * 0.86)); p.setXYZ(k, wx, 0.12 * Math.sin(t * 2.6) - 0.26 * t * t - Math.abs(wx) * 0.5, t * 0.5); } g.computeVertexNormals(); parts.push([g, ["#2c6428", "#8cc04a"], M(x, 0.88, 0, 0, i * 0.698, 0)]); }
  return join(parts);
}
export function bushGeo() { return join([[blob(8, 2, 0.5), ["#234d20", "#7aa63e"], M(0, 0.35, 0, 0, 0, 0, 1, 0.7)]]); }
export function rockGeo(seed) { const g = blob(seed, 1.2, 0.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.min(1, 0.85 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z))); p.setXYZ(i, x * r, y * r * 0.75, z * r); } g.computeVertexNormals(); return join([[g, ["#4f5468", "#eef4ff"]]]); }

// ---- people ----
/** One person, 1.75 m high. aArm marks what waves. The shirt is white, to be tinted. */
export function personGeo(up) {
  const parts = [[box(0.34, 0.8, 0.22).translate(0, 0.4, 0), "#2a3040"], [cyl(0.2, 0.25, 0.62, 7, false), "#ffffff", M(0, 0.78, 0, 0, 0, 0, 1, 1, 0.7)], [new THREE.SphereGeometry(0.14, 8, 6), "#d9a27c", M(0, 1.58, 0)], [new THREE.SphereGeometry(0.15, 8, 4, 0, 6.3, 0, 1.5), "#2b1d16", M(0, 1.61, 0.01)]], n0 = parts.length, r = up ? 2.75 : 0.35;
  parts.push([cyl(0.055, 0.045, 0.62, 5), "#d9a27c", M(0.24, 1.3, 0, 0, 0, Math.PI - r)], [cyl(0.055, 0.045, 0.62, 5), "#d9a27c", M(-0.24, 1.3, 0, 0, 0, Math.PI + r)]);
  const sizes = parts.map((p) => p[0].attributes.position.count), g = join(parts), a = new Float32Array(g.attributes.position.count); let k = 0; sizes.forEach((s, i) => { for (let j = 0; j < s; j++, k++) a[k] = i >= n0 && up ? Math.max(0, g.attributes.position.getY(k) - 1.3) * (i === n0 ? 1 : -1) : 0; }); g.setAttribute("aArm", new THREE.BufferAttribute(a, 1)); return g;
}

// ---- buildings and park things ----
/** A long hall with a curved roof, 1 by 1 by 1: roof shell with ribs; its glass is the facade box inside it. */
export function vaultGeo() {
  const pos = [], idx = [], n = 14, half = 0.5; for (let j = 0; j <= 1; j++) for (let k = 0; k < 2; k++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, r = k ? 1 : 0.93; pos.push(-Math.cos(a) * half * r * 1.06, Math.sin(a) * r, (j - 0.5) * 1.04); }
  const w = n + 1, q = (a, b, c, d) => idx.push(a, b, c, c, b, d); for (let i = 0; i < n; i++) { q(w + i, w * 3 + i, w + i + 1, w * 3 + i + 1); q(i, i + 1, w * 2 + i, w * 2 + i + 1); q(i, w + i, i + 1, w + i + 1); q(w * 2 + i, w * 2 + i + 1, w * 3 + i, w * 3 + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
export function tentGeo() { const g = new THREE.CylinderGeometry(0.06, 1, 1, 8, 5, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, r = Math.pow(1 - y, 1.7) + 0.03, a = Math.atan2(p.getZ(i), p.getX(i)); p.setXYZ(i, Math.cos(a) * r, 0.42 + y * 0.8, Math.sin(a) * r); } g.computeVertexNormals(); return join([[g, "#ffffff"], ...[0, 1, 2, 3].map((i) => [cyl(0.02, 0.02, 0.45, 4), "#c8ccd6", M(Math.cos(i * 1.57 + 0.78) * 0.94, 0, Math.sin(i * 1.57 + 0.78) * 0.94)]), [cyl(0.012, 0.012, 0.25, 4), "#c8ccd6", M(0, 1.2, 0)]]); }
export const boxGeo = () => box(1, 1, 1).translate(0, 0.5, 0);
export function poleGeo() { return join([[cyl(0.11, 0.06, 1, 6), "#3a4050"]]); }
export function flagGeo() { const g = new THREE.PlaneGeometry(1, 1, 8, 1); g.translate(0.5, -0.5, 0); return g; }
/** The big wheel: rim, spokes; radius 1, facing z. */
export function wheelGeo() {
  const parts = []; for (const z of [-0.06, 0.06]) { parts.push([new THREE.TorusGeometry(1, 0.012, 5, 60), "#ffffff", M(0, 0, z)], [new THREE.TorusGeometry(0.86, 0.007, 4, 48), "#ffffff", M(0, 0, z)]); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; parts.push([box(0.008, 1, 0.008).translate(0, 0.5, 0), "#e8ecf4", M(0, 0, z, 0, 0, a)]); } }
  parts.push([new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12).rotateX(Math.PI / 2), "#ffffff"]); return join(parts);
}
export function strutGeo(a, b, r) { const v = new THREE.Vector3().subVectors(b, a), g = cyl(r, r * 0.8, v.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(a.x, a.y, a.z); return g; }

// ---- on the track ----
/** The conference badge: a rounded card in a clip, on a loop of ribbon. Card white, to be tinted; about 1.1 high. */
export function badgeGeo() {
  const s = new THREE.Shape(), w = 0.3, h = 0.4, r = 0.07; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const card = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -0.025), strap = (x) => { const g = box(0.07, 0.62, 0.02); return [g, "#8fe4ff", M(x * 0.17, 0.72, 0, 0, 0, x * 0.5)]; };
  return join([[card, "#ffffff"], [box(0.16, 0.1, 0.09), "#9aa4b8", M(0, 0.43, 0)], strap(1), strap(-1), [box(0.42, 0.16, 0.07), "#ff6a2b", M(0, 0.24, 0)], [box(0.32, 0.05, 0.07), "#26324a", M(0, -0.06, 0)], [box(0.22, 0.04, 0.07), "#26324a", M(0, -0.17, 0)]]);
}
export function ringGeo(w, h, t, d) { const s = new THREE.Shape(); const rr = (p, a, b, r) => { p.moveTo(-a + r, -b); p.lineTo(a - r, -b); p.quadraticCurveTo(a, -b, a, -b + r); p.lineTo(a, b - r); p.quadraticCurveTo(a, b, a - r, b); p.lineTo(-a + r, b); p.quadraticCurveTo(-a, b, -a, b - r); p.lineTo(-a, -b + r); p.quadraticCurveTo(-a, -b, -a + r, -b); }; rr(s, w, h, 0.35); const k = new THREE.Path(); rr(k, w - t, h - t, 0.35 - t * 0.5); s.holes.push(k); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -d / 2); }
/** A solid drawn through rounded-rectangle sections [z, y, half width, half height, corner]. */
export function loft(sections, n = 20, power = 3.2) {
  const pos = [], idx = []; for (const [z, y, w, h, p = power] of sections) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * w, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * h, z); }
  for (let j = 0; j < sections.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); idx.push(a, a + n, b, b, a + n, b + n); }
  for (const j of [0, sections.length - 1]) { const [z, y] = sections[j], k = pos.length / 3; pos.push(0, y, z); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); j ? idx.push(k, b, a) : idx.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
