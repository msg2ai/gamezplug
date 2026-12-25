// The gliders: hulls lofted from cross-sections, wings that sweep and flex, engine flames and ribbon trails.
import * as THREE from "three";
import { clamp, lerp, damp } from "./util.js";
import { hook, glowMaterial, U, FOG_GLSL } from "./materials.js";
import { join } from "./geometry.js";

/** speed, handling and boost are multipliers around 1. Prices are in credits. */
export const SHIPS = [
  { id: "kestrel", name: "Kestrel", note: "Balanced racer", price: 0, speed: 1, handling: 1, boost: 1, span: 4.6, sweep: 1.5, len: 5.2, fat: 0.62, tail: "v", engines: 2, wingY: 0, canard: true },
  { id: "manta", name: "Manta", note: "Turns on a coin", price: 1500, speed: 0.985, handling: 1.2, boost: 0.95, span: 5.4, sweep: 2.6, len: 4.3, fat: 0.7, tail: "none", engines: 1, wingY: -0.1, canard: false },
  { id: "lancer", name: "Lancer", note: "Fastest in a straight line", price: 4000, speed: 1.035, handling: 0.88, boost: 1.05, span: 3.7, sweep: 2.4, len: 6.6, fat: 0.5, tail: "t", engines: 2, wingY: 0.1, canard: true },
  { id: "comet", name: "Comet", note: "Longest, hardest boost", price: 8000, speed: 1.015, handling: 1.05, boost: 1.25, span: 4.4, sweep: -0.9, len: 5.6, fat: 0.6, tail: "v", engines: 3, wingY: 0.05, canard: true },
];
export const PAINTS = [
  { name: "Ivory", body: "#f0ece2", trim: "#d8482a", price: 0 }, { name: "Ember", body: "#d23c1c", trim: "#ffd9a0", price: 400 }, { name: "Cobalt", body: "#1d4fd0", trim: "#f2f4f8", price: 400 },
  { name: "Jade", body: "#0f8a68", trim: "#e9e2c0", price: 600 }, { name: "Graphite", body: "#2b2f38", trim: "#ffb52e", price: 900 }, { name: "Gold", body: "#d99a26", trim: "#3a1c10", price: 2500 },
];
export const TRAILS = [{ name: "Sunfire", colour: "#ff8a30", price: 0 }, { name: "Ion", colour: "#39c8ff", price: 500 }, { name: "Plasma", colour: "#ff4fb8", price: 900 }, { name: "Aurora", colour: "#5affa0", price: 1500 }];

/** Skins closed cross-sections: rows of points become a smooth surface. */
function loft(rows, cap = true) {
  const n = rows[0].length, pos = [], idx = [];
  for (const r of rows) for (const p of r) pos.push(...p);
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  if (cap) for (const [i, f] of [[0, 1], [rows.length - 1, 0]]) { const m = rows[i].reduce((q, p) => q.map((v, k) => v + p[k] / n), [0, 0, 0]), at = pos.length / 3; pos.push(...m); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); f ? idx.push(at, b, a) : idx.push(at, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Nose at -z. Each section: [z, half width, half height, centre y, squareness]. */
const hull = (secs, n = 18) => loft(secs.map(([z, w, h, y, p = 2.3]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * w, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * h, z]; })));
/** A wing panel along x. Each section: [x, y, z of leading edge, chord, thickness]. */
const wing = (secs) => { const F = [[0, 0], [0.12, 0.6], [0.35, 1], [0.7, 0.6], [1, 0.05], [0.7, -0.35], [0.35, -0.55], [0.12, -0.4]]; return loft(secs.map(([x, y, z, c, t]) => F.map(([u, v]) => [x, y + v * t, z + u * c]))); };
const mirror = (g) => { const m = g.clone(); m.scale(-1, 1, 1); const i = m.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } m.computeVertexNormals(); return m; };

