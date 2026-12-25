// How a glider flies and what it hits, in track coordinates. No drawing here.
import { clamp, damp, lerp, smooth } from "./util.js";
import { World } from "./world.js";

export const CRUISE = 119, BOOST = 66, R = 2.5;
const L = { x: 0, h: 0 };

export class Pilot {
  constructor(track, spec) { this.track = track; this.spec = spec; this.reset(14); }
  reset(s) {
    this.s = this.ps = s; this.track.line(s, false, L); this.x = L.x; this.y = this.track.base(s) + L.h; this.yaw = 0; this.pitch = 0; this.rate = 0; this.roll = 0; this.v = 0; this.slip = 0;
    this.boost = 35; this.on = 0; this.hull = 100; this.safe = 0; this.sinceHit = 9; this.scrape = 0; this.wallDist = 40; this.wallSide = 0; this.brake = 0; this.kick = 0; this.flips = 0;
  }
  get h() { return this.y - this.track.base(this.s); }

  /** One step. Returns what happened: a list of { type, ... } events. */
  step(dt, inp, hold = false) {
    const t = this.track, sp = this.spec, ev = [], d = t.endless ? t.difficulty(this.s) : 0;
    this.sinceHit += dt; this.safe = Math.max(0, this.safe - dt); this.scrape = Math.max(0, this.scrape - dt * 4); this.kick = damp(this.kick, 0, 1.4, dt);
    if (this.sinceHit > 3) this.hull = Math.min(100, this.hull + 5 * dt);
    if (hold) { this.v = 0; this.roll = damp(this.roll, 0, 4, dt); return ev; }
    const want = inp.boost && this.boost > (this.on > 0.1 ? 0 : 8) ? 1 : 0;
    if (want && this.on < 0.1) ev.push({ type: "boost" });
    this.on = damp(this.on, want, want ? 7 : 4, dt); if (want) this.boost = Math.max(0, this.boost - (31 / sp.boost) * dt);
    this.brake = damp(this.brake, inp.brake ? 1 : 0, 8, dt);

    // speed: cruise, boost, air brake, and the pull of a climb or a dive
    const cruise = CRUISE * sp.speed * (1 + d * 0.28), aim = cruise + this.on * BOOST * (0.75 + 0.25 * sp.boost) - this.brake * 48 - Math.sin(this.pitch) * 44 + this.slip * 11 + this.kick;
    this.v = damp(this.v, aim, this.v < aim ? (this.on > 0.3 ? 2.6 : 1.5) : 1.1 + this.brake * 1.6, dt);

    // turning: stick sets a turn rate, the canyon turns under you, and a light assist takes half of the bend
    const k = t.curve(this.s), c = Math.cos(this.yaw) * Math.cos(this.pitch), ds = (this.v * c) / Math.max(0.55, 1 - k * this.x), slow = clamp(this.v / 80, 0.25, 1);
    this.rate = damp(this.rate, inp.x * 1.32 * sp.handling * (1 + this.brake * 0.5) * (1 - this.on * 0.12), 8.5, dt);
    const idle = 1 - Math.min(1, Math.abs(inp.x) * 1.5);
    this.yaw = clamp(this.yaw + (this.rate - k * ds * 0.42 - this.yaw * (0.55 + 1.7 * idle)) * dt * slow, -0.95, 0.95);
    this.pitch = damp(this.pitch, inp.y * 0.46, 5.2 * sp.handling, dt);
    let wind = 0; for (const f of t.features) if (f.type === "wind" && this.s > f.s0 && this.s < f.s1) wind = f.dir * 15 * smooth(f.s0, f.s0 + 40, this.s) * (1 - smooth(f.s1 - 40, f.s1, this.s));
    this.wind = wind;
    const x0 = this.x, y0 = this.y, s0 = this.s, b0 = t.base(s0);
    this.ps = s0; this.s += ds * dt; this.x += (this.v * Math.sin(this.yaw) * Math.cos(this.pitch) + wind) * dt; this.y += this.v * Math.sin(this.pitch) * dt;
    const fall = t.base(this.s) - b0; this.y += fall * (fall < 0 ? 0.45 : 0.85); // the nose follows the lie of the canyon a little
    const top = t.ceiling(this.s); this.buffet = smooth(top - 8, top + 6, this.y); this.y -= this.buffet * 60 * dt; this.y = Math.min(this.y, top + 6);
    const bank = -(this.rate * 0.78 + k * ds * 0.35 + this.yaw * 0.25); this.roll = damp(this.roll, clamp(bank, -1.25, 1.25), 7, dt);

    this.collide(ev, s0, x0, y0);
    return ev;
  }

