// The canyon as numbers: a centre line, the shape of its walls, everything that stands in it, and the racing line.
// The world is built from these functions and collisions use the same ones, so what you see is what you hit.
// Track coordinates: s metres along the canyon, x metres right of the centre line, y world height.
import { clamp, lerp, smooth, rng, noise2, ridge2 } from "./util.js";
import { BIOMES } from "./biomes.js";

const DS = 4;
export const RACE_LENGTH = 8200;
export const ENDLESS_LEG = 2600; // endless mode changes canyon every leg, inside a cave

export class Track {
  /** @param {{biome:number, seed?:number, endless?:boolean}} o */
  constructor(o) {
    this.endless = !!o.endless;
    this.biome0 = o.biome;
    this.seed = (o.seed ?? BIOMES[o.biome].seed) >>> 0;
    this.length = this.endless ? Infinity : RACE_LENGTH;
    this.rand = rng(this.seed);
    const r = rng(this.seed ^ 0x51f3);
    this.ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    this.off = r() * 500;
    this.px = []; this.pz = []; this.th = []; this.ts = [];
    this.features = []; this.gates = []; this.points = []; this.drops = [];
    this.cursor = 330; this.bag = []; this.gateId = 0;
    this.lastLine = { x: 0, h: 26 };
    this.points.push({ s: -200, x: 0, h: 30, x2: 0, h2: 30 }, { s: 120, x: 0, h: 28, x2: 0, h2: 28 });
    this.extend(1800);
  }

  // ---- centre line ----
  heading(s) {
    const e = smooth(60, 520, s), p = this.ph, a = this.endless ? 1 + clamp(s / 20000, 0, 0.25) : 1;
    return e * a * (0.5 * Math.sin(s / 150 + p[0]) + 0.27 * Math.sin(s / 82 + p[1]) + 0.34 * Math.sin(s / 330 + p[2]));
  }
  /** Turn rate in radians a metre. */
  curve(s) { return (this.heading(s + 3) - this.heading(s - 3)) / 6; }
  grow(s) {
    const need = Math.ceil((s + 40) / DS) + 60;
    for (let i = this.px.length; i <= need; i++) {
      const si = (i - 50) * DS;
      if (!i) { this.px.push(0); this.pz.push(200); }
      else { const h = this.heading(si - DS / 2); this.px.push(this.px[i - 1] + Math.sin(h) * DS); this.pz.push(this.pz[i - 1] - Math.cos(h) * DS); }
      let sum = 0;
      for (let k = -4; k <= 4; k++) sum += this.heading(si + k * 60);
      this.ts.push(sum / 9);
    }
  }
  /** World position of a track point. `out` needs x, y, z. */
  place(s, x, y, out) {
    const f = s / DS + 50;
    if (f + 2 > this.px.length) this.grow(s);
    const i = clamp(Math.floor(f), 0, this.px.length - 2), t = f - i, h = this.heading(s);
    const cx = lerp(this.px[i], this.px[i + 1], t), cz = lerp(this.pz[i], this.pz[i + 1], t);
    // Far from the centre the land follows a smoothed heading, so the inside of a bend never folds over itself.
    const near = clamp(x, -88, 88), far = x - near;
    out.x = cx + Math.cos(h) * near; out.z = cz + Math.sin(h) * near; out.y = y;
    if (far) { const g = lerp(this.ts[i], this.ts[i + 1], t); out.x += Math.cos(g) * far; out.z += Math.sin(g) * far; }
    return out;
  }

  // ---- biome along the way (endless mode moves through all three) ----
  biomeAt(s) { return this.endless ? (this.biome0 + Math.floor(Math.max(0, s) / ENDLESS_LEG)) % 3 : this.biome0; }
  shape(s, key) {
    if (!this.endless) return BIOMES[this.biome0][key];
    const f = Math.max(0, s) / ENDLESS_LEG, i = Math.floor(f), t = f - i, a = BIOMES[(this.biome0 + i) % 3][key];
    const w = 0.04; // blend over the ends of a leg
    if (t > 1 - w) return lerp(a, BIOMES[(this.biome0 + i + 1) % 3][key], smooth(1 - w, 1 + w, t));
    if (t < w && i > 0) return lerp(BIOMES[(this.biome0 + i - 1) % 3][key], a, smooth(-w, w, t));
    return a;
  }
  difficulty(s) { return this.endless ? clamp(s / 14000, 0, 1) : 0.25 + 0.35 * clamp(s / RACE_LENGTH, 0, 1); }