const cache = new Map();
function parts(sp) {
  if (cache.has(sp.id)) return cache.get(sp.id);
  const L = sp.len, f = sp.fat, one = "#ffffff";
  const body = hull([[-L * 0.62, 0.03, 0.02, -0.08], [-L * 0.55, 0.13 * f / 0.6, 0.09, -0.07], [-L * 0.38, 0.33 * f / 0.6, 0.2, -0.03], [-L * 0.16, f * 0.82, 0.36, 0], [L * 0.06, f, 0.45, 0.02, 2.8], [L * 0.24, f * 0.95, 0.41, 0.03, 3], [L * 0.38, f * 0.72, 0.32, 0.05, 3]]);
  const spine = hull([[-L * 0.02, 0.05, 0.05, 0.42], [L * 0.1, 0.24, 0.2, 0.44], [L * 0.28, 0.17, 0.2, 0.42], [L * 0.42, 0.03, 0.05, 0.36]], 10);
  const intake = (s) => hull([[-L * 0.1, 0.23, 0.24, 0, 3.4], [L * 0.05, 0.29, 0.29, 0, 3.4], [L * 0.3, 0.27, 0.27, 0.02, 2.6], [L * 0.41, 0.21, 0.21, 0.03, 2]], 12).translate(s * (f + 0.1), -0.05, 0);
  const paint = [[body, one], [spine, one]], trim = [], dark = [];
  const eng = sp.engines === 1 ? [[0, 0.05, L * 0.41, 0.4]] : [[-(f + 0.1), -0.02, L * 0.43, 0.25], [f + 0.1, -0.02, L * 0.43, 0.25]];
  if (sp.engines === 3) eng.push([0, 0.3, L * 0.45, 0.24]);
  if (sp.engines > 1) paint.push([intake(1), one], [intake(-1), one]);
  for (const [x, y, z, r] of eng) dark.push([new THREE.CylinderGeometry(r * 1.12, r * 0.86, 0.5, 14, 1, true).rotateX(-Math.PI / 2).translate(x, y, z - 0.08), "#22242b"]);
  if (sp.engines > 1) for (const s of [-1, 1]) dark.push([new THREE.BoxGeometry(0.36, 0.36, 0.08).translate(s * (f + 0.1), -0.05, -L * 0.1), "#0c0d11"]);
  // stripes and belly
  trim.push([hull([[-L * 0.5, 0.06, 0.02, 0.05], [-L * 0.3, 0.1, 0.05, 0.19], [-L * 0.2, 0.12, 0.05, 0.3]], 8), one]);
  dark.push([hull([[-L * 0.3, f * 0.3, 0.05, -0.24], [0, f * 0.62, 0.09, -0.42], [L * 0.33, f * 0.5, 0.07, -0.28]], 10), "#2a2d35"]);
  const fin = (x, tilt) => { const g = wing([[0, 0, L * 0.18, 1.25, 0.07], [1.15, 0, L * 0.18 + 0.75, 0.6, 0.03]]); g.rotateZ(Math.PI / 2 - tilt); g.translate(x, 0.28, 0); return g; };
  if (sp.tail === "v") { paint.push([fin(0.38, 0.55), one], [mirror(fin(0.38, 0.55)), one]); }
  if (sp.tail === "t") { paint.push([fin(0, 0), one]); const bar = wing([[0, 1.45, L * 0.18 + 0.7, 0.7, 0.04], [1.05, 1.45, L * 0.18 + 1.1, 0.36, 0.02]]); trim.push([bar, one], [mirror(bar), one]); }
  if (sp.canard) { const c = wing([[f * 0.4, -0.02, -L * 0.33, 0.7, 0.05], [f * 0.4 + 1.05, 0.05, -L * 0.33 + 0.6, 0.3, 0.02]]); trim.push([c, one], [mirror(c), one]); }
  const canopy = hull([[-L * 0.27, 0.05, 0.03, 0.2], [-L * 0.2, 0.2, 0.17, 0.27], [-L * 0.09, 0.27, 0.27, 0.34], [L * 0.03, 0.22, 0.24, 0.38], [L * 0.12, 0.06, 0.08, 0.42]], 14);
  // a wing is an inner panel and an outer one hinged to it, so it can flex
  const S = sp.span, k = sp.sweep, r0 = 2.0, z0 = -0.45 + (k < 0 ? 0.8 : 0), mid = S * 0.52;
  const inner = wing([[0, 0, z0, r0, 0.13], [mid, 0.05, z0 + k * 0.52, r0 * 0.66, 0.08]]), outer = wing([[0, 0, 0, r0 * 0.66, 0.08], [S - mid, 0.08, k * 0.48, r0 * 0.34, 0.035]]);
  const tip = wing([[0, 0, 0, r0 * 0.34, 0.035], [0.12, 0.42, 0.3, r0 * 0.24, 0.02]]).translate(S - mid, 0.08, k * 0.48), edge = new THREE.BoxGeometry(mid * 0.96, 0.05, 0.16).translate(mid * 0.5, 0.05, 0); edge.applyMatrix4(new THREE.Matrix4().makeShear(0, (k * 0.52 - r0 * 0.34) / mid, 0, 0, 0, 0)); edge.translate(0, 0, z0 + r0 * 0.93);
  const o = { body: join(paint), trim: join(trim), dark: join(dark), canopy: join([[canopy, one]]), innerR: join([[inner, one]]), outerR: join([[outer, one]]), tipR: join([[tip, one]]), edgeR: join([[edge, one]]), mid, eng, outZ: z0 + k * 0.52, tipAt: [S, 0.4, z0 + k + 0.6], z0 };
  for (const n of ["inner", "outer", "tip", "edge"]) o[n + "L"] = mirror(o[n + "R"]);
  cache.set(sp.id, o); return o;
}

