// Shared shader pieces: one noise texture, sun-tinted haze with low mist, and the looks of ground, water, glass, light and
// sky. Nothing is downloaded: every surface is computed.
import * as THREE from "three";
import { noise2, clamp } from "./util.js";

export const SUN_DIR = new THREE.Vector3(-0.5, 0.5, -0.7).normalize();
const c = (h) => new THREE.Color(h), v = (value) => ({ value });
/** Uniforms every material shares, so the light can change over a ride with one update. */
export const U = {
  uTime: v(0), uNoise: v(null), uSunDir: v(SUN_DIR), uFogCol: v(c("#888")), uFogSun: v(c("#fff")), uFogDen: v(0.001), uFogY: v(0), uCave: v(0),
  uSkyTop: v(c("#248")), uSkyMid: v(c("#48a")), uHorizon: v(c("#fc8")), uSunCol: v(c("#fff")), uCloud: v(c("#fff")), uCloudAmt: v(0.5), uStars: v(0), uRidge: v(c("#777")),
  uWater: v(c("#246")), uLights: v(0), uLandA: v(c("#584")), uLandB: v(c("#8a4")), uRock: v(c("#777")), uShore: v(c("#dca")), uGlow: v(c("#ffb866")), uCity: v(0), uA1: v(c("#f72")), uA2: v(c("#2cf")),
  uBoxP: v(new THREE.Vector3(0, -999, 0)), uBoxT: v(new THREE.Vector3(1, 0, 0)), uBoxS: v(new THREE.Vector4(0, 0, 0, 0)), uSnow: v(0), uBeat: v(0),
};

