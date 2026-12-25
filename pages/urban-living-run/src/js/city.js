// The streets: lays out buildings, trees and landmarks ahead of the camera, one district after another.
import * as THREE from "three";
import { U, BEND, FOG, MAT, Geo, Pool } from "./kit.js";
import * as B from "./models.js";
import { ROUTE, LEN, FINISH, districtAt } from "./route.js";
import { rng, pick, lerp, damp, smooth } from "./util.js";
const VIEW = 245, L = -1, RI = 1;
const STUCCO = ["#ff9db0", "#ffd166", "#8fd3c8", "#f7f2e8", "#9db8f2", "#ffb27a", "#c7a6ea", "#b9dd8c", "#f28b82"], BRICKS = ["#c4704a", "#a8553a", "#d99a63", "#b8643f", "#8c4a3a"], GLASSES = ["#bfe2f2", "#cfd9ff", "#b7eadf", "#f4e6c8"], LEAVES = ["#5fae4a", "#7bbf4c", "#4a9a55", "#94c04a"], HAZE = ["#dfe6ee", "#f0dcc4", "#d8e4e2", "#e6cfc4"];

const SKY_V = `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`;
const common = `#include <common>\n${FOG}`;
export class City {
  constructor(scene) {
    this.scene = scene; const P = (k, g, n, o) => (this.p[k] = new Pool(scene, g, n, o)), big = { cast: true }; this.p = {};
    P("terrace", B.terrace(), 84, big); P("shopA", B.shopflat(0), 34, big); P("shopB", B.shopflat(4), 34, big); P("homesA", B.homes(0), 20, big); P("homesB", B.homes(1), 20, big); P("stone", B.stone(), 40, big);
    P("towerA", B.tower(20, 64, 0), 26, big); P("towerB", B.tower(17, 88, 2), 20, big); P("block", B.block(), 90);
    P("tree", B.tree(), 70, big); P("lamp", B.lamp(), 40, big); P("phone", B.phone(), 14, big); P("post", B.post(), 14, big); P("planter", B.planter(), 40, big); P("stall", B.stall(), 40, big); P("bike", B.bike(), 40, big);
    P("bunting", B.bunting(), 24); P("bulbs", B.bulbs(), 24); P("parapet", B.parapet(), 50, big); P("rail", B.rail(), 60, big); P("land", B.land(), 60); P("boat", B.boat(), 8);
    ROUTE.forEach((_, i) => { if (i < 5) P("gate" + i, B.gate(i), 2, big); P("street" + i, B.street(i), 6); });
    // Landmarks: one or two copies each, brought in when their district comes round
    P("canary", B.tower(34, 118, 1), 2); P("bridgeTower", B.bridgeTower(), 4, big); P("bridgeSpan", B.bridgeSpan(84), 2); P("shard", B.shard(), 2); P("gherkin", B.gherkin(), 2); P("stPauls", B.stPauls(), 2); P("walkie", B.walkie(), 2); P("bigBen", B.bigBen(), 2); P("parliament", B.parliament(), 2); P("eye", B.eye(), 2); P("eyeLegs", B.eyeLegs(), 2); P("finish", B.finishArch(), 1, big); P("venue", B.venue(), 1, big);
    this.#ground(); this.#sky(); this.pal = { top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), power: 2, amb: 1, night: 0 };
    const sun = this.sun = new THREE.DirectionalLight("#fff", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 44, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight("#fff", "#b9a58c", 1.5); scene.add(this.hemi); this.reset(1);
  }
  #ground() {
    // Road and pavement: one strip that follows the camera. The pattern is worked out from the position in the world.
    const g = new THREE.PlaneGeometry(18.6, 270, 8, 110).rotateX(-Math.PI / 2); const n = g.attributes.position.count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute("fuv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("fx", new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    const m = MAT.city.clone(), base = MAT.city.onBeforeCompile; m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace("int k = int(vFx + 0.5); vec3 base = diffuseColor.rgb, em = vec3(0.0);", `int k = 0; vec3 base, em = vec3(0.0); { float x = vW.x, z = vW.z, ax = abs(x), grit = h21(floor(vW.xz * 9.0)); float fz = fwidth(z) + 1e-3;
      vec3 road = vec3(0.085, 0.09, 0.115) * (0.9 + 0.2 * grit * exp(-fz * 6.0)); float lane = 1.0 - smoothstep(0.055, 0.055 + fwidth(x), abs(ax - 1.3)); float dash = smoothstep(0.0, fz, abs(fract(z / 5.0) - 0.5) * 5.0 - 1.25); road = mix(road, vec3(0.82), lane * dash * 0.75);
      float yl = max(1.0 - smoothstep(0.05, 0.05 + fwidth(x), abs(ax - 4.05)), 1.0 - smoothstep(0.05, 0.05 + fwidth(x), abs(ax - 3.85))); road = mix(road, vec3(0.95, 0.6, 0.03), yl * 0.9);
      float zb = mod(-z, 145.0); if (zb > 64.0 && zb < 68.0) road = mix(road, vec3(0.86), step(0.5, fract(x / 1.3 + 0.25)) * step(ax, 4.2));
      vec2 q = vec2(x / 0.9, z / 1.35); q.y += 0.5 * mod(floor(q.x), 2.0); vec3 pave = vec3(0.60, 0.55, 0.47) * (0.86 + 0.2 * h21(floor(q))); pave = mix(pave, vec3(0.34, 0.31, 0.27), max(line(q.x, 0.022), line(q.y, 0.018)) * 0.8);
      float e = fwidth(x); base = mix(road, vec3(0.74, 0.71, 0.65), smoothstep(4.4 - e, 4.4 + e, ax)); base = mix(base, pave, smoothstep(4.72 - e, 4.72 + e, ax));
      vec2 lp = vec2(ax - 5.1, mod(z + 12.0, 24.0) - 12.0); em += vec3(1.0, 0.66, 0.3) * exp(-dot(lp, lp) * 0.09) * smoothstep(0.1, 0.6, uNight) * 0.32; base *= 1.0 - 0.35 * smoothstep(8.2, 9.2, ax); }`); }; m.customProgramCacheKey = () => "ground";
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.ground.frustumCulled = false; this.scene.add(this.ground);
    const w = new THREE.PlaneGeometry(420, 270, 12, 90).rotateX(-Math.PI / 2); this.water = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${BEND} varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * bend(w); }`,
      fragmentShader: `${common} varying vec3 vW; float w2(vec2 p) { return sin(p.x * 0.9 + uTime * 1.1 + sin(p.y * 0.35)) + sin(p.y * 1.3 - uTime * 0.9 + sin(p.x * 0.5)); } void main() { vec2 p = vW.xz; vec3 V = normalize(vW - uCam); float d = length(vW - uCam), k = exp(-d * 0.012); vec3 N = normalize(vec3((w2(p) - w2(p + vec2(0.3, 0.0))) * 0.13 * k, 1.0, (w2(p) - w2(p + vec2(0.0, 0.3))) * 0.13 * k)); vec3 R = reflect(V, N); float f = 0.12 + 0.88 * pow(1.0 - max(dot(-V, N), 0.0), 4.0);
        vec3 c = mix(mix(vec3(0.03, 0.17, 0.24), uTop * 0.3, 0.4), skyAt(vec3(R.x, abs(R.y), R.z)), f); c += uGlow * pow(max(dot(R, normalize(vec3(-0.25, 0.22, -1.0))), 0.0), 180.0) * 1.6; float sp = step(0.965, fract(sin(dot(floor(p * vec2(0.6, 0.25)), vec2(12.9, 78.2))) * 43758.5)); c += vec3(1.0, 0.75, 0.4) * sp * uNight * 0.35 * k;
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
  reset(seed, endless = false) { for (const k in this.p) this.p[k].clear(); this.r = rng(seed); this.endless = endless; this.cur = { [L]: -24, [RI]: -24 }; this.fur = -24; this.cell = -36; this.big = -1; this.eyes = []; this.look(0, 1); }
  #put(k, d, x, y, ry, tint, s, sy, len) { return this.p[k].spawn(d, x, y, ry, tint, this.r(), s, sy, len); }
  /** Fills one side of the street up to distance `to`. */
  #side(side, to) {
    while (this.cur[side] < to) {
      const r = this.r, d = this.cur[side], i = districtAt(d, this.endless), t = d - Math.floor(d / LEN) * LEN, face = side === L ? Math.PI / 2 : -Math.PI / 2, x = side * 9.3; let w = 12, k = null, tint = "#fff", sy = 1, set = 0;
      const open = { 0: [L, 104, 236], 2: side === L ? [L, 18, 108] : [RI, 92, 244], 3: [RI, 112, 262] }[i];
      if (open && side === open[0] && t > open[1] && t < open[2]) { this.cur[side] += 9; for (const q of [12.5, 20]) if (r() < 0.62 && !(t > open[2] - 58 && q > 13)) this.#put("tree", d + r() * 5, side * (q + r() * 3), 0, r() * 6, pick(r, LEAVES), 0.75 + r() * 0.3); continue; }
      if (!this.endless && d > FINISH - 34) { this.cur[side] = 1e9; return; }
      const river = ROUTE[i].river?.[side === L ? 0 : 1] && !(i === 1 && (t < 8 || t > 272));
      if (river) { this.cur[side] += 12; continue; }
      if (i === 0 || i === 1) { [k, w] = r() < 0.36 ? ["towerA", 22] : r() < 0.5 ? ["towerB", 19] : r() < 0.6 ? ["homesA", 15] : ["homesB", 15]; tint = k[0] === "t" ? pick(r, GLASSES) : pick(r, BRICKS); set = k[0] === "t" ? 1.5 : 0; if (k === "towerA" || k === "towerB") sy = 0.75 + r() * 0.5; }
      else if (i === 2) { [k, w] = r() < 0.62 ? ["stone", 14.4] : r() < 0.5 ? ["towerA", 22] : ["towerB", 19]; tint = k === "stone" ? pick(r, ["#fff", "#f6ead6", "#efe6dc"]) : pick(r, GLASSES); sy = 0.85 + r() * 0.35; set = k === "stone" ? 0 : 1.5; }
      else if (i === 3) { k = "stone"; w = 14.4; tint = pick(r, ["#fff", "#f6ead6", "#ffe9cf"]); sy = 0.95 + r() * 0.35; }
      else if (i === 4) { [k, w] = t % 95 > 74 ? [pick(r, ["shopA", "shopB"]), 8.05] : ["terrace", 6.02]; tint = k === "terrace" ? pick(r, STUCCO) : pick(r, BRICKS); sy = 0.96 + r() * 0.1; }
      else { [k, w] = r() < 0.5 ? [pick(r, ["shopA", "shopB"]), 8.05] : r() < 0.6 ? ["terrace", 6.02] : [pick(r, ["homesA", "homesB"]), 15]; tint = k === "terrace" ? pick(r, STUCCO) : pick(r, BRICKS); }
      this.#put(k, d + w / 2, x + side * set, 0, face, tint, 1, sy, w); this.cur[side] += w + (k[0] === "t" && k !== "terrace" ? 3 : 0);
      if (r() < (i > 3 ? 0.34 : 0.75)) this.#put("block", d + w / 2, side * (34 + r() * 34), 0, 0, i < 2 ? pick(r, GLASSES) : pick(r, HAZE), 0.8 + r() * 0.5, (i > 3 ? 0.7 : 1.2) + r() * 0.8, w);
    }
  }
  #street(to) {
    while (this.fur < to) { // lamps every 24 m, and something to look at in between
      const r = this.r, d = this.fur, i = districtAt(d, this.endless), t = d - Math.floor(d / LEN) * LEN, bridge = i === 1 && t >= 8 && t <= 272; this.fur += 6; if (!this.endless && d > FINISH - 8) continue; const n = Math.round(d / 6);
      for (const s of [L, RI]) { const riv = ROUTE[i].river?.[s === L ? 0 : 1], x = s * 5.15; if (bridge) { if (n % 4 === 0 && t > 100 && t < 180) this.#put("lamp", d, s * 8.6, 0, Math.PI / 2); continue; } if (n % 4 === 0) { if (!riv) this.#put("lamp", d, x, 0, Math.PI / 2); continue; } if (riv) { if (n % 4 === 2) this.#put("tree", d, s * 7.6, 0, r() * 6, pick(r, LEAVES), 0.74 + r() * 0.14); continue; }
        const q = r(); if (n % 4 === 2 && i !== 4) this.#put("tree", d, s * 6.7, 0, r() * 6, pick(r, LEAVES), 0.7 + r() * 0.16); else if (i === 4 && n % 2) { if (q < 0.55) this.#put("stall", d, s * 7.4, 0, -s * Math.PI / 2, pick(r, ["#ff4f7b", "#16c5c9", "#ffb01f", "#4f8f5b"])); else if (q < 0.8) this.#put("tree", d, x, 0, r() * 6, pick(r, ["#ff9fc0", "#ffc0d4", "#7bbf4c"]), 0.72); } else if (q < 0.16) this.#put("phone", d, s * 5.4, 0, -s * Math.PI / 2); else if (q < 0.28) this.#put("post", d, s * 5.2, 0, -s * Math.PI / 2); else if (q < 0.55) this.#put("planter", d, s * 5.3, 0, -s * Math.PI / 2); else if (q < 0.8) this.#put("bike", d, s * 5.1, 0, 0.3 * s, pick(r, ["#ff4f7b", "#16c5c9", "#ffc62e", "#fff"])); }
      if (i >= 4 && n % 5 === 0) this.#put(i === 5 || n % 2 ? "bulbs" : "bunting", d, 0, 0); else if (i === 2 && n % 9 === 0) this.#put("bunting", d, 0, 0); if (n % 24 === 7) this.#put("street" + i, d, 6.4, 0, 0);
    }
    while (this.cell < to) { const d = this.cell, i = districtAt(d, this.endless), t = d - Math.floor(d / LEN) * LEN, bridge = i === 1 && t >= 0 && t < 276; this.cell += 12; for (const s of [L, RI]) { const riv = ROUTE[i].river?.[s === L ? 0 : 1] && (i !== 1 || bridge); if (!riv) this.#put("land", d + 6, s * 84, 0, 0, i > 2 ? "#dfe8c8" : "#fff", 1, 1, 6); else if (i === 1) { if (Math.abs(t + 6 - 106) > 7 && Math.abs(t + 6 - 190) > 7) this.#put("rail", d + 6, s * 9.1, 0, 0, "#fff", 1, 1, 6); } else this.#put("parapet", d + 6, s * 9.4, 0, 0, "#fff", 1, 1, 6); } }
  }
  #landmarks(to) {
    while ((this.big + 1) * LEN < to + 40) {
      const b = ++this.big, o = b * LEN, i = districtAt(o + 1, this.endless); if (!this.endless && b > 5) return; const at = (k, t, x, y = 0, ry = 0, s = 1, tint = "#fff") => this.#put(k, o + t, x, y, ry, tint, s, s, 60);
      if (i < 5) at("gate" + i, b ? 14 : 46, 0);
      if (i === 0) { at("canary", 222, -27, 0, 0, 0.55, "#dfeaf0"); }
      if (i === 1) { at("bridgeTower", 106, 0); at("bridgeTower", 190, 0); at("bridgeSpan", 148, 0); at("shard", 262, -46, -4, 0.2, 0.55); at("boat", 60, -38, -4.6, 1.2); at("boat", 150, 46, -4.6, 1.8); at("walkie", 300, 44, 0, 0, 0.7); }
      if (i === 2) { at("gherkin", 92, -26, 0, 0, 0.72); at("stPauls", 208, 33, 0, 0, 0.68); }
      if (i === 3) { this.eyes.push({ i: at("eye", 172, -46, 28, 0.35, 0.76), d: o + 172 }); at("eyeLegs", 172, -46, -3, 0.35, 0.76); at("boat", 70, -40, -4.6, 0.1); at("boat", 170, -34, -4.6, 0.1); at("bigBen", 236, 19, 0, 0, 0.68); at("parliament", 285, 31, 0, -Math.PI / 2, 0.75); }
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
    const to = d + VIEW; this.#side(L, to); this.#side(RI, to); this.#street(to); this.#landmarks(to); if ((this.tick = (this.tick ?? 0) + 1) % 12 === 0) { for (const k in this.p) this.p[k].sweep(d - 24); this.eyes = this.eyes.filter((e) => e.d > d - 90); }
    for (const e of this.eyes) if (e.i >= 0) this.p.eye.set(e.i, e.d, -46, 28, 0.35, 0.76, 0.76, 0, time * 0.05);
    this.ground.position.z = Math.round(-d / 5) * 5 - 105; this.water.position.set(0, -4.2, -d - 105); this.look(d, 0, dt); this.sun.target.position.set(0, 0, -d - 12); this.sun.position.set(-13, 56, -d + 26); U.uCam.value.copy(cam.position); U.uTime.value = time;
  }
}