  hit(ev, kind, dmg, slow) {
    if (this.safe > 0) return false;
    this.hull -= dmg; this.v *= slow; this.sinceHit = 0; this.safe = 0.7; ev.push({ type: "hit", kind, dmg }); if (this.hull <= 0) { this.hull = 0; ev.push({ type: "crash" }); } return true;
  }
  collide(ev, s0, x0, y0) {
    const t = this.track, s = this.s, h = this.h, wl = t.wall(s, -1, h) + this.x, wr = t.wall(s, 1, h) - this.x;
    this.wallDist = Math.min(wl, wr) - R; this.wallSide = wl < wr ? -1 : 1;
    if (this.wallDist < 0) {
      const into = Math.max(0, this.yaw * this.wallSide); this.x -= this.wallSide * (0.05 - this.wallDist); this.scrape = 1;
      if (into > 0.05 || this.sinceHit > 0.7) this.hit(ev, "wall", 7 + into * 46, 0.93 - into * 0.3);
      this.yaw = -this.wallSide * (0.07 + into * 0.35); this.rate *= 0.3; this.wallDist = 0; ev.push({ type: "scrape", side: this.wallSide });
    }
    const fl = Math.max(0.4, t.floor(s, this.x)) + 1.3; this.floorDist = h - fl;
    if (this.floorDist < 0) { this.y += -this.floorDist; if (this.pitch < -0.06) { this.hit(ev, "floor", 5 + -this.pitch * 30, 0.88); } this.pitch = Math.max(this.pitch, 0.12); this.scrape = Math.max(this.scrape, 0.6); ev.push({ type: "scrape", side: 0 }); }

    for (const f of t.features) {
      if (f.s0 > s + 40 || f.s1 < s0 - 12) continue;
      if (f.type === "island" && s > f.s0 && s < f.s1) {
        const cx = t.islandX(f, s), side = this.x < cx ? -1 : 1, d = Math.abs(this.x - cx) - t.islandHalf(f, s, Math.max(0, h), side) - R; if (h > f.top) continue;
        if (d < this.wallDist) { this.wallDist = d; this.wallSide = -side; }
        if (d < 0) { const front = s0 - f.s0 < 14 || d < -3.5; this.x = cx + side * (Math.abs(this.x - cx) - d + 0.1); this.scrape = 1; this.hit(ev, front ? "rock" : "wall", front ? 34 : 9, front ? 0.55 : 0.92); this.yaw = side * 0.14; this.wallDist = 0; ev.push({ type: "scrape", side: -side }); }
      } else if (f.type === "bridge" && s > f.s0 - 3 && s < f.s1 + 3) {
        const u = t.under(f, clamp(s, f.s0, f.s1), this.x), roof = u - h - 1.2, over = f.h + f.thick + 6;
        if (h < over) { if (roof < 0) { this.y += roof - 0.2; this.pitch = Math.min(this.pitch, -0.1); this.scrape = 1; this.hit(ev, roof < -3 ? "rock" : "roof", roof < -3 ? 36 : 8, roof < -3 ? 0.55 : 0.93); } if (s0 < f.s0 && s >= f.s0) this.pass(ev, f, Math.min(roof, this.wallDist)); }
      } else if (f.type === "pillar") {
        if (h > f.top) continue; const r = f.r * (1.18 - 0.36 * h / f.top) + 0.5 * Math.exp(-h / 9) * f.r;
        // closest approach of this step's path, so nothing is skipped at speed
        const q = clamp((f.s - s0) / Math.max(0.01, s - s0), 0, 1), px = lerp(x0, this.x, q), ps = lerp(s0, s, q), d = Math.hypot(ps - f.s, px - f.x) - r - R * 0.8;
        if (d < 0) { const side = this.x < f.x ? -1 : 1; if (this.hit(ev, "rock", 36, 0.5)) f.done = true; this.x = lerp(this.x, f.x + side * (r + R + 0.6), 0.6); this.yaw = side * 0.2; } else if (s0 < f.s && s >= f.s && !f.done) this.pass(ev, f, d);
      } else if (f.type === "rock" && f.cur) {
        const q = clamp((f.s - s0) / Math.max(0.01, s - s0), 0, 1), d = Math.hypot(lerp(s0, s, q) - f.s, lerp(x0, this.x, q) - f.cur.x, h - f.cur.h) - f.r - R * 0.8;
        if (d < 0) { if (this.hit(ev, "rock", 34, 0.55)) f.done = true; this.yaw += this.x < f.cur.x ? -0.15 : 0.15; } else if (s0 < f.s && s >= f.s && !f.done) this.pass(ev, f, d);
      } else if (f.type === "barrier" && s0 < f.s && s >= f.s) {
        const d = Math.abs(h - World.beamHeight(f)) - 1.7; if (d < 0) this.hit(ev, "beam", 30, 0.6); else this.pass(ev, f, d);
      }
    }
  }
  pass(ev, f, d) { if (d < 6.5 && this.v > 70 && this.safe <= 0) ev.push({ type: "near", d: Math.max(0, d), kind: f.type }); }
}

