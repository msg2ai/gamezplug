// The run: six places in Charlotte, what each one looks like, and the words of the game.
export const KIND = [
  { name: "Seed", color: "#8edb4f" },
  { name: "Water", color: "#38b9f2" },
  { name: "Sun", color: "#ffc531" },
];
export const INK = "#0f2744", GOLD = "#f2b632";
export const LEN = 290; // metres per place
/** river: where the creek is, left and right of the road. rail: the light rail runs along the left of the road. */
export const ROUTE = [
  { name: "NoDa", street: "N Davidson St", zone: "Plant the seed", top: "#3f8fe0", hor: "#fbe3cf", sun: "#fff0dc", power: 3.0, amb: 2.4, night: 0 },
  { name: "Camp North End", street: "Statesville Ave", zone: "Put down roots", top: "#2a82e2", hor: "#c9e8f7", sun: "#fff4de", power: 3.2, amb: 2.5, night: 0 },
  { name: "Uptown", street: "S Tryon St", zone: "Reach for the light", top: "#3e84d6", hor: "#ffe4bd", sun: "#ffe0ae", power: 3.2, amb: 2.35, night: 0.08 },
  { name: "The Greenway", street: "Little Sugar Creek", zone: "Grow together", top: "#4a72cc", hor: "#ffc59a", sun: "#ffbf86", power: 3.0, amb: 2.3, night: 0.14, river: [1, 0] },
  { name: "South End", street: "Camden Rd", zone: "Branch out", top: "#4b3f9c", hor: "#ff9d92", sun: "#ff9f8a", power: 2.4, amb: 2.35, night: 0.55, rail: true },
  { name: "The Stadium", street: "S Mint St", zone: "Harvest", top: "#0f1a52", hor: "#5b62c4", sun: "#b7b4ff", power: 1.3, amb: 2.1, night: 1 },
];
export const FINISH = LEN * 5 + 150;
/** Which place is at distance d. An endless run goes round the first five again and again. */
export const districtAt = (d, endless) => { const i = Math.max(0, Math.floor(d / LEN)); return endless ? i % 5 : Math.min(5, i); };
export const TEXT = {
  key: "queen-city-run", title: "Queen City Run", site: "https://www.seedthesouth.com", siteName: "seedthesouth.com",
  met: ["New connection", "Good to meet y'all", "Joined your crew"], caught: "Your crew caught you",
  badge: "Founder pass: everything comes to you", badgeName: "Founder pass", lift: "Hornet lift", fever: "Full bloom", feverSub: "Run through anything",
  set: (n) => `Startup ${n} planted`, sets: "Startups planted", colour: "Bloom", ahead: "The summit is just ahead",
  rate: (v) => (v > 0.95 ? "The Queen City is in full bloom" : v > 0.6 ? "The city is blossoming" : v > 0.35 ? "Green shoots everywhere" : "Still waiting for spring"),
  tip: "Meet more people on the way: they catch you when you trip.", win: (rate, n) => `${rate}. You arrived at Seed the South with a crew of ${n}.`,
  brag: (won, far, s, met) => `I ${won ? "made it to Seed the South" : `ran ${far} m through Charlotte`} in Queen City Run, with ${s} points and ${met} people met.`,
};
