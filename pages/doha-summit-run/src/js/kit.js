// Building blocks: a mesh builder, the one shared city material, and pools of instances.
// Everything in the world is drawn from code. No models or pictures are downloaded.
import * as THREE from "three";

const col = (h) => new THREE.Color(h);
/** Uniforms every material shares. */
export const U = {
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBend: { value: new THREE.Vector2(0, 0.0005) },
  uTop: { value: col("#2f7fdb") }, uHor: { value: col("#cfeaf7") }, uGlow: { value: col("#fff") }, uNight: { value: 0 },
  uVib: { value: new THREE.Vector3(1, 1, -1e6) }, // colour of the city now, before, and how far the wave of new colour has got
  uAtlas: { value: null },
  uDust: { value: 0 }, // the haze of dust over the city: 1 is thick, 0 is a clear day
};
export const FOG = /* glsl */ `
uniform vec3 uTop, uHor, uGlow, uCam; uniform float uNight, uTime, uDust;
vec3 skyAt(vec3 d) { float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(h, 0.55)); float g = max(dot(normalize(d + vec3(0., .001, 0.)), normalize(vec3(-0.25, 0.10, -1.0))), 0.0); c = mix(c, vec3(0.88, 0.69, 0.47) * (1.0 - uNight * 0.6), uDust * (0.42 + 0.4 * exp(-h * 5.0))); return c + uGlow * (pow(g, 10.0) * 0.28 + pow(g, 120.0) * 0.5) * (1.0 - uNight * 0.7); }
float fogAt(vec3 w) { float d = length(w - uCam); return smoothstep(45.0 - 25.0 * uDust, 235.0 - 50.0 * uDust, d) * (0.94 + 0.06 * smoothstep(200., 235., d)); }
`;
export const BEND = /* glsl */ `
uniform vec2 uBend; uniform vec3 uCam;
vec4 bend(vec4 w) { float d = max(0.0, uCam.z - w.z - 6.0); w.xy += vec2(uBend.x, -uBend.y) * d * d; return w; }
`;

// What a face is made of (the fx number on each vertex)
export const FX = { PLAIN: 0, TINT: 1, GLASS: 2, CURTAIN: 3, LAMP: 4, GLOW: 5, BRICK: 6, DIAGRID: 7, DOOR: 8, PUNCH: 9, SIGN: 10, LATTICE: 11 };