/** Stick positions that follow the racing line: flies the menu's demo and the tests. */
export function autopilot(p, risk = false, skill = 1) {
  const t = p.track, look = clamp(p.v * 0.42, 26, 70); t.line(p.s + look, risk, L);
  const want = Math.atan2(L.x - p.x, look), k = t.curve(p.s + 12), wantY = t.base(p.s + look) + L.h, climb = Math.atan2(wantY - p.y, look), o = { x: 0, y: 0, boost: false, brake: false };
  o.x = clamp((want - p.yaw) * 4.4 * skill + k * p.v * 0.42 / 1.3 + p.yaw * 0.4 - (p.wind || 0) * 0.012, -1, 1); o.y = clamp(climb / 0.46, -1, 1);
  for (const f of t.features) if (f.type === "barrier" && f.s > p.s && f.s < p.s + 130) { const b = World.beamHeight(f), h = p.h; if (Math.abs(b - h) < 13) o.y = clamp(o.y + (h > b ? 0.7 : -0.7) * (h < 9 ? -1 : 1), -1, 1); }
  return o;
}

/** A rival: follows the racing line with its own habits, and its pace leans towards the player's to keep a race on. */
export class Rival {
  constructor(track, i, spec) { this.track = track; this.spec = spec; this.i = i; this.s = 14 + 11 * (5 - i); this.lane = [-6, 6, -3, 4, 0][i % 5]; this.off = [3, -3, 1, -1, 4][i % 5]; this.skill = [1.045, 1.025, 1.005, 0.985, 0.96][i % 5]; this.v = 0; this.x = (i % 2 ? 1 : -1) * (7 + (i >> 1) * 5); track.line(this.s, false, L); this.y = track.base(this.s) + L.h; this.roll = 0; this.yaw = 0; this.pitch = 0; this.on = 0; this.next = 4 + i * 2.1; this.risk = i % 3 === 0; this.bump = 0; this.t = i * 9; }
  step(dt, player, level) {
    const t = this.track; this.t += dt; this.next -= dt; if (this.next < 0) { this.burst = 1.6 + (this.i % 3) * 0.5; this.next = 7 + ((this.i * 7919 + Math.floor(this.t)) % 6); } this.burst = Math.max(0, (this.burst || 0) - dt); this.on = damp(this.on, this.burst > 0 ? 1 : 0, 5, dt);
    const gap = player.s - this.s, rubber = clamp(gap / 200, -1, 1); this.v = damp(this.v, CRUISE * this.skill * level * (1.015 + 0.018 * Math.sin(this.t * 0.4 + this.i)) + this.on * 34 + (rubber > 0 ? rubber * 34 : rubber * 13), 1.3, dt);
    const k = t.curve(this.s); this.s += (this.v / Math.max(0.6, 1 - k * this.x)) * dt; const look = 26; t.line(this.s + look, this.risk, L); this.bump = damp(this.bump, 0, 1.2, dt);
    const tight = t.inside(this.s + 30) > 0.1 ? 0.5 : 1, tx = L.x + (this.lane + 2 * Math.sin(this.t * 0.7)) * tight + this.bump, ty = t.base(this.s + look) + Math.max(9, L.h + this.off * tight), px = this.x, py = this.y, rate = 2.5;
    this.x = damp(this.x, tx, rate, dt); this.y = damp(this.y, ty, rate, dt); const vx = (this.x - px) / Math.max(dt, 1e-4), vy = (this.y - py) / Math.max(dt, 1e-4), v = Math.max(40, this.v);
    this.yaw = damp(this.yaw, Math.atan2(vx, v), 8, dt); this.pitch = damp(this.pitch, Math.atan2(vy, v), 8, dt); this.roll = damp(this.roll, clamp(-this.yaw * 1.9 - k * v * 0.75, -1.2, 1.2), 5, dt);
  }
}
