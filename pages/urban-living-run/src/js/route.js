// The run: six London districts, and what each one looks like. Zones are the festival's five content zones.
export const STAY = 0, LIVE = 1, WORK = 2;
export const KIND = [
  { name: "Stay", color: "#ff4f7b" },
  { name: "Live", color: "#ffc62e" },
  { name: "Work", color: "#16c5c9" },
];
export const LEN = 290; // metres per district
export const ROUTE = [
  { name: "Canary Wharf", zone: "Development & Investment", top: "#2f7fdb", hor: "#cfeaf7", sun: "#fff1dc", power: 3.1, amb: 2.5, night: 0 },
  { name: "Tower Bridge", zone: "Operations", top: "#1f78e0", hor: "#b9e3fb", sun: "#fff3da", power: 3.2, amb: 2.5, night: 0, river: [1, 1] },
  { name: "The City", zone: "AI & Prop Tech", top: "#3b86d8", hor: "#ffe6c2", sun: "#ffe2b0", power: 3.2, amb: 2.35, night: 0.05 },
  { name: "Westminster", zone: "Main Stage", top: "#4668c4", hor: "#ffbd8c", sun: "#ffb877", power: 3.1, amb: 2.2, night: 0.2, river: [1, 0] },
  { name: "Notting Hill", zone: "Design & Experience", top: "#5a49b4", hor: "#ff9fa6", sun: "#ff9f86", power: 2.6, amb: 2.35, night: 0.5 },
  { name: "Hammersmith", zone: "Festival", top: "#1a1a5e", hor: "#9a5bb8", sun: "#b9a4ff", power: 1.25, amb: 2.1, night: 1 },
];
export const FINISH = LEN * 5 + 150;
/** Which district is at distance d. An endless run goes round the first five again and again. */
export const districtAt = (d, endless) => { const i = Math.max(0, Math.floor(d / LEN)); return endless ? i % 5 : Math.min(5, i); };
