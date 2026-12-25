// The circuits. A track is a list of elements (straights, slopes, hills, turns, loops, rolls) that a point is carried
// along, closed into a circuit and cut into even samples, each with a frame: forward t, up n, right r. The rival's track
// and the wild route at the switch are made from it by moving it sideways.
import { clamp, lerp, smooth, rng } from "./util.js";

const D = Math.PI / 180, HEART = 1.7; // the track turns round the riders' hearts, this far above the rails
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const turn = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(v, k) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const S3 = (f) => f * f * (3 - 2 * f), UP = [0, 1, 0];

// ---- the elements: S straight, P pitch to an angle, H a hill (roll: a full turn over its top), T a banked turn, L a loop
export const S = (len, tag) => ({ k: "s", len, tag });
export const P = (len, to, tag) => ({ k: "p", len, to, tag });
export const H = (len, amp, roll = 0, tag) => ({ k: "h", len, amp, roll, tag });
export const T = (len, deg, bank, pitch = null, tag) => ({ k: "t", len, deg, bank, pitch, tag });
export const L = (len, drift = 15) => ({ k: "l", len, drift });
export const R = (len, turns, tag) => ({ k: "s", len, roll: turns, tag });

/** Carries a point along the elements. Returns raw samples { p heart, n up, b up before banking, tag }. */
export function trace(ops, step = 1, y0 = 6) {
  let p = [0, y0 + HEART, 0], t = [0, 0, -1], b = UP; const out = [];
  for (const o of ops) {
    const n = Math.max(4, Math.round(o.len / step)), ds = o.len / n, from = Math.asin(clamp(t[1], -1, 1)), r0 = cross(t, b); let done = 0;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, f1 = (i + 1) / n; let dp = 0, bank = 0;
      if (o.k === "p") { const a = (o.to * D - from) * S3(f1); dp = a - done; done = a; }
      else if (o.k === "h") dp = (o.amp * D * 2 * Math.PI * Math.cos(2 * Math.PI * f)) / n;
      else if (o.k === "l") dp = (2 * Math.PI * (0.25 + 0.75 * Math.sin(Math.PI * f) ** 2)) / 0.625 / n;
      else if (o.k === "t") {
        if (o.pitch !== null) { const a = (o.pitch * D - from) * S3(Math.min(1, f1 * 3)); dp = a - done; done = a; }
        const k = smooth(0, 0.24, f) * smooth(0, 0.24, 1 - f), dy = (o.deg * D * k) / (n * 0.76); t = turn(t, UP, -dy); b = turn(b, UP, -dy); bank = o.bank * D * smooth(0, 0.3, f) * smooth(0, 0.3, 1 - f) * Math.sign(o.deg);
      }
      if (dp) { const r = cross(t, b); t = turn(t, r, dp); b = turn(b, r, dp); }
      if (o.roll) bank += o.roll * 2 * Math.PI * S3(f1);
      p = add(p, t, ds); if (o.k === "l") p = add(p, r0, (o.drift * 6 * f * (1 - f)) / n);
      out.push({ p, b, n: turn(b, t, bank), tag: o.tag || o.k });
    }
  }
  return { out, p, t };
}
/** Joins the end back to the station with one smooth curve. */
function closing(e, y0) {
  const p0 = e.p, p1 = [0, y0 + HEART, 0], t1 = [0, 0, -1], d = Math.hypot(...add(p1, p0, -1)), k = d * 1.05, n = Math.max(8, Math.round(d)), out = [];
  for (let i = 1; i <= n; i++) { const f = i / n, a = 2 * f ** 3 - 3 * f * f + 1, b = f ** 3 - 2 * f * f + f, c = -2 * f ** 3 + 3 * f * f, g = f ** 3 - f * f; out.push({ p: [0, 1, 2].map((j) => a * p0[j] + b * k * e.t[j] + c * p1[j] + g * k * t1[j]), b: UP, n: UP, tag: "home" }); }
  for (let i = 1; i < n - 1; i++) { const u = add(out[i].p, out[i - 1].p, -1), v = add(out[i + 1].p, out[i].p, -1), c = u[0] * v[2] - u[2] * v[0], f = i / n; out[i].n = turn(UP, norm(v), clamp(c * 26, -0.9, 0.9) * smooth(0, 0.15, f) * smooth(0, 0.15, 1 - f)); }
  return out;
}

