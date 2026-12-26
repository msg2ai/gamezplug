// The streets: lays out buildings, trees and landmarks ahead of the camera, one part of Doha after another.
import * as THREE from "three";
import { U, BEND, FOG, MAT, Geo, Pool } from "./kit.js";
import * as B from "./models.js";
import { KIND, ROUTE, LEN, FINISH, districtAt } from "./route.js";
import { rng, pick, lerp, damp, smooth } from "./util.js";
const VIEW = 245, L = -1, RI = 1;
const PAINT = ["#ff9f8f", "#ffd27a", "#8fd6cc", "#f9efe0", "#9fc4ee", "#ffb98a", "#e9a9c4", "#b9d9a0"], MUD = ["#d9b98a", "#e3c79c", "#cfa876", "#e9d3ad"], SAND = ["#f1e2c4", "#e8d3ab", "#f7eddb", "#dfc79c"], GLASSES = ["#bfe2f2", "#c9dcf5", "#b7eadf", "#f4e6c8"], LEAVES = ["#6da24a", "#7fae4c", "#5b9148", "#8fb055"], COATS = ["#d2a467", "#c08e52", "#e0bd88"], HAZE = ["#eaddc8", "#f0dcc4", "#dfe2dc", "#e6cfb4"];
/** The pools that throw a shadow only in the best picture quality. */
export const BUILDINGS = ["villa", "minaA", "minaB", "souqA", "souqB", "ministry", "towerA", "towerB", "towerC", "museum", "venue"];