/** A 512px tiling texture: r soft noise, g cracks, b and a the slope of the two together. */
export function makeNoise(size = 512) {
  const h = new Float32Array(size * size), k = new Float32Array(size * size), out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let f = 0, a = 0.5, n = 8, cr = 0, ca = 0.5;
    for (let o = 0; o < 5; o++) { f += a * noise2((x / size) * n, (y / size) * n, n); cr += ca * (1 - Math.abs(noise2((x / size) * n + 0.5, (y / size) * n + 0.5, n)) * 2); a *= 0.52; ca *= 0.52; n *= 2; }
    h[y * size + x] = clamp(0.5 + f * 0.85, 0, 1); k[y * size + x] = clamp(cr * 0.85, 0, 1);
  }
  const at = (x, y) => { const i = ((y + size) % size) * size + ((x + size) % size); return h[i] * 0.7 + k[i] * 0.55; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4; out[i] = h[i / 4] * 255; out[i + 1] = k[i / 4] * 255;
    out[i + 2] = clamp(0.5 + (at(x - 1, y) - at(x + 1, y)) * 4, 0, 1) * 255; out[i + 3] = clamp(0.5 + (at(x, y - 1) - at(x, y + 1)) * 4, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const FOG_GLSL = /* glsl */ `
uniform vec3 uFogCol, uFogSun, uSunDir; uniform float uFogDen, uFogY, uCave;
vec3 fogColourAt(vec3 dir) { float s = max(dot(dir, uSunDir), 0.0); return mix(uFogCol, uFogSun * 1.25, pow(s, 5.0) * 0.75) * mix(1.0, 0.25, uCave); }
float fogAmount(float d, float y) { float low = 1.0 + 0.9 * exp(-max(y - uFogY, 0.0) / 12.0); return 1.0 - exp(-pow(d * uFogDen * low, 1.45)); }
vec3 applyFog(vec3 col, vec3 wp) { vec3 v = wp - cameraPosition; float d = length(v); return mix(col, fogColourAt(v / d), fogAmount(d, wp.y)); }`;
THREE.ShaderChunk.fog_pars_vertex = "varying vec3 vFogPos;";
THREE.ShaderChunk.fog_vertex = `
vec4 fogW = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  fogW = instanceMatrix * fogW;
#endif
vFogPos = (modelMatrix * fogW).xyz;`;
THREE.ShaderChunk.fog_pars_fragment = "varying vec3 vFogPos;\n" + FOG_GLSL;
THREE.ShaderChunk.fog_fragment = "gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vFogPos);";

/** Gives a built-in material the shared uniforms and haze, and any shader edits of its own. */
export function hook(mat, edit, key = "") {
  mat.onBeforeCompile = (sh) => { for (const k in U) sh.uniforms[k] = U[k]; edit?.(sh); };
  mat.customProgramCacheKey = () => key + (mat.userData.low ? "L" : "H"); return mat;
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
const VERT = (sh, decl, code) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + decl).replace("#include <fog_vertex>", "#include <fog_vertex>\n" + code); };

/** Lawn, paving, sand, rock and snow, by slope, height and what was painted into the vertices (paved, lamp light, shade). */
export function groundMaterial() {
  const m = std({ roughness: 0.95 });
  return hook(m, (sh) => {
    VERT(sh, "attribute vec3 aG; varying vec3 vG, vWN;", "vG = aG; vWN = mat3(modelMatrix) * objectNormal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uNoise; uniform vec3 uLandA, uLandB, uRock, uShore, uGlow, uBoxP, uBoxT; uniform vec4 uBoxS; uniform float uLights, uSnow; varying vec3 vG, vWN;`)
      .replace("#include <color_fragment>", `
      { vec3 bq = vFogPos - uBoxP; float along = dot(bq, uBoxT), across = length(bq.xz - uBoxT.xz * along); if (abs(along) < uBoxS.x && across < uBoxS.y && bq.y > uBoxS.z && bq.y < uBoxS.w) discard; }
      vec3 wn = normalize(vWN); vec2 gp = vFogPos.xz;
      vec4 n1 = texture2D(uNoise, gp * 0.0045), n2 = texture2D(uNoise, gp * 0.031), n3 = texture2D(uNoise, gp * 0.21);
      float stripe = smoothstep(-0.25, 0.25, sin(dot(gp, vec2(0.36, 0.21)))) * (1.0 - uSnow);
      vec3 g = mix(uLandA, uLandB, smoothstep(0.3, 0.7, n1.r + (n2.r - 0.5) * 0.5)) * (0.86 + 0.18 * stripe) * (0.62 + 0.42 * n3.g + 0.34 * n2.r);
      float steep = smoothstep(0.86, 0.66, wn.y + (n2.r - 0.5) * 0.28);
      g = mix(g, uRock * (0.45 + 0.9 * n2.g) * (0.7 + 0.5 * n3.r), steep);
      g = mix(g, uShore * (0.75 + 0.4 * n3.r), smoothstep(1.7, 0.5, vFogPos.y + (n2.r - 0.5) * 1.6) * (1.0 - uSnow * 0.6));
      vec2 tile = abs(fract(gp / 3.0) - 0.5); float joint = smoothstep(0.47, 0.5, max(tile.x, tile.y)); float pv = smoothstep(0.35, 0.6, vG.x + (n2.r - 0.5) * 0.12);
      vec3 pave = mix(vec3(0.42, 0.38, 0.35), vec3(0.62, 0.57, 0.52), n2.r) * (0.88 + 0.2 * n3.r) * (1.0 - 0.35 * joint * smoothstep(120.0, 20.0, length(vViewPosition)));
      g = mix(g, pave, pv);
      diffuseColor.rgb = g * vG.z;`)
      .replace("#include <normal_fragment_maps>", `
      vec3 bump = vec3(n2.b - 0.5, 0.0, n2.a - 0.5) * (0.5 + steep * 1.6) + vec3(n3.b - 0.5, 0.0, n3.a - 0.5) * 0.5 * smoothstep(160.0, 20.0, length(vViewPosition));
      normal = normalize((viewMatrix * vec4(normalize(wn + bump * (1.0 - 0.75 * pv)), 0.0)).xyz);
      totalEmissiveRadiance += diffuseColor.rgb * uGlow * vG.y * uLights * 1.5;`);
  }, "ground");
}

export function waterMaterial() {
  const m = std({ color: "#ffffff", roughness: 0.12 });
  return hook(m, (sh) => {
    VERT(sh, "attribute float aDeep; varying float vDeep;", "vDeep = aDeep;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uNoise; uniform vec3 uWater, uSkyMid, uSkyTop, uHorizon, uGlow, uA1, uA2; uniform float uTime, uCity, uLights; varying float vDeep; vec3 wN;`)
      .replace("#include <color_fragment>", `
      vec4 w1 = texture2D(uNoise, vFogPos.xz * 0.018 + vec2(uTime * 0.011, uTime * 0.007)), w2 = texture2D(uNoise, vFogPos.xz * 0.055 - vec2(uTime * 0.014, -uTime * 0.02));
      float foam = smoothstep(1.3, 0.1, vDeep + (w2.g - 0.5) * 1.6 + sin(uTime * 0.9 + w1.r * 9.0) * 0.25);
      diffuseColor.rgb = mix(uWater * (0.6 + 0.5 * w1.r) * mix(1.7, 1.0, smoothstep(0.0, 4.0, vDeep)), vec3(0.9), foam * 0.7);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.13, 0.9, foam);")
      .replace("#include <normal_fragment_maps>", `
      float far = smoothstep(900.0, 60.0, length(vViewPosition));
      wN = normalize(vec3(((w1.b - 0.5) * 0.34 + (w2.b - 0.5) * 0.26) * (0.25 + 0.75 * far), 1.0, ((w1.a - 0.5) * 0.34 + (w2.a - 0.5) * 0.26) * (0.25 + 0.75 * far)));
      normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
      vec3 vd = normalize(vFogPos - cameraPosition), rd = reflect(vd, wN); float fr = 0.03 + 0.09 * uCity + 0.9 * pow(1.0 - max(dot(-vd, wN), 0.0), 4.0);
      vec3 refl = mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, rd.y)), uSkyTop, smoothstep(0.15, 0.8, rd.y)) * 0.75;
      // the lights of the far shore, drawn down the water in broken columns
      float az = atan(vd.x + (w1.b - 0.5) * 0.10 + (w2.b - 0.5) * 0.05, vd.z) * 46.0, id = floor(az), h1 = fract(sin(id * 91.7) * 4375.5), col1 = smoothstep(0.5, 0.0, abs(fract(az) - 0.5)) * step(0.35, h1);
      vec3 tint = h1 > 0.82 ? uA1 : h1 > 0.66 ? uA2 : uGlow; refl += tint * col1 * h1 * uCity * uLights * smoothstep(0.36, 0.04, -vd.y) * (0.35 + 1.3 * w2.g) * 1.5;
      totalEmissiveRadiance += refl * fr * (1.0 - foam);`);
  }, "water");
}

/** Walls of glass: panes, floors and frames worked out from the box's own size, lit from inside as it gets dark. */
export function facadeMaterial() {
  const m = std({ roughness: 0.35, color: "#ffffff" });
  return hook(m, (sh) => {
    VERT(sh, "varying vec3 vB, vBN, vS; varying float vSeed;", `
      vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = position * sc; vS = sc; vBN = normal; vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23))) * 43758.5);`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform vec3 uSkyMid, uSkyTop, uHorizon, uGlow, uA1, uA2; uniform float uLights, uTime; varying vec3 vB, vBN, vS; varying float vSeed; float glassK; vec3 lamp;
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }`)
      .replace("#include <color_fragment>", `
      vec3 an = abs(vBN); float tall = step(34.0, vS.y); bool roof = an.y > 0.5; lamp = vec3(0.0); glassK = 0.0; vec3 wall = mix(diffuseColor.rgb, vec3(0.88, 0.86, 0.84), 0.35);
      if (roof) { vec2 q = min(vB.xz + vS.xz * 0.5, vS.xz * 0.5 - vB.xz); float e = min(q.x, q.y); diffuseColor.rgb = e < 0.7 ? wall : wall * (0.62 + 0.12 * step(0.5, fract(vB.x * 0.17))); }
      else {
        float u = an.x > 0.5 ? vB.z + vS.z * 0.5 : vB.x + vS.x * 0.5, w = an.x > 0.5 ? vS.z : vS.x, y = vB.y; vec2 cell = mix(vec2(2.4, 3.9), vec2(1.9, 3.1), tall); vec2 g = vec2(u / cell.x, y / cell.y), id = floor(g), f = fract(g);
        float aa = clamp(fwidth(g.x) * 1.5, 0.0, 0.5), pane = smoothstep(0.05 - aa, 0.09 + aa, f.x) * smoothstep(0.95 + aa, 0.91 - aa, f.x) * smoothstep(0.10, 0.16, f.y) * smoothstep(0.97, 0.93, f.y); pane = mix(pane, 0.72, smoothstep(0.35, 0.9, aa * 2.0));
        float edge = step(0.8, u) * step(0.8, w - u) * step(y, vS.y - (tall > 0.5 ? 0.6 : 2.2)); glassK = pane * edge; float lit = hs(id + vSeed * 77.0), on = step(mix(0.42, 0.55, tall), lit);
        vec3 warm = mix(uGlow, mix(vec3(0.7, 0.85, 1.0), uA2, step(0.93, lit)), step(0.82, lit)); lamp = warm * on * (0.35 + 0.65 * hs(id * 1.7 + 3.0)) * glassK * (0.75 + 0.25 * f.y);
        lamp += (vSeed > 0.5 ? uA1 : uA2) * smoothstep(0.35, 0.0, abs(y - vS.y + (tall > 0.5 ? 0.5 : 1.1))) * 1.6; // a line of light round the top
        diffuseColor.rgb = mix(wall, vec3(0.05, 0.08, 0.11), glassK);
      }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.75, 0.08, glassK);")
      .replace("#include <emissivemap_fragment>", `
      { vec3 vd = normalize(vFogPos - cameraPosition), nn = inverseTransformDirection(normal, viewMatrix), rd = reflect(vd, nn); float fr = 0.16 + 0.84 * pow(1.0 - max(dot(-vd, nn), 0.0), 3.0);
        totalEmissiveRadiance += mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.25, rd.y)), uSkyTop, smoothstep(0.2, 0.8, rd.y)) * fr * glassK * 0.62; totalEmissiveRadiance += lamp * uLights * 1.45; }`);
  }, "facade");
}

/** Leaves: mottled, with a ragged edge where a round shape would give itself away. Low ones pick up the lamps. */
export function plantMaterial() {
  return hook(std({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }), (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uNoise; uniform vec3 uGlow; uniform float uLights;").replace("#include <normal_fragment_maps>", `
      vec2 lq = vFogPos.xz * 0.35 + vFogPos.y * vec2(0.27, 0.31); vec4 leaf = texture2D(uNoise, lq); diffuseColor.rgb *= 0.5 + 1.0 * leaf.g; float rimK = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      if (vColor.g > vColor.r * 1.12 && leaf.r + 0.10 < rimK * 0.72) discard;
      normal = normalize(normal + (viewMatrix * vec4(leaf.b - 0.5, 0.3, leaf.a - 0.5, 0.0)).xyz * 1.3);`);
  }, "plant");
}

/** People: painted in the vertices, tinted one by one, bobbing and waving on their own beat. */
export function crowdMaterial() {
  return hook(std({ vertexColors: true, roughness: 0.9 }), (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aArm; uniform float uTime;").replace("#include <begin_vertex>", `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7, hop = abs(sin(uTime * (3.0 + fract(ph) * 2.0) + ph)); transformed.y += hop * 0.16; transformed.x += aArm * sin(uTime * 7.0 + ph) * 0.16;`);
  }, "crowd");
}

/** Light: signs, lamps, glass tubes. Values over 1 feed the bloom. */
export function glowMaterial(colour, power = 2, o = {}) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), ...o }); m.toneMapped = false; return hook(m, null, "glow" + (o.transparent ? "T" : "") + (o.vertexColors ? "V" : "")); }
/** Lamps that come on as it gets dark. */
export function lampMaterial(power = 3, o = {}) { const m = new THREE.MeshBasicMaterial({ color: "#ffffff", ...o }); m.toneMapped = false; return hook(m, (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLights;").replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= 0.25 + uLights * ${power.toFixed(2)};`); }, "lamp" + power); }