  // ---- shape ----
  /** Height of the canyon floor's middle. Rolls gently and falls away at drops. */
  base(s) {
    let y = 7 * Math.sin(s / 260 + this.ph[3]) + 4 * Math.sin(s / 97);
    for (const d of this.drops) { if (s > d.s) y -= d.fall * smooth(0, 34, s - d.s); }
    return y - this.dropped;
  }
  dropped = 0;
  /** The rim follows a drop slowly, so the canyon is deeper right after one. */
  rimBase(s) {
    let y = 5 * Math.sin(s / 260 + this.ph[3]);
    for (const d of this.drops) { if (s > d.s) y -= d.fall * smooth(-40, 950, s - d.s); }
    return y - this.dropped;
  }
  rim(s, side) { return this.rimBase(s) + this.shape(s, "height") + 17 * noise2(s / 130 + side * 40 + this.off, 3.3) + 6 * noise2(s / 34, side * 9.1); }
  /** The highest a pilot may fly before the wind over the rim pushes back down. */
  ceiling(s) { return Math.max(this.rimBase(s) + 84, this.base(s) + 70); }
  half(s) {
    if (s === this.memo) return this.memoHalf;
    const d = this.difficulty(s), w = this.shape(s, "width") - d * 5 + 9 * noise2(s / 210 + this.off, 7.7);
    let e = 0;
    for (const f of this.features) if (f.type === "island" && s > f.s0 - 90 && s < f.s1 + 90) e = Math.max(e, smooth(f.s0 - 90, f.s0 + 40, s) * (1 - smooth(f.s1 - 40, f.s1 + 90, s)));
    this.memo = s; this.memoHalf = w + e * 13;
    return this.memoHalf;
  }
  /** Distance from the centre line to the wall on a side (-1 left, 1 right) at height h above the floor. */
  wall(s, side, h) {
    const o = this.off + side * 71, L = this.shape(s, "lean"), T = this.shape(s, "terrace"), B = this.shape(s, "buttress"), R = this.shape(s, "rough");
    const k = h / 26 + 0.5 * noise2(s / 120, o), fl = Math.floor(k), fr = k - fl;
    let w = this.half(s) + L * h + (h > 0 ? (T * (fl + smooth(0.72, 1, fr))) * 0.62 : 0);
    w += B * (ridge2(s / 62 + o, h / 210) - 0.62) * 1.5 * smooth(-10, 40, h);
    w += R * noise2(s / 17 + o, h / 23 + fl * 3.1) + R * 0.42 * noise2(s / 6.5, h / 8 + o);
    w -= 7 * Math.exp(-Math.max(0, h) / 8);
    return Math.max(w, 17 + h * 0.02) ;
  }
  /** Height of the floor above base at x. */
  floor(s, x) {
    const w = this.half(s), c = this.river(s), d = Math.abs(x - c);
    return 1.2 + 3.4 * smooth(8, 24, d) + 5 * smooth(w * 0.62, w, Math.abs(x)) + 1.6 * noise2(s / 19, x / 15) * smooth(6, 16, d) + 0.5 * noise2(s / 5, x / 5) - 4.6 * (1 - smooth(5, 15, d));
  }
  river(s) { return 9 * Math.sin(s / 71 + this.ph[1]) * 0.7; }

  // ---- islands: a wall of rock that splits the canyon in two ----
  islandAt(s) { for (const f of this.features) if (f.type === "island" && s > f.s0 && s < f.s1) return f; return null; }
  islandX(f, s) { return f.side * 13.5 + 2.5 * Math.sin((s - f.s0) / 60); }
  islandHalf(f, s, h, side) {
    const e = Math.pow(Math.max(0, Math.sin(Math.PI * (s - f.s0) / (f.s1 - f.s0))), 0.42);
    return e * (8.5 + 2.2 * noise2(s / 21 + side * 9, h / 26) + 1.1 * noise2(s / 7, h / 9 + side * 5)) * (1 - 0.42 * h / f.top) + e * 3 * Math.exp(-h / 9);
  }

