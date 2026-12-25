// The trains and the people in them. Cars hang on the rails by a sliding beam, so a lean swings each car out to a side and
// the ones behind follow. Every rider wears a lanyard; the front seat has your own arms and badge in view.
import * as THREE from "three";
import { clamp, lerp, damp, smooth } from "./util.js";
import { hook, glowMaterial } from "./materials.js";
import { frame } from "./track.js";
import { badgeTexture } from "./signs.js";
import * as G from "./geometry.js";

export const LANE = 2.6, CARS = 6, GAP = 3.05;
export const TRAINS = [
  { id: "delegate", name: "Delegate", note: "Steady and easy", price: 0, speed: 1, lean: 1, boost: 1, nose: 0 },
  { id: "keynote", name: "Keynote", note: "Quick to lean", price: 900, speed: 1.01, lean: 1.28, boost: 1, nose: 1 },
  { id: "breakout", name: "Breakout", note: "Boost lasts longer", price: 1800, speed: 1.015, lean: 1.1, boost: 1.4, nose: 2 },
  { id: "headliner", name: "Headliner", note: "Fastest on the rails", price: 3600, speed: 1.05, lean: 1.2, boost: 1.2, nose: 3 },
];
export const PAINTS = [["Sunset", "#ff5a24", "#ffd9a0", 0], ["Lagoon", "#0fa3c8", "#e8fbff", 250], ["Midnight", "#1c2150", "#ffcf4a", 350], ["Confetti", "#f3eee6", "#ff3f86", 450], ["Orchard", "#2f9c5c", "#f6ffd8", 450], ["Gold pass", "#e2a21a", "#3a2408", 1500]].map(([name, body, trim, price]) => ({ name, body, trim, price }));
export const GLOWS = [["Warm", "#ffb255", 0], ["Ice", "#58d8ff", 250], ["Flamingo", "#ff5fa8", 350], ["Lime", "#a4ff5a", 350]].map(([name, colour, price]) => ({ name, colour, price }));

const M4 = new THREE.Matrix4(), B4 = new THREE.Matrix4(), L4 = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), O = frame(), C = new THREE.Color();
/** The matrix of a track frame: x right, y up from the rails, z backwards. */
export const basis = (o, m) => m.makeBasis(X.set(...o.r), Y.set(...o.n), Z.set(-o.t[0], -o.t[1], -o.t[2])).setPosition(o.p[0], o.p[1], o.p[2]);
const SKIN = ["#f1c9a5", "#d9a06b", "#8d5a3b", "#5c3a21", "#e8b48c"], SHIRT = ["#1fc8ff", "#ffffff", "#ffd24a", "#ff5a8a", "#5fd08a", "#ff8a3a", "#8a7aff"], HAIR = ["#1c1410", "#4a2c18", "#b8864a", "#2a2a34", "#7a3a20"];

