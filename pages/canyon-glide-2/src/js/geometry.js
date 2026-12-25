// Every shape in the game is made here from a few numbers: rocks, plants, gates. No model files.
import * as THREE from "three";
import { noise3, rng, lerp } from "./util.js";

/** Joins geometries, each painted one colour (or [bottom, top]), into one with vertex colours. */
export function join(parts) {
  const pos = [], nor = [], col = [], idx = [], c0 = new THREE.Color(), c1 = new THREE.Color();
  for (const [g, colour, m] of parts) {
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal, base = pos.length / 3;
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, two = Array.isArray(colour);
    c0.set(two ? colour[0] : colour); c1.set(two ? colour[1] : colour);
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - y0) / Math.max(0.001, y1 - y0);
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(lerp(c0.r, c1.r, t), lerp(c0.g, c1.g, t), lerp(c0.b, c1.b, t));
    }
    if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < p.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx);
  return out;
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** An indexed ball of triangles, so its normals can be smooth after it is pushed about. */
function ball(detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join();
    if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
    idx.push(seen.get(k));
  }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx);
  return o;
}
export function rockGeo(seed, detail = 3, squash = 0.75) {
  const g = ball(detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let r = 1 + 0.34 * noise3(x * 1.1 + seed, y * 1.1, z * 1.1) + 0.16 * noise3(x * 2.7, y * 2.7 + seed, z * 2.7);
    // planes cut off the bulges, which is what makes a boulder and not a potato
    const cut = 0.82 + 0.12 * noise3(seed, x * 0.6, z * 0.6); r = Math.min(r, cut / Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
    p.setXYZ(i, x * r, y * r * squash, z * r);
  }
  g.computeVertexNormals();
  return g;
}
/** A free-standing spire, 1 high, about 1 in radius, wider at the foot and banded like the walls. */
export function spireGeo(seed) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 18, 26, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i);
    const band = 0.07 * noise3(seed, y * 15, 2.2) + 0.05 * noise3(x + seed, y * 26, z);
    const r = 1.0 - 0.34 * y + 0.5 * Math.exp(-y * 14) + band * 2 + 0.42 * noise3(x * 1.4 + seed, y * 2.6, z * 1.4) + 0.16 * noise3(x * 3.4, y * 8 + seed, z * 3.4) - 0.7 * Math.pow(y, 14);
    p.setXYZ(i, x * r + 0.2 * noise3(seed, y * 3, 0) * y, y, z * r);
  }
  g.computeVertexNormals();
  return g;
}
const cyl = (r0, r1, h, n = 6) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, true); g.translate(0, h / 2, 0); return g; };
export function pineGeo() {
  const parts = [[cyl(0.09, 0.05, 0.4), "#3a2a22"]];
  for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(0.36 - i * 0.075, 0.42, 8, 1, true); parts.push([g, ["#1d3a35", i > 1 ? "#dfeaf6" : "#6f9490"], M(0, 0.38 + i * 0.19, 0, 0, i * 0.7)]); }
  return join(parts);
}
export function cactusGeo() {
  const arm = (x, y, h, s) => [[cyl(0.045, 0.045, 0.2, 7), "#4a6a3a", M(x * 0.2, y, 0, 0, 0, -s * 1.57)], [cyl(0.05, 0.04, h, 7), ["#44643a", "#7d9a52"], M(x, y - 0.02, 0)]];
  return join([[cyl(0.085, 0.065, 1, 8), ["#3f5c36", "#86a35a"]], [new THREE.SphereGeometry(0.065, 8, 4), "#86a35a", M(0, 1, 0)], ...arm(0.22, 0.42, 0.34, 1), ...arm(-0.2, 0.56, 0.26, -1)]);
}
export function bushGeo(a, b, seed) {
  const g = ball(1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = 1 + 0.5 * noise3(p.getX(i) * 2 + seed, p.getY(i) * 2, p.getZ(i) * 2); p.setXYZ(i, p.getX(i) * r, p.getY(i) * r * 0.7 + 0.3, p.getZ(i) * r); }
  g.computeVertexNormals(); return join([[g, [a, b]]]);
}
export function treeGeo(seed) {
  const r = rng(seed), parts = [[cyl(0.05, 0.03, 0.75, 5), ["#4c4234", "#6b5d48"]]];
  for (let i = 0; i < 3; i++) {
    const g = ball(1), p = g.attributes.position, q = seed + i * 7;
    for (let k = 0; k < p.count; k++) { const f = 1 + 0.55 * noise3(p.getX(k) * 1.8 + q, p.getY(k) * 1.8, p.getZ(k) * 1.8); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); }
    g.computeVertexNormals();
    parts.push([g, ["#17401d", ["#5e9a34", "#7fb23c", "#4c8a3a"][i % 3]], M((r() - 0.5) * 0.34, 0.66 + r() * 0.26, (r() - 0.5) * 0.34, 0, 0, 0, 0.27 + r() * 0.08, 0.17 + r() * 0.05)]);
  }
  return join(parts);
}
export function palmGeo() {
  const parts = [];
  let x = 0; for (let i = 0; i < 5; i++) { parts.push([cyl(0.035 - i * 0.003, 0.032 - i * 0.003, 0.19, 5), "#7a6a4e", M(x, i * 0.175, 0, 0, 0, -0.05 * i)]); x += 0.009 * i * 1.2; }
  for (let i = 0; i < 9; i++) {
    const g = new THREE.PlaneGeometry(0.13, 0.56, 2, 5), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 0.56 + 0.5, wx = p.getX(k) * Math.sin(Math.PI * (0.12 + t * 0.86)); p.setXYZ(k, wx, 0.12 * Math.sin(t * 2.6) - 0.26 * t * t - Math.abs(wx) * 0.5, t * 0.56); }
    g.computeVertexNormals(); parts.push([g, ["#2c6428", "#8cc04a"], M(x, 0.88, 0, 0, i * 0.698, 0)]);
  }
  return join(parts);
}
export function crystalGeo() {
  const parts = [], r = rng(5);
  for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(0.12 + r() * 0.1, 0.6 + r() * 0.8, 5, 1); g.translate(0, 0.3, 0); parts.push([g, "#ffffff", M((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4, (r() - 0.5) * 1.1, r() * 6, (r() - 0.5) * 1.1)]); }
  return join(parts);
}
/** A six-sided hoop standing up, facing along z, radius 1. */
export function hexGeo(tube, sides = 4, flat = 1) {
  const pos = [], idx = [], n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 6;
    for (let j = 0; j < sides; j++) { const b = (j / sides) * Math.PI * 2 + Math.PI / 4, rr = 1 + (Math.cos(b) * tube) / Math.cos(Math.PI / 6); pos.push(Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(b) * tube * flat); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = ((i + 1) % n) * sides + j, d = ((i + 1) % n) * sides + ((j + 1) % sides); idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