const F = 13; // numbers a sample: p, t, n, r, and how far a metre of the circuit goes here
export class Path {
  /** From points with an up each. `even` cuts the line again so that a sample is a metre. */
  constructor(pts, even) {
    let q = pts;
    if (even) {
      const at = [0]; for (let i = 1; i <= q.length; i++) { const a = q[i - 1].p, b = q[i % q.length].p; at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
      const len = at[q.length], n = Math.round(len), out = []; let j = 0;
      for (let i = 0; i < n; i++) { const s = (i / n) * len; while (at[j + 1] < s) j++; const f = (s - at[j]) / Math.max(1e-6, at[j + 1] - at[j]), a = q[j], b = q[(j + 1) % q.length], m = (x, y) => [0, 1, 2].map((k) => lerp(x[k], y[k], f)); out.push({ p: m(a.p, b.p), n: norm(m(a.n, b.n)), b: norm(m(a.b, b.b)), tag: a.tag }); }
      q = out;
    }
    const n = (this.n = q.length), d = (this.d = new Float32Array(n * F)); this.q = q;
    for (let i = 0; i < n; i++) {
      const a = q[(i + n - 1) % n].p, b = q[(i + 1) % n].p, v = add(b, a, -1), t = norm(v), u = norm(add(q[i].n, t, -dot(q[i].n, t))), r = cross(t, u);
      d.set([...q[i].p, ...t, ...u, ...r, Math.hypot(...v) / 2], i * F);
    }
  }
  /** The frame at s metres along: writes p, t, n, r into o (plain arrays) and returns it. */
  at(s, o) {
    const n = this.n, d = this.d; s = ((s % n) + n) % n; const i = Math.floor(s), f = s - i, a = i * F, b = ((i + 1) % n) * F;
    for (let k = 0; k < 3; k++) { o.p[k] = lerp(d[a + k], d[b + k], f); o.t[k] = lerp(d[a + 3 + k], d[b + 3 + k], f); o.n[k] = lerp(d[a + 6 + k], d[b + 6 + k], f); o.r[k] = lerp(d[a + 9 + k], d[b + 9 + k], f); }
    o.g = lerp(d[a + 12], d[b + 12], f); return o;
  }
  y(s) { const n = this.n; return this.d[(((Math.floor(s) % n) + n) % n) * F + 1]; }
}
export const frame = () => ({ p: [0, 0, 0], t: [0, 0, 0], n: [0, 0, 0], r: [0, 0, 0], g: 1 });

/** A ride's three lines (yours, the wild route, the rival's) and where things are along it. */
// The ride's overall pace, the length of a sponsors' row, and the speed past it in metres a second.
const PACE = 0.86, ROW = 88, CALM = 16;
export class Track {
  constructor(ride) {
    const y0 = ride.y0 ?? 6, e = trace(ride.ops, 1, y0), all = [...e.out, ...closing(e, y0)];
    // the rails hang below the heart line, whichever way up it is
    const main = (this.main = new Path(all.map((q) => ({ ...q, p: add(q.p, q.n, -HEART) })), true)), n = (this.length = main.n), q = main.q;
    this.tags = {}; for (let i = 0; i < n; i++) { const t = q[i].tag, l = (this.tags[t] ??= []), z = l[l.length - 1]; if (z && z[1] === i) z[1] = i + 1; else l.push([i, i + 1]); }
    // how far to the side the rival runs, softly narrower where the track loops
    const near = new Float32Array(n).fill(ride.beside ?? 11.5); for (const [a, b] of this.tags.l || []) for (let i = a - 60; i < b + 60; i++) { const k = (i + n) % n; near[k] = Math.min(near[k], lerp(6.7, near[k], smooth(0, 55, Math.max(a - i, i - b, 0)))); }
    const side = ride.side ?? 1, over = ride.over || [], base = (i) => { const b = q[i].b, t = [main.d[i * F + 3], main.d[i * F + 4], main.d[i * F + 5]], u = norm(add(b, t, -dot(b, t))); return { u, r: cross(t, u), h: add(q[i].p, q[i].n, HEART) }; };
    // where it changes sides it goes over the top of you
    const turnAt = (i) => { let a = side > 0 ? 0 : Math.PI; for (const [s, l] of over) { const k = smooth(s * n, s * n + l, i); a = a < 1e-6 || a === 0 ? k * Math.PI : a === Math.PI ? Math.PI * (1 - k) : a; } return a; };
    this.rival = new Path(Array.from({ length: n }, (_, i) => { const { u, r, h } = base(i), a = turnAt(i), up = q[i].tag === "roll" || q[i].tag === "wild" ? u : q[i].n; return { p: add(add(add(h, r, Math.cos(a) * near[i]), u, Math.sin(a) * near[i]), up, -HEART), n: up, b: u, tag: "" }; }));
    this.fork = null;
    if (ride.fork) {
      const { at, len, out, up, rolls = 0 } = ride.fork, a = Math.round(at * n), k = (i) => clamp((i - a) / len, 0, 1);
      this.fork = { a, b: a + len, side: Math.sign(out) };
      this.wild = new Path(Array.from({ length: n }, (_, i) => { const f = k(i); if (f <= 0 || f >= 1) return { p: q[i].p, n: q[i].n, b: q[i].b, tag: "" }; const { u, r, h } = base(i), w = smooth(0, 0.3, f) * smooth(0, 0.3, 1 - f), rise = Math.sin(Math.PI * f) ** 2, t = [main.d[i * F + 3], main.d[i * F + 4], main.d[i * F + 5]], m = turn(q[i].n, t, rolls * 2 * Math.PI * smooth(0.22, 0.78, f)); return { p: add(add(add(h, r, out * w), UP, up * rise), m, -HEART), n: m, b: u, tag: "" }; }));
    }
    let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, main.y(i)); this.top = top;
    // the pace of the ride: a coaster's own energy, with no way to stall. par[i] is seconds since the start.
    this.rows = (ride.rows || []).map((a) => [a, a + ROW]);
    this.par = new Float32Array(n + 1); this.finish = n - 95; const LAUNCH = 165; this.launch = LAUNCH;
    for (let i = 0; i < n; i++) this.par[i + 1] = this.par[i] + 1 / this.pace(i);
    // zones: 1 a drop, a loop or a roll (hands up)
    this.zone = new Uint8Array(n); for (let i = 0; i < n; i++) { const t = main.d[i * F + 4], u = main.d[i * F + 7]; this.zone[i] = i > 150 && i < this.finish && (t < -0.26 || u < 0.35 || (q[i].tag === "roll" && true)) ? 1 : 0; }
    for (let i = 1, z = 0; i < n; i++) if (this.zone[i] !== this.zone[i - 1]) { if (i - z < 14) this.zone.fill(this.zone[i], z, i); z = i; }
  }
  /** Metres a second at s with nothing added: fast where the track is low, held back past the sponsors' boards. */
  pace(s) { const y = this.main.y(s), e = Math.sqrt(19 * 19 + 2 * 9.81 * 1.12 * Math.max(0, this.top - y)), k = s % this.length; const v = (k < this.launch ? Math.min(e, Math.sqrt(9 + 2 * 17 * k)) : e) * PACE; return lerp(v, Math.min(v, CALM), this.calm(k)); }
  /** How far the train is held back for a sponsors' row, 0 to 1. */
  calm(s) { const k = s % this.length; let c = 0; for (const [a, b] of this.rows) c = Math.max(c, smooth(a - 34, a + 4, k) * (1 - smooth(b, b + 34, k))); return c; }
  /** Whether s is beside the boards of a sponsors' row. */
  row(s) { const k = s % this.length; return this.rows.findIndex(([a, b]) => k >= a - 12 && k <= b); }
  /** The line a train rides at s: the wild route if it took it. */
  line(wild, s) { const f = this.fork, k = ((s % this.length) + this.length) % this.length; return wild && f && k > f.a && k < f.b ? this.wild : this.main; }
  near(i, k) { const z = this.zone; for (let j = i; j < i + k; j++) if (z[j % this.length]) return true; return false; }