const tub = (z0, z1) => [[z0, 0.62, 0.8, 0.12], [z0 + 0.12, 0.64, 0.94, 0.3], [(z0 + z1) / 2, 0.66, 0.97, 0.34], [z1 - 0.12, 0.66, 0.94, 0.3], [z1, 0.66, 0.8, 0.14]];
const NOSES = [
  [[-2.5, 0.5, 0.28, 0.1], [-2.3, 0.54, 0.52, 0.2], [-1.8, 0.62, 0.8, 0.32], [-1.1, 0.7, 0.96, 0.42], [-0.7, 0.68, 0.98, 0.38], [0.9, 0.66, 0.97, 0.34], [1.25, 0.66, 0.8, 0.14]],
  [[-3.1, 0.42, 0.06, 0.04], [-2.6, 0.48, 0.3, 0.11], [-1.9, 0.58, 0.68, 0.24], [-1.1, 0.7, 0.96, 0.42], [-0.7, 0.68, 0.98, 0.38], [0.9, 0.66, 0.97, 0.34], [1.25, 0.66, 0.8, 0.14]],
  [[-2.35, 0.62, 0.72, 0.26], [-2.2, 0.62, 0.88, 0.36], [-1.6, 0.66, 0.97, 0.42], [-1.0, 0.7, 0.98, 0.42], [0.9, 0.66, 0.97, 0.34], [1.25, 0.66, 0.8, 0.14]],
  [[-3.3, 0.36, 0.5, 0.04, 2], [-2.7, 0.44, 0.74, 0.14], [-1.9, 0.58, 0.9, 0.28], [-1.1, 0.72, 0.98, 0.44], [-0.7, 0.68, 0.98, 0.38], [0.9, 0.66, 0.97, 0.34], [1.25, 0.66, 0.8, 0.14]],
];
function carParts(front, nose) {
  const body = [[G.loft(front ? NOSES[nose] : tub(-1.25, 1.25)), "#ffffff"]], trim = [], dark = [[G.box(1.72, 0.1, 1.5), "#171a26", G.M(0, 0.98, 0.15)], [G.box(0.5, 0.42, 1.7), "#2a2f40", G.M(0, 0.18, 0)]], z0 = front ? NOSES[nose][0][0] : -1.25;
  for (const x of [-1, 1]) { trim.push([G.box(0.05, 0.13, front ? 2.7 : 2.3), "#ffffff", G.M(x * 0.965, 0.74, front ? -0.1 : 0, 0, 0, 0)]); dark.push([new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).rotateZ(Math.PI / 2), "#4a5168", G.M(x * 0.62, 0.17, -0.8)], [new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).rotateZ(Math.PI / 2), "#4a5168", G.M(x * 0.62, 0.17, 0.8)]);
    dark.push([G.loft([[0.44, 1.36, 0.27, 0.5, 4], [0.56, 1.36, 0.3, 0.54, 4], [0.68, 1.36, 0.24, 0.46, 4]], 14), "#20243a", G.M(x * 0.46, 0, 0)], [G.loft([[0.42, 1.94, 0.17, 0.12, 3], [0.62, 1.94, 0.17, 0.12, 3]], 10), "#20243a", G.M(x * 0.46, 0, 0)]); trim.push([new THREE.TorusGeometry(0.24, 0.045, 6, 12, Math.PI), "#ffffff", G.M(x * 0.46, 1.08, -0.3, -0.9)]); }
  if (front && nose === 1) trim.push([G.box(0.07, 0.34, 0.9), "#ffffff", G.M(0, 1.0, -1.35, 0.25)]); if (front && nose === 3) for (const x of [-1, 1]) trim.push([G.box(0.05, 0.36, 0.8), "#ffffff", G.M(x * 0.8, 0.72, -2.5, 0.2)]);
  if (!front) body.push([G.box(0.34, 0.2, 0.7), "#ffffff", G.M(0, 0.5, -1.45)]); void z0; return { body: G.join(body), trim: G.join(trim), dark: G.join(dark) };
}
const cache = new Map(), partsOf = (f, n) => { const k = f + "-" + n; if (!cache.has(k)) cache.set(k, carParts(f, n)); return cache.get(k); };