const SKY_V = `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`;
const common = `#include <common>\n${FOG}`;
export class City {
  constructor(scene) {
    this.scene = scene; const P = (k, g, n, o) => (this.p[k] = new Pool(scene, g, n, o)), big = { cast: true }; this.p = {};
    P("villa", B.villa(), 44, big); P("minaA", B.mina(0), 40, big); P("minaB", B.mina(1), 40, big); P("souqA", B.souq(0), 40, big); P("souqB", B.souq(1), 40, big); P("ministry", B.ministry(), 22, big);
    P("towerA", B.tower(20, 64, 0), 24, big); P("towerB", B.tower(17, 82, 2), 20, big); P("towerC", B.tower(18, 72, 1), 20, big); P("block", B.block(), 90);
    P("palm", B.palm(), 110, big); P("shrub", B.shrub(), 60, big); P("lamp", B.lamp(), 40, big); P("banner", B.banner(), 40, big); P("flag", B.flag(), 24, big); P("bench", B.bench(), 40, big); P("stall", B.stall(), 40, big); P("camel", B.camel(), 28, big);
    P("pennants", B.pennants(), 20); P("lanterns", B.lanterns(), 40); P("seawall", B.seawall(), 50, big); P("land", B.land(), 60); P("dhow", B.dhow(), 14); P("sail", B.dhow(true), 10);
    ROUTE.forEach((_, i) => { if (i < 5) P("gate" + i, B.gate(i), 2, big); P("street" + i, B.street(i), 6); });
    // The start: always in full colour, so the event is the first thing to see
    const bright = { cast: true, grey: false }; P("startGate", B.startGate(), 1, bright); P("eventFlag", B.eventFlag(), 14, bright); P("eventBoard", B.eventBoard(), 4, bright); P("roadMark", B.roadMark(), 1, { grey: false });
    // Landmarks: one or two copies each, brought in when their part of the city comes round
    P("museum", B.museum(), 2, big); P("islamicArt", B.islamicArt(), 2); P("spiral", B.spiral(), 2); P("pearl", B.pearl(), 2, big); P("dohaTower", B.dohaTower(), 2); P("tornado", B.tornado(), 2); P("twist", B.twist(), 2); P("twins", B.twins(), 2); P("finish", B.finishArch(), 1, big); P("venue", B.venue(), 1, big);
    this.#ground(); this.#sky(); this.pal = { top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), power: 2, amb: 1, night: 0 };
    const sun = this.sun = new THREE.DirectionalLight("#fff", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 44, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight("#fff", "#b9a58c", 1.5); scene.add(this.hemi); this.reset(1);
  }
  #ground() {
    // Road and pavement: one strip that follows the camera. The pattern is worked out from the position in the world.
    const g = new THREE.PlaneGeometry(18.6, 270, 8, 110).rotateX(-Math.PI / 2); const n = g.attributes.position.count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute("fuv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("fx", new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    const m = MAT.city.clone(), base = MAT.city.onBeforeCompile; m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace("int k = int(vFx + 0.5); vec3 base = diffuseColor.rgb, em = vec3(0.0);", `int k = 0; vec3 base, em = vec3(0.0); { float x = vW.x, z = vW.z, ax = abs(x), grit = h21(floor(vW.xz * 9.0)); float fz = fwidth(z) + 1e-3;
      vec3 road = vec3(0.085, 0.09, 0.115) * (0.9 + 0.2 * grit * exp(-fz * 6.0)); float lane = 1.0 - smoothstep(0.055, 0.055 + fwidth(x), abs(ax - 1.3)); float dash = smoothstep(0.0, fz, abs(fract(z / 5.0) - 0.5) * 5.0 - 1.25); road = mix(road, vec3(0.82), lane * dash * 0.75);
      float yl = 1.0 - smoothstep(0.07, 0.07 + fwidth(x), abs(ax - 3.98)); road = mix(road, vec3(0.95, 0.62, 0.06), yl * 0.9); road = mix(road, vec3(0.5, 0.38, 0.24), smoothstep(3.6, 4.5, ax) * 0.35 * (0.5 + uDust));
      float zb = mod(-z, 145.0); if (zb > 64.0 && zb < 68.0) road = mix(road, vec3(0.86), step(0.5, fract(x / 1.3 + 0.25)) * step(ax, 4.2));
      vec2 q = vec2(x + z, x - z) / 1.7; vec2 o = abs(fract(q) - 0.5), r = abs(fract(vec2(x, z) / 1.7 + 0.5) - 0.5); float star = 1.0 - smoothstep(0.2, 0.2 + fwidth(q.x), max(o.x, o.y)); star = mix(star, 0.16, smoothstep(0.2, 0.7, fwidth(q.x)));
      vec3 pave = vec3(0.70, 0.59, 0.43) * (0.9 + 0.14 * h21(floor(q))); pave = mix(pave, vec3(0.80, 0.72, 0.58), star); pave = mix(pave, vec3(0.45, 0.35, 0.24), max(line(q.x, 0.018), line(q.y, 0.018)) * 0.6);
      float e = fwidth(x); vec3 kerb = mix(vec3(0.86, 0.84, 0.78), vec3(0.16, 0.15, 0.16), mix(step(0.5, fract(z / 3.0)), 0.5, smoothstep(0.1, 0.5, fz / 3.0))); base = mix(road, kerb, smoothstep(4.4 - e, 4.4 + e, ax)); base = mix(base, pave, smoothstep(4.72 - e, 4.72 + e, ax));
      vec2 lp = vec2(ax - 5.1, mod(z + 12.0, 24.0) - 12.0); em += vec3(1.0, 0.66, 0.3) * exp(-dot(lp, lp) * 0.09) * smoothstep(0.1, 0.6, uNight) * 0.32; base *= 1.0 - 0.35 * smoothstep(8.2, 9.2, ax); }`); }; m.customProgramCacheKey = () => "ground";
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.ground.frustumCulled = false; this.scene.add(this.ground);
    const w = new THREE.PlaneGeometry(420, 270, 12, 90).rotateX(-Math.PI / 2); this.water = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${BEND} varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * bend(w); }`,
      fragmentShader: `${common} varying vec3 vW; float w2(vec2 p) { return sin(p.x * 0.9 + uTime * 1.1 + sin(p.y * 0.35)) + sin(p.y * 1.3 - uTime * 0.9 + sin(p.x * 0.5)); } void main() { vec2 p = vW.xz; vec3 V = normalize(vW - uCam); float d = length(vW - uCam), k = exp(-d * 0.012); vec3 N = normalize(vec3((w2(p) - w2(p + vec2(0.3, 0.0))) * 0.13 * k, 1.0, (w2(p) - w2(p + vec2(0.0, 0.3))) * 0.13 * k)); vec3 R = reflect(V, N); float f = 0.12 + 0.88 * pow(1.0 - max(dot(-V, N), 0.0), 4.0);
        vec3 c = mix(mix(vec3(0.02, 0.27, 0.30), uTop * 0.3, 0.35), skyAt(vec3(R.x, abs(R.y), R.z)), f); c += uGlow * pow(max(dot(R, normalize(vec3(-0.25, 0.22, -1.0))), 0.0), 180.0) * 1.6; float sp = step(0.965, fract(sin(dot(floor(p * vec2(0.6, 0.25)), vec2(12.9, 78.2))) * 43758.5)); c += vec3(1.0, 0.75, 0.4) * sp * uNight * 0.35 * k;
        gl_FragColor = vec4(mix(c, skyAt(V * vec3(1.0, 0.6, 1.0)), fogAt(vW)), 1.0); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace("1.0); #include", "1.0);\n#include") })); this.water.position.y = -4.2; this.water.frustumCulled = false; this.scene.add(this.water);
  }
  #sky() {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: SKY_V, fragmentShader: `${common} varying vec3 vD;
      float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec3 d = normalize(vD); vec3 c = skyAt(d); if (d.y > 0.015) { vec2 p = d.xz / (d.y + 0.16) * 1.5 + vec2(uTime * 0.012, 0.0); float n = ns(p) * 0.5 + ns(p * 2.1 + 3.1) * 0.27 + ns(p * 4.3) * 0.15 + ns(p * 8.7) * 0.08; float cl = smoothstep(0.5, 0.72, n) * smoothstep(0.015, 0.16, d.y); vec3 lit = mix(vec3(1.0), uGlow, 0.45) * mix(1.0, 0.34, uNight); c = mix(c, mix(lit, mix(uHor, uTop, 0.35), smoothstep(0.62, 0.95, n) * 0.6), cl * 0.82);
        vec2 sp = vec2(atan(d.x, d.z) * 70.0, d.y * 90.0), g = floor(sp), o = fract(sp) - 0.5; c += step(0.975, hh(g)) * smoothstep(0.13, 0.04, length(o)) * smoothstep(0.45, 1.0, uNight) * (1.0 - cl) * smoothstep(0.08, 0.35, d.y); } gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.far = new THREE.Mesh(B.skyline().done(), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vD; varying vec3 vN; void main() { vD = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(cameraPosition.x, 0.0, cameraPosition.z), 1.0); }`, fragmentShader: `${common} varying vec3 vD, vN; void main() { vec3 d = normalize(vD); vec3 h = skyAt(d * vec3(1.0, 0.6, 1.0)); float up = smoothstep(-10.0, 70.0, vD.y); float side = 0.5 + 0.5 * dot(vN, normalize(vec3(-0.6, 0.3, 0.5))); vec3 c = mix(h, mix(uTop, uHor, 0.35) * (0.62 + 0.3 * side), 0.12 + 0.36 * up); vec2 g = floor(vec2(atan(d.x, d.z) * 420.0, vD.y * 0.35)); c += vec3(1.0, 0.7, 0.35) * step(0.8, fract(sin(dot(g, vec2(12.98, 78.23))) * 43758.5)) * uNight * 0.55; gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.far.frustumCulled = false; this.far.renderOrder = -9; this.scene.add(this.far);
  }
  reset(seed, endless = false) { for (const k in this.p) this.p[k].clear(); this.r = rng(seed); this.endless = endless; this.cur = { [L]: -24, [RI]: -24 }; this.fur = -24; this.cell = -36; this.big = -1; this.look(0, 1); }
  #put(k, d, x, y, ry, tint, s, sy, len) { return this.p[k].spawn(d, x, y, ry, tint, this.r(), s, sy, len); }
  /** Fills one side of the street up to distance `to`. */
  #side(side, to) {
    while (this.cur[side] < to) {
      const r = this.r, d = this.cur[side], i = districtAt(d, this.endless), t = d - Math.floor(d / LEN) * LEN, face = side === L ? Math.PI / 2 : -Math.PI / 2; let k, w, tint, sy = 1, set = 0;
      // Open ground: round the National Museum, the park along the Corniche, and at the foot of the best-known towers
      const open = { 0: [[L, 92, 262]], 3: [[L, 14, 214]], 4: [[L, 40, 94], [RI, 98, 154], [L, 164, 214], [RI, 208, 262]] }[i]?.some((o) => side === o[0] && t > o[1] && t < o[2]);
      if (open) { this.cur[side] += 8; if (i === 3) { for (const q of [12, 17, 24]) if (r() < 0.6 && !(Math.abs(t - 150) < 16 && q < 30)) this.#put(r() < 0.6 ? "palm" : "shrub", d + r() * 5, side * (q + r() * 3), 0, r() * 6, pick(r, LEAVES), 0.85 + r() * 0.3); } else if (r() < 0.5) this.#put("palm", d, side * 10.6, 0, r() * 6, pick(r, LEAVES), 0.8 + r() * 0.2); continue; }
      if (!this.endless && d > FINISH - 34) { this.cur[side] = 1e9; return; }
      if (ROUTE[i].river?.[side === L ? 0 : 1]) { this.cur[side] += 12; continue; }
      if (i === 0) { [k, w] = r() < 0.75 ? ["villa", 12.6] : ["ministry", 14.6]; tint = pick(r, SAND); sy = 0.92 + r() * 0.25; }
      else if (i === 1) { k = pick(r, ["minaA", "minaB"]); w = 7.05; do tint = pick(r, PAINT); while (tint === this.paint); this.paint = tint; sy = 0.95 + r() * 0.12; }
      else if (i === 2) { k = pick(r, ["souqA", "souqB"]); w = 9.05; tint = pick(r, MUD); sy = 0.95 + r() * 0.12; }
      else if (i === 3) { k = "ministry"; w = 15; tint = "#fff"; }
      else { [k, w] = [["towerA", 23], ["towerB", 20], ["towerC", 21]][Math.floor(r() * 3)]; tint = pick(r, GLASSES); sy = 0.42 + r() * 0.36; set = 1.5; }
      this.#put(k, d + w / 2, side * (9.3 + set), 0, face, tint, 1, sy, w); this.cur[side] += w;
      if (r() < (i === 4 ? 0.75 : i === 2 ? 0.2 : 0.4)) this.#put("block", d + w / 2, side * (38 + r() * 34), 0, 0, i > 3 ? pick(r, GLASSES) : pick(r, HAZE), 0.8 + r() * 0.5, i > 3 ? 1.2 + r() * 0.9 : 0.5 + r() * 0.4, w);
    }
  }
  #street(to) {
    while (this.fur < to) { // lamps every 24 m, and something to look at in between
      const r = this.r, d = this.fur, i = districtAt(d, this.endless); this.fur += 6; if (!this.endless && d > FINISH - 8) continue; const n = Math.round(d / 6);
      for (const s of [L, RI]) {
        if (d < 76) { if (d >= 0 && n % 2 === 0 && Math.abs(d - 34) > 3) this.#put("eventFlag", d, s > 0 ? 5.2 : -6.6, 0, 0); continue; }
        const sea = ROUTE[i].river?.[s === L ? 0 : 1], q = r(), inn = -s * Math.PI / 2; if (n % 4 === 0) { this.#put("lamp", d, s * 5.2, 0, 0); continue; }
        if (sea) { if (n % 4 === 2) this.#put("palm", d, s * 7.3, 0, r() * 6, pick(r, LEAVES), 0.82 + r() * 0.16); else if (i === 3 && n % 8 === 1) this.#put("flag", d, s * 8.3, 0); else if (q < 0.4) this.#put("bench", d, s * 7.9, 0, inn); continue; }
        if (i === 2) { if (n % 2) { if (q < 0.6) this.#put("stall", d, s * 6.2, 0, inn, pick(r, ["#8a1538", "#1f7f86", "#c78a2a", "#4f6f4b"])); else if (q < 0.85) this.#put("camel", d, s * 6.3, 0, r() < 0.5 ? 0.15 : Math.PI - 0.15, pick(r, COATS)); } continue; }
        if (n % 4 === 2) this.#put("palm", d, s * 6.5, 0, r() * 6, pick(r, LEAVES), 0.78 + r() * 0.18); else if (q < 0.34) this.#put("banner", d, s * 5.2, 0, 0, KIND[Math.floor(r() * 3)].color); else if (q < 0.6) this.#put("bench", d, s * 6, 0, inn); else if (q < 0.85) this.#put("shrub", d, s * 6.2, 0, r() * 6, pick(r, LEAVES), 0.9);
      }
      if (i === 2 ? n % 3 === 0 : i > 3 && n % 5 === 0) this.#put("lanterns", d, 0, 0); else if (i === 1 && n % 6 === 0) this.#put("pennants", d, 0, 0); if (n % 24 === 7) this.#put("street" + i, d, 6.4, 0, 0);
      if (ROUTE[i].river && n % 5 === 0) { const x = 26 + r() * 60, clear = i !== 1 || Math.abs(d % LEN - 176) > 62 || x < 30; if (clear) this.#put(r() < 0.6 ? "dhow" : "sail", d, x, -4.3, r() * 6.3, "#fff", 0.9 + r() * 0.35, undefined, 12); }
    }
    while (this.cell < to) { const d = this.cell, i = districtAt(d, this.endless); this.cell += 12; for (const s of [L, RI]) if (ROUTE[i].river?.[s === L ? 0 : 1]) this.#put("seawall", d + 6, s * 9.4, 0, 0, "#fff", 1, 1, 6); else this.#put("land", d + 6, s * 84, 0, 0, i === 3 ? "#8fae5e" : "#dcc49a", 1, 1, 6); }
  }
  #landmarks(to) {
    while ((this.big + 1) * LEN < to + 40) {
      const b = ++this.big, o = b * LEN, i = districtAt(o + 1, this.endless); if (!this.endless && b > 5) return; const at = (k, t, x, y = 0, ry = 0, s = 1, tint = "#fff") => this.#put(k, o + t, x, y, ry, tint, s, s, 70);
      if (i < 5) at("gate" + i, b ? 14 : 104, 0); if (!b) { at("startGate", 34, 0); at("roadMark", 6.5, 0); for (const x of [L, RI]) for (const t of [15, 58]) at("eventBoard", t, x * 8, 0, -x * 0.45); }
      if (i === 0) at("museum", 180, -17.5);
      if (i === 1) at("islamicArt", 176, 78, -1.5, 0.35, 0.95);
      if (i === 2) { at("spiral", 150, -34, 0, 0, 1.05); }
      if (i === 3) at("pearl", 150, -19, 0, 0.7, 1.05);
      if (i === 4) { at("twins", 76, -28, 0, 0.5, 0.6); at("dohaTower", 136, 21, 0, 0, 0.62); at("tornado", 198, -22, 0, 0, 0.66); at("twist", 246, 22, 0, 0.2, 0.66); }
      if (i === 5) { at("finish", 150, 0); at("venue", 150 + 36, 0); }
    }
  }
  /** Colours of the day at distance d. */
  look(d, now = 0, dt = 0) {
    const f = Math.max(0, d) / LEN, i = districtAt(d, this.endless), n = this.endless ? (i + 1) % 5 : Math.min(5, i + 1), t = smooth(0.72, 1.0, f - Math.floor(f)), a = ROUTE[i], b = ROUTE[!this.endless && f >= 5 ? 5 : n], p = this.pal, c = new THREE.Color();
    for (const k of ["top", "hor", "sun"]) p[k].set(a[k]).lerp(c.set(b[k]), t); p.power = lerp(a.power, b.power, t); p.amb = lerp(a.amb, b.amb, t); p.night = lerp(a.night, b.night, t);
    const k = now ? 1 : 1 - Math.exp(-3 * dt); U.uTop.value.lerp(p.top, k); U.uHor.value.lerp(p.hor, k); U.uGlow.value.lerp(p.sun, k); U.uNight.value = lerp(U.uNight.value, p.night, k); this.sun.color.copy(U.uGlow.value); this.sun.intensity = lerp(this.sun.intensity, p.power, k); this.hemi.intensity = lerp(this.hemi.intensity, p.amb, k); this.hemi.color.copy(U.uTop.value).lerp(c.set("#fff"), 0.6);
  }
  update(d, cam, dt, time) {
    const to = d + VIEW; this.#side(L, to); this.#side(RI, to); this.#street(to); this.#landmarks(to); if ((this.tick = (this.tick ?? 0) + 1) % 12 === 0) { for (const k in this.p) this.p[k].sweep(d - 24); }
    this.ground.position.z = Math.round(-d / 5) * 5 - 105; this.water.position.set(0, -4.2, -d - 105); this.look(d, 0, dt); this.sun.target.position.set(0, 0, -d - 12); this.sun.position.set(-13, 56, -d + 26); U.uCam.value.copy(cam.position); U.uTime.value = time;
  }
}
