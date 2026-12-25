// The three canyons. Shape numbers feed track.js, colours feed the shaders. Colours are linear-light RGB hex.
export const BIOMES = [
  {
    id: "amber", name: "Amber Bend", blurb: "Desert mesas at sundown. Wide turns, tall arches.", seed: 4211,
    lean: 0.1, terrace: 7, buttress: 9, rough: 2.4, height: 128, peaks: 14, width: 41,
    rockA: "#b56a48", rockB: "#dfab7c", rockC: "#83483a", top: "#d9a06c", topAt: [0.62, 0.95], floor: "#c98f62",
    water: "#1d5a5c", foam: "#ffe9d2", waterfalls: 0.35,
    skyTop: "#2a3f7a", skyMid: "#c8747a", horizon: "#ffb070", fog: "#eab694", fogSun: "#ffcf8a", fogDensity: 0.00125,
    sun: "#ffc58a", sunPower: 5.2, ambSky: "#b4b4d8", ambGround: "#c98a66", ambPower: 2.1, cloud: "#ffd0b0", cloudAmount: 0.48, stars: 0,
    ridge: "#9a5a5e", plants: "desert", weather: "dust", grade: [1.04, 1.0, 0.95],
  },
  {
    id: "starfall", name: "Starfall Pass", blurb: "Ice walls under the first stars. Narrow, fast, unforgiving.", seed: 7703,
    lean: 0.26, terrace: 2, buttress: 12, rough: 3.6, height: 140, peaks: 120, width: 38,
    rockA: "#5f6776", rockB: "#7f8ca3", rockC: "#3a4050", top: "#eaf2ff", topAt: [0.34, 0.6], floor: "#cfdcf0",
    water: "#12465f", foam: "#ffffff", waterfalls: 0.5,
    skyTop: "#1f2c5c", skyMid: "#5a5aa0", horizon: "#f0a8a0", fog: "#b4b8d0", fogSun: "#ffc4b0", fogDensity: 0.00135,
    sun: "#ffd0b4", sunPower: 4.4, ambSky: "#c4cbe2", ambGround: "#9a9fb4", ambPower: 2.2, cloud: "#e0b8c8", cloudAmount: 0.36, stars: 1,
    ridge: "#6a70a4", plants: "snow", weather: "snow", grade: [0.97, 1.0, 1.06],
  },
  {
    id: "jade", name: "Jade Narrows", blurb: "Jungle karst and waterfalls. Tight, wet, crowded.", seed: 1189,
    lean: 0.12, terrace: 4, buttress: 12, rough: 3.2, height: 122, peaks: 40, width: 37,
    rockA: "#7a7866", rockB: "#a19c80", rockC: "#3c4238", top: "#3f7a2c", topAt: [0.34, 0.62], floor: "#4e6f34",
    water: "#0d5f58", foam: "#f4fffb", waterfalls: 1,
    skyTop: "#2f6fae", skyMid: "#8cc4d8", horizon: "#ffe9b8", fog: "#a9cdbf", fogSun: "#fff0c0", fogDensity: 0.0016,
    sun: "#fff0cc", sunPower: 4.8, ambSky: "#a8d4ea", ambGround: "#5a7a48", ambPower: 1.9, cloud: "#ffffff", cloudAmount: 0.56, stars: 0,
    ridge: "#6fa39a", plants: "jungle", weather: "mist", grade: [0.99, 1.02, 0.98],
  },
];