export class Train {
  constructor(scene, spec, paint, glow, env, { ghost = false, seed = 0 } = {}) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.ghost = ghost; this.spec = spec; this.cars = []; this.hist = []; this.hands = Array.from({ length: CARS * 2 }, () => 0); this.colour = new THREE.Color(glow.colour);
    const std = (c, o, k) => { const m = hook(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, envMap: env, ...o }), null, k); return m; };
    const gm = ghost ? hook(new THREE.MeshBasicMaterial({ color: "#8fdcff", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), null, "ghost") : null;
    this.mats = ghost ? [gm] : [std(paint.body, { roughness: 0.22, metalness: 0.15, envMapIntensity: 0.9 }, "car"), std(paint.trim, { roughness: 0.35 }, "car"), std("#ffffff", { roughness: 0.6 }, "car")]; this.lamp = glowMaterial(glow.colour, 3.2);
    for (let i = 0; i < CARS; i++) { const g = new THREE.Group(), p = partsOf(i === 0, i === 0 ? spec.nose : 0); g.matrixAutoUpdate = false; for (const [k, geo] of [p.body, p.trim, p.dark].entries()) { const m = new THREE.Mesh(geo, ghost ? gm : this.mats[k]); m.castShadow = m.receiveShadow = !ghost; g.add(m); } if (!ghost) { const tail = i === CARS - 1, l = new THREE.Mesh(LAMPS, this.lamp); l.position.set(0, i ? 0.42 : 0.6, i === 0 ? NOSES[spec.nose][1][0] - 0.02 : tail ? 1.27 : 0); l.scale.set(i && !tail ? 1.95 : 1.0, i && !tail ? 0.035 : 0.08, i && !tail ? 2.2 : 0.1); g.add(l); } this.group.add(g); this.cars.push(g); }
    this.x = 0; if (ghost) return;
    const inst = (geo, mat, n, tint) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < n; i++) if (tint) m.setColorAt(i, C.set(tint(i))); this.group.add(m); return m; }, n = CARS * 2, skin = (i) => SKIN[(i * 7 + seed * 3) % 5], cloth = std("#ffffff", { roughness: 0.9, vertexColors: false }, "cloth"); this.mats.push(cloth);
    this.torso = inst(G.loft([[-0.16, 1.24, 0.12, 0.22, 2.4], [-0.08, 1.24, 0.21, 0.3, 2.6], [0.1, 1.24, 0.22, 0.31, 2.6], [0.2, 1.24, 0.14, 0.24, 2.4]], 12), cloth, n, (i) => SHIRT[(i * 5 + seed * 2) % 7]);
    this.head = inst(new THREE.SphereGeometry(0.135, 14, 10).scale(1, 1.15, 1.05), cloth, n, skin); this.hair = inst(new THREE.SphereGeometry(0.15, 12, 8, 0, 6.3, 0, 1.75).rotateX(0.35), cloth, n, (i) => HAIR[(i * 3 + seed) % 5]);
    this.arm = inst(G.cyl(0.055, 0.04, 0.62, 7, false), cloth, n * 2, (i) => skin(i >> 1)); const pass = G.badgeGeo(); this.badge = inst(pass, this.mats[2], n);
  }
  /** The matrix of car i, whose middle is at s on the line; x is how far it hangs out, vx how fast. */
  seat(track, wild, s, x, vx, m) { track.line(wild, s).at(s, O); basis(O, m); return m.multiply(L4.makeRotationZ(-x * 0.16 - vx * 0.13).setPosition(x * LANE, Math.abs(x) * 0.1, 0)); }
  /** s of the front car, x lean -1 to 1, hands 0 to 1, felt: { up, side } in g. */
  pose(track, { s, x, vx = 0, wild = false, hands = 0, line = null }, dt, time, felt, first = false) {
    const h = this.hist; if (h.length && s < h[0].s - 2) h.length = 0; h.unshift({ s, x, vx }); while (h.length > 90 || (h.length > 2 && h[h.length - 2].s < s - CARS * GAP - 4)) h.pop(); let k = 0; this.first = first;
    for (let i = 0; i < CARS; i++) {
      const si = s - i * GAP; while (k < h.length - 1 && h[k].s > si) k++; const a = h[Math.max(0, k - 1)], b = h[k], f = a.s > b.s ? clamp((a.s - si) / (a.s - b.s), 0, 1) : 0, xi = lerp(a.x, b.x, f), vi = lerp(a.vx, b.vx, f), g = this.cars[i];
      if (line) { line.at(si, O); basis(O, g.matrix); g.matrix.multiply(L4.makeRotationZ(-xi * 0.16 - vi * 0.13).setPosition(xi * LANE * 0.55, 0, 0)); } else this.seat(track, wild, si, xi, vi, g.matrix); g.matrixWorldNeedsUpdate = true; if (this.ghost) continue;
      for (let j = 0; j < 2; j++) {
        const q = i * 2 + j, sd = j ? 0.46 : -0.46, hide = first && i === 0, want = clamp(hands * 1.5 - i * 0.07 - j * 0.05, 0, 1); this.hands[q] = damp(this.hands[q], want, 11 - (q % 5), dt); const e = hide ? 0 : 1, bob = Math.sin(time * 23 + q * 2.1) * 0.012, lean = clamp(-vi * 0.12 - felt.side * 0.05, -0.3, 0.3), lift = clamp(1 - felt.up, 0, 1.4) * 0.05, up = this.hands[q];
        const put = (mesh, idx, px, py, pz, rx, ry, rz, sc = 1) => { M4.compose(V.set(px, py, pz), Q.setFromEuler(E.set(rx, ry, rz)), X.set(sc * e, sc * e, sc * e)); mesh.setMatrixAt(idx, B4.multiplyMatrices(g.matrix, M4)); };
        put(this.torso, q, sd, lift, 0.16, 0, 0, lean * 0.6); put(this.head, q, sd + lean * -0.4, 1.76 + lift + bob, 0.12, -0.1 + bob * 3, Math.sin(time * 0.7 + q * 3) * 0.3, lean); put(this.hair, q, sd + lean * -0.4, 1.79 + lift + bob, 0.14, 0, 0, lean);
        for (const w of [0, 1]) { const z = w ? 1 : -1, wave = up * Math.sin(time * 11 + q * 1.9 + w) * 0.13; put(this.arm, q * 2 + w, sd + z * 0.22, 1.46 + lift, 0.1, lerp(-2.0, -0.12 + wave, up), 0, lerp(z * 0.16, -z * 0.28 + wave * 0.6, up)); }
        const fl = smooth(0.75, -0.2, felt.up) * 1.9 + clamp(felt.side, -2, 2) * 0; put(this.badge, q, sd, 1.2 + lift + fl * 0.16, -0.1 - fl * 0.08, 0.1 + fl + Math.sin(time * 9 + q) * 0.1, 0, clamp(-felt.side * 0.3, -0.7, 0.7) + Math.sin(time * 7 + q) * 0.08, 0.27);
      }
    }
    if (!this.ghost) for (const m of [this.torso, this.head, this.hair, this.arm, this.badge]) m.instanceMatrix.needsUpdate = true;
  }
  at(i, x, y, z, v) { return v.set(x, y, z).applyMatrix4(this.cars[i].matrix); }
  clear() { this.hist.length = 0; }
  dispose() { this.scene.remove(this.group); this.group.traverse((o) => { if (o.isInstancedMesh) { o.dispose(); o.geometry.dispose(); } }); for (const m of this.mats) m.dispose(); this.lamp?.dispose(); }
}
const LAMPS = new THREE.BoxGeometry(1, 1, 1);