/** The strip of light down the middle of the track: pulses that run ahead of the train, gold where hands go up. */
export function stripMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { ...U, uBase: { value: c("#fff") }, uAt: { value: 0 } }, vertexShader: "attribute vec2 aS; varying vec2 vS; varying vec3 vP; void main() { vS = aS; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vS; varying vec3 vP; uniform vec3 uBase; uniform float uAt, uTime, uLights; ${FOG_GLSL}
      void main() { float p = fract(vS.x / 26.0 - uTime * 1.15); float k = pow(p, 5.0) * 2.6 + 0.35; vec3 col = mix(uBase, vec3(1.0, 0.62, 0.08) * 1.5, vS.y) * k * (0.75 + 0.75 * uLights); gl_FragColor = vec4(mix(col, fogColourAt(normalize(vP - cameraPosition)), fogAmount(distance(vP, cameraPosition), vP.y) * 0.8), 1.0); }` });
}
/** The inside of the light tunnel. */
export function neonMaterial() {
  return new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uTime, uBeat; uniform vec3 uA1, uA2; uniform sampler2D uNoise; ${FOG_GLSL}
      void main() { float v = vUv.y, u = vUv.x; float ring = abs(fract(v / 9.0) - 0.5) * 9.0, id = floor(v / 9.0); float glow = smoothstep(0.32, 0.1, ring) * 3.2 + exp(-ring * 1.5) * 0.55; float wave = 0.5 + 0.5 * sin(id * 0.7 - uTime * 6.0);
        vec3 col = mix(uA1, uA2, 0.5 + 0.5 * sin(v * 0.035 + u * 3.0 + uTime)) * glow * (0.35 + wave); float lines = smoothstep(0.46, 0.5, abs(fract(u * 14.0) - 0.5)); col += mix(uA2, uA1, u) * lines * pow(fract(v / 40.0 - uTime * 1.6 + sin(floor(u * 14.0) * 9.1)), 9.0) * 4.0;
        col += vec3(0.02, 0.016, 0.05) + mix(uA1, uA2, u) * 0.05; gl_FragColor = vec4(gl_FrontFacing ? col * 0.12 : col, 1.0); }` });
}
/** A beam of light in the haze. */
export function beamMaterial() {
  return new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec3 instanceTint; varying vec3 vN, vV, vT; varying float vH; void main() { vH = position.y; vT = instanceTint; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
    fragmentShader: "varying vec3 vN, vV, vT; varying float vH; uniform float uLights; void main() { float f = pow(abs(dot(vN, vV)), 2.2); gl_FragColor = vec4(vT, f * (1.0 - vH) * (1.0 - vH) * 0.34 * clamp(uLights - 0.35, 0.0, 1.0)); }" });
}

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform vec3 uSkyTop, uSkyMid, uHorizon, uCloud, uRidge, uSunCol; uniform float uCloudAmt, uStars, uTime, uSnow; ${FOG_GLSL}
      float ridge(float a, float f, float s) { return texture2D(uNoise, vec2(a * f + s, 0.13 + s)).r * 0.75 + texture2D(uNoise, vec2(a * f * 3.7 + s, 0.61)).r * 0.25; }
      void main() {
        vec3 d = normalize(vD); float y = d.y, sd = max(dot(d, uSunDir), 0.0);
        vec3 col = mix(uHorizon, uSkyMid, smoothstep(0.0, 0.26, y)); col = mix(col, uSkyTop, smoothstep(0.16, 0.8, y)); col += uSunCol * (pow(sd, 6.0) * 0.18 + pow(sd, 40.0) * 0.35);
        if (y > 0.02) {
          vec2 p = d.xz / (y + 0.12); float n = texture2D(uNoise, p * vec2(0.075, 0.13) + uTime * 0.0006).r * 0.62 + texture2D(uNoise, p * vec2(0.19, 0.35) - uTime * 0.0009).r * 0.38;
          float cl = smoothstep(1.0 - uCloudAmt, 1.22 - uCloudAmt, n + 0.05) * smoothstep(0.02, 0.2, y);
          vec3 lit = mix(uCloud * 0.62 + uSkyMid * 0.25, uCloud * 1.2 + uSunCol * pow(sd, 8.0) * 0.9, smoothstep(0.42, 0.7, n) * 0.5 + 0.5 * pow(sd, 3.0)); col = mix(col, lit, cl * 0.8);
          if (uStars > 0.0) { vec2 q = d.xz / (y + 0.4) * 140.0, id = floor(q); float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453); float st = step(0.985, h) * smoothstep(0.28, 0.0, length(fract(q) - 0.5)) * (0.6 + 0.4 * sin(uTime * 3.0 + h * 900.0)); col += st * uStars * smoothstep(0.15, 0.55, y) * (1.0 - cl) * 1.6; }
        }
        col += uSunCol * smoothstep(0.9990, 0.9995, sd) * 8.0;
        float az = atan(d.x, -d.z) / 6.2831853; vec3 fogC = fogColourAt(d) / mix(1.0, 0.25, uCave); float big = 1.0 + uSnow * 0.9;
        float r1 = (ridge(az, 3.0, 0.2) * 0.26 - 0.035) * big, r2 = (ridge(az, 5.0, 0.5) * 0.18 - 0.04) * big;
        vec3 snowy = mix(uRidge, uCloud, uSnow * 0.55 * smoothstep(0.35, 0.65, texture2D(uNoise, vec2(az * 40.0, y * 9.0)).r));
        col = mix(col, mix(snowy, fogC, 0.5), smoothstep(r1 + 0.002, r1 - 0.002, y)); col = mix(col, mix(uRidge * 0.8, fogC, 0.42), smoothstep(r2 + 0.002, r2 - 0.002, y)); col = mix(col, fogC, smoothstep(0.08, -0.03, y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
