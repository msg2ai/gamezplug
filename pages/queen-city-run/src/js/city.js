// The streets: lays out buildings, trees and landmarks ahead of the camera, one part of Charlotte after another.
import * as THREE from "three";
import { U, BEND, FOG, MAT, Geo, Pool } from "./kit.js";
import * as B from "./models.js";
import { KIND, ROUTE, LEN, FINISH, districtAt } from "./route.js";
import { rng, pick, lerp, damp, smooth } from "./util.js";
const VIEW = 245, L = -1, RI = 1;
const PAINT = ["#f4efe2", "#a9cfe0", "#f2d28a", "#b8d3a0", "#e9b3a0", "#cfd6e6"], BRICKS = ["#c4704a", "#b5583a", "#d08a5c", "#a84f3a"], GLASSES = ["#bfe2f2", "#cfd9ff", "#b7e2ea", "#dfe8f2"], OAKS = ["#5fae4a", "#7bbf4c", "#4a9a55", "#8cc552"], DOGWOODS = ["#fff3f6", "#ffb3cf", "#ff8fb4", "#fff3f6"], HAZE = ["#dfe6ee", "#eadccb", "#d8e4e2", "#e6cfc4"];
/** The pools that throw a shadow only in the best picture quality. */
export const BUILDINGS = ["mill0", "mill1", "mill2", "cottage", "shedA", "shedB", "shopA", "shopB", "homesA", "homesB", "towerA", "towerB", "towerC", "venue"];

