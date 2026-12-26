// People: a jointed figure drawn from shared parts, so a whole crowd costs a handful of draw calls.
import * as THREE from "three";
import { Geo, Pool, FX } from "./kit.js";
import { R } from "./atlas.js";
import { KIND, MAROON } from "./route.js";
const { TINT } = FX, cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
// Each part hangs from its joint at the origin. People face -z, the way they run.
const PARTS = {
  torso: () => { const g = new Geo(); g.add(cap(0.2, 0.3), "#fff", TINT, { y: 0.3, sz: 0.78, sx: 1.08 }); g.bar(-0.13, 0.56, -0.13, -0.01, 0.24, -0.185, 0.04, MAROON); g.bar(0.13, 0.56, -0.13, 0.01, 0.24, -0.185, 0.04, MAROON); g.box(0, 0.08, -0.19, 0.16, 0.2, 0.02, "#fff"); g.box(0, 0.2, -0.203, 0.12, 0.05, 0.01, KIND[0].color, 0, { faces: "b" }); g.cyl(0, 0.54, 0, 0.09, 0.08, 0.12, "#e9b48c", TINT); return g; },
  hips: () => new Geo().add(cap(0.17, 0.08), "#fff", TINT, { sz: 0.85, y: 0.02 }),
  head: () => { const g = new Geo(); g.ball(0, 0.2, 0, 0.215, "#fff", TINT, { sy: 1.08 }, 14, 10); for (const x of [-0.08, 0.08]) { g.ball(x, 0.23, -0.195, 0.03, "#1b1420", 0, { sy: 1.4 }, 6, 5); g.ball(x * 2.65, 0.2, 0, 0.05, "#fff", TINT, {}, 6, 5); } g.add(new THREE.TorusGeometry(0.075, 0.014, 4, 8, Math.PI), "#8a2f3a", 0, { y: 0.14, z: -0.2, rz: Math.PI }); g.ball(0, 0.185, -0.22, 0.03, "#fff", TINT, {}, 5, 4); return g; },
  hair0: () => { const g = new Geo(); g.add(new THREE.SphereGeometry(0.235, 12, 7, 0, 7, 0, 1.75), "#fff", TINT, { y: 0.235, z: 0.03, rx: 0.32 }); return g; },
  hair1: () => { const g = PARTS.hair0(); g.ball(0, 0.43, 0.13, 0.115, "#fff", TINT); return g; },
  hair2: () => { const g = PARTS.hair0(); g.add(cap(0.13, 0.16), "#fff", TINT, { y: 0.08, z: 0.13, sx: 1.45, sz: 0.7 }); return g; },
  hair3: () => { const g = new Geo(); for (const [x, y, z] of [[0, 0.4, 0.02], [0.15, 0.33, 0.04], [-0.15, 0.33, 0.04], [0, 0.3, 0.16], [0.11, 0.2, 0.15], [-0.11, 0.2, 0.15], [0.08, 0.41, -0.08], [-0.08, 0.41, -0.08]]) g.ball(x, y, z, 0.13, "#fff", TINT, {}, 7, 5); return g; },
  // A ghutra held by its black agal, and a shayla
  hair4: () => { const g = new Geo(); g.add(new THREE.SphereGeometry(0.245, 14, 7, 0, 7, 0, 1.6), "#fff", TINT, { y: 0.225, z: 0.02, rx: 0.2 }); for (let i = 0; i < 12; i++) { const at = (j) => Math.PI + 1.05 + (j / 12) * (Math.PI * 2 - 2.1), q = (j, r, y) => [Math.sin(at(j)) * r, y, 0.03 + Math.cos(at(j)) * r]; g.face([q(i, 0.33, -0.22), q(i + 1, 0.33, -0.22), q(i + 1, 0.238, 0.26), q(i, 0.238, 0.26)], "#fff", TINT, true); } for (const y of [0.33, 0.365]) g.add(new THREE.TorusGeometry(0.228, 0.02, 5, 16), "#141216", 0, { y, z: 0.03, rx: Math.PI / 2 + 0.16 }); return g; },
  hair5: () => { const g = new Geo(); g.add(new THREE.SphereGeometry(0.25, 14, 8, 0, 7, 0, 1.75), "#fff", TINT, { y: 0.215, z: 0.035, rx: 0.42 }); g.cyl(0, -0.1, 0.035, 0.24, 0.2, 0.24, "#fff", TINT, 12); g.add(cap(0.13, 0.12), "#fff", TINT, { y: -0.04, z: 0.13, sx: 1.4, sz: 0.7 }); return g; },
  robe: () => new Geo().cyl(0, -0.8, 0, 0.33, 0.2, 0.92, "#fff", TINT, 12, { sz: 0.86 }),
  arm: () => new Geo().add(cap(0.062, 0.2), "#fff", TINT, { y: -0.12 }),
  fore: () => new Geo().add(cap(0.05, 0.17), "#fff", TINT, { y: -0.1 }),
  hand: () => new Geo().ball(0, -0.25, 0, 0.066, "#fff", TINT),
  thigh: () => new Geo().add(cap(0.088, 0.26), "#fff", TINT, { y: -0.18 }),
  shin: () => new Geo().add(cap(0.066, 0.26), "#fff", TINT, { y: -0.17 }),
  shoe: () => new Geo().box(0, -0.47, -0.05, 0.13, 0.1, 0.3, "#fff", TINT).box(0, -0.5, -0.05, 0.14, 0.04, 0.31, "#fff"),
  bag: () => { const g = new Geo(); g.box(0, 0.1, 0.24, 0.32, 0.4, 0.14, "#1c1238"); g.sign(R.bag, 0, 0.13, 0.315, 0.28, 0.33); return g; },
};
const PAIR = new Set(["arm", "fore", "hand", "thigh", "shin", "shoe"]);
const SKIN = ["#f6c9a4", "#e3a878", "#b97a4c", "#8a5532", "#5d3620", "#f0b98e"], HAIR = ["#2a1a14", "#6b3d1e", "#d9a441", "#1a1a20", "#a8421f", "#e6e0d6"], TOPS = ["#ff4f7b", "#ffc62e", "#16c5c9", "#7b5cff", "#ff8a3d", "#ffffff", "#2f6df0"], LEGS = ["#2b3358", "#3b3b46", "#7a5a3c", "#20202a", "#4c6a9a"];
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
const joint = (out, parent, x, y, z, rx = 0, ry = 0, rz = 0) => out.multiplyMatrices(parent, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
const [root, chest, head, a1, a2] = Array.from({ length: 5 }, () => new THREE.Matrix4());

export class Crowd {
  constructor(scene, n) {
    this.n = n; this.pools = {}; for (const [k, f] of Object.entries(PARTS)) { const c = PAIR.has(k) ? n * 2 : n, p = this.pools[k] = new Pool(scene, f(), c, { grey: false, cast: k !== "bag" }); p.mesh.count = c; }
    this.look = Array.from({ length: n }, () => null); this.free = Array.from({ length: n }, (_, i) => n - 1 - i);
  }
  add(look = {}) {
    const i = this.free.pop(); if (i === undefined) return -1; const r = Math.random, p = (l) => l[Math.floor(r() * l.length)], robe = look.top ? null : [["#ffffff", 4, "#ffffff"], ["#1d1922", 5, "#1d1922"], ["#1d1922", 5, "#5a2a4a"]][Math.floor(r() * 11)], L = this.look[i] = { skin: p(SKIN), hair: p(HAIR), top: p(TOPS), legs: p(LEGS), cut: Math.floor(r() * 4), ...(robe && { top: robe[0], legs: robe[0], cut: robe[1], hair: robe[2], robe: true }), ...look }, c = this.pools;
    c.torso.color(i, L.top); c.hips.color(i, L.legs); c.head.color(i, L.skin); for (let h = 0; h < 6; h++) c["hair" + h].color(i, L.hair); c.robe.color(i, L.top); for (const s of [0, 1]) { const j = i * 2 + s; c.arm.color(j, L.top); c.fore.color(j, L.robe || L.sleeve ? L.top : L.skin); c.hand.color(j, L.skin); c.thigh.color(j, L.legs); c.shin.color(j, L.legs); c.shoe.color(j, L.shoe ?? "#ffffff"); } this.#count(); return i;
  }
  remove(i) { if (i < 0 || !this.look[i]) return; this.hide(i); this.look[i] = null; this.free.push(i); this.free.sort((a, b) => b - a); this.#count(); }
  #count() { let n = 0; this.look.forEach((l, i) => { if (l) n = i + 1; }); for (const k in this.pools) this.pools[k].mesh.count = PAIR.has(k) ? n * 2 : n; }
  hide(i) { for (const k in this.pools) { const p = this.pools[k]; if (PAIR.has(k)) { p.mesh.setMatrixAt(i * 2, Z0); p.mesh.setMatrixAt(i * 2 + 1, Z0); } else p.mesh.setMatrixAt(i, Z0); p.mesh.instanceMatrix.needsUpdate = true; } }
  /** o: x, y, d (distance), yaw, roll, size, phase, and mode: run, jump, slide, stand, wave, cheer, fly. */
  pose(i, o) {
    const L = this.look[i]; if (!L) return; const c = this.pools, put = (k, j, m) => { c[k].mesh.setMatrixAt(j, m); }, ph = o.phase ?? 0, s = Math.sin(ph), m = o.mode ?? "run", size = o.size ?? 1;
    let lean = -0.16, bob = Math.abs(Math.cos(ph)) * 0.09, hipY = 0.95, tilt = 0, nod = 0.06, leg = [s * 0.95, -s * 0.95], knee = [Math.max(0, -Math.cos(ph)) * 1.5 + 0.12, Math.max(0, Math.cos(ph)) * 1.5 + 0.12], arm = [-s * 0.9, s * 0.9], el = [1.35, 1.35], out = [0.12, 0.12];
    if (m === "jump") { leg = [1.0, -0.55]; knee = [1.3, 0.9]; arm = [-0.6, 2.3]; el = [0.9, 0.4]; out = [0.5, 0.35]; bob = 0; }
    else if (m === "slide") { tilt = 1.12; hipY = 0.32; bob = 0; leg = [0.35, 0.15]; knee = [0.15, 0.75]; arm = [-0.7, -0.5]; el = [0.3, 0.3]; out = [0.7, 0.7]; nod = -0.7; lean = 0; }
    else if (m === "fly") { bob = Math.sin(ph * 0.3) * 0.05; leg = [0.15 + s * 0.12, -0.2 - s * 0.12]; knee = [0.5, 0.8]; arm = [2.95, 2.95]; el = [0.1, 0.1]; out = [0.22, 0.22]; lean = 0; }
    else if (m === "stand" || m === "wave" || m === "cheer") { const w = Math.sin(ph); bob = m === "cheer" ? Math.abs(w) * 0.28 : Math.abs(Math.sin(ph * 0.5)) * 0.02; leg = [0.02, -0.02]; knee = [0.04, 0.04]; lean = 0; arm = m === "stand" ? [0.05, 0.05] : m === "wave" ? [2.8, 0.1] : [2.75, 2.75]; el = m === "stand" ? [0.2, 0.2] : [0.25, 0.25]; out = m === "wave" ? [0.35 + w * 0.3, 0.12] : m === "cheer" ? [0.35 + w * 0.15, 0.35 + w * 0.15] : [0.1, 0.1]; }
    if (L.robe) { leg = leg.map((a) => a * 0.55); knee = knee.map((a) => a * 0.6); }
    root.compose(P.set(o.x, o.y, -o.d), Q.setFromEuler(E.set(0, o.yaw ?? 0, o.roll ?? 0)), new THREE.Vector3(size, size, size)); joint(root, root, 0, hipY + bob, 0, tilt, m === "run" ? s * 0.12 : 0, 0); put("hips", i, root); if (L.robe) put("robe", i, joint(a1, root, 0, 0, 0, m === "run" ? 0.12 : 0, 0, 0)); else c.robe.mesh.setMatrixAt(i, Z0);
    joint(chest, root, 0, 0.06, 0, lean, m === "run" ? -s * 0.3 : 0, 0); put("torso", i, chest); if (o.bag !== false) put("bag", i, chest); else c.bag.mesh.setMatrixAt(i, Z0);
    joint(head, chest, 0, 0.6, 0, -lean + nod, m === "run" ? s * 0.16 : 0, 0); put("head", i, head); for (let h = 0; h < 6; h++) put("hair" + h, i, h === L.cut ? head : Z0);
    for (const k of [0, 1]) { const S = k ? 1 : -1, j = i * 2 + k; joint(a1, chest, S * 0.25, 0.47, 0, arm[k], 0, S * out[k]); put("arm", j, a1); joint(a2, a1, 0, -0.27, 0, el[k], 0, 0); put("fore", j, a2); put("hand", j, a2); joint(a1, root, S * 0.1, -0.02, 0, leg[k]); put("thigh", j, a1); joint(a2, a1, 0, -0.38, 0, -knee[k]); put("shin", j, a2); put("shoe", j, a2); }
  }
  flush() { for (const k in this.pools) this.pools[k].mesh.instanceMatrix.needsUpdate = true; }
}
