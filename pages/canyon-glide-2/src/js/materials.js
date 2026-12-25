// Shared shader pieces: one procedural noise texture, sun-tinted fog with low mist, and the rock, water and light looks.
// Nothing is downloaded: every surface is computed from noise.
import * as THREE from "three";
import { noise2, clamp } from "./util.js";

export const SUN_DIR = new THREE.Vector3(-0.50, 0.66, -0.72).normalize();

const c = (h) => new THREE.Color(h);
/** Uniforms every material shares, so a change of canyon is one update. */
export const U = {
  uTime: { value: 0 }, uNoise: { value: null }, uSunDir: { value: SUN_DIR },
  uFogCol: { value: c("#888") }, uFogSun: { value: c("#fff") }, uFogDen: { value: 0.001 }, uFogY: { value: 0 }, uCave: { value: 0 },
  uRockA: { value: c("#888") }, uRockB: { value: c("#999") }, uRockC: { value: c("#555") }, uTop: { value: c("#aaa") }, uTopAt: { value: new THREE.Vector2(0.6, 0.9) }, uFloor: { value: c("#777") },
  uWater: { value: c("#246") }, uFoam: { value: c("#fff") }, uSkyTop: { value: c("#248") }, uSkyMid: { value: c("#48a") }, uHorizon: { value: c("#fc8") }, uSunCol: { value: c("#fff") },
  uCloud: { value: c("#fff") }, uCloudAmt: { value: 0.5 }, uStars: { value: 0 }, uRidge: { value: c("#777") },
};