const SKY_V = `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`;
const common = `#include <common>\n${FOG}`;
export class City {
  constructor(scene) {
    this.scene = scene; const P = (k, g, n, o) => (this.p[k] = new Pool(scene, g, n, o)), big = { cast: true }; this.p = {};
    for (const i of [0, 1, 2]) P("mill" + i, B.mill(i), 12, big); P("cottage", B.cottage(), 30, big); P("shedA", B.shed(0), 16, big); P("shedB", B.shed(1), 16, big); P("shopA", B.shopflat(0), 34, big); P("shopB", B.shopflat(4), 34, big); P("homesA", B.homes(0), 24, big); P("homesB", B.homes(1), 24, big);
    P("towerA", B.tower(20, 64, 0), 20, big); P("towerB", B.tower(17, 82, 2), 18, big); P("towerC", B.tower(18, 72, 1), 18, big); P("block", B.block(), 90);
    P("tree", B.tree(), 150, big); P("shrub", B.shrub(), 70, big); P("lamp", B.lamp(), 40, big); P("banner", B.banner(), 40, big); P("bench", B.bench(), 40, big); P("bike", B.bike(), 40, big); P("truck", B.truck(), 34, big);
    P("pennants", B.pennants(), 20); P("bulbs", B.bulbs(), 40); P("railing", B.railing(), 40, big); P("land", B.land(), 60); P("rails", B.rails(), 40, big); P("train", B.train(), 3, big);
    ROUTE.forEach((_, i) => { if (i < 5) P("gate" + i, B.gate(i), 2, big); P("street" + i, B.street(i), 6); });
    // The start: always in full colour, so the event is the first thing to see
    const bright = { cast: true, grey: false }; P("startGate", B.startGate(), 1, bright); P("eventFlag", B.eventFlag(), 14, bright); P("eventBoard", B.eventBoard(), 4, bright); P("roadMark", B.roadMark(), 1, { grey: false });
    // Landmarks: one or two copies each, brought in when their part of the city comes round
    P("waterTower", B.waterTower(), 2, big); P("chimney", B.chimney(), 3, big); P("crownTower", B.crownTower(), 2); P("handleTower", B.handleTower(), 2); P("flareTower", B.flareTower(), 2); P("archTower", B.archTower(), 2); P("footbridge", B.footbridge(), 6, big); P("fountain", B.fountain(), 2, big); P("finish", B.finishArch(), 1, big); P("venue", B.venue(), 1, big);
    this.#ground(); this.#sky(); this.pal = { top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), power: 2, amb: 1, night: 0 };
    const sun = this.sun = new THREE.DirectionalLight("#fff", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 44, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight("#fff", "#b9a58c", 1.5); scene.add(this.hemi); this.reset(1);
  }
  #ground() {
    // Road and pavement: one strip that follows the camera. The pattern is worked out from the position in the world.
    const g = new THREE.PlaneGeometry(18.6, 270, 8, 110).rotateX(-Math.PI / 2); const n = g.attributes.position.count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute("fuv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("fx", new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    const m = MAT.city.clone(), base = MAT.city.onBeforeCompile; m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace("int k = int(vFx + 0.5); vec3 base = diffuseColor.rgb, em = vec3(0.0);", `int k = 0; vec3 base, em = vec3(0.0); { float x = vW.x, z = vW.z, ax = abs(x), grit = h21(floor(vW.xz * 9.0)); float fz = fwidth(z) + 1e-3;
      vec3 road = vec3(0.085, 0.09, 0.115) * (0.9 + 0.2 * grit * exp(-fz * 6.0)); float lane = 1.0 - smoothstep(0.055, 0.055 + fwidth(x), abs(ax - 1.3)); float dash = smoothstep(0.0, fz, abs(fract(z / 5.0) - 0.5) * 5.0 - 1.25); road = mix(road, vec3(0.82), lane * dash * 0.75);
      float yl = 1.0 - smoothstep(0.07, 0.07 + fwidth(x), abs(ax - 3.98)); road = mix(road, vec3(0.95, 0.62, 0.06), yl * 0.9); float rl = 1.0 - smoothstep(0.05, 0.05 + fwidth(x), abs(ax - 0.72)); road = mix(road, vec3(0.42, 0.44, 0.48), rl * 0.8);
      float zb = mod(-z, 145.0); if (zb > 64.0 && zb < 68.0) road = mix(road, vec3(0.86), step(0.5, fract(x / 1.3 + 0.25)) * step(ax, 4.2));
      vec2 q = vec2(x / 0.42, z / 0.86); q.y += 0.5 * mod(floor(q.x), 2.0); vec3 brick = mix(vec3(0.50, 0.24, 0.16), vec3(0.62, 0.33, 0.22), h21(floor(q))); brick = mix(brick, vec3(0.62, 0.54, 0.46), max(line(q.x, 0.05), line(q.y, 0.03)) * 0.6);
      vec2 s2 = vec2(x, z) / 2.1; vec3 slab = vec3(0.62, 0.60, 0.56) * (0.92 + 0.12 * h21(floor(s2))); slab = mix(slab, vec3(0.40, 0.39, 0.37), max(line(s2.x, 0.012), line(s2.y, 0.012)) * 0.8); vec3 pave = mix(slab, brick, 1.0 - smoothstep(5.75, 5.75 + fwidth(x), ax));
      float e = fwidth(x); base = mix(road, vec3(0.70, 0.69, 0.66), smoothstep(4.4 - e, 4.4 + e, ax)); base = mix(base, pave, smoothstep(4.72 - e, 4.72 + e, ax));
      vec2 lp = vec2(ax - 5.1, mod(z + 12.0, 24.0) - 12.0); em += vec3(1.0, 0.66, 0.3) * exp(-dot(lp, lp) * 0.09) * smoothstep(0.1, 0.6, uNight) * 0.32; base *= 1.0 - 0.35 * smoothstep(8.2, 9.2, ax); }`); }; m.customProgramCacheKey = () => "ground";
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.ground.frustumCulled = false; this.scene.add(this.ground);
    const w = new THREE.PlaneGeometry(420, 270, 12, 90).rotateX(-Math.PI / 2); this.water = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${BEND} varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * bend(w); }`,
      fragmentShader: `${common} varying vec3 vW; float w2(vec2 p) { return sin(p.x * 0.9 + uTime * 1.1 + sin(p.y * 0.35)) + sin(p.y * 1.3 - uTime * 0.9 + sin(p.x * 0.5)); } void main() { vec2 p = vW.xz; vec3 V = normalize(vW - uCam); float d = length(vW - uCam), k = exp(-d * 0.012); vec3 N = normalize(vec3((w2(p) - w2(p + vec2(0.3, 0.0))) * 0.13 * k, 1.0, (w2(p) - w2(p + vec2(0.0, 0.3))) * 0.13 * k)); vec3 R = reflect(V, N); float f = 0.12 + 0.88 * pow(1.0 - max(dot(-V, N), 0.0), 4.0);
        vec3 c = mix(mix(vec3(0.05, 0.24, 0.25), uTop * 0.3, 0.35), skyAt(vec3(R.x, abs(R.y), R.z)), f); c += uGlow * pow(max(dot(R, normalize(vec3(-0.25, 0.22, -1.0))), 0.0), 180.0) * 1.6; float sp = step(0.965, fract(sin(dot(floor(p * vec2(0.6, 0.25)), vec2(12.9, 78.2))) * 43758.5)); c += vec3(1.0, 0.75, 0.4) * sp * uNight * 0.35 * k;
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
  reset(seed, endless = false) { for (const k in this.p) this.p[k].clear(); this.r = rng(seed); this.endless = endless; this.cur = { [L]: -24, [RI]: -24 }; this.fur = -24; this.cell = -36; this.big = -1; this.trains = []; this.look(0, 1); }
  #put(k, d, x, y, ry, tint, s, sy, len) { return this.p[k].spawn(d, x, y, ry, tint, this.r(), s, sy, len); }
  #tree(d, x, r, k = 1) { const dog = r() < 0.5; this.#put("tree", d, x, 0, r() * 6, pick(r, dog ? DOGWOODS : OAKS), (dog ? 0.66 : 0.8) * k + r() * 0.14); }
  /** Fills one side of the street up to distance `to`. */
  #side(side, to) {
    while (this.cur[side] < to) {
      const r = this.r, d = this.cur[side], i = districtAt(d, this.endless), t = d - Math.floor(d / LEN) * LEN, face = side === L ? Math.PI / 2 : -Math.PI / 2; let k, w, tint = "#fff", sy = 1, set = 0;
      // Open ground: round the water tower, at the foot of the best-known towers, and the park along the greenway
      const open = { 1: [[L, 122, 170]], 2: [[RI, 34, 80], [L, 92, 146], [RI, 156, 206], [L, 214, 262]], 3: [[RI, 14, 236]] }[i]?.some((o) => side === o[0] && t > o[1] && t < o[2]);
      if (open) { this.cur[side] += 8; for (const q of i === 3 ? [12, 18, 25] : [11.5]) if (r() < 0.62 && !(i === 3 && Math.abs(t - 140) < 14)) r() < 0.75 ? this.#tree(d + r() * 5, side * (q + r() * 3), r) : this.#put("shrub", d + r() * 5, side * (q + r() * 3), 0, r() * 6, pick(r, OAKS)); continue; }
      if (!this.endless && d > FINISH - 48) { this.cur[side] = 1e9; return; }
      if (ROUTE[i].river?.[side === L ? 0 : 1]) { this.cur[side] += 8; if (r() < 0.8) this.#tree(d + r() * 4, side * (33 + r() * 9), r, 1.3); continue; }
      if (i === 0) { const q = r(); [k, w] = q < 0.4 ? ["mill" + (this.mural = ((this.mural ?? 0) + 1) % 3), 18.4] : q < 0.7 ? [pick(r, ["shopA", "shopB"]), 8.05] : ["cottage", 9.4]; tint = k === "cottage" ? pick(r, PAINT) : pick(r, BRICKS); }
      else if (i === 1) { [k, w] = r() < 0.75 ? [pick(r, ["shedA", "shedB"]), 22.6] : ["mill" + Math.floor(r() * 3), 18.4]; tint = k === "shedB" ? pick(r, PAINT) : pick(r, BRICKS); }
      else if (i === 2) { [k, w] = [["towerA", 23], ["towerB", 20], ["towerC", 21]][Math.floor(r() * 3)]; tint = pick(r, GLASSES); sy = 0.42 + r() * 0.36; set = 1.5; }
      else { [k, w] = r() < 0.6 ? [pick(r, ["homesA", "homesB"]), 14.6] : [pick(r, ["shopA", "shopB"]), 8.05]; tint = pick(r, BRICKS); if (ROUTE[i].rail && side === L) set = 9.5; }
      if (d + w > (Math.floor(d / LEN) + 1) * LEN + 4) { this.cur[side] = (Math.floor(d / LEN) + 1) * LEN; continue; } // no building reaches into the next place
      this.#put(k, d + w / 2, side * (9.3 + set), 0, face, tint, 1, sy, w); this.cur[side] += w;
      if (r() < (i === 2 ? 0.75 : 0.35)) this.#put("block", d + w / 2, side * (42 + r() * 34), 0, 0, i === 2 ? pick(r, GLASSES) : pick(r, HAZE), 0.8 + r() * 0.5, i === 2 ? 1.2 + r() * 0.9 : 0.5 + r() * 0.5, w);
    }
  }
  #street(to) {
    while (this.fur < to) { // lamps every 24 m, and something to look at in between
      const r = this.r, d = this.fur, i = districtAt(d, this.endless); this.fur += 6; if (!this.endless && d > FINISH - 8) continue; const n = Math.round(d / 6);
      for (const s of [L, RI]) {
        if (d < 76) { if (d >= 0 && n % 2 === 0 && Math.abs(d - 34) > 3) this.#put("eventFlag", d, s > 0 ? 5.2 : -7.3, 0, 0); continue; }
        const q = r(), inn = -s * Math.PI / 2; if (n % 4 === 0) { this.#put("lamp", d, s * 5.2, 0, Math.PI / 2); continue; } if (n % 4 === 2) { this.#tree(d, s * 6.5, r, 0.92); continue; }
        if (i === 1 && q < 0.4) this.#put("truck", d, s * 7.6, 0, inn, pick(r, ["#ff8fb4", "#38b9f2", "#8edb4f", "#f4efe2"])); else if (q < 0.3) this.#put("banner", d, s * 5.2, 0, 0, KIND[Math.floor(r() * 3)].color); else if (q < 0.55) this.#put("bench", d, s * 6.4, 0, inn); else if (q < 0.75) this.#put("bike", d, s * 5.4, 0, 0.3 * s, pick(r, ["#ff8fb4", "#38b9f2", "#ffc531", "#fff"])); else if (q < 0.92) this.#put("shrub", d, s * 6.4, 0, r() * 6, pick(r, OAKS), 0.9);
      }
      if ((i === 4 || i === 1) && n % 4 === 1) this.#put("bulbs", d, 0, 0); else if (i === 0 && n % 6 === 0) this.#put("pennants", d, 0, 0); if (n % 24 === 7) this.#put("street" + i, d, 6.4, 0, 0);
    }
    while (this.cell < to) { const d = this.cell, i = districtAt(d + 6, this.endless); this.cell += 12; for (const s of [L, RI]) { const x = s === L ? 0 : 1; if (ROUTE[i].river?.[x]) { this.#put("railing", d + 6, s * 9.4, 0, 0, "#fff", 1, 1, 6); this.#put("land", d + 6, s * 105, 0, 0, "#86b55a", 1, 1, 6); } else this.#put("land", d + 6, s * 84, 0, 0, i === 2 ? "#c9c5ba" : "#8fbb62", 1, 1, 6); if (s === L && ROUTE[i].rail) this.#put("rails", d + 6, -13.6, 0, 0, "#fff", 1, 1, 6); } }
  }
  #landmarks(to) {
    while ((this.big + 1) * LEN < to + 40) {
      const b = ++this.big, o = b * LEN, i = districtAt(o + 1, this.endless); if (!this.endless && b > 5) return; const at = (k, t, x, y = 0, ry = 0, s = 1, tint = "#fff") => this.#put(k, o + t, x, y, ry, tint, s, s, 70);
      if (i < 5) at("gate" + i, b ? 14 : 104, 0); if (!b) { at("startGate", 34, 0); at("roadMark", 6.5, 0); for (const x of [L, RI]) for (const t of [15, 58]) at("eventBoard", t, x * 8, 0, -x * 0.45); }
      if (i === 0) at("chimney", 170, 31);
      if (i === 1) { at("waterTower", 150, -21, 0, 0.35, 0.95); at("chimney", 236, 34); }
      if (i === 2) { at("archTower", 62, 24, 0, -0.4, 0.62); at("crownTower", 124, -23, 0, 0.2, 0.6); at("handleTower", 184, 23, 0, -0.2, 0.62); at("flareTower", 242, -23, 0, 0, 0.66); }
      if (i === 3) { at("fountain", 140, 20, 0, -0.5); for (const t of [72, 158, 244]) at("footbridge", t, -24.5, -0.2); }
      if (i === 4) this.trains.push({ i: at("train", 330, -13.6, 0.1), d: o + 330, end: o + 20 });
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
    for (const t of this.trains) if (t.i >= 0 && d > t.d - 330 && t.d > t.end) { t.d -= 13 * dt; this.p.train.set(t.i, t.d, -13.6, 0.1); if (t.d < t.end || t.d < d - 60) { this.p.train.drop(t.i); t.i = -1; } } this.trains = this.trains.filter((t) => t.i >= 0);
    this.ground.position.z = Math.round(-d / 5) * 5 - 105; this.water.position.set(0, -4.2, -d - 105); this.look(d, 0, dt); this.sun.target.position.set(0, 0, -d - 12); this.sun.position.set(-13, 56, -d + 26); U.uCam.value.copy(cam.position); U.uTime.value = time;
  }
}