  // ---- arches and caves: a slab of rock across the canyon ----
  /** Height above base of the underside of a bridge at x. */
  under(b, s, x) {
    const w = this.half(s) + 6, u = Math.min(1, Math.abs(x) / w);
    return b.h - b.h * 0.72 * Math.pow(u, 3.4) + 2.6 * noise2(s / 13 + b.s0, x / 11);
  }
  bridgeAt(s) { for (const f of this.features) if (f.type === "bridge" && s > f.s0 && s < f.s1) return f; return null; }
  /** 0 in the open, 1 deep inside a cave. */
  inside(s) { let v = 0; for (const f of this.features) if (f.cave) v = Math.max(v, smooth(f.s0 - 5, f.s0 + 35, s) * (1 - smooth(f.s1 - 35, f.s1 + 5, s))); return v; }

  // ---- the racing line: through the gates, risky side at forks when asked ----
  line(s, risk, out) {
    const p = this.points;
    let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].s <= s) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], t = smooth(a.s, b.s, s);
    out.x = lerp(risk ? a.x2 : a.x, risk ? b.x2 : b.x, t);
    out.h = lerp(risk ? a.h2 : a.h, risk ? b.h2 : b.h, t);
    return out;
  }
  point(s, x, h, x2 = x, h2 = h) { this.points.push({ s, x, h, x2, h2 }); this.lastLine = { x, h }; }
  gate(s, x, h, kind = "gold") { const g = { id: this.gateId++, s, x, h, r: kind === "risk" ? 6.5 : 8.5, kind, state: 0 }; this.gates.push(g); return g; }
  wander(s, spread = 1) {
    const w = (this.half(s) - 19) * spread, r = this.rand;
    let x = clamp(this.lastLine.x + (r() - 0.5) * 2 * w * 1.25, -w, w), h = clamp(this.lastLine.h + (r() - 0.5) * 44, 13, 58);
    return { x, h };
  }

  // ---- laying out what is ahead ----
  extend(to) {
    this.memo = NaN;
    const end = this.endless ? to : Math.min(to, RACE_LENGTH + 500), stop = this.endless ? Infinity : RACE_LENGTH - 330;
    while (this.cursor < end) {
      if (this.cursor > stop) {
        if (!this.finished) { this.finished = true; this.point(RACE_LENGTH, 0, 30); this.point(RACE_LENGTH + 900, 0, 60); this.features.push({ type: "finish", s0: RACE_LENGTH, s1: RACE_LENGTH + 1 }); }
        break;
      }
      this.layOut();
    }
    this.features.sort((a, b) => a.s0 - b.s0);
  }
  nextKind() {
    const r = this.rand, s = this.cursor;
    if (this.endless) { const left = ENDLESS_LEG - (s % ENDLESS_LEG); if (left < 760) return "cave"; }
    else if (RACE_LENGTH - s < 640) return "arch";
    if (!this.bag.length) {
      this.bag = ["island", "pillars", "arch", "rockfall", "barrier", "drop", "wind", "pillars", "arch"];
      if (!this.endless) this.bag.push("cave"); 
      if (this.difficulty(s) > 0.6) this.bag.push("barrier", "rockfall", "pillars");
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      if (s < 400) { const i = this.bag.indexOf("arch"); [this.bag[i], this.bag[this.bag.length - 1]] = [this.bag[this.bag.length - 1], this.bag[i]]; }
    }
    return this.bag.pop();
  }
  layOut() {
    const r = this.rand, s = this.cursor, d = this.difficulty(s), F = this.features;
    const kind = this.nextKind();
    let len = 240;
    if (kind === "arch") {
      const len0 = 20 + r() * 16, h = 40 + r() * 14, a = this.wander(s + 30, 0.7);
      this.point(s + 20, a.x, a.h); this.gate(s + 20, a.x, a.h);
      F.push({ type: "bridge", s0: s + 120, s1: s + 120 + len0, h, thick: 15 + r() * 12, seed: r() * 99 });
      const x = (r() - 0.5) * 20, y = 14 + r() * (h * 0.32);
      this.point(s + 120 + len0 / 2, x, y); this.gate(s + 120 + len0 / 2, x, y);
      len = 230;
    } else if (kind === "cave") {
      const boundary = this.endless ? (Math.floor(s / ENDLESS_LEG) + 1) * ENDLESS_LEG : 0;
      const L = 250, s0 = this.endless ? boundary - 140 : s + 110;
      this.point(s0 - 50, 0, 26); this.gate(s0 - 50, 0, 26);
      F.push({ type: "bridge", cave: true, s0, s1: s0 + L, h: 40, thick: 46, seed: r() * 99 });
      for (let i = 0; i < 2; i++) { const x = (r() - 0.5) * 26, h = 13 + r() * 10, q = s0 + 70 + i * 110; this.point(q, x, h); this.gate(q, x, h); }
      this.point(s0 + L + 50, 0, 30);
      len = s0 + L + 90 - s;
    } else if (kind === "island") {
      const side = r() < 0.5 ? -1 : 1, s0 = s + 130, s1 = s0 + 300, f = { type: "island", s0, s1, side, top: 78 + r() * 14 };
      F.push(f);
      this.point(s + 20, 0, 34);
      this.gate(s + 20, 0, 34);
      const ws = (q) => -side * (this.half(q) * 0.5 - 3), wr = (q) => side * (this.half(q) + 24) * 0.5;
      for (let i = 0; i < 3; i++) {
        const q = s0 + 55 + i * 95, h = 18 + r() * 26, h2 = 16 + r() * 24, x = ws(q), x2 = wr(q);
        this.point(q, x, h, x2, h2);
        if (i !== 1) this.gate(q, x, h);
        this.gate(q, x2, h2, "risk");
      }
      this.point(s1 + 45, 0, 32);
      len = 490;
    } else if (kind === "pillars") {
      const n = 4 + Math.round(d * 3), gap = 74 - d * 14;
      for (let i = 0; i < n; i++) {
        const q = s + 30 + i * gap, a = this.wander(q, 0.95);
        this.point(q, a.x, a.h);
        if (i % 2 === 0) this.gate(q, a.x, a.h);
        const rad = 4.2 + r() * 3.4, room = this.half(q) - 6, dir = a.x > 0 ? -1 : 1;
        for (const k of i % 2 ? [dir, -dir] : [dir]) {
          const px = a.x + k * (rad + 11 + r() * 7);
          if (Math.abs(px) < room) F.push({ type: "pillar", s0: q - rad, s1: q + rad, s: q, x: px, r: rad, top: 62 + r() * 46, yaw: r() * 6.28, lean: (r() - 0.5) * 0.14 });
        }
      }
      len = 60 + n * gap;
    } else if (kind === "rockfall") {
      const n = 3 + Math.round(d * 3);
      for (let i = 0; i < n; i++) {
        const q = s + 60 + i * 62, a = this.wander(q, 0.7), side = r() < 0.5 ? -1 : 1;
        this.point(q, a.x, a.h);
        if (i % 2 === 0) this.gate(q, a.x, a.h);
        F.push({ type: "rock", s0: q - 5, s1: q + 5, s: q + (r() - 0.5) * 24, x: a.x + side * (9 + r() * 5), from: side, r: 3 + r() * 2.6, spin: 1 + r() * 3, t: -1 });
      }
      len = 110 + n * 62;
    } else if (kind === "barrier") {
      const a = this.wander(s + 20, 0.6);
      this.point(s + 20, a.x, a.h); this.gate(s + 20, a.x, a.h);
      for (let i = 0; i < 2; i++) F.push({ type: "barrier", s0: s + 110 + i * 100, s1: s + 111 + i * 100, s: s + 110 + i * 100, low: 13, high: 50, phase: r() * 6.28, speed: 0.75 + d * 0.8 });
      this.point(s + 160, 0, 30);
      len = 280;
    } else if (kind === "drop") {
      const q = s + 130, a = this.wander(s + 40, 0.6), fall = 34 + r() * 16;
      this.point(s + 50, a.x, 30); this.gate(s + 50, a.x, 30);
      this.drops.push({ s: q, fall }); F.push({ type: "drop", s0: q, s1: q + 34, fall });
      this.point(q + 6, a.x * 0.5, 26);
      const b = this.wander(q + 110, 0.7);
      this.point(q + 115, b.x, 24); this.gate(q + 115, b.x, 24);
      len = 330;
    } else { // wind
      const dir = r() < 0.5 ? -1 : 1;
      F.push({ type: "wind", s0: s + 40, s1: s + 250, dir });
      for (let i = 0; i < 2; i++) { const q = s + 60 + i * 115, a = this.wander(q, 0.8); this.point(q, a.x, a.h); this.gate(q, a.x, a.h); }
      len = 270;
    }
    this.cursor += len + 24 - d * 14;
  }
  /** Forget what lies far behind (endless mode). */
  prune(s) {
    const keep = s - 500;
    this.features = this.features.filter((f) => f.s1 > keep);
    this.gates = this.gates.filter((g) => g.s > keep);
    while (this.points.length > 4 && this.points[1].s < keep) this.points.shift();
    while (this.drops.length && this.drops[0].s < s - 1600) this.dropped += this.drops.shift().fall;
  }
}