  /** What stands along one lap: gates, trails of badges, low beams and swinging signs, by seconds of ride, not metres. */
  course(seed, hard = 0) {
    const r = rng(seed), n = this.length, out = { gates: [], badges: [], beams: [], swings: [] }, f = this.fork, at = (sec, s) => { const t0 = this.par[Math.floor(s)] + sec; let i = Math.floor(s); while (i < n && this.par[i] < t0) i++; return i; };
    const clear = (a, b) => !f || b < f.a - 78 || a > f.b + 5; let s = this.launch + 6, lane = 0, k = 0, lastBeam = 0;
    while (s < this.finish - 70) {
      const next = at(2.1 - hard * 0.35 + r() * 0.5, s); if (next > this.finish - 50) break;
      const open = clear(s, next + 4) && this.row(next) < 0, type = !open ? "trail" : k % 5 === 3 && k > 3 ? "swing" : k % 2 === 1 || k === 0 ? "gate" : r() < 0.5 && next - lastBeam > 160 && !this.near(next - 45, 60) ? "beam" : "gate"; k++;
      let to = type === "gate" || type === "swing" ? [-1, 0, 1].filter((x) => x !== lane)[r() < 0.5 ? 0 : 1] : Math.floor(r() * 3) - 1;
      if (type === "gate") { const v = [100, 100, 100]; v[to + 1] = 300; const shut = [0, 1, 2].filter((x) => x !== to + 1), c = hard > 0.6 || r() < 0.4 + hard ? 2 : 1; if (r() < 0.5) shut.reverse(); for (let i = 0; i < c && k > 2; i++) v[shut[i]] = 0; out.gates.push({ s: next, v, hit: -1 }); }
      else if (type === "beam") { out.beams.push({ s: next, hit: -1 }); lastBeam = next; }
      else if (type === "swing") out.swings.push({ s: next, w: 1.9 + r() * 0.5, ph: r() * 6, hit: -1 });
      // badges lead the way to the lane that pays, over the second half of the stretch
      const a = at(0.45, s), m = type === "swing" ? next - 24 : next - 9, gap = 5.5; for (let q = a; q < m; q += gap) { const x = lerp(lane, to, smooth(a + (m - a) * 0.15, a + (m - a) * 0.8, q)); if (!f || q < f.a - 12 || q > f.b + 8) out.badges.push({ s: q, x, wild: 0 }); }
      lane = to; s = next + 3;
    }
    if (f) for (const w of [0, 1]) for (let q = f.a + 26; q < f.b - 14; q += w ? 4.6 : 9) out.badges.push({ s: q, x: Math.sin((q - f.a) * (w ? 0.045 : 0.02)) * (w ? 1 : 0.6), wild: w ? 1 : -1 });
    out.badges.sort((x, y) => x.s - y.s); return out;
  }
}
