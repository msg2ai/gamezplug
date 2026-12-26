// What is on the road: obstacles, things to collect and people to meet, laid out in patterns that always leave a way through.
import * as THREE from "three";
import { Pool } from "./kit.js";
import * as B from "./models.js";
import { FINISH } from "./route.js";
import { rng, pick } from "./util.js";
export const LANE = 2.6;
const CARS = ["#c2372b", "#f3f1ea", "#1d5fa8", "#2f6b4a", "#3a3f48"], RACERS = ["#e23b2e", "#ffc531", "#1f78d1", "#7a3fc0", "#ff7a1a", "#23a56a"];
const X = (l) => (l - 1) * LANE;
/** hw and hl: half width and length. h: height of the solid part. */
const SOLID = { bus: { hw: 1.2, hl: B.BUS.len / 2, h: B.BUS.h, stand: true }, cab: { hw: 0.95, hl: B.CAB.len / 2, h: B.CAB.h, stand: true }, suv: { hw: 1, hl: B.SUV.len / 2, h: B.SUV.h, stand: true }, ramp: { hw: 1.2, hl: 3.5, h: B.BUS.h, stand: true }, barrier: { hw: 1.1, hl: 0.15, h: 0.95 }, beam: { hw: 1.25, hl: 0.3, h: 2.1, low: 1.22 }, crates: { hw: 1.1, hl: 1.1, h: 3.4 } };
export class Track {
  constructor(scene, crowd) {
    this.crowd = crowd; const P = (g, n, cast = true) => new Pool(scene, g, n, { grey: false, cast }); this.pool = { bus: P(B.bus(), 14), cab: P(B.cab(), 14), suv: P(B.suv(), 14), ramp: P(B.ramp(), 6), barrier: P(B.barrier(), 26), beam: P(B.beam(), 14), crates: P(B.crates(), 20), t0: P(B.TOKENS[0](), 70, false), t1: P(B.TOKENS[1](), 70, false), t2: P(B.TOKENS[2](), 70, false), badge: P(B.badge(), 3), hornet: P(B.hornet(), 3) };
    this.items = []; this.reset(1);
  }
  reset(seed, endless = false, from = 0) { for (const e of this.items) if (e.t === "friend") this.crowd.remove(e.who); for (const k in this.pool) this.pool[k].clear(); this.items = []; this.r = rng(seed); this.endless = endless; this.next = from + 34; this.n = 0; this.last = ""; this.want = [0, 1, 2]; this.power = 260; }
  add(t, d, lane, o = {}) { const p = this.pool[t], x = o.x ?? X(lane), i = p ? p.spawn(d, x, o.y ?? 0, o.ry ?? 0, o.tint, this.r()) : -1; if (p && i < 0) return null; const e = { t, d, x, y: o.y ?? 0, i, solid: SOLID[t], v: 0, ...o }; this.items.push(e); return e; }
  token(k, d, lane, y = 0.95) { this.add("t" + k, d, lane, { y, k, token: true }); }
  line(k, d, lane, n = 5, y = 0.95, gap = 2.2) { for (let i = 0; i < n; i++) this.token(k, d + i * gap, lane, typeof y === "function" ? y(i / (n - 1)) : y); }
  friend(d, lane) { const who = this.crowd.add(); if (who >= 0) this.items.push({ t: "friend", d, x: X(lane), y: 0, who, i: -1, v: 0 }); }
  /** A kind the runner still needs, more often than not. */
  kind() { return this.r() < 0.55 && this.want.length ? pick(this.r, this.want) : Math.floor(this.r() * 3); }
  static PATTERNS = {
    line(t, d, r) { const a = Math.floor(r() * 3), b = (a + 1 + Math.floor(r() * 2)) % 3; t.line(t.kind(), d, a); t.line(t.kind(), d, b); t.add("barrier", d + 5, 3 - a - b); return 14; },
    hop(t, d, r) { for (let l = 0; l < 3; l++) t.add("barrier", d + 8, l); const a = Math.floor(r() * 3); t.line(t.kind(), d + 2.6, a, 5, (q) => 0.95 + Math.sin(q * Math.PI) * 1.7, 2.7); return 18; },
    duck(t, d, r) { for (let l = 0; l < 3; l++) t.add("beam", d + 8, l); t.line(t.kind(), d + 2, Math.floor(r() * 3), 6, 0.6, 2.4); return 18; },
    crates(t, d, r) { const a = Math.floor(r() * 3), b = (a + 1 + Math.floor(r() * 2)) % 3; for (let l = 0; l < 3; l++) { if (l !== a) t.add("crates", d + 4, l); if (l !== b) t.add("crates", d + 26, l); } t.line(t.kind(), d, a, 4); t.line(t.kind(), d + 20, b, 5); return 34; },
    buses(t, d, r) { const a = Math.floor(r() * 3), k = t.kind(); for (let l = 0; l < 3; l++) if (l !== a) t.add(r() < 0.75 ? "bus" : "suv", d + 8 + r() * 2, l, { tint: pick(r, CARS) }); t.line(k, d + 1, a, 7); return 24; },
    roof(t, d, r) { const a = Math.floor(r() * 3), n = 2 + (r() < 0.5 ? 1 : 0), k = t.kind(), o = (a + 1) % 3, q = (a + 2) % 3; t.add("ramp", d + 3.5, a); for (let i = 0; i < n; i++) t.add("bus", d + 7 + 5.2 + i * 10.4, a); t.line(k, d + 9, a, Math.floor(n * 4.4), B.BUS.h + 0.95, 2.3); t.line((k + 1) % 3, d + 1.2, a, 3, (z) => 1.4 + z * (B.BUS.h - 1.5), 2.1); t.add("barrier", d + 8, o); t.add("crates", d + 14, q); t.add("beam", d + 22, o); t.line(t.kind(), d + 11, o, 4, 0.8); return 14 + n * 10.4; },
    traffic(t, d, r) { const a = Math.floor(r() * 3), b = (a + 1 + Math.floor(r() * 2)) % 3; t.add(r() < 0.45 ? "bus" : "cab", d + 38, a, { v: -7, tint: pick(r, RACERS) }); t.line(t.kind(), d + 4, b, 6); t.add("barrier", d + 18, 3 - a - b); t.line(t.kind(), d + 22, 3 - a - b, 4); return 42; },
    cabs(t, d, r) { const a = Math.floor(r() * 3); for (let i = 0; i < 3; i++) { const race = r() < 0.7; t.add(race ? "cab" : "suv", d + 5 + i * 9.5, (a + i) % 3, { tint: pick(r, race ? RACERS : CARS) }); }; for (let i = 0; i < 3; i++) t.line(t.kind(), d + 2 + i * 9.5, (a + i + 1) % 3, 3); return 30; },
    mixed(t, d, r) { const a = Math.floor(r() * 3); t.add("beam", d + 6, a); t.add("barrier", d + 6, (a + 1) % 3); t.add("crates", d + 6, (a + 2) % 3); t.line(t.kind(), d + 1, a, 5, 0.65); t.line(t.kind(), d + 1, (a + 1) % 3, 5, (q) => 0.95 + Math.sin(q * Math.PI) * 1.6); return 15; },
  };
  build(to, speed) {
    const end = this.endless ? 1e9 : FINISH - 40, P = Track.PATTERNS;
    while (this.next < to && this.next < end) {
      const n = this.n++, d = this.next, r = this.r; const names = n < 1 ? ["line"] : n === 1 ? ["hop"] : n === 2 ? ["buses"] : n === 3 ? ["duck"] : n === 4 ? ["roof"] : ["line", "hop", "duck", "crates", "buses", "roof", "traffic", "cabs", "mixed", "roof", "crates"]; let k; do k = pick(r, names); while (k === this.last && names.length > 1); this.last = k;
      if (d + 50 > end) break; const len = P[k](this, d, r), rest = speed * Math.max(0.42, 0.8 - n * 0.012); this.next = d + len + rest;
      if (d > this.power) { this.add(r() < 0.5 ? "badge" : "hornet", d + len + rest * 0.45, Math.floor(r() * 3), { y: 1.1, power: true }); this.power = d + 330; } else if (n % 2) this.friend(d + len + rest * 0.45, Math.floor(r() * 3));
    }
  }
  /** Tokens in the sky for a flight with the hornet. */
  sky(d, len) { let l = 1; for (let q = 14; q < len - 4; q += 2.4) { if (this.r() < 0.16) l = Math.min(2, Math.max(0, l + (this.r() < 0.5 ? -1 : 1))); this.token(Math.floor(q / 12) % 3, d + q, l, 11.1); } }
  drop(e) { if (e.gone) return; e.gone = true; if (e.t === "friend") { if (!e.joined) this.crowd.remove(e.who); } else this.pool[e.t].drop(e.i); }
  fling(e) { e.fly = { vx: (this.r() - 0.5) * 16, vy: 9 + this.r() * 6, vd: 16, a: 0 }; e.solid = null; }
  update(d, dt, time, runner) {
    for (const e of this.items) {
      if (e.gone) continue; if (e.d < d - 14) { this.drop(e); continue; }
      if (e.fly) { const f = e.fly; f.vy -= 26 * dt; f.a += dt * 6; e.x += f.vx * dt; e.y += f.vy * dt; e.d += f.vd * dt; this.pool[e.t].set(e.i, e.d, e.x, e.y, f.a, 1, 1, f.a * 0.8, f.a * 0.5); if (e.y < -8) this.drop(e); }
      else if (e.solid && e.solid.hl < 2 && e.d < d - 1) { e.y -= 17 * dt; this.pool[e.t].set(e.i, e.d, e.x, e.y); if (e.y < -4) this.drop(e); }
      else if (e.v && e.d - d < 78 && e.d > d - 12) { e.d += e.v * dt; this.pool[e.t].set(e.i, e.d, e.x, 0); }
      else if (e.token || e.power) { if (e.d - d > 130) continue; if (e.pull) { const k = 1 - Math.exp(-13 * dt); e.x += (runner.x - e.x) * k; e.y += (runner.y + 1 - e.y) * k; e.d += (runner.d + 0.6 - e.d) * k; } this.pool[e.t].set(e.i, e.d, e.x, e.y + Math.sin(time * 3 + e.d) * 0.06, Math.sin(time * 2.4 + e.d * 0.25) * 0.75, e.power ? 1.25 : 1); }
      else if (e.t === "friend" && e.d - d < 110) this.crowd.pose(e.who, { x: e.x, y: 0, d: e.d, yaw: Math.PI, phase: time * 9 + e.d, mode: "wave", bag: false });
    }
    if ((this.n2 = (this.n2 ?? 0) + 1) % 20 === 0) for (const k in this.pool) this.pool[k].trim();
    if (this.items.length > 40 && this.items[0].gone) this.items = this.items.filter((e) => !e.gone);
  }
}
