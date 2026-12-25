// Builds the canyon a slice at a time ahead of the pilot and takes it away behind. Slices reuse their buffers, and
// everything repeated (boulders, plants, spires) is one instanced mesh for the whole view.
import * as THREE from "three";
import { clamp, lerp, smooth, rng, noise2 } from "./util.js";
import { BIOMES } from "./biomes.js";
import { U, SUN_DIR, hook, rockMaterial, waterMaterial, fallsMaterial, glowMaterial, skyMaterial } from "./materials.js";
import * as G from "./geometry.js";

const LEN = 96, ROWS = 32, STEP = LEN / ROWS;
const OUT = [330, 235, 160, 104, 62, 32, 13, 4], PC = OUT.length, WR = 32, FC = 15, COLS = PC * 2 + WR * 2 + FC;
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), C = new THREE.Color();
const HEX = new THREE.Color();

function gridIndex(rows, cols) {
  const a = new Uint16Array(rows * (cols - 1) * 6); let k = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols - 1; j++) { const p = i * cols + j, q = p + cols; a[k++] = p; a[k++] = p + 1; a[k++] = q; a[k++] = q; a[k++] = p + 1; a[k++] = q + 1; }
  return new THREE.BufferAttribute(a, 1);
}

export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality;
    this.root = new THREE.Group(); scene.add(this.root);
    this.mat = {
      land: rockMaterial("land"), shell: null, inst: rockMaterial("inst"), water: waterMaterial(), falls: fallsMaterial(),
      plant: hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), (sh) => {
        // leaves: mottled light and dark, and a ragged edge where a round shape would give itself away
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uNoise;").replace("#include <normal_fragment_maps>", `
          vec2 lq = vFogPos.xz * 0.35 + vFogPos.y * vec2(0.27, 0.31); vec4 leaf = texture2D(uNoise, lq);
          diffuseColor.rgb *= 0.45 + 1.1 * leaf.g; float rimK = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          if (vColor.g > vColor.r * 1.12 && leaf.r + 0.10 < rimK * 0.72) discard;
          normal = normalize(normal + (viewMatrix * vec4(leaf.b - 0.5, 0.3, leaf.a - 0.5, 0.0)).xyz * 1.3);`);
      }, "plant"),
      crystal: glowMaterial("#ffffff", 1.7), metal: hook(new THREE.MeshStandardMaterial({ color: "#2a2d36", roughness: 0.45, metalness: 0.6 }), null, "metal"),
      light: glowMaterial("#ffffff", 1), beam: glowMaterial("#ff3a2a", 4),
    };
    this.mat.land.side = THREE.DoubleSide;
    this.terrainIndex = gridIndex(ROWS, COLS);
    this.chunks = new Map(); this.free = [];
    this.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(100, 3), skyMaterial());
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    this.sun = new THREE.DirectionalLight("#fff", 4); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight("#fff", "#666", 1); scene.add(this.hemi);
    this.makeInstanced(); this.makeGates();
    this.tmp = new Float32Array((ROWS + 3) * COLS * 3);
  }

  // ---- pools of repeated things ----
  makeInstanced() {
    const m = this.mat, k = this.q.plants;
    const add = (name, geo, mat, max, shadow = true) => { const im = new THREE.InstancedMesh(geo, mat, max); im.count = 0; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; im.max = max; this.scene.add(im); return [name, im]; };
    this.pool = Object.fromEntries([
      add("rock0", G.rockGeo(3, 2), m.inst, 900), add("rock1", G.rockGeo(17, 2, 0.6), m.inst, 900), add("big", G.rockGeo(41, 3, 1.1), m.inst, 160),
      add("spire0", G.spireGeo(2), m.inst, 90), add("spire1", G.spireGeo(9), m.inst, 90),
      add("cactus", G.cactusGeo(), m.plant, 500 * k + 1), add("shrub", G.bushGeo("#5a4a2c", "#a89458", 4), m.plant, 1000 * k + 1, false),
      add("pine", G.pineGeo(), m.plant, 1500 * k + 1), add("tree", G.treeGeo(3), m.plant, 1100 * k + 1), add("palm", G.palmGeo(), m.plant, 600 * k + 1),
      add("bush", G.bushGeo("#1d4a20", "#6fa53a", 8), m.plant, 1600 * k + 1, false), add("crystal", G.crystalGeo(), m.crystal, 160, false),
    ]);
    this.fallers = new THREE.InstancedMesh(G.rockGeo(23, 3, 0.9), m.inst, 16); this.fallers.castShadow = true; this.fallers.receiveShadow = true; this.fallers.frustumCulled = false; this.fallers.count = 0; this.scene.add(this.fallers);
  }
  makeGates() {
    const mk = (g, mat, n, sh) => { const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.castShadow = !!sh; im.count = 0; this.scene.add(im); return im; };
    this.gateFrame = mk(G.hexGeo(0.085, 4, 1.7), this.mat.metal, 24, true);
    this.gateLight = mk(G.hexGeo(0.035, 4, 2.6).scale(0.9, 0.9, 1), this.mat.light, 24);
    this.gateLight.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72), 3);
    const film = new THREE.RingGeometry(0.74, 0.9, 6, 1); film.rotateZ(Math.PI / 6);
    this.gateFilm = mk(film, hook(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }), null, "film"), 24);
    this.gateFilm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72), 3);
    const mast = new THREE.CylinderGeometry(0.28, 0.75, 1, 6); mast.translate(0, -0.5, 0);
    this.gateMast = mk(mast, this.mat.metal, 48, true);
    this.beams = []; // sliding barriers: a hot beam between two rails
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 8).rotateZ(Math.PI / 2), this.mat.beam);
      const rail = new THREE.CylinderGeometry(0.9, 1.4, 74, 6).translate(0, 30, 0), l = new THREE.Mesh(rail, this.mat.metal), r = new THREE.Mesh(rail, this.mat.metal);
      const car = new THREE.BoxGeometry(5, 4, 4), cl = new THREE.Mesh(car, this.mat.metal), cr = new THREE.Mesh(car, this.mat.metal);
      l.castShadow = r.castShadow = cl.castShadow = cr.castShadow = true;
      g.add(b, l, r, cl, cr); g.visible = false; this.scene.add(g); this.beams.push({ g, b, l, r, cl, cr });
    }
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 32; const x = cv.getContext("2d");
    for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#14161c" : "#fff4e0"; x.fillRect(i * 16, j * 16, 16, 16); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    this.lines = [0, 1].map(() => {
      const g = new THREE.Group(), band = new THREE.Mesh(new THREE.BoxGeometry(76, 5, 2), hook(new THREE.MeshBasicMaterial({ map: tex }), null, "band"));
      band.position.y = 64; g.add(band);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 78, 8), this.mat.metal); p.position.set(s * 37, 28, 0); p.castShadow = true; g.add(p); const e = new THREE.Mesh(new THREE.BoxGeometry(0.7, 50, 0.7), glowMaterial("#ffc24a", 3)); e.position.set(s * 35.3, 36, 0); g.add(e); }
      g.visible = false; this.scene.add(g); return g;
    });
  }

  setTrack(track) {
    for (const c of this.chunks.values()) this.drop(c);
    this.chunks.clear(); this.track = track; this.biome = -1; this.falls = [];
    this.setBiome(track.biome0, 1); this.dirty = true;
    this.placeLine(this.lines[0], 6); this.lines[1].visible = false;
    if (track.length < 1e6) this.placeLine(this.lines[1], track.length);
  }
  placeLine(g, s) { const t = this.track; t.place(s, 0, t.base(s), g.position); g.rotation.y = -t.heading(s); g.visible = true; }

  /** Moves all colours and light towards a canyon's (k from 0 to 1). */
  setBiome(i, k) {
    const b = BIOMES[i], mixTo = (u, h) => u.value.lerp(C.set(h), k), n = (u, v) => { u.value = lerp(u.value, v, k); };
    mixTo(U.uRockA, b.rockA); mixTo(U.uRockB, b.rockB); mixTo(U.uRockC, b.rockC); mixTo(U.uTop, b.top); mixTo(U.uFloor, b.floor); mixTo(U.uWater, b.water); mixTo(U.uFoam, b.foam);
    mixTo(U.uSkyTop, b.skyTop); mixTo(U.uSkyMid, b.skyMid); mixTo(U.uHorizon, b.horizon); mixTo(U.uFogCol, b.fog); mixTo(U.uFogSun, b.fogSun); mixTo(U.uCloud, b.cloud); mixTo(U.uRidge, b.ridge); mixTo(U.uSunCol, b.sun);
    n(U.uFogDen, b.fogDensity * (this.q.view < 900 ? 1.35 : 1)); n(U.uCloudAmt, b.cloudAmount); n(U.uStars, b.stars);
    U.uTopAt.value.set(lerp(U.uTopAt.value.x, b.topAt[0], k), lerp(U.uTopAt.value.y, b.topAt[1], k));
    this.sun.color.lerp(C.set(b.sun), k); this.sunPower = lerp(this.sunPower ?? b.sunPower, b.sunPower, k);
    this.hemi.color.lerp(C.set(b.ambSky), k); this.hemi.groundColor.lerp(C.set(b.ambGround), k); this.ambPower = lerp(this.ambPower ?? b.ambPower, b.ambPower, k);
    this.grade = (this.grade ?? [...b.grade]).map((v, j) => lerp(v, b.grade[j], k));
    this.biome = i;
  }

  // ---- slices ----
  take() {
    const c = this.free.pop(); if (c) return c;
    const n = (ROWS + 1) * COLS, g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aData", new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    g.setIndex(this.terrainIndex);
    const land = new THREE.Mesh(g, this.mat.land); land.castShadow = land.receiveShadow = true;
    const w = new THREE.BufferGeometry(), wn = (ROWS + 1) * 5;
    w.setAttribute("position", new THREE.BufferAttribute(new Float32Array(wn * 3), 3)); w.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(wn * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); w.setAttribute("aFlow", new THREE.BufferAttribute(new Float32Array(wn * 3), 3)); w.setIndex(gridIndex(ROWS, 5));
    const water = new THREE.Mesh(w, this.mat.water); water.receiveShadow = true; water.renderOrder = 1;
    return { land, water, extra: [], inst: {}, falls: [] };
  }
  drop(c) {
    this.root.remove(c.land, c.water);
    for (const m of c.extra) { this.root.remove(m); m.geometry.dispose(); }
    c.extra.length = 0; c.inst = {}; c.falls = []; this.free.push(c);
  }

  build(i) {
    const t = this.track, c = this.take(), s0 = i * LEN, P = this.tmp, o = t.place(s0 + LEN / 2, 0, t.base(s0 + LEN / 2), new THREE.Vector3());
    c.i = i; c.s0 = s0; c.origin = o;
    const D = c.land.geometry.attributes.aData.array;
    for (let r = -1; r <= ROWS + 1; r++) {
      const s = s0 + r * STEP, base = t.base(s), dark = t.inside(s), row = (r + 1) * COLS, keep = r >= 0 && r <= ROWS;
      const HL = t.rim(s, -1) - base, HR = t.rim(s, 1) - base, peaks = t.shape(s, "peaks");
      const put = (j, x, h, ao, fl, dk) => {
        t.place(s, x, base + h, V); const k = (row + j) * 3; P[k] = V.x - o.x; P[k + 1] = V.y - o.y; P[k + 2] = V.z - o.z;
        if (keep) { const d = (r * COLS + j) * 4; D[d] = h; D[d + 1] = ao; D[d + 2] = fl; D[d + 3] = dk; }
      };
      const hill = (side, d, H) => H + (4 * noise2(s / 40, side * 7 + d / 30) + peaks * (0.25 + 0.75 * Math.abs(noise2(s / 170 + side * 11, d / 150 + t.off)) * 1.6 + 0.2 * noise2(s / 45, d / 40)) * smooth(10, 230, d));
      const wl = t.wall(s, -1, HL), wr = t.wall(s, 1, HR), bl = t.wall(s, -1, 0), br = t.wall(s, 1, 0);
      for (let j = 0; j < PC; j++) { put(j, -(wl + OUT[j]), hill(-1, OUT[j], HL), 1, 0, 0); put(COLS - 1 - j, wr + OUT[j], hill(1, OUT[j], HR), 1, 0, 0); }
      for (let j = 0; j < WR; j++) {
        const u = 1 - j / (WR - 1), hl = lerp(2, HL, u), hr = lerp(2, HR, u);
        const aoL = lerp(0.45, 1, smooth(0, 55, hl)), aoR = lerp(0.45, 1, smooth(0, 55, hr)), dl = dark * (1 - smooth(38, 60, hl)), dr = dark * (1 - smooth(38, 60, hr));
        put(PC + j, -t.wall(s, -1, hl), hl, aoL, 1 - smooth(2, 9, hl), dl); put(COLS - 1 - PC - j, t.wall(s, 1, hr), hr, aoR, 1 - smooth(2, 9, hr), dr);
      }
      for (let j = 0; j < FC; j++) { const x = lerp(-bl, br, (j + 1) / (FC + 1)); put(PC + WR + j, x, t.floor(s, x), 0.72, 1, dark); }
    }
    const pos = c.land.geometry.attributes.position.array, nor = c.land.geometry.attributes.normal.array;
    pos.set(P.subarray(COLS * 3, COLS * 3 * (ROWS + 2)));
    for (let r = 0; r <= ROWS; r++) for (let j = 0; j < COLS; j++) {
      const k = ((r + 1) * COLS + j) * 3, a = k - COLS * 3, b = k + COLS * 3, l = j ? k - 3 : k, q = j < COLS - 1 ? k + 3 : k;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[q] - P[l], vy = P[q + 1] - P[l + 1], vz = P[q + 2] - P[l + 2];
      let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const m = Math.hypot(nx, ny, nz) || 1, n = (r * COLS + j) * 3;
      nor[n] = nx / m; nor[n + 1] = ny / m; nor[n + 2] = nz / m;
    }
    for (const a of ["position", "normal", "aData"]) c.land.geometry.attributes[a].needsUpdate = true;
    c.land.geometry.computeBoundingSphere(); c.land.position.copy(o);

    const wp = c.water.geometry.attributes.position.array, wf = c.water.geometry.attributes.aFlow.array;
    for (let r = 0; r <= ROWS; r++) for (let j = 0; j < 5; j++) {
      const s = s0 + r * STEP, x = t.river(s) + (j - 2) * 7, k = (r * 5 + j) * 3; t.place(s, x, t.base(s), V);
      wp[k] = V.x - o.x; wp[k + 1] = V.y - o.y; wp[k + 2] = V.z - o.z; wf[k] = (j - 2) * 7; wf[k + 1] = s % 4000; wf[k + 2] = smooth(0.25, 0.9, (t.base(s - 3) - t.base(s + 3)) / 6);
    }
    c.water.geometry.attributes.position.needsUpdate = c.water.geometry.attributes.aFlow.needsUpdate = true; c.water.geometry.computeBoundingSphere(); c.water.position.copy(o);
    this.root.add(c.land, c.water);

    for (const f of t.features) {
      if (f.type === "bridge" && f.s1 >= s0 && f.s1 < s0 + LEN) this.addMesh(c, this.bridge(f));
      if (f.type === "island" && f.s1 > s0 && f.s0 < s0 + LEN) this.addMesh(c, this.island(f, Math.max(f.s0, s0), Math.min(f.s1, s0 + LEN)));
    }
    this.scatter(c);
    this.chunks.set(i, c); this.dirty = true;
  }
  addMesh(c, g, mat = this.mat.land) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = mat === this.mat.land; m.position.copy(g.userData.origin); c.extra.push(m); this.root.add(m); return m; }
  /** A surface from a grid of track points: fn(i, j) returns [s, x, h, ao, cave]. */
  sheet(rows, cols, fn) {
    const t = this.track, first = fn(0, 0), o = t.place(first[0], 0, t.base(first[0]), new THREE.Vector3()), n = (rows + 1) * cols, p = new Float32Array(n * 3), d = new Float32Array(n * 4);
    for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) { const [s, x, h, ao, dk] = fn(i, j), k = i * cols + j; t.place(s, x, t.base(s) + h, V); p[k * 3] = V.x - o.x; p[k * 3 + 1] = V.y - o.y; p[k * 3 + 2] = V.z - o.z; d[k * 4] = h; d[k * 4 + 1] = ao; d[k * 4 + 3] = dk; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aData", new THREE.BufferAttribute(d, 4)); g.setIndex(gridIndex(rows, cols)); g.computeVertexNormals(); g.userData.origin = o; return g;
  }
  bridge(b) {
    const t = this.track, n = Math.max(5, Math.ceil((b.s1 - b.s0) / 5)), F = 7, X = 44, loop = [];
    for (let i = 0; i <= n; i++) loop.push([0, i / n]); for (let i = 1; i < F; i++) loop.push([1, i / F]);
    for (let i = n; i >= 0; i--) loop.push([2, i / n]); for (let i = F - 1; i >= 0; i--) loop.push([3, i / F]);
    return this.sheet(X, loop.length, (i, j) => {
      const [part, u] = loop[j], x0 = (i / X - 0.5) * 2 * (t.half(lerp(b.s0, b.s1, 0.5)) + 40); let s = part === 1 ? b.s1 : part === 3 ? b.s0 : lerp(b.s0, b.s1, u);
      const lo = t.under(b, clamp(s, b.s0, b.s1), x0), hi = b.h + b.thick + 5 * noise2(s / 17 + b.seed, x0 / 23) + 2 * noise2(s / 6, x0 / 7);
      const h = part === 0 ? lo : part === 2 ? hi : lerp(lo, hi, u), bulge = part === 1 || part === 3 ? Math.sin(Math.PI * u) * 3.5 + 3 * noise2(x0 / 12 + b.seed, h / 9) + (Math.floor(h / 9) % 2) * 1.2 : 0;
      s += part === 1 ? bulge : part === 3 ? -bulge : 0;
      return [s, x0, h, part === 0 ? 0.4 : 0.85, b.cave && part === 0 ? 0.9 * Math.min(1, Math.min(u, 1 - u) * 6) : 0];
    });
  }
  island(f, a, b) {
    const t = this.track, W = 18, cols = W * 2 + 3, rows = Math.max(2, Math.ceil((b - a) / 3));
    return this.sheet(rows, cols, (i, j) => {
      const s = lerp(a, b, i / rows), cx = t.islandX(f, s), side = j < W ? -1 : j > W + 2 ? 1 : 0;
      const top = f.top * (0.86 + 0.14 * Math.sin(Math.PI * clamp((s - f.s0) / (f.s1 - f.s0), 0, 1))) + 5 * noise2(s / 15, 4.4);
      const h = j < W ? (j / (W - 1)) * top : j > W + 2 ? ((cols - 1 - j) / (W - 1)) * top : top + 1.5 * noise2(s / 5, j);
      const x = side ? cx + side * t.islandHalf(f, s, h, side) : cx + (j - W - 1) * 0.5 * t.islandHalf(f, s, top, 1);
      return [s, x, h - 1, lerp(0.5, 1, smooth(0, 45, h)), 0];
    });
  }
  fallsSheet(s, side, w) {
    const t = this.track, H = t.rim(s, side) - t.base(s) + 1, R = 26, K = 5, t0 = t, uv = new Float32Array((R + 1) * K * 2);
    let out = 1e9; // water leaves the wall where a ledge throws it out, and never goes back in
    const xs = []; for (let i = 0; i <= R; i++) { const h = H * (1 - i / R); out = Math.min(out, t0.wall(s, side, h) - 1.6); xs.push(out); }
    const g = this.sheet(R, K, (i, j) => { uv[(i * K + j) * 2] = j / (K - 1); uv[(i * K + j) * 2 + 1] = (i / R) * H; const q = s + (j / (K - 1) - 0.5) * w * (1 + 0.25 * i / R); return [q, side * (xs[i] - 0.8 * Math.sin((j / (K - 1)) * Math.PI)), H * (1 - i / R) - 0.5, 1, 0]; });
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
  }

  // ---- things that stand about ----
  put(c, name, s, x, h, scale, o = {}) {
    const t = this.track; t.place(s, x, t.base(s) + h, V);
    E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); Q.setFromEuler(E); S3.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
    M4.compose(V, Q, S3); (c.inst[name] ??= []).push(...M4.elements); if (o.colour) { HEX.set(o.colour); (c.inst[name + "#"] ??= []).push(HEX.r, HEX.g, HEX.b); }
  }
  scatter(c) {
    const t = this.track, r = rng((t.seed ^ Math.imul(c.i + 1000, 2654435761)) >>> 0), s0 = c.s0, any = () => s0 + r() * LEN, spin = () => r() * 6.28;
    const kind = BIOMES[t.biomeAt(s0 + LEN / 2)].plants, k = this.q.plants, wet = BIOMES[t.biomeAt(s0 + LEN / 2)].waterfalls;
    // boulders along the foot of the walls and in the river, close enough to streak past
    for (let i = 0; i < 26; i++) {
      const s = any(), side = r() < 0.5 ? -1 : 1, w = t.wall(s, side, 3), x = side * (w - 2 - Math.pow(r(), 2) * w * 0.7), z = 0.6 + Math.pow(r(), 3) * 5.2;
      this.put(c, r() < 0.5 ? "rock0" : "rock1", s, x, t.floor(s, x) + z * 0.1, z, { rx: r(), ry: spin(), rz: r() });
    }
    // broken blocks caught on the ledges
    for (let i = 0; i < 16; i++) { const s = any(), side = r() < 0.5 ? -1 : 1, h = 8 + r() * 80, z = 1 + r() * 3; this.put(c, "rock1", s, side * (t.wall(s, side, h) + z * 0.2), h, z, { ry: spin(), rx: r() * 0.6 }); }
    // stacks up on the rim, against the sky
    for (let i = 0; i < (kind === "jungle" ? 3 : 2); i++) {
      const s = any(), side = r() < 0.5 ? -1 : 1, H = t.rim(s, side) - t.base(s), d = 14 + r() * 70, R = 7 + r() * 12;
      if (kind === "snow") this.put(c, "big", s, side * (t.wall(s, side, H) + d), H - 4, [R, R * (1 + r()), R], { ry: spin() });
      else this.put(c, r() < 0.5 ? "spire0" : "spire1", s, side * (t.wall(s, side, H) + d), H - 6, [R * (kind === "jungle" ? 1.5 : 1), 26 + r() * 46, R], { ry: spin() });
    }
    for (const f of t.features) if (f.type === "pillar" && f.s >= s0 && f.s < s0 + LEN) this.put(c, f.yaw > 3 ? "spire0" : "spire1", f.s, f.x, -2, [f.r * 1.12, f.top + 2, f.r * 1.12], { ry: f.yaw });
    const onFloor = (name, n, a, b) => { for (let i = 0; i < n * k; i++) { const s = any(), side = r() < 0.5 ? -1 : 1, x = side * lerp(15, t.wall(s, side, 3) - 3, Math.sqrt(r())); if (Math.abs(x - t.river(s)) < 12 || t.inside(s) > 0.1) continue; this.put(c, name, s, x, t.floor(s, x) - 0.2, a + r() * (b - a), { ry: spin() }); } };
    const onRim = (name, n, a, b, far = 60) => { for (let i = 0; i < n * k; i++) { const s = any(), side = r() < 0.5 ? -1 : 1, H = t.rim(s, side) - t.base(s), d = 5 + r() * r() * far; this.put(c, name, s, side * (t.wall(s, side, H) + d), H - 0.8 + 2 * noise2(s / 40, d / 30), a + r() * (b - a), { ry: spin() }); } };
    const onWall = (name, n, a, b) => { for (let i = 0; i < n * k; i++) { const s = any(), side = r() < 0.5 ? -1 : 1, h = 6 + r() * 105; if (t.inside(s) > 0.1 && h < 45) continue; this.put(c, name, s, side * (t.wall(s, side, h) + 0.5), h - 0.4, a + r() * (b - a), { ry: spin(), rz: side * 0.25 }); } };
    if (kind === "desert") { onFloor("cactus", 9, 3, 7); onFloor("shrub", 34, 0.5, 1.6); onRim("shrub", 14, 1, 2.6); onRim("cactus", 6, 4, 8, 40); }
    else if (kind === "snow") { onFloor("pine", 34, 5, 14); onRim("pine", 46, 8, 18); onWall("pine", 14, 4, 8); }
    else { onFloor("palm", 16, 8, 16); onFloor("bush", 34, 0.8, 2.6); onRim("tree", 30, 12, 24); onWall("bush", 62, 1.2, 4); onWall("tree", 9, 7, 13); onFloor("tree", 7, 8, 15); onRim("palm", 12, 12, 20, 25); }
    for (let i = 0; i < 9; i++) { const s = any(); if (t.inside(s) < 0.6) continue; const side = r() < 0.5 ? -1 : 1, h = 3 + r() * 14; this.put(c, "crystal", s, side * (t.wall(s, side, h) - 0.3), h, 1.6 + r() * 3, { ry: spin(), rz: side * 0.9, colour: ["#4ae0ff", "#ff7ac0", "#8a7cff"][i % 3] }); }
    if (r() < wet && c.i > 0) for (let n = r() < wet * 0.6 ? 2 : 1; n > 0; n--) {
      const s = any(), side = r() < 0.5 ? -1 : 1; if (t.inside(s) > 0) continue;
      this.addMesh(c, this.fallsSheet(s, side, 8 + r() * 9), this.mat.falls).renderOrder = 2; c.falls.push({ s, x: side * (t.wall(s, side, 4) - 4) });
    }
  }
  refill() {
    const count = {}; for (const n in this.pool) count[n] = 0;
    for (const c of this.chunks.values()) for (const n in c.inst) {
      const colours = n.endsWith("#"), name = colours ? n.slice(0, -1) : n, p = this.pool[name], a = c.inst[n];
      if (colours) { if (!p.instanceColor) p.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(p.max * 3).fill(1), 3); const at = count[name + "#"] ?? 0; if (at + a.length <= p.max * 3) { p.instanceColor.array.set(a, at); count[name + "#"] = at + a.length; p.instanceColor.needsUpdate = true; } continue; }
      const at = count[name] * 16, room = p.max * 16 - at, part = a.length > room ? a.slice(0, room) : a; p.instanceMatrix.array.set(part, at); count[name] += part.length / 16;
    }
    for (const n in this.pool) { this.pool[n].count = count[n]; this.pool[n].visible = count[n] > 0; if (count[n]) this.pool[n].instanceMatrix.needsUpdate = true; }
    this.falls = []; for (const c of this.chunks.values()) this.falls.push(...c.falls);
    this.dirty = false;
  }

  /** `budget`: how many slices may be built this frame. */
  update(s, dt, camera, budget = 1) {
    const t = this.track, first = Math.floor((s - 130) / LEN), last = Math.floor((s + this.q.view) / LEN);
    t.extend(s + this.q.view + 700);
    for (const [i, c] of this.chunks) if (i < first || i > last) { this.drop(c); this.chunks.delete(i); this.dirty = true; }
    for (let i = first; i <= last && budget > 0; i++) if (!this.chunks.has(i)) { this.build(i); budget--; }
    if (this.dirty) this.refill();

    U.uTime.value += dt;
    const want = t.biomeAt(s + 20); this.setBiome(want, this.biome < 0 ? 1 : 1 - Math.exp(-dt * 2.2));
    const inside = t.inside(s); U.uCave.value = lerp(U.uCave.value, inside, 1 - Math.exp(-dt * 6)); U.uFogY.value = lerp(U.uFogY.value, t.base(s + 60), Math.min(1, dt * 3) || 1);
    this.hemi.intensity = this.ambPower * lerp(1, 0.55, U.uCave.value); this.sun.intensity = this.sunPower;
    this.sky.position.copy(camera.position);
    // the sun's shadows cover the stretch ahead, and move in whole texels so their edges hold still
    const size = this.q.shadowRange, cam = this.sun.shadow.camera;
    if (cam.right !== size || this.sun.shadow.mapSize.x !== this.q.shadow) { cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = 10; cam.far = 1500; cam.updateProjectionMatrix(); this.sun.shadow.mapSize.set(this.q.shadow, this.q.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.9; }
    t.place(s + size * 0.72, 0, t.base(s) + 30, V);
    V2.set(0, 1, 0).cross(SUN_DIR).normalize(); const up = S3.copy(SUN_DIR).cross(V2), tx = (2 * size) / this.q.shadow;
    const a = V.dot(V2), b = V.dot(up); V.addScaledVector(V2, Math.round(a / tx) * tx - a).addScaledVector(up, Math.round(b / tx) * tx - b);
    this.sun.target.position.copy(V); this.sun.position.copy(V).addScaledVector(SUN_DIR, 700); this.sun.target.updateMatrixWorld();
    this.updateGates(s, dt); this.updateBeams(s);
  }

  updateGates(s) {
    const t = this.track; let n = 0, m = 0;
    for (const g of t.gates) {
      if (g.s < s + (this.lead ?? -1) || g.s > s + 620 || n >= 24) continue;
      const base = t.base(g.s), near = 1 - smooth(420, 620, g.s - s), r = g.r * near; if (r < 0.1) continue;
      t.place(g.s, g.x, base + g.h, V); Q.setFromEuler(E.set(0, -t.heading(g.s), 0)); S3.set(r, r, r);
      M4.compose(V, Q, S3); this.gateFrame.setMatrixAt(n, M4); this.gateLight.setMatrixAt(n, M4); this.gateFilm.setMatrixAt(n, M4);
      const p = 0.85 + 0.15 * Math.sin(U.uTime.value * 5 - g.s * 0.02);
      if (g.state === 1) C.setRGB(0.3, 4, 1.6); else if (g.state === 2) C.setRGB(0.35, 0.06, 0.05); else if (g.kind === "risk") C.setRGB(0.1, 2.6 * p, 4.4 * p); else C.setRGB(4.6 * p, 2.1 * p, 0.35);
      this.gateLight.setColorAt(n, C); this.gateFilm.setColorAt(n, C.multiplyScalar(g.state ? 0.1 : 0.5));
      const foot = g.h - r * 0.9 + 4; S3.set(1, foot, 1); V.y = base + g.h - r * 0.9; M4.compose(V, Q, S3); this.gateMast.setMatrixAt(m++, M4);
      n++;
    }
    for (const g of [this.gateFrame, this.gateLight, this.gateFilm]) { g.count = n; g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true; }
    this.gateMast.count = m; this.gateMast.instanceMatrix.needsUpdate = true;
  }
  static beamHeight(f) { return lerp(f.low, f.high, 0.5 + 0.5 * Math.sin(U.uTime.value * f.speed * 1.4 + f.phase)); }
  updateBeams(s) {
    const t = this.track; let i = 0;
    for (const f of t.features) {
      if (f.type !== "barrier" || f.s < s - 60 || f.s > s + 700 || i >= this.beams.length) continue;
      const b = this.beams[i++], L = t.wall(f.s, -1, 30) - 1, R = t.wall(f.s, 1, 30) - 1, h = World.beamHeight(f); b.g.visible = true;
      t.place(f.s, 0, t.base(f.s), b.g.position); b.g.rotation.y = -t.heading(f.s);
      b.b.scale.x = L + R; b.b.position.set((R - L) / 2, h, 0); b.l.position.x = -L; b.r.position.x = R; b.cl.position.set(-L + 1, h, 0); b.cr.position.set(R - 1, h, 0);
    }
    for (; i < this.beams.length; i++) this.beams[i].g.visible = false;
  }
  setQuality(q) { this.q = q; this.sun.castShadow = q.shadow > 0; for (const c of this.chunks.values()) this.drop(c); this.chunks.clear(); this.dirty = true; for (const n in this.pool) { this.scene.remove(this.pool[n]); this.pool[n].dispose(); } this.scene.remove(this.fallers); this.makeInstanced(); this.mat.land.userData.low = this.mat.inst.userData.low = q.low; this.mat.land.needsUpdate = this.mat.inst.needsUpdate = true; }
}
