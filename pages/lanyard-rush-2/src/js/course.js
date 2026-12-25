// What stands on the track: gates with three lanes, badges to catch, low beams and swinging signs. A small pool of each
// is moved to wherever the train is.
import * as THREE from "three";
import { hook, glowMaterial } from "./materials.js";
import { markTexture } from "./signs.js";
import { basis, LANE } from "./train.js";
import { frame } from "./track.js";
import * as G from "./geometry.js";
const M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), O = frame();
const PAY = { 0: ["#ff2f2a", 2.2], 100: ["#28d6c0", 1.7], 300: ["#ffb01e", 3] };
export class Course {
  constructor(scene) {
    const add = (g, m, n, shadow, tint) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = !!shadow; im.count = 0; if (tint) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); scene.add(im); return im; }, paint = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), null, "course"), light = () => glowMaterial("#ffffff", 1);
    const post = (x, h) => [G.box(0.2, h, 0.2), "#2a2f42", G.M(x, h / 2 - 0.4, 0)];
    this.truss = add(G.join([post(-4.35, 5.6), post(4.35, 5.6), [G.box(9, 0.34, 0.34), "#2a2f42", G.M(0, 5.05, 0)], [G.box(9.2, 0.14, 0.14), "#2a2f42", G.M(0, -0.45, 0)]]), paint, 10, true);
    this.ring = add(G.ringGeo(1.16, 1.75, 0.11, 0.22), light(), 30, false, true);
    this.film = add(new THREE.PlaneGeometry(2.1, 3.3), hook(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.17, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }), null, "film"), 30, false, true);
    this.bars = add(G.join([[G.box(3.6, 0.22, 0.14), "#ff3028", G.M(0, 0, 0, 0, 0, 0.98)], [G.box(3.6, 0.22, 0.14), "#fff4ec", G.M(0, 0, 0.02, 0, 0, -0.98)]]), paint, 20, true);
    this.marks = [0, 100, 300].map((_, i) => add(new THREE.PlaneGeometry(1.25, 1.25), glowMaterial("#ffffff", 1, { map: markTexture(i), transparent: true, depthWrite: false }), 20, false, true));
    const stripes = []; for (let i = 0; i < 12; i++) stripes.push([G.box(0.75, 0.42, 0.42), i % 2 ? "#ff2f28" : "#fff6ee", G.M((i - 5.5) * 0.75, 2.62, 0)]); this.beam = add(G.join([...stripes, post(-4.4, 3.6), post(4.4, 3.6), [G.box(9, 0.14, 0.14), "#2a2f42", G.M(0, -0.45, 0)]]), paint, 6, true); this.blink = add(new THREE.BoxGeometry(8.8, 0.09, 0.09), light(), 6, false, true);
    this.arch = add(G.join([post(-4.9, 8.6), post(4.9, 8.6), [G.box(10.2, 0.4, 0.4), "#2a2f42", G.M(0, 8, 0)], [G.box(10, 0.14, 0.14), "#2a2f42", G.M(0, -0.45, 0)]]), paint, 6, true); this.sign = add(G.badgeGeo(), hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: "#553322", emissiveIntensity: 0.7 }), null, "sign"), 6, true); this.cord = add(new THREE.BoxGeometry(0.16, 1, 0.04).translate(0, -0.5, 0), light(), 6, false, true);
    this.badges = add(G.badgeGeo(), hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: "#ffb050", emissiveIntensity: 0.85 }), null, "pickup"), 90, false);
  }
  /** Where a swinging sign is, across the track. */
  static swing(q, time) { return Math.sin(time * 1.9 + q.ph) * q.w * 1.35; }
  update(track, course, s, wild, time) {
    const near = (q, back, ahead) => q.s > s - back && q.s < s + ahead, n = { truss: 0, ring: 0, film: 0, bars: 0, beam: 0, arch: 0, badges: 0 }, mk = [0, 0, 0], put = (im, i, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1, col, k = 1) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof sc === "number" ? S.set(sc, sc, sc) : S.set(...sc)); im.setMatrixAt(i, L.multiplyMatrices(B, M)); if (col) im.setColorAt(i, C.set(col).multiplyScalar(k)); };
    if (course) {
      for (const g of course.gates) { if (!near(g, 6, 330) || n.truss > 9) continue; basis(track.main.at(g.s, O), B); put(this.truss, n.truss++, 0, 0, 0); for (let l = 0; l < 3; l++) { const v = g.v[l], [c, k] = PAY[v], x = (l - 1) * LANE, won = g.hit === l, pulse = v === 300 ? 1 + 0.35 * Math.sin(time * 9) : 1; put(this.ring, n.ring++, x, 1.95, 0, 0, 0, 0, won ? 1.15 : 1, won ? "#ffffff" : c, won ? 4 : k * pulse); put(this.film, n.film++, x, 1.95, 0, 0, 0, 0, 1, c, won ? 4 : v ? 1.2 : 0.8); if (!v) put(this.bars, n.bars++, x, 1.95, 0); const m = v === 0 ? 0 : v === 100 ? 1 : 2; put(this.marks[m], mk[m]++, x, 4.55, 0.25, 0, 0, 0, v === 300 ? 1.12 : 0.9, c, k * 1.25); } }
      for (const b of course.beams) { if (!near(b, 6, 300) || n.beam > 5) continue; basis(track.main.at(b.s, O), B); put(this.beam, n.beam, 0, 0, 0); put(this.blink, n.beam++, 0, 2.94, 0.2, 0, 0, 0, 1, "#ff3a20", Math.sin(time * 14) > 0 ? 5 : 0.8); }
      for (const q of course.swings) { if (!near(q, 6, 320) || n.arch > 5) continue; basis(track.main.at(q.s, O), B); const x = Course.swing(q, time), a = Math.atan2(x, 5.2); put(this.arch, n.arch, 0, 0, 0); put(this.cord, n.arch, 0, 8, 0, 0, 0, a, [1, 4.4, 1], "#ff8a3a", 1.6); put(this.sign, n.arch++, x * 1.02, 8 - Math.cos(a) * 6.1, 0, 0, 0, a, 2.6); }
      for (const b of course.badges) { if (b.got || (b.wild && (b.wild > 0) !== wild && s > track.fork.a) || !near(b, 4, 240) || n.badges > 89) continue; const line = b.wild > 0 ? track.wild : track.main; basis(line.at(b.s, O), B); put(this.badges, n.badges++, b.x * LANE, 1.55 + Math.sin(time * 3 + b.s) * 0.08, 0, 0, Math.sin(time * 2.4 + b.s * 0.11) * 0.75, 0, 0.92); }
    }
    this.truss.count = n.truss; this.ring.count = n.ring; this.film.count = n.film; this.bars.count = n.bars; this.beam.count = this.blink.count = n.beam; this.arch.count = this.sign.count = this.cord.count = n.arch; this.badges.count = n.badges; this.marks.forEach((m, i) => (m.count = mk[i]));
    for (const m of [this.truss, this.ring, this.film, this.bars, this.beam, this.blink, this.arch, this.sign, this.cord, this.badges, ...this.marks]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