/** The city material. grey: true lets the colour of the run drain out of it. */
export function cityMaterial({ grey = false, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      ${BEND}
      attribute float fx; attribute vec2 fuv; varying float vFx; varying vec2 vF; varying vec3 vTint, vW; varying float vSeed;
      #ifdef USE_INSTANCING
      attribute vec4 iTint;
      #endif`).replace("#include <project_vertex>", `
      vec4 mvPosition = vec4(transformed, 1.0);
      vTint = vec3(1.0); vSeed = 0.37; vFx = fx; vF = fuv;
      #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition; vTint = iTint.rgb; vSeed = iTint.a;
      #endif
      vec4 wp = modelMatrix * mvPosition; vW = wp.xyz; mvPosition = viewMatrix * bend(wp); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      ${FOG}
      uniform vec3 uVib; uniform sampler2D uAtlas; varying float vFx; varying vec2 vF; varying vec3 vTint, vW; varying float vSeed;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float line(float x, float w) { float f = fwidth(x) + 1e-4; float a = abs(fract(x - 0.5) - 0.5); return mix(1.0 - smoothstep(w - f * 0.5, w + f * 0.5, a), w * 2.0, smoothstep(0.35, 0.9, f)); }`)
      .replace("#include <emissivemap_fragment>", `
      int k = int(vFx + 0.5); vec3 base = diffuseColor.rgb, em = vec3(0.0); float own = 0.0;
      vec3 V = normalize(vW - uCam), N = normalize((vec4(normal, 0.0) * viewMatrix).xyz), R = reflect(V, N);
      vec3 sky = skyAt(vec3(R.x, abs(R.y) * 0.8 + 0.08, R.z)); float fres = 0.32 + 0.6 * pow(1.0 - max(dot(-V, N), 0.0), 3.0);
      vec3 warm = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.6), h21(floor(vF * 0.5) + floor(vSeed * 83.0)));
      if (k == 1) base *= vTint;
      else if (k == 2) { float lit = step(h21(floor(vW.xy * 0.41 + 0.31) + floor(vSeed * 97.0) + floor(vW.z * 0.37 + 0.17)), uNight * 0.72); em = mix(sky * fres * 0.75, warm * 1.15, lit * 0.9); base *= 0.25; own = lit; }
      else if (k == 3) {
        vec2 c = vF / vec2(1.6, 3.5); float fr = max(line(c.x, 0.05), line(c.y, 0.09)); vec2 id = floor(c);
        float lit = step(h21(id + floor(vSeed * 91.0)), uNight * 0.55), v = h21(id * 3.0 + 3.0 + floor(vSeed * 71.0));
        base = mix(base * vTint * (0.42 + 0.2 * v), base * vTint * 1.05, fr); em = mix(sky * vTint * fres * (0.72 + 0.3 * v), warm, lit * 0.85) * (1.0 - fr); own = lit;
      }
      else if (k == 4) { em = mix(vec3(0.0), vec3(1.0, 0.78, 0.42) * 2.2, smoothstep(0.1, 0.5, uNight)); }
      else if (k == 5) { em = base * 0.75; base *= 0.5; own = 1.0; }
      else if (k == 6) { vec2 b = vF / vec2(0.62, 0.21); b.x += 0.5 * mod(floor(b.y), 2.0); float mo = max(line(b.x, 0.03), line(b.y, 0.07)); base *= vTint * (0.88 + 0.2 * h21(floor(b))) ; base = mix(base, vTint * 0.8 + 0.16, mo * 0.4); }
      else if (k == 7) { vec2 q = vec2(vF.x * 18.0 + vF.y * 0.16, vF.x * 18.0 - vF.y * 0.16); float d = max(line(q.x, 0.045), line(q.y, 0.045)); float dark = step(0.62, fract((q.x) / 6.0)); vec3 g = mix(vec3(0.5, 0.75, 0.85), vec3(0.1, 0.22, 0.34), dark); em = sky * g * (fres + 0.15) * (1.0 - d) + warm * step(h21(floor(q)), uNight * 0.4) * 0.6; base = mix(g * 0.5, vec3(0.85), d); }
      else if (k == 8) { float h = fract(vSeed * 5.3); base = h < 0.2 ? vec3(0.02, 0.09, 0.2) : h < 0.4 ? vec3(0.45, 0.02, 0.05) : h < 0.6 ? vec3(0.01, 0.16, 0.12) : h < 0.8 ? vec3(0.75, 0.42, 0.02) : vec3(0.02, 0.02, 0.03); }
      else if (k == 9) {
        vec2 c = vF / vec2(2.7, 3.3), f = fract(c) - 0.5, w = fwidth(c) + 1e-4; vec2 id = floor(c);
        float in_ = (1.0 - smoothstep(0.27 - w.x, 0.27 + w.x, abs(f.x))) * (1.0 - smoothstep(0.3 - w.y, 0.3 + w.y, abs(f.y))); in_ = mix(in_, 0.32, smoothstep(0.3, 0.8, max(w.x, w.y)));
        float lit = step(h21(id + floor(vSeed * 57.0)), uNight * 0.55); base = mix(base * vTint, vec3(0.06, 0.08, 0.1), in_); em = mix(sky * fres * 0.7, warm, lit * 0.9) * in_; own = lit * in_;
      }
      else if (k == 11) { // a metal screen of stars in front of glass
        vec2 q = vec2(vF.x * 36.0, vF.y * 0.55); float a = max(line(q.x + q.y, 0.1), line(q.x - q.y, 0.1)), b = max(line(q.x * 2.0, 0.08), line(q.y * 2.0, 0.08)), s = max(a, b * 0.8); s = mix(s, 0.45, smoothstep(0.25, 0.8, fwidth(q.y) + fwidth(q.x)));
        base = mix(vec3(0.1, 0.13, 0.17), vec3(0.8, 0.78, 0.72), s) * vTint; em = mix(sky * fres * 0.6, warm * 0.9, uNight * 0.75) * (1.0 - s) + vec3(0.5, 0.35, 0.2) * s * uNight * 0.35; own = uNight * (1.0 - s);
      }
      else if (k == 10) { vec4 t = texture2D(uAtlas, vF); base = t.rgb; em = t.rgb * (0.12 + 0.6 * uNight); }
      ${grey ? `
      { float ahead = uCam.z - vW.z, fresh = 1.0 - smoothstep(uVib.z - 14.0, uVib.z, ahead); float v = mix(uVib.y, uVib.x, fresh);
        float keep = max(v, own * 0.8); vec3 pale = vec3(1.13, 0.96, 0.74); // sand
        float l = dot(base, vec3(0.3, 0.55, 0.15)), e = dot(em, vec3(0.3, 0.55, 0.15)); base = mix((l * 0.8 + 0.07) * pale, base, keep); em = mix(e * 0.8 * pale, em, keep);
        float rim = fresh * smoothstep(uVib.z - 26.0, uVib.z - 8.0, ahead) * step(1.0, uVib.z) * step(uVib.z, 239.0); em += rim * vec3(0.55, 0.36, 0.16); }` : ""}
      diffuseColor.rgb = base; totalEmissiveRadiance += em;`)
      .replace("#include <opaque_fragment>", `outgoingLight = mix(outgoingLight, skyAt(normalize(vW - uCam) * vec3(1.0, 0.6, 1.0)), fogAt(vW));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "city" + grey;
  return m;
}
export const MAT = { city: cityMaterial({ grey: true }), pop: cityMaterial() };