/** A 512px tiling texture: r soft noise, g cracks, b and a the slope of the two together (a normal map in two channels). */
export function makeNoise(size = 512) {
  const h = new Float32Array(size * size), k = new Float32Array(size * size), out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let f = 0, a = 0.5, n = 8, cr = 0, ca = 0.5;
    for (let o = 0; o < 5; o++) { f += a * noise2((x / size) * n + o * 0, (y / size) * n, n); cr += ca * (1 - Math.abs(noise2((x / size) * n + 0.5, (y / size) * n + 0.5, n)) * 2); a *= 0.52; ca *= 0.52; n *= 2; }
    h[y * size + x] = clamp(0.5 + f * 0.85, 0, 1); k[y * size + x] = clamp(cr * 0.85, 0, 1);
  }
  const at = (x, y) => { const i = ((y + size) % size) * size + ((x + size) % size); return h[i] * 0.7 + k[i] * 0.55; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    out[i] = h[i / 4] * 255; out[i + 1] = k[i / 4] * 255;
    out[i + 2] = clamp(0.5 + (at(x - 1, y) - at(x + 1, y)) * 4, 0, 1) * 255; out[i + 3] = clamp(0.5 + (at(x, y - 1) - at(x, y + 1)) * 4, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export const FOG_GLSL = /* glsl */ `
uniform vec3 uFogCol, uFogSun, uSunDir; uniform float uFogDen, uFogY, uCave;
vec3 fogColourAt(vec3 dir) {
  float s = max(dot(dir, uSunDir), 0.0);
  return mix(uFogCol, uFogSun * 1.25, pow(s, 5.0) * 0.75) * mix(1.0, 0.16, uCave);
}
float fogAmount(float d, float y) {
  float low = 1.0 + 1.7 * exp(-max(y - uFogY, 0.0) / 20.0);
  return 1.0 - exp(-pow(d * uFogDen * low, 1.35));
}
vec3 applyFog(vec3 col, vec3 wp) {
  vec3 v = wp - cameraPosition; float d = length(v);
  return mix(col, fogColourAt(v / d), fogAmount(d, wp.y));
}`;

THREE.ShaderChunk.fog_pars_vertex = "varying vec3 vFogPos;";
THREE.ShaderChunk.fog_vertex = `
vec4 fogW = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  fogW = instanceMatrix * fogW;
#endif
vFogPos = (modelMatrix * fogW).xyz;`;
THREE.ShaderChunk.fog_pars_fragment = "varying vec3 vFogPos;\n" + FOG_GLSL;
THREE.ShaderChunk.fog_fragment = "gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vFogPos);";

/** Gives a built-in material the shared uniforms and fog, and any shader edits of its own. */
export function hook(mat, edit, key = "") {
  mat.onBeforeCompile = (sh) => { for (const k in U) sh.uniforms[k] = U[k]; edit?.(sh); };
  mat.customProgramCacheKey = () => key + (mat.userData.low ? "L" : "H");
  return mat;
}

/** Rock, sand, snow and moss in one: layers by height, cover on whatever faces up. */
export function rockMaterial(kind) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, side: kind === "shell" ? THREE.DoubleSide : THREE.FrontSide });
  return hook(m, (sh) => {
    const land = kind === "land";
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
      varying vec3 vWN; ${land ? "attribute vec4 aData; varying vec4 vData;" : ""}`)
      .replace("#include <fog_vertex>", `#include <fog_vertex>
      vec3 wn0 = objectNormal;
      #ifdef USE_INSTANCING
        mat3 inst3 = mat3(instanceMatrix); wn0 = inst3 * (wn0 / vec3(dot(inst3[0], inst3[0]), dot(inst3[1], inst3[1]), dot(inst3[2], inst3[2])));
      #endif
      vWN = mat3(modelMatrix) * wn0; ${land ? "vData = aData;" : ""}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uNoise; uniform vec3 uRockA, uRockB, uRockC, uTop, uFloor; uniform vec2 uTopAt; uniform float uTime;
      varying vec3 vWN; ${land ? "varying vec4 vData;" : ""}
      vec4 triN(vec3 p, vec3 b) { return texture2D(uNoise, p.zy) * b.x + texture2D(uNoise, p.xz) * b.y + texture2D(uNoise, p.xy) * b.z; }
      vec3 triSlope(vec3 p, vec3 b) {
        vec2 a = texture2D(uNoise, p.zy).ba - 0.5, u = texture2D(uNoise, p.xz).ba - 0.5, f = texture2D(uNoise, p.xy).ba - 0.5;
        return vec3(0.0, a.y, a.x) * b.x + vec3(u.x, 0.0, u.y) * b.y + vec3(f.x, f.y, 0.0) * b.z;
      }`)
      .replace("#include <color_fragment>", `
      vec3 wn = normalize(vWN) ${kind === "shell" ? "* (gl_FrontFacing ? 1.0 : -1.0)" : ""};
      vec3 bw = pow(abs(wn), vec3(5.0)); bw /= bw.x + bw.y + bw.z;
      vec4 nBig = triN(vFogPos * 0.011, bw), nMid = triN(vFogPos * 0.05, bw);
      float layerH = ${land ? "vData.x" : "(vFogPos.y - uFogY)"} + (nBig.r - 0.5) * 16.0;
      vec2 strat = texture2D(uNoise, vec2(0.31, layerH * 0.0105)).rg;
      float fine = texture2D(uNoise, vec2(0.77, layerH * 0.052)).r;
      vec3 rock = mix(uRockA, uRockB, smoothstep(0.38, 0.62, strat.r + (fine - 0.5) * 0.5));
      rock = mix(rock, uRockC, smoothstep(0.55, 0.8, fine + (nMid.g - 0.5) * 0.4) * 0.5);
      float streak = texture2D(uNoise, vec2((vFogPos.x + vFogPos.z) * 0.021, layerH * 0.0022)).r;
      rock *= mix(1.0, 0.5 + streak, 0.75 * (1.0 - bw.y));
      rock *= 0.55 + 0.75 * nMid.g + 0.35 * (nBig.g - 0.4);
      float up = wn.y + (nMid.r - 0.5) * 0.55 + (nBig.r - 0.5) * 0.3;
      float cover = smoothstep(uTopAt.x${land ? "" : " - 0.12"}, uTopAt.y${land ? "" : " + 0.3"}, up);
      vec3 topCol = uTop * (0.72 + 0.5 * nMid.r);
      ${land ? `topCol = mix(topCol, uFloor * (0.6 + 0.8 * nMid.r), vData.z);
      cover = max(cover, vData.z * smoothstep(0.35, 0.75, up));` : ""}
      rock = mix(rock, topCol, cover);
      ${land ? "rock *= mix(1.0, 0.42, vData.w);" : ""}
      diffuseColor.rgb = rock;`)
      .replace("#include <normal_fragment_maps>", `
      float nearK = smoothstep(420.0, 40.0, length(vViewPosition));
      vec3 bumpN = triSlope(vFogPos * 0.05, bw) * 1.35;
      ${m.userData.low ? "" : "bumpN += triSlope(vFogPos * 0.23, bw) * 1.1 * nearK;"}
      normal = normalize((viewMatrix * vec4(normalize(wn + bumpN * (1.0 - 0.55 * cover)), 0.0)).xyz);`)
      .replace("#include <aomap_fragment>", `
      float ao = ${land ? "vData.y" : "1.0"} * (0.6 + 0.55 * nMid.g);
      reflectedLight.indirectDiffuse *= ao;
      // light bounced off the sunlit floor and walls
      reflectedLight.indirectDiffuse += diffuseColor.rgb * uFloor * 0.10 * max(0.0, -wn.y * 0.6 + 0.5) * ao;`);
  }, "rock-" + kind);
}

export function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, transparent: true });
  return hook(m, (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aFlow; varying vec3 vFlow;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvFlow = aFlow;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uNoise; uniform vec3 uWater, uFoam, uSkyMid, uSkyTop, uHorizon; uniform float uTime; varying vec3 vFlow; float foamK;`)
      .replace("#include <color_fragment>", `
      vec2 fp = vFlow.xy; float steep = vFlow.z;
      float sp = 14.0 + 40.0 * steep;
      vec4 w1 = texture2D(uNoise, vec2(fp.x * 0.022, (fp.y - uTime * sp) * 0.008)), w2 = texture2D(uNoise, vec2(fp.x * 0.06 + 0.3, (fp.y - uTime * sp * 1.35) * 0.02));
      float edge = smoothstep(7.0, 12.0, abs(fp.x));
      foamK = smoothstep(0.66, 0.92, w1.g * 0.45 + w2.g * 0.45 + edge * 0.36 + steep * 0.8);
      diffuseColor.rgb = mix(uWater * (0.6 + 0.5 * w1.r), uFoam, foamK);
      diffuseColor.a = 0.93 * (1.0 - smoothstep(11.0, 14.0, abs(fp.x) + w1.r * 2.0));`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.14, 0.9, foamK);")
      .replace("#include <normal_fragment_maps>", `
      vec3 wN = normalize(vec3((w1.b - 0.5) * 0.30 + (w2.b - 0.5) * 0.16, 1.0, (w1.a - 0.5) * 0.30 + (w2.a - 0.5) * 0.16));
      normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
      vec3 vd = normalize(vFogPos - cameraPosition), rd = reflect(vd, wN);
      float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-vd, wN), 0.0), 4.0);
      vec3 refl = mix(mix(uHorizon, uSkyMid, 0.6), uSkyTop, smoothstep(0.1, 0.8, rd.y)) * 0.7;
      totalEmissiveRadiance += refl * fr * (1.0 - foamK) * (1.0 - 0.85 * uCave) * 0.85;`);
  }, "water");
}

