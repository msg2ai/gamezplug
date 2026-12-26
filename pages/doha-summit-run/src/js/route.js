// The run: six places in Doha, in the order they stand along the bay, what each one looks like, and the words of the game.
export const KIND = [
  { name: "Idea", color: "#ffc83d" },
  { name: "Build", color: "#1fc7b6" },
  { name: "Fund", color: "#ff6a5a" },
];
export const INK = "#34091c", MAROON = "#8a1538";
export const LEN = 290; // metres per place
/** river: where the sea is, left and right of the road. */
export const ROUTE = [
  { name: "National Museum", ar: "متحف قطر الوطني", zone: "Start with an idea", top: "#3a8bd4", hor: "#f8e6cc", sun: "#fff0d6", power: 3.0, amb: 2.4, night: 0 },
  { name: "Old Doha Port", ar: "ميناء الدوحة القديم", zone: "Find your team", top: "#1f80de", hor: "#c6ebf4", sun: "#fff4de", power: 3.2, amb: 2.5, night: 0, river: [0, 1] },
  { name: "Souq Waqif", ar: "سوق واقف", zone: "Make a deal", top: "#3f82cc", hor: "#ffdcaa", sun: "#ffdca4", power: 3.1, amb: 2.3, night: 0.12 },
  { name: "The Corniche", ar: "الكورنيش", zone: "Practise your pitch", top: "#4660ba", hor: "#ffb27e", sun: "#ffb070", power: 3.0, amb: 2.2, night: 0.22, river: [0, 1] },
  { name: "West Bay", ar: "الخليج الغربي", zone: "Meet the investors", top: "#46338f", hor: "#ff8f7a", sun: "#ff9f86", power: 2.3, amb: 2.3, night: 0.62 },
  { name: "Exhibition Center", ar: "مركز الدوحة للمعارض", zone: "Doors open", top: "#170f45", hor: "#8d3f86", sun: "#c9a4ff", power: 1.25, amb: 2.1, night: 1 },
];
export const FINISH = LEN * 5 + 150;
/** Which place is at distance d. An endless run goes round the first five again and again. */
export const districtAt = (d, endless) => { const i = Math.max(0, Math.floor(d / LEN)); return endless ? i % 5 : Math.min(5, i); };
export const TEXT = {
  key: "doha-summit-run", title: "Doha Summit Run", site: "https://qatar.websummit.com", siteName: "qatar.websummit.com",
  met: ["New connection", "Good to meet you", "Joined your team"], caught: "Your team caught you",
  badge: "VIP badge: everything comes to you", badgeName: "VIP badge", lift: "Falcon lift", fever: "Unicorn", feverSub: "Run through anything",
  set: (n) => `Startup ${n} launched`, sets: "Startups launched", colour: "Buzz", ahead: "The summit is just ahead",
  rate: (v) => (v > 0.95 ? "All of Doha is talking about you" : v > 0.6 ? "The city is buzzing" : v > 0.35 ? "Word is getting around" : "Still a bit hazy"),
  tip: "Meet more people on the way: they catch you when you trip.", win: (rate, n) => `${rate}. You arrived at Web Summit Qatar with a team of ${n}.`,
  brag: (won, far, s, met) => `I ${won ? "made it to Web Summit Qatar" : `ran ${far} m through Doha`} in Doha Summit Run, with ${s} points and ${met} people met.`,
};