/** Collects faces into one mesh. Front is +z, up is +y, sizes are metres. */
export class Geo {
  p = []; n = []; c = []; u = []; f = []; i = [];
  #col = new THREE.Color();
  vert(x, y, z, nx, ny, nz, color, u, v, fx) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(color.r, color.g, color.b); this.u.push(u, v); this.f.push(fx); }
  /** A box standing on y. fx for its sides; its top and bottom are plain unless topFx is given. */
  box(x, y, z, w, h, d, hex = "#fff", fx = 0, { ry = 0, topFx = null, top = hex, taper = 1, faces = "fblrtu" } = {}) {
    const c = this.#col.clone().set(hex), ct = this.#col.clone().set(top), a = w / 2, b = d / 2, co = Math.cos(ry), si = Math.sin(ry), T = taper;
    const quad = (pts, nn, us, color, k) => { const o = this.p.length / 3; pts.forEach(([px, py, pz], j) => this.vert(x + px * co + pz * si, y + py, z - px * si + pz * co, nn[0] * co + nn[2] * si, nn[1], -nn[0] * si + nn[2] * co, color, us[j][0], us[j][1], k)); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const s = (l) => [[0, 0], [l, 0], [l, h], [0, h]], tk = topFx ?? (fx === 1 || fx === 5 ? fx : fx === 6 || fx === 9 || fx === 3 ? 1 : 0);
    if (faces.includes("f")) quad([[-a, 0, b], [a, 0, b], [a * T, h, b * T], [-a * T, h, b * T]], [0, 0, 1], s(w), c, fx);
    if (faces.includes("b")) quad([[a, 0, -b], [-a, 0, -b], [-a * T, h, -b * T], [a * T, h, -b * T]], [0, 0, -1], s(w), c, fx);
    if (faces.includes("r")) quad([[a, 0, b], [a, 0, -b], [a * T, h, -b * T], [a * T, h, b * T]], [1, 0, 0], s(d), c, fx);
    if (faces.includes("l")) quad([[-a, 0, -b], [-a, 0, b], [-a * T, h, b * T], [-a * T, h, -b * T]], [-1, 0, 0], s(d), c, fx);
    if (faces.includes("t")) quad([[-a * T, h, b * T], [a * T, h, b * T], [a * T, h, -b * T], [-a * T, h, -b * T]], [0, 1, 0], s(1), ct, tk);
    if (faces.includes("u")) quad([[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], [0, -1, 0], s(1), c, tk);
    return this;
  }
  /** Any three.js geometry. */
  add(g, hex = "#fff", fx = 0, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1, um = 1, vm = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s * sx, s * sy, s * sz));
    const q = g.clone().applyMatrix4(m), P = q.attributes.position, N = q.attributes.normal, T = q.attributes.uv, c = this.#col.clone().set(hex), o = this.p.length / 3;
    for (let j = 0; j < P.count; j++) this.vert(P.getX(j), P.getY(j), P.getZ(j), N.getX(j), N.getY(j), N.getZ(j), c, T ? T.getX(j) * um : 0, T ? T.getY(j) * vm : 0, fx);
    if (q.index) for (let j = 0; j < q.index.count; j++) this.i.push(o + q.index.getX(j)); else for (let j = 0; j < P.count; j++) this.i.push(o + j);
    return this;
  }
  cyl(x, y, z, r0, r1, h, hex, fx = 0, seg = 8, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), hex, fx, { x, y: y + h / 2, z, um: Math.PI * 2 * r0, vm: h, ...o }); }
  ball(x, y, z, r, hex, fx = 0, o = {}, a = 8, b = 6) { return this.add(new THREE.SphereGeometry(r, a, b), hex, fx, { x, y, z, ...o }); }
  /** A straight bar between two points. */
  bar(ax, ay, az, bx, by, bz, t, hex, fx = 0) {
    const a = new THREE.Vector3(ax, ay, az), d = new THREE.Vector3(bx, by, bz).sub(a), L = d.length(), g = new THREE.BoxGeometry(t, L, t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.add(g, hex, fx, { x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2 });
  }
  /** A label from the atlas, facing +z before ry. */
  sign(rect, x, y, z, w, h, ry = 0, fx = 10) {
    const c = this.#col.clone().set("#fff"), co = Math.cos(ry), si = Math.sin(ry), o = this.p.length / 3, [u0, v0, u1, v1] = rect;
    [[-w / 2, 0, u0, v0], [w / 2, 0, u1, v0], [w / 2, h, u1, v1], [-w / 2, h, u0, v1]].forEach(([a, b, u, v]) => this.vert(x + a * co, y + b, z - a * si, si, 0, co, c, u, v, fx)); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  /** A flat face from its corners, in order round its edge. both: seen from either side. */
  face(pts, hex, fx = 0, both = false) {
    const [a, b, c] = pts.map((q) => new THREE.Vector3(...q)), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), k = this.#col.clone().set(hex);
    for (const s of both ? [1, -1] : [1]) { const o = this.p.length / 3; pts.forEach((q, j) => this.vert(...q, n.x * s, n.y * s, n.z * s, k, j & 1, j >> 1, fx)); for (let j = 1; j < pts.length - 1; j++) this.i.push(o, o + (s > 0 ? j : j + 1), o + (s > 0 ? j + 1 : j)); } return this;
  }
  /** Copies another mesh in, moved, turned and scaled. */
  put(g, x, y, z, ry = 0, s = 1) {
    const o = this.p.length / 3, co = Math.cos(ry), si = Math.sin(ry);
    for (let j = 0; j < g.p.length; j += 3) { const [a, b, c] = [g.p[j] * s, g.p[j + 1] * s, g.p[j + 2] * s], [l, m, n] = [g.n[j], g.n[j + 1], g.n[j + 2]]; this.p.push(x + a * co + c * si, y + b, z - a * si + c * co); this.n.push(l * co + n * si, m, -l * si + n * co); }
    this.c.push(...g.c); this.u.push(...g.u); this.f.push(...g.f); for (const j of g.i) this.i.push(o + j); return this;
  }
  done() {
    const g = new THREE.BufferGeometry(), a = (n, d, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s));
    a("position", this.p, 3); a("normal", this.n, 3); a("color", this.c, 3); a("fuv", this.u, 2); a("fx", this.f, 1); g.setIndex(this.i); return g;
  }
}