/** A sheet of falling water: long streaks over a soft body, fading at the sides. */
export function fallsMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform sampler2D uNoise; uniform vec3 uFoam, uSkyMid, uSunCol; uniform float uTime; ${FOG_GLSL}
      void main() {
        float y = vUv.y; // metres from the top
        float t = uTime * 0.42;
        float a = texture2D(uNoise, vec2(vUv.x * 0.42 + 0.1, y * 0.006 - t)).r, b = texture2D(uNoise, vec2(vUv.x * 1.3, y * 0.013 - t * 1.7)).g;
        float side = smoothstep(0.0, 0.22, vUv.x + (a - 0.5) * 0.3) * smoothstep(1.0, 0.78, vUv.x + (b - 0.5) * 0.3);
        float body = smoothstep(0.3, 0.75, a * 0.75 + b * 0.5) * side;
        vec3 col = mix(uSkyMid * 0.6, uFoam * 1.15, 0.35 + 0.65 * b) * (0.55 + 0.45 * uSunCol);
        gl_FragColor = vec4(applyFog(col, vP), body * 0.92);
      }`,
  });
}

/** Unlit light: gates, engine glows, crystals. Values over 1 feed the bloom. */
export function glowMaterial(colour, power = 2, o = {}) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), ...o });
  m.toneMapped = false;
  return hook(m, null, "glow" + (o.transparent ? "T" : ""));
}

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform vec3 uSkyTop, uSkyMid, uHorizon, uCloud, uRidge, uSunCol; uniform float uCloudAmt, uStars, uTime; ${FOG_GLSL}
      float ridge(float a, float f, float s) { return texture2D(uNoise, vec2(a * f + s, 0.13 + s)).r * 0.75 + texture2D(uNoise, vec2(a * f * 3.7 + s, 0.61)).r * 0.25; }
      void main() {
        vec3 d = normalize(vD); float y = d.y, sd = max(dot(d, uSunDir), 0.0);
        vec3 col = mix(uHorizon, uSkyMid, smoothstep(0.0, 0.26, y)); col = mix(col, uSkyTop, smoothstep(0.16, 0.8, y));
        col += uSunCol * (pow(sd, 6.0) * 0.18 + pow(sd, 40.0) * 0.35);
        if (y > 0.02) {
          vec2 p = d.xz / (y + 0.12);
          float n = texture2D(uNoise, p * vec2(0.075, 0.13) + uTime * 0.0006).r * 0.62 + texture2D(uNoise, p * vec2(0.19, 0.35) - uTime * 0.0009).r * 0.38;
          float cl = smoothstep(1.0 - uCloudAmt, 1.22 - uCloudAmt, n + 0.05) * smoothstep(0.02, 0.2, y);
          vec3 lit = mix(uCloud * 0.62 + uSkyMid * 0.25, uCloud * 1.25 + uSunCol * pow(sd, 8.0) * 0.9, smoothstep(0.42, 0.7, n) * 0.5 + 0.5 * pow(sd, 3.0));
          col = mix(col, lit, cl * 0.8);
          if (uStars > 0.0) { vec2 q = d.xz / (y + 0.4) * 140.0, id = floor(q); float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
            float st = step(0.985, h) * smoothstep(0.28, 0.0, length(fract(q) - 0.5)) * (0.6 + 0.4 * sin(uTime * 3.0 + h * 900.0)); col += st * uStars * smoothstep(0.15, 0.55, y) * (1.0 - cl) * 1.6; }
        }
        float disc = smoothstep(0.99925, 0.9996, sd); col += uSunCol * disc * 9.0;
        // far ranges, one behind the other, sinking into the haze
        float az = atan(d.x, -d.z) / 6.2831853;
        vec3 fogC = fogColourAt(d) / mix(1.0, 0.16, uCave);
        float r1 = ridge(az, 3.0, 0.2) * 0.30 - 0.03, r2 = ridge(az, 5.0, 0.5) * 0.24 - 0.045;
        col = mix(col, mix(uRidge, fogC, 0.62), smoothstep(r1 + 0.002, r1 - 0.002, y));
        col = mix(col, mix(uRidge * 0.8, fogC, 0.42), smoothstep(r2 + 0.002, r2 - 0.002, y));
        col = mix(col, fogC, smoothstep(0.10, -0.03, y));
        gl_FragColor = vec4(col * mix(1.0, 0.85, uCave), 1.0);
      }`,
  });
}