const flameMat = (colour) => new THREE.ShaderMaterial({
  uniforms: { ...U, uCol: { value: new THREE.Color(colour) }, uPow: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: "varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
  fragmentShader: "varying vec2 vUv; varying vec3 vN, vV; uniform sampler2D uNoise; uniform vec3 uCol; uniform float uTime, uPow; void main() { float y = 1.0 - vUv.y; float n = texture2D(uNoise, vec2(vUv.x * 1.0, y * 0.35 - uTime * 2.2)).r; float rim = pow(abs(dot(vN, vV)), 1.4); float a = pow(1.0 - y, 1.8) * (0.45 + n) * rim; float dia = 0.7 + 0.5 * pow(abs(sin(y * 15.0)), 3.0); gl_FragColor = vec4(mix(uCol * 2.2, vec3(3.6), pow(1.0 - y, 5.0)) * dia * uPow, a); }",
});
const flameGeo = new THREE.CylinderGeometry(1, 0.12, 1, 14, 8, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2);
const discGeo = new THREE.CircleGeometry(1, 16);

export class Ship {
  constructor(scene, spec, paint, trail, o = {}) {
    this.scene = scene; this.spec = spec; this.group = new THREE.Group(); this.tilt = new THREE.Group(); this.group.add(this.tilt); this.group.rotation.order = "YXZ"; scene.add(this.group);
    const p = parts(spec), g = o.ghost;
    const mk = (c, r, m) => g ? this.ghostMat ??= hook(new THREE.MeshBasicMaterial({ color: "#7ad8ff", transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), null, "ghost") : hook(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: o.ai ? 0 : 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide, envMap: o.env ?? null, envMapIntensity: 0.7 }), null, "ship" + (o.ai ? "A" : "P"));
    this.mats = { body: mk(paint.body, 0.42, 0.25), trim: mk(paint.trim, 0.45, 0.2), dark: mk("#262932", 0.5, 0.6), glass: mk("#0d1a2c", 0.06, 0.6) };
    const add = (geo, m, to = this.tilt) => { const x = new THREE.Mesh(geo, m); x.castShadow = !g; to.add(x); return x; };
    add(p.body, this.mats.body); add(p.trim, this.mats.trim); add(p.dark, this.mats.dark); this.canopy = add(p.canopy, this.mats.glass);
    this.wings = [1, -1].map((s) => {
      const R = s > 0 ? "R" : "L", a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * spec.fat * 0.75, spec.wingY, 0); b.position.set(s * p.mid, 0.05, p.outZ);
      add(p["inner" + R], this.mats.body, a); add(p["edge" + R], this.mats.trim, a); add(p["outer" + R], this.mats.body, b); add(p["tip" + R], this.mats.trim, b); a.add(b); this.tilt.add(a); return { a, b, s };
    });
    this.flames = []; this.flameMat = flameMat(trail.colour); this.glow = glowMaterial(trail.colour, 5);
    if (!g) for (const [x, y, z, r] of p.eng) { const f = new THREE.Mesh(flameGeo, this.flameMat); f.position.set(x, y, z + 0.1); f.scale.set(r * 0.85, r * 0.85, 2); f.renderOrder = 5; this.tilt.add(f); const d = new THREE.Mesh(discGeo, this.glow); d.position.set(x, y, z + 0.06); d.scale.setScalar(r * 0.78); this.tilt.add(d); this.flames.push({ f, d, r }); }
    this.tips = [p.tipAt[0] + spec.fat * 0.75, p.tipAt[1], p.tipAt[2]]; this.eng = p.eng; this.sweep = 0; this.flex = 0; this.power = 1; this.t = Math.random() * 9;
  }
  /** throttle 0 to 1, boost 0 to 1, g: how hard it is turning (-1 to 1), brake 0 to 1. */
  animate(dt, { throttle = 0.6, boost = 0, g = 0, brake = 0, climb = 0 }) {
    this.t += dt; this.sweep = damp(this.sweep, boost * 0.42 - brake * 0.16, 5, dt); this.flex = damp(this.flex, 0.05 + Math.abs(g) * 0.16 + climb * 0.1, 7, dt);
    const buzz = 0.012 * Math.sin(this.t * 31) * (0.4 + boost);
    for (const w of this.wings) { w.a.rotation.set(-w.s * g * 0.10, -w.s * this.sweep, w.s * (this.flex * 0.5 + buzz)); w.b.rotation.set(-w.s * g * 0.16 + brake * 0.3, -w.s * this.sweep * 0.55, w.s * (this.flex + buzz * 2)); }
    this.power = damp(this.power, 0.55 + throttle * 0.5 + boost * 1.5, 9, dt);
    for (const { f, r } of this.flames) { f.scale.z = (1.1 + this.power * 1.7) * (1 + 0.09 * Math.sin(this.t * 47)) * (r / 0.3); f.scale.x = f.scale.y = r * (0.75 + 0.16 * this.power); }
    this.flameMat.uniforms.uPow.value = 0.45 + this.power * 0.4;
  }
  setTrail(t) { this.flameMat.uniforms.uCol.value.set(t.colour); this.glow.color.set(t.colour).multiplyScalar(5); }
  setPaint(p) { this.mats.body.color?.set(p.body); this.mats.trim.color?.set(p.trim); }
  /** A point of the ship in the world, for trails and sparks. */
  at(x, y, z, out) { return this.tilt.localToWorld(out.set(x, y, z)); }
  dispose() { this.scene.remove(this.group); }
}