const O = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), TC = new THREE.Color();
/** Many copies of one mesh in one draw call. Copies come and go as the run moves on. */
export class Pool {
  constructor(scene, geo, cap, { grey = true, cast = false, receive = true } = {}) {
    const g = geo.done ? geo.done() : geo; this.tint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4).fill(1), 4); g.setAttribute("iTint", this.tint);
    const m = this.mesh = new THREE.InstancedMesh(g, grey ? MAT.city : MAT.pop, cap); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < cap; i++) m.setMatrixAt(i, ZERO); this.free = Array.from({ length: cap }, (_, i) => cap - 1 - i); this.live = []; this.used = 0; m.count = 0; scene.add(m);
  }
  /** Puts one copy at distance d along the route; returns its slot, or -1 when the pool is full. */
  spawn(d, x, y, ry = 0, tint = "#fff", seed = Math.random(), s = 1, sy = s, len = 0) {
    const i = this.free.pop(); if (i === undefined) return -1;
    this.set(i, d, x, y, ry, s, sy); TC.set(tint); this.tint.setXYZW(i, TC.r, TC.g, TC.b, seed); this.tint.needsUpdate = true;
    this.live.push({ i, d: d + len }); this.used = Math.max(this.used, i + 1); this.mesh.count = this.used; return i;
  }
  set(i, d, x, y, ry = 0, s = 1, sy = s, rx = 0, rz = 0) { O.position.set(x, y, -d); O.rotation.set(rx, ry, rz); O.scale.set(s, sy, s); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); this.mesh.instanceMatrix.needsUpdate = true; }
  color(i, hex, seed = 0) { TC.set(hex); this.tint.setXYZW(i, TC.r, TC.g, TC.b, seed); this.tint.needsUpdate = true; }
  drop(i) { const j = this.live.findIndex((l) => l.i === i); if (j < 0) return; this.live.splice(j, 1); this.mesh.setMatrixAt(i, ZERO); this.mesh.instanceMatrix.needsUpdate = true; this.free.push(i); }
  /** Drops everything the camera has passed. */
  sweep(d) { for (let j = this.live.length - 1; j >= 0; j--) if (this.live[j].d < d) this.drop(this.live[j].i); this.trim(); }
  /** Draws no more slots than are in use, and fills the lowest ones first. */
  trim() { let n = 0; for (const l of this.live) if (l.i >= n) n = l.i + 1; this.used = this.mesh.count = n; this.free.sort((a, b) => b - a); }
  clear() { while (this.live.length) this.drop(this.live[0].i); this.used = 0; this.mesh.count = 0; this.free.sort((a, b) => b - a); }
}