/** Your own arms and badge, in the front seat. */
export class Seat {
  constructor(scene, brand, env) {
    this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; scene.add(this.g); const std = (c, r = 0.8) => hook(new THREE.MeshStandardMaterial({ color: c, roughness: r, envMap: env, envMapIntensity: 0.4 }), null, "seat"), skin = std("#d9a27c"), sleeve = std(brand.own ? "#2456c8" : brand.a1), strap = std(brand.a2, 0.7);
    const palm = () => { const g = new THREE.Group(), add = (geo, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(geo, skin); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); }; add(new THREE.SphereGeometry(0.058, 12, 9).scale(0.95, 1.1, 0.5), 0, 0.05, 0); for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(0.0125, 0.068 - Math.abs(i - 1.4) * 0.009, 3, 7), (i - 1.5) * 0.028, 0.142 - Math.abs(i - 1.4) * 0.006, 0, -(i - 1.5) * 0.13); add(new THREE.CapsuleGeometry(0.0145, 0.05, 3, 7), 0.068, 0.065, 0.004, -0.75); return g; };
    this.arms = [-1, 1].map((sd) => { const g = new THREE.Group(), up = new THREE.Mesh(G.loft([[0, 0, 0.07, 0.07, 2], [0.2, 0, 0.066, 0.066, 2], [0.31, 0, 0.069, 0.069, 2]], 14).rotateX(-Math.PI / 2), sleeve), fore = new THREE.Mesh(G.loft([[0.28, 0, 0.05, 0.05, 2], [0.42, 0, 0.049, 0.045, 2], [0.62, 0, 0.034, 0.028, 2]], 12).rotateX(-Math.PI / 2), skin), hand = palm(); hand.position.y = 0.61; hand.scale.x = -sd; g.add(up, fore, hand); g.position.set(sd * 0.27, 1.38, 0.02); this.g.add(g); return g; });
    this.wrist = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.009, 6, 14).rotateX(Math.PI / 2), glowMaterial(brand.a2, 1.4)); this.wrist.position.y = 0.56; this.arms[1].add(this.wrist);
    this.card = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.206, 0.008), [strap, strap, strap, strap, 0, 0].map((m) => m || hook(new THREE.MeshStandardMaterial({ map: badgeTexture(brand), roughness: 0.4 }), null, "card"))); this.g.add(this.card);
    this.rg = new THREE.BufferGeometry(); this.rp = new Float32Array(2 * 8 * 2 * 3); this.rg.setAttribute("position", new THREE.BufferAttribute(this.rp, 3)); const ix = []; for (let s = 0; s < 2; s++) for (let i = 0; i < 7; i++) { const a = s * 16 + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.rg.setIndex(ix); const rm = glowMaterial(brand.a2, 0.75, { side: THREE.DoubleSide }); const r = new THREE.Mesh(this.rg, rm); r.frustumCulled = false; this.g.add(r);
    this.p = new THREE.Vector3(0, 1.0, -0.2); this.v = new THREE.Vector3(); this.up = 0;
  }
  /** Hangs by the g the seat feels, so it lifts in front of your face over a hill. */
  update(matrix, dt, hands, time, felt, speed, x) {
    this.g.matrix.copy(matrix); this.g.matrixWorldNeedsUpdate = true; this.up = damp(this.up, hands, 12, dt); const u = this.up;
    this.arms.forEach((a, i) => { const sd = i ? 1 : -1, w = Math.sin(time * 12 + i * 2) * 0.07 * u + Math.sin(time * 31 + i) * 0.006; a.rotation.set(lerp(-1.98, -0.86 + w, u) - felt.up * 0.02, 0, lerp(sd * 0.3, -sd * 0.42 + w, u)); a.position.y = 1.38 + (1 - u) * -0.04; });
    const p = this.p, v = this.v, L = 0.4, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v.y += (-9.8 * felt.up + (1 - felt.up) * 1.6 + 1.2) * h; v.x += (-felt.side * 7 - x * 0.6 + Math.sin(time * 17) * speed * 0.03) * h; v.z += ((felt.up < 0.35 ? -3.2 : 1.4) + Math.sin(time * 13) * speed * 0.02) * h; v.multiplyScalar(Math.exp(-2.4 * h)); p.addScaledVector(v, h); V.set(p.x, p.y - 1.4, p.z + 0.12); const l = V.length(); if (l > L) { V.multiplyScalar(1 / l); const vr = v.dot(V); if (vr > 0) v.addScaledVector(V, -vr * 1.2); p.set(V.x * L, 1.4 + V.y * L, V.z * L - 0.12); } if (p.z > -0.17) { p.z = -0.17; v.z = Math.min(0, v.z); } if (p.y > 1.6) { p.y = 1.6; v.y = Math.min(0, v.y); } }
    const c = this.card; V.set(p.x, p.y - 1.42, p.z + 0.05).normalize(); c.position.copy(p).addScaledVector(V, 0.1); c.quaternion.setFromUnitVectors(Y.set(0, -1, 0), V); c.rotateY(Math.sin(time * 5) * 0.25);
    for (let s = 0; s < 2; s++) { const ax = (s ? 1 : -1) * 0.1; for (let i = 0; i < 8; i++) { const t = i / 7, slack = Math.sin(t * Math.PI) * 0.05, o = (s * 16 + i * 2) * 3, px = lerp(ax, p.x, t), py = lerp(1.46, p.y, t) + slack * (felt.up < 0.3 ? 1 : 0), pz = lerp(-0.04, p.z, t) - slack; this.rp.set([px - 0.011, py, pz, px + 0.011, py, pz], o); } } this.rg.attributes.position.needsUpdate = true;
  }
  dispose() { this.g.removeFromParent(); }
}
