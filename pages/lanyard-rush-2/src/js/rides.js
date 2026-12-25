// The three rides: the shape of each track (elements of track.js, their lengths and angles found by search, so that every
// circuit closes and never meets itself) and the look of each park, from the light at the start to the light at the end.
import { S, P, H, T, L, R } from "./track.js";

// rows: where a sponsors' row starts, on calm stretches: the train slows there so that the boards can be read.
export const RIDES = [
  {
    id: "expo", name: "Golden Expo", blurb: "A park of halls and lakes at golden hour. Big drop, big loop, big finish.", seed: 311, kind: "expo", y0: 6, side: 1, gold: 15500,
    ops: [S(150, "go"), P(38, 64), S(35.6), P(40, -68.1), S(32.3), P(44, 0), H(86, 24), T(84, 64.8, 64, 4.3), S(70, "hall"), L(96), S(129.6), T(201.6, -228.5, 60, 5.8), S(84.4), P(24, -42), S(49), P(26, 10), H(92, 17, 1, "roll"), T(88, -6.2, 45, -14.9), P(20, 0), S(70.5, "skim"), T(234.2, 365, 58, 13.8, "helix"), P(22, -29.7), S(57.9), P(24, 4), H(52, 15), H(52, 15), S(13.2), T(98.3, 165, 55, -8.2)],
    rows: [715, 1392, 1852], fork: { at: 980 / 2183, len: 150, out: -24, up: 10, rolls: 1 },
    rail: "#fff4e6", spine: "#ff6a2b", land: ["#5d8a34", "#86a443", "#8a7a5a", "#d9c79a"], trees: ["tree", "tree", "poplar"], plants: 1,
    day: [
      { skyTop: "#2c62b8", skyMid: "#8fb4dc", horizon: "#ffd9a0", fog: "#e8cfae", fogSun: "#ffd99a", fogDensity: 0.00095, sun: "#ffd9a2", sunPower: 5.2, sunDir: [-0.52, 0.42, -0.74], ambSky: "#bcd2f0", ambGround: "#a89a68", ambPower: 1.9, cloud: "#fff2e0", cloudAmount: 0.5, stars: 0, ridge: "#7f92b4", water: "#1f6f86", lights: 0.12, grade: [1.03, 1, 0.96] },
      { skyTop: "#131b4a", skyMid: "#6a4a94", horizon: "#ff8a5a", fog: "#8a6a94", fogSun: "#ff9a6a", fogDensity: 0.0012, sun: "#ff9a68", sunPower: 2.1, sunDir: [-0.62, 0.13, -0.77], ambSky: "#7a7ac0", ambGround: "#6a5470", ambPower: 1.25, cloud: "#ff9a8a", cloudAmount: 0.5, stars: 0.9, ridge: "#4a3f78", water: "#1a3f6a", lights: 1, grade: [1.04, 0.98, 1.02] },
    ],
  },
  {
    id: "harbor", name: "Neon Harbour", blurb: "Night over the water. A light tunnel, a skyline and fireworks.", seed: 907, kind: "harbor", y0: 7, side: -1, gold: 15000,
    ops: [S(150, "go"), P(36, 48), S(39.4), P(30, 0), T(88.2, -131.2, 70, -0.7), P(30, -50.1), S(28.5), P(40, 0), S(142.8, "tube"), H(80, -14), T(116.9, -160, 60, -1), S(17.9), L(100), S(9.7), H(96, 16, -1, "roll"), T(144, 186, 58, -1), S(70, "skim"), P(26, 26.9), S(29), P(26, -32), P(24, 2), R(90, 1, "roll"), T(157.4, -150.2, 58, 0.5), H(56, 17), H(56, 17), S(129.7), T(123, -110.8, 50, -7.1)],
    rows: [1156, 1722, 1950], fork: { at: 1560 / 2156, len: 150, out: 24, up: 10, rolls: 1 },
    rail: "#e8f4ff", spine: "#ff2f8e", land: ["#3c4a4a", "#4c5a58", "#5a5a66", "#8a8272"], trees: ["palm", "palm", "tree"], plants: 0.5,
    day: [
      { skyTop: "#0b1236", skyMid: "#3a2f78", horizon: "#e0608a", fog: "#4a3a70", fogSun: "#ff7a90", fogDensity: 0.00105, sun: "#ff8a9a", sunPower: 1.7, sunDir: [-0.7, 0.2, -0.68], ambSky: "#6a72c8", ambGround: "#5a3a6a", ambPower: 1.25, cloud: "#c8609a", cloudAmount: 0.45, stars: 0.8, ridge: "#241f4c", water: "#0c2348", lights: 1, grade: [1, 0.98, 1.06] },
      { skyTop: "#040818", skyMid: "#141a48", horizon: "#4a3a86", fog: "#1f2250", fogSun: "#8a9aff", fogDensity: 0.00095, sun: "#a8b8ff", sunPower: 1.5, sunDir: [-0.4, 0.5, -0.76], ambSky: "#4a5ab0", ambGround: "#3a2f60", ambPower: 1.1, cloud: "#3a3a80", cloudAmount: 0.38, stars: 1, ridge: "#10122e", water: "#081a3a", lights: 1.15, grade: [0.98, 1, 1.07] },
    ],
  },
  {
    id: "summit", name: "Summit Dawn", blurb: "Snow peaks at first light. A long climb, a mountain tunnel, no mercy.", seed: 1406, kind: "summit", y0: 9, side: 1, gold: 17500,
    ops: [S(150, "go"), P(36, 30.7), S(68.6), P(30, 2), T(71.1, 121.3, 55, 6), P(30, -62.2), S(35.6), P(46, 6), H(90, 22), T(105.2, 111, 66, -1.9), S(90.3, "rock"), P(24, 12), S(130), P(30, -27.8), S(44.8), P(26, 4), L(98), S(107.7), T(112, -148.8, 62, 14), H(94, 18, 1, "roll"), S(20.8), P(22, -24.5), S(8), P(24, 0), H(54, 16), H(54, 16), H(54, 16), T(182.4, 190.6, 60, -8.2), S(106.9), T(118, 87, 48, -5.8)],
    rows: [1120, 1862, 2066], fork: { at: 840 / 2266, len: 150, out: -24, up: 10, rolls: 1 },
    rail: "#ffe9e0", spine: "#1f8fd0", land: ["#e6eefc", "#cddaf0", "#626a7c", "#f4f8ff"], trees: ["pine", "pine", "pine"], plants: 1.3,
    day: [
      { skyTop: "#142050", skyMid: "#5a5ca8", horizon: "#ff9a86", fog: "#a89cc8", fogSun: "#ffb09a", fogDensity: 0.00115, sun: "#ffa88a", sunPower: 2.8, sunDir: [-0.55, 0.16, -0.82], ambSky: "#a0a8e0", ambGround: "#8a88b0", ambPower: 1.7, cloud: "#ff9aa0", cloudAmount: 0.4, stars: 1, ridge: "#5a5e98", water: "#2a4a78", lights: 1, grade: [0.98, 1, 1.05] },
      { skyTop: "#2f6fc4", skyMid: "#9cc8ee", horizon: "#ffe4b8", fog: "#cfdcf0", fogSun: "#ffe6b8", fogDensity: 0.0009, sun: "#ffe8c4", sunPower: 5, sunDir: [-0.5, 0.44, -0.74], ambSky: "#c8dcf8", ambGround: "#b0b8d0", ambPower: 1.9, cloud: "#ffffff", cloudAmount: 0.46, stars: 0, ridge: "#8fa4cc", water: "#2f7a9a", lights: 0.1, grade: [1, 1, 1.01] },
    ],
  },
];