/** Ribbons that face the camera, all in one mesh. */
export class Ribbons {
  constructor(scene, count, n = 44) {
    this.n = n; this.count = count; this.pts = Array.from({ length: count }, () => ({ p: new Float32Array(n * 3), len: 0, w: 0.1, a: 1, c: new THREE.Color("#fff"), on: false }));
    const g = this.g = new THREE.BufferGeometry(), v = count * n * 2, idx = [];
    this.pos = new Float32Array(v * 3); this.col = new Float32Array(v * 4);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aCol", new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    for (let r = 0; r < count; r++) for (let i = 0; i < n - 1; i++) { const a = (r * n + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "attribute vec4 aCol; varying vec4 vC; varying vec3 vP; void main() { vC = aCol; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec4 vC; varying vec3 vP; ${FOG_GLSL} void main() { gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(3.0, 11.0, distance(vP, cameraPosition)) * (1.0 - fogAmount(distance(vP, cameraPosition), vP.y))); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  push(r, v) { const q = this.pts[r]; q.p.copyWithin(3, 0, (this.n - 1) * 3); q.p[0] = v.x; q.p[1] = v.y; q.p[2] = v.z; q.len = Math.min(this.n, q.len + 1); }
  head(r, v) { const q = this.pts[r]; if (q.len) { q.p[0] = v.x; q.p[1] = v.y; q.p[2] = v.z; } }
  clear(r) { if (r === undefined) for (const q of this.pts) q.len = 0; else this.pts[r].len = 0; }
  update(cam) {
    const { n, pos, col } = this, c = cam.position;
    for (let r = 0; r < this.count; r++) {
      const q = this.pts[r], p = q.p;
      for (let i = 0; i < n; i++) {
        const k = Math.min(i, Math.max(0, q.len - 1)) * 3, a = Math.max(0, k - 3), b = Math.min((Math.max(1, q.len) - 1) * 3, k + 3), o = (r * n + i) * 2;
        const tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = p[b + 2] - p[a + 2], vx = c.x - p[k], vy = c.y - p[k + 1], vz = c.z - p[k + 2];
        let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const m = Math.hypot(sx, sy, sz) || 1, t = i / (n - 1), w = q.w * (1 - t * 0.5) / m; sx *= w; sy *= w; sz *= w;
        pos.set([p[k] + sx, p[k + 1] + sy, p[k + 2] + sz, p[k] - sx, p[k + 1] - sy, p[k + 2] - sz], o * 3);
        const al = q.len > 2 ? q.a * Math.pow(1 - t, 1.6) * Math.min(1, i / 2) : 0; for (const e of [0, 4]) { col[o * 4 + e] = q.c.r; col[o * 4 + e + 1] = q.c.g; col[o * 4 + e + 2] = q.c.b; col[o * 4 + e + 3] = al; }
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.aCol.needsUpdate = true;
  }
}

/** The inside of the glider for the first-person view: frame, dash and a live instrument screen. */
export class Cockpit {
  constructor(cam, env) {
    this.g = new THREE.Group(); cam.add(this.g); this.g.visible = false;
    const m = hook(new THREE.MeshStandardMaterial({ color: "#59606e", roughness: 0.6, metalness: 0.2, envMap: env }), null, "metal"), add = (geo, mat = m) => { const x = new THREE.Mesh(geo, mat); this.g.add(x); return x; };
    const bar = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 6);
    for (const s of [-1, 1]) { add(bar([[s * 0.30, 0.62, -0.75], [s * 0.62, 0.34, -0.86], [s * 0.86, -0.12, -0.8], [s * 0.95, -0.5, -0.6]], 0.021)); add(bar([[s * 0.95, -0.42, -0.95], [s * 0.7, -0.40, -1.0], [s * 0.4, -0.35, -1.03]], 0.02)); }
    add(bar([[-0.3, 0.62, -0.75], [0, 0.66, -0.72], [0.3, 0.62, -0.75]], 0.021));
    const dash = new THREE.Shape(); dash.moveTo(-1.1, -0.95); dash.lineTo(1.1, -0.95); dash.lineTo(1.0, -0.42); dash.quadraticCurveTo(0.5, -0.36, 0.3, -0.31); dash.lineTo(-0.3, -0.31); dash.quadraticCurveTo(-0.5, -0.36, -1.0, -0.42);
    add(new THREE.ExtrudeGeometry(dash, { depth: 0.12, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).translate(0, -0.13, -1.0));
    this.cv = document.createElement("canvas"); this.cv.width = 512; this.cv.height = 160; this.x = this.cv.getContext("2d"); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    const sc = add(new THREE.PlaneGeometry(0.72, 0.225), new THREE.MeshBasicMaterial({ map: this.tex })); sc.material.color.setScalar(1.6); sc.position.set(0, -0.575, -0.86);
    this.next = 0;
  }
  screen(t, d) {
    if (t < this.next) return; this.next = t + 0.09; const x = this.x, F = (s) => `italic 600 ${s}px "Saira Condensed", sans-serif`;
    x.fillStyle = "#081018"; x.fillRect(0, 0, 512, 160); x.fillStyle = "#ffcf8a"; x.font = F(92); x.textAlign = "right"; x.fillText(d.speed, 330, 100); x.font = F(26); x.fillText("km/h", 330, 136);
    x.fillStyle = "#2b3a48"; x.fillRect(24, 28, 26, 108); x.fillRect(462, 28, 26, 108); x.fillStyle = "#39c8ff"; x.fillRect(24, 136 - 108 * d.boost, 26, 108 * d.boost); x.fillStyle = d.hull < 0.35 ? "#ff4a30" : "#7dffb0"; x.fillRect(462, 136 - 108 * d.hull, 26, 108 * d.hull);
    x.save(); x.translate(404, 82); x.rotate(-d.roll); x.strokeStyle = "#e8f4ff"; x.lineWidth = 4; x.beginPath(); x.moveTo(-38, 0); x.lineTo(-12, 0); x.lineTo(0, 12); x.lineTo(12, 0); x.lineTo(38, 0); x.stroke(); x.restore(); this.tex.needsUpdate = true;
  }
}
