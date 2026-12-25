// The game itself: states, camera, input, scoring, the display round the picture and the graphics level.
import * as THREE from "three";
import { clamp, lerp, damp, smooth, rng } from "./util.js";
import { BIOMES } from "./biomes.js";
import { Track, RACE_LENGTH } from "./track.js";
import { U, SUN_DIR, makeNoise, skyMaterial } from "./materials.js";
import { World } from "./world.js";
import { Ship, Ribbons, Cockpit, SHIPS, PAINTS, TRAILS } from "./ships.js";
import { Particles, Streaks, Post } from "./effects.js";
import { Sound } from "./audio.js";
import { Pilot, Rival, autopilot, CRUISE } from "./flight.js";
import { CSS, HTML } from "./ui.js";

let root, box, host = {}; // the shadow root, the element the game fills, and what the page around it offers (mount, below)
const $ = (id) => root.getElementById(id), wide = () => box.clientWidth, high = () => box.clientHeight, params = new URLSearchParams(location.search);
const LEVELS = [
  { name: "Low", cap: 1, msaa: 0, shadow: 1024, shadowRange: 190, view: 720, plants: 0.28, rays: false, blur: false, low: true },
  { name: "Medium", cap: 1.25, msaa: 2, shadow: 1536, shadowRange: 230, view: 900, plants: 0.6, rays: true, blur: true, low: false },
  { name: "High", cap: 1.75, msaa: 4, shadow: 2048, shadowRange: 270, view: 1150, plants: 1, rays: true, blur: true, low: false },
];

// ---- what is kept between visits: by the page around the game where it offers that, else in this browser ----
const KEY = "canyon-glide-2", fresh = () => ({ credits: 0, ships: ["kestrel"], paints: [0], trails: [0], ship: "kestrel", paint: 0, trail: 0, biome: 0, cam: 0, sound: true, music: true, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, invert: false, quality: -1, best: {} });
const memory = {}, read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? memory[k]; } catch { return memory[k]; } };
const write = (k, v) => { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }; // a frame with no storage keeps it until it closes
let save;
function load() {
  const s = host.saved ?? read(KEY); save = { ...fresh(), ...(s && typeof s === "object" ? structuredClone(s) : null) };
  if (!SHIPS.some((x) => x.id === save.ship)) save.ship = "kestrel"; if (!PAINTS[save.paint]) save.paint = 0; if (!TRAILS[save.trail]) save.trail = 0; if (!BIOMES[save.biome]) save.biome = 0;
}
const keep = () => { write(KEY, save); host.save?.(save); };
const ghostKey = (b) => KEY + "-ghost-" + BIOMES[b].id + "-1";
const loadGhost = (b) => { const g = read(ghostKey(b)); return g && Array.isArray(g.d) && g.d.length > 40 ? g : null; };

const V = new THREE.Vector3(), W = new THREE.Vector3(), LOOK = new THREE.Vector3(), L = { x: 0, h: 0 };
let sound;

class Game {
  constructor() {
    const phone = matchMedia("(pointer: coarse)").matches, r = this.r = new THREE.WebGLRenderer({ canvas: $("view"), antialias: false, powerPreference: "high-performance", stencil: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.auto = save.quality < 0; this.level = params.has("q") ? +params.get("q") : this.auto ? (phone ? 1 : 2) : save.quality; if (params.has("q")) this.auto = false; this.scale = 1; this.fps30 = false;
    U.uNoise.value = makeNoise();
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog("#fff", 1, 2); // the real fog is in materials.js; this switches it on
    this.cam = new THREE.PerspectiveCamera(64, 1, 0.3, 2600); this.scene.add(this.cam);
    this.post = new Post(r); this.world = new World(this.scene, LEVELS[this.level]);
    this.pmrem = new THREE.PMREMGenerator(r); this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.world.sky.geometry, skyMaterial()));
    this.sparks = new Particles(this.scene, 420, true); this.dust = new Particles(this.scene, 260, false); this.streaks = new Streaks(this.scene);
    this.ribbons = new Ribbons(this.scene, 8); this.lamp = new THREE.PointLight("#ff9a50", 0, 70, 1.6); this.scene.add(this.lamp);
    this.autopilot = autopilot; this.keys = {}; this.stick = { x: 0, y: 0, on: false }; this.inp = { x: 0, y: 0, boost: false, brake: false }; this.time = 0; this.ts = 1; this.rivals = []; this.fps = []; this.camS = { x: 0, y: 0, roll: 0, fov: 64, yaw: 0, shake: 0 };
    this.fx = { flash: 0, hurt: 0, blur: 0, slow: 0, des: 0, letter: 0 };
    this.setTrack(save.biome, false); this.cockpit = new Cockpit(this.cam, this.env); this.makeShip(); this.state = "menu"; this.pilot.v = CRUISE; this.pilot.s = 500; this.fill();
    this.resize(); this.sizer = new ResizeObserver(() => this.resize()); this.sizer.observe(box); this.bind(); this.ui(); this.menu();
  }
  get spec() { return SHIPS.find((s) => s.id === save.ship); }
  setTrack(b, endless, seed) {
    this.biome = b; this.endless = endless; this.track = new Track({ biome: b, endless, seed }); this.world.setTrack(this.track); this.pilot = new Pilot(this.track, this.spec); this.bakeEnv();
  }
  bakeEnv() { const c = U.uCave.value; U.uCave.value = 0; const old = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 500); this.env = this.envRT.texture; old?.dispose(); U.uCave.value = c; this.envFor = this.world.biome; for (const s of [this.ship, ...(this.rivals || []).map((r) => r.ship)]) if (s) for (const k in s.mats) if ("envMap" in s.mats[k]) s.mats[k].envMap = this.env; }
  fill() { this.world.update(this.pilot.s, 0.016, this.cam, 99); }
  makeShip(spec = this.spec, paint = PAINTS[save.paint], trail = TRAILS[save.trail]) { this.ship?.dispose(); this.ship = new Ship(this.scene, spec, paint, trail, { env: this.env }); this.trail = trail; this.pilot.spec = spec; }
  resize() {
    const q = LEVELS[this.level], w = Math.max(16, wide()), h = Math.max(16, high()), dpr = Math.min(devicePixelRatio || 1, q.cap) * this.scale * (params.has("s") ? +params.get("s") : 1);
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.H = Math.round(h * dpr); this.post.resize(Math.max(16, Math.round(w * dpr)), Math.max(16, this.H), q);
  }
  setLevel(i) { this.level = i; this.scale = 1; this.world.setQuality(LEVELS[i]); this.resize(); this.fill(); }

  // ---- states ----
  menu() {
    this.state = "menu"; this.clearRace(); if (this.track.endless || this.biome !== save.biome) { this.setTrack(save.biome, false); this.makeShip(); this.pilot.s = 500; }
    this.track.line(this.pilot.s, false, L); this.pilot.x = L.x; this.pilot.y = this.track.base(this.pilot.s) + L.h; this.pilot.v = CRUISE; this.pilot.hull = 100; this.fill(); this.ribbons.clear(); box.dataset.state = "menu"; this.ui();
  }
  clearRace() { for (const r of this.rivals) r.ship.dispose(); this.rivals = []; this.ghost?.ship.dispose(); this.ghost = null; this.ship && (this.ship.group.visible = true); this.fx.slow = 0; this.ts = 1; this.fx.des = 0; }
  begin(endless) {
    sound.start(); this.clearRace(); this.setTrack(save.biome, endless, endless ? (Date.now() ^ 0x5bd1e995) >>> 0 : undefined); this.makeShip(); this.pilot.reset(14); this.fill(); this.ribbons.clear();
    Object.assign(this, { score: 0, shown: 0, chain: 0, best: 0, clock: 0, count: 3.6, said: 4, gates: 0, nears: 0, rec: [], recT: 0, slowWait: 0, skim: 0, dead: 0, place: 6, warned: new Set(), finishT: 0, topSpeed: 0 });
    if (!endless) {
      const names = ["Vega", "Orso", "Lindqvist", "Tamsin", "Juno"];
      for (let i = 0; i < 5; i++) { const spec = SHIPS[[2, 1, 3, 0, 1][i]], v = new Rival(this.track, i, spec); v.name = names[i]; v.colour = ["#ff4fb8", "#39c8ff", "#5affa0", "#b98aff", "#ffe25a"][i]; v.ship = new Ship(this.scene, spec, [{ body: "#8c1846", trim: "#ffd0e4" }, { body: "#f2f5fa", trim: "#0a7fc4" }, { body: "#1f5c46", trim: "#c8ffdc" }, { body: "#4a2f8c", trim: "#e0d0ff" }, { body: "#e0b01c", trim: "#2a2210" }][i], { colour: v.colour }, { env: this.env, ai: true }); this.rivals.push(v); }
      const g = loadGhost(this.biome); if (g) this.ghost = { ...g, ship: new Ship(this.scene, SHIPS.find((s) => s.id === g.ship) || SHIPS[0], PAINTS[0], TRAILS[1], { ghost: true }) };
    }
    this.state = "count"; box.dataset.state = "race"; this.pilot.x = 0; $("say").textContent = ""; $("pop").replaceChildren(); this.camS.x = 0; $("rank").hidden = endless; $("marks").replaceChildren(...this.rivals.map((r) => { const i = document.createElement("i"); i.style.background = r.colour; return i; })); $("rail").hidden = endless; $("hint").hidden = (save.best.runs || 0) > 2; this.hud(true);
  }
  pause(v) { if (v && (this.state === "race" || this.state === "count")) { this.held = this.state; this.state = "pause"; box.dataset.state = "pause"; sound.hush(true); $("resume").focus(); } else if (!v && this.state === "pause") { this.state = this.held; box.dataset.state = "race"; sound.hush(false); this.last = 0; } }
  end(won) {
    this.state = "over"; box.dataset.state = "over"; const e = this.endless, b = save.best, key = (e ? "e" : "r") + BIOMES[this.biome].id, prize = e ? Math.floor(this.pilot.s / 40) : [500, 320, 200, 120, 80, 50][this.place - 1], earn = Math.floor(this.score / 45) + prize;
    if (!e) this.score += [3000, 2000, 1200, 600, 300, 0][this.place - 1]; const old = b[key], rec = e ? !old || this.pilot.s > old.dist : !old || this.clock < old.time;
    if (rec) { b[key] = { time: this.clock, score: this.score, dist: Math.round(this.pilot.s), place: this.place }; if (!e) write(ghostKey(this.biome), { ship: save.ship, time: this.clock, d: this.rec }); }
    b.runs = (b.runs || 0) + 1; save.credits += earn; host.best?.(Math.round(this.score)); this.brag = e ? `I flew ${(this.pilot.s / 1000).toFixed(2)} km through ${BIOMES[this.biome].name} in Canyon Glide 2.0.` : `I finished ${BIOMES[this.biome].name} in ${fmt(this.clock)} in Canyon Glide 2.0, place ${this.place} of 6, with ${Math.round(this.score).toLocaleString()} points.`; keep(); sound.play(e ? "miss" : this.place <= 3 ? "win" : "gate");
    $("o-title").textContent = e ? (Math.round(this.pilot.s) / 1000).toFixed(2) + " km" : ["First place", "Second place", "Third place", "Fourth place", "Fifth place", "Sixth place"][this.place - 1];
    $("o-sub").textContent = e ? (rec ? "Your longest flight yet." : `Your longest is ${(old.dist / 1000).toFixed(2)} km.`) : rec ? (old ? `${(old.time - this.clock).toFixed(2)} s faster than your ghost. It has your new line now.` : "First run on the board. Next time you race its ghost.") : `${(this.clock - old.time).toFixed(2)} s behind your best run.`;
    const row = [["Time", fmt(this.clock)], ["Score", Math.round(this.score).toLocaleString()], ["Gates", this.gates], ["Best chain", this.best], ["Near misses", this.nears], ["Top speed", Math.round(this.topSpeed * 3.6) + " km/h"]];
    $("o-rows").replaceChildren(...row.map(([a, c]) => { const d = document.createElement("div"), x = document.createElement("dt"), y = document.createElement("dd"); x.textContent = a; y.textContent = c; d.append(x, y); return d; })); $("o-earn").textContent = `+${earn.toLocaleString()} credits`; $("again").focus({ preventScroll: true });
  }

  // ---- one frame ----
  frame(now) {
    if (this.gone) return; requestAnimationFrame((t) => this.frame(t)); if (this.manual) return;
    if (this.fps30 && now - (this.drawn || 0) < 30) return; this.drawn = now; const raw = this.last ? (now - this.last) / 1000 : 0.016; this.last = now; this.adapt(raw); this.tick(Math.min(raw, 0.05)); this.draw();
  }
  adapt(raw) {
    if (!this.auto || raw > 0.4 || document.hidden || this.state === "pause") return; this.fps.push(raw); if (this.fps.length < 90) return;
    const a = this.fps.sort((x, y) => x - y)[54]; this.fps.length = 0; const ms = a * 1000; // a little above the median, so one hitch does not count
    if (this.fps30) return;
    if (ms > 19.5) { if (this.scale > 0.72) { this.scale = Math.max(0.7, this.scale - (ms > 28 ? 0.2 : 0.1)); this.resize(); } else if (this.level > 0 && this.state !== "race") this.setLevel(this.level - 1); else if (this.level > 0 && ms > 30) this.setLevel(this.level - 1); else if (this.level === 0 && ms > 24) this.fps30 = true; this.good = 0; }
    else if (ms < 17.6 && this.scale < 1 && (this.good = (this.good || 0) + 1) > 5) { this.scale = Math.min(1, this.scale + 0.1); this.resize(); this.good = -8; }
  }
  tick(real) {
    if (this.state === "pause") return;
    this.time += real; const f = this.fx; f.slow = Math.max(0, f.slow - real); this.ts = damp(this.ts, f.slow > 0 ? 0.3 : 1, f.slow > 0 ? 22 : 5, real); let dt = real * this.ts; const p = this.pilot;
    this.readInput();
    if (this.state === "count") {
      this.count -= real; const n = Math.ceil(this.count - 0.6); if (n !== this.said) { this.said = n; if (n > 0 && n < 4) { this.say(String(n)); sound.play("count"); } else if (n <= 0) { this.say("Go"); sound.play("go"); this.state = "race"; p.v = 70; for (const r of this.rivals) r.v = 74; } }
      p.step(dt, this.inp, true); p.y += Math.sin(this.time * 2) * 0.01;
    } else {
      const auto = this.state !== "race" || this.demo, inp = auto ? autopilot(p, this.demo === 2) : this.inp; if (this.demo) inp.boost = p.boost > 60 || (p.on > 0.3 && p.boost > 5);
      if (this.state === "over" && !this.endless) inp.boost = false;
      if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) { if (this.endless) return this.end(false); this.revive(); } }
      else { let left = dt; while (left > 1e-5) { const h = Math.min(left, 1 / 90); this.events(p.step(h, inp)); left -= h; if (this.dead > 0) break; } if (this.state !== "race") { p.hull = 100; p.safe = 0.2; } }
      if (this.state === "menu" && p.s > this.track.length - 500) { p.s = 300; this.track.line(300, false, L); p.x = L.x; p.y = this.track.base(300) + L.h; this.ribbons.clear(); this.fill(); for (const g of this.track.gates) g.state = 0; for (const q of this.track.features) { q.cur = null; q.t = -1; q.done = false; } }
      if (this.state === "race") this.race(dt);
    }
    if (this.state === "over" && !this.endless) for (const r of this.rivals) r.step(dt, p, 1);
    this.rocks(dt); this.ship3d(dt); this.camera(dt, real); this.particles(dt);
    if (this.world.biome !== this.envFor) this.bakeEnv();
    this.world.lead = this.view === 1 ? 5 : -1; this.world.update(p.s, dt, this.cam, this.state === "count" ? 3 : 1); if (this.endless) { if (((this.pr = (this.pr || 0) + 1) & 63) === 0) this.track.prune(p.s); }
    const side = p.wallSide, near = 1 - smooth(0, 16, Math.min(p.wallDist ?? 40, p.floorDist ?? 40)); sound.update({ speed: p.v / 130, boost: p.on, wall: near, side: (p.wallDist < p.floorDist ? side : 0), slow: this.ts, live: this.state === "race" || this.state === "count" });
    if (this.state === "race" || this.state === "count") this.hud();
    f.flash = damp(f.flash, 0, 5, real); f.hurt = damp(f.hurt, 0, 3.5, real); f.blur = damp(f.blur, save.calm ? 0 : clamp((p.v - 85) / 130, 0, 0.8) + p.on * 0.35, 5, real); f.des = damp(f.des, f.slow > 0 ? 0.35 : 0, 8, real); f.letter = damp(f.letter, save.cam === 2 && this.state !== "menu" && wide() > high() ? 0.075 : 0, 5, real);
  }

  // ---- racing ----
  race(dt) {
    const p = this.pilot, t = this.track; this.clock += dt; this.slowWait -= dt; this.topSpeed = Math.max(this.topSpeed, p.v);
    for (const g of t.gates) {
      if (g.state || g.s > p.s) continue; if (g.s <= p.ps - 60) { g.state = 2; continue; }
      const d = Math.hypot(p.x - g.x, p.h - g.h); if (d < g.r + 1.4 && this.dead <= 0) { g.state = 1; this.gate(g, d); } else { g.state = 2; const isl = t.islandAt(g.s), other = isl && (isl.side > 0) === (p.x > t.islandX(isl, g.s)); if (g.kind === "gold" && !other && this.chain) { this.chain = 0; sound.play("miss"); this.pop("Chain lost", "bad"); } }
    }
    // skimming: hold a line close to rock or water
    const close = Math.min(p.wallDist, p.floorDist); if (close > 0.2 && close < 5.5 && p.v > 85 && p.scrape < 0.2) { this.skim += dt; this.score += 170 * dt; p.boost = Math.min(100, p.boost + 7 * dt); if (this.skim > 0.9 && !this.skimSaid) { this.skimSaid = true; this.pop("Skimming", "cool"); } } else { if (this.skim > 0.9) this.score += Math.round(this.skim * 100); this.skim = 0; this.skimSaid = false; }
    p.slip = 0;
    for (const r of this.rivals) {
      r.step(dt, p, 1); const ds = r.s - p.s, dx = r.x - p.x, dy = r.y - p.y; if (ds > 6 && ds < 55 && Math.hypot(dx, dy) < 7) p.slip = 1;
      if (Math.abs(ds) < 5 && Math.abs(dx) < 6 && Math.abs(dy) < 2.6 && p.safe <= 0) { const k = dx > 0 ? 1 : -1; r.bump = k * 9; p.yaw -= k * 0.14; p.v *= 0.96; p.safe = 0.5; this.camS.shake = 0.7; sound.play("hit"); for (let i = 0; i < 14; i++) this.spark(k * 2.4, 0, 0, 14); }
    }
    if (!this.endless) { this.place = 1 + this.rivals.filter((r) => r.s > p.s).length; if (p.s >= RACE_LENGTH) return this.end(true); } else this.score += p.v * dt * 0.5;
    if ((this.recT -= dt) <= 0 && !this.endless) { this.recT += 0.1; this.rec.push(+p.s.toFixed(1), +p.x.toFixed(1), +p.h.toFixed(1), +p.roll.toFixed(2)); }
    for (const f of t.features) if (!this.warned.has(f) && f.s0 > p.s && f.s0 < p.s + 260) { this.warned.add(f); const m = f.type === "rock" ? "Rockfall" : f.type === "wind" ? (f.dir > 0 ? "Crosswind to the right" : "Crosswind to the left") : f.type === "barrier" ? "Moving barrier" : f.type === "island" ? (f.side > 0 ? "Shortcut right, safe left" : "Shortcut left, safe right") : f.type === "drop" ? "Falls ahead" : ""; if (m && m !== this.lastWarn) { this.lastWarn = m; clearTimeout(this.wt); this.wt = setTimeout(() => (this.lastWarn = ""), 3500); this.warn(m); } }
    if (p.buffet > 0.6 && !this.warnHigh) { this.warnHigh = true; this.warn("Too high: rim winds"); setTimeout(() => (this.warnHigh = false), 4000); }
  }
  gate(g, d) {
    const p = this.pilot, risk = g.kind === "risk"; this.chain++; this.gates++; this.best = Math.max(this.best, this.chain); const mult = Math.min(5, 1 + Math.floor(this.chain / 3)), centre = d < g.r * 0.35, pts = (risk ? 300 : 100) * mult + (centre ? 75 : 0);
    this.score += pts; p.boost = Math.min(100, p.boost + (risk ? 24 : 8) + Math.min(5, this.chain * 0.5) + (centre ? 4 : 0)); p.kick = Math.min(16, p.kick + (risk ? 14 : 7)); sound.play(risk ? "risk" : "gate", Math.min(8, this.chain - 1)); this.pop(`+${pts}${centre ? " centred" : ""}`, risk ? "cool" : "gold");
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.28; this.track.place(g.s + 2, g.x + Math.cos(a) * g.r, this.track.base(g.s) + g.h + Math.sin(a) * g.r, V); this.sparks.add(V.x, V.y, V.z, Math.cos(a) * 9, Math.sin(a) * 9, 0, 0.7, 0.5, risk ? 0.4 : 3, risk ? 2.4 : 1.6, risk ? 4 : 0.4, 1, { drag: 2 }); }
  }
  events(list) {
    if (this.state !== "race") return; const p = this.pilot, f = this.fx;
    for (const e of list) {
      if (e.type === "boost") { sound.play("boost"); this.camS.shake = Math.max(this.camS.shake, 0.5); }
      else if (e.type === "hit") { sound.play("hit"); f.hurt = clamp(e.dmg / 45, 0.25, 0.8); this.camS.shake = Math.min(1.6, 0.4 + e.dmg / 28); this.chain = 0; if (navigator.vibrate) try { navigator.vibrate(40); } catch {} for (let i = 0; i < 18; i++) this.spark(p.wallSide * 2.5, 0, 0, 22); }
      else if (e.type === "scrape") for (let i = 0; i < 3; i++) this.spark(e.side * 3.2, e.side ? 0 : -0.6, 0.5, 12);
      else if (e.type === "near") { this.nears++; const pts = Math.round((120 + (6.5 - e.d) * 55) / 10) * 10; this.score += pts; p.boost = Math.min(100, p.boost + 12); sound.play("near"); this.pop(`Near miss +${pts}`, "hot"); if (e.d < 3.4 && this.slowWait <= 0 && !save.calm) { f.slow = 0.42; this.slowWait = 5; } }
      else if (e.type === "crash") { this.dead = this.endless ? 1.9 : 1.3; sound.play("boom"); f.flash = 0.7; this.camS.shake = 2; this.ship.group.visible = false; f.slow = save.calm ? 0 : 0.5; this.ship.group.getWorldPosition(V); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, b = Math.random() * 3.14 - 1.57, s = 8 + Math.random() * 45; this.sparks.add(V.x, V.y, V.z, Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s, Math.sin(a) * Math.cos(b) * s, 0.5 + Math.random() * 2.4, 0.5 + Math.random(), 5, 1.5 + Math.random() * 2, 0.3, 1, { drag: 1.5, fall: 12 }); } for (let i = 0; i < 26; i++) this.dust.add(V.x, V.y, V.z, (Math.random() - 0.5) * 24, Math.random() * 14, (Math.random() - 0.5) * 24, 4, 1.8, 0.12, 0.1, 0.1, 0.6, { grow: 9, drag: 1.4 }); p.v = 0; }
    }
  }
  revive() { const p = this.pilot, s = p.s; p.s = p.ps = s + 6; this.track.line(p.s, false, L); const is = this.track.islandAt(p.s); p.x = L.x; p.y = this.track.base(p.s) + L.h; p.yaw = p.pitch = p.rate = 0; p.v = 75; p.hull = 70; p.safe = 2.2; this.ship.group.visible = true; this.ribbons.clear(); this.say("Back in the race"); if (is) p.safe = 3; }
  rocks(dt) {
    const p = this.pilot, t = this.track, m = this.world.fallers; let n = 0;
    for (const f of t.features) {
      if (f.type !== "rock" || f.s < p.s - 90 || f.s > p.s + 640 || n >= 16) continue; const T = 2.15, top = 104;
      if (f.t < 0 && (f.s - p.s) / Math.max(60, p.v) < T && this.state !== "count" && f.s > p.s) f.t = 0; if (f.t >= 0) f.t += dt;
      const q = Math.max(0, f.t), k = Math.min(1, q / T), x0 = f.from * (t.wall(f.s, f.from, top) + 1), x = lerp(x0, f.x, k), g = Math.max(f.r * 0.5, t.floor(f.s, x)), h = Math.max(g, top - 17.5 * q * q); if (h <= g && !f.land && f.t > 0) { f.land = true; t.place(f.s, x, t.base(f.s) + g, V); for (let i = 0; i < 8; i++) this.dust.add(V.x, V.y, V.z, (Math.random() - 0.5) * 26, 5 + Math.random() * 12, (Math.random() - 0.5) * 26, 5, 1.6, U.uFloor.value.r, U.uFloor.value.g, U.uFloor.value.b, 0.55, { grow: 8, drag: 1.6 }); this.camS.shake = Math.max(this.camS.shake, 0.5); }
      f.cur = { x, h }; t.place(f.s, x, t.base(f.s) + h, V); if (q > 0 && !f.land && Math.random() < 0.5) this.dust.add(V.x, V.y, V.z, 0, 2, 0, f.r, 1.2, U.uRockB.value.r, U.uRockB.value.g, U.uRockB.value.b, 0.35, { grow: 3 });
      const a = f.land ? 9 : q * f.spin; M4.compose(V, QQ.setFromEuler(EE.set(a, a * 0.7, 0)), SS.setScalar(f.r)); m.setMatrixAt(n++, M4);
    } m.count = n; m.instanceMatrix.needsUpdate = true;
  }

  // ---- ships, trails and particles ----
  pose(ship, s, x, y, yaw, pitch, roll) { this.track.place(s, x, y, ship.group.position); ship.group.rotation.set(pitch, -(this.track.heading(s) + yaw), 0, "YXZ"); ship.tilt.rotation.z = roll; ship.group.updateMatrixWorld(true); }
  ship3d(dt) {
    const p = this.pilot, sh = this.ship; this.pose(sh, p.s, p.x, p.y, p.yaw * 0.9, p.pitch, p.roll); sh.animate(dt, { throttle: this.state === "count" ? 0.25 + 0.2 * Math.sin(this.time * 9) : p.v / 150, boost: p.on, g: clamp(p.rate / 1.3, -1, 1), brake: p.brake, climb: Math.max(0, p.pitch) });
    const blink = p.safe > 0.72 && this.state === "race" && Math.sin(this.time * 40) > 0; if (this.dead <= 0 || this.state !== "race") sh.group.visible = !blink && !(this.view === 1);
    this.trT = (this.trT || 0) - dt; const add = this.trT <= 0; if (add) this.trT = 0.016; const R = this.ribbons, g = Math.abs(p.rate) + p.on * 0.9 + Math.abs(p.pitch) * 1.2, alive = sh.group.visible || blink;
    for (const [i, sd] of [[0, 1], [1, -1]]) { const q = R.pts[i]; sh.wings[i].b.localToWorld(V.set(sd * (sh.spec.span * 0.48 + 0.1), 0.3, sh.spec.sweep * 0.48 + 0.7)); q.w = 0.022 + 0.02 * p.on; q.a = alive ? clamp(0.03 + g * 0.26, 0, 0.5) : 0; q.c.setRGB(1, 0.96, 0.9); add ? R.push(i, V) : R.head(i, V); }
    { const q = R.pts[2], e = sh.eng[0]; sh.at(0, 0.05, e[2] + 1.6, V); q.w = 0.16 + p.on * 0.3; q.a = alive ? 0.12 + p.on * 0.42 : 0; q.c.set(this.trail.colour).multiplyScalar(1.6); add ? R.push(2, V) : R.head(2, V); }
    this.track.place(p.s + 16, p.x, p.y + 3, this.lamp.position); this.lamp.color.set(this.trail.colour).lerp(WHITE, 0.45); this.lamp.intensity = this.state === "menu" ? 0 : p.on * 120 + U.uCave.value * 380;
    this.rivals.forEach((r, i) => { this.pose(r.ship, r.s, r.x, r.y, r.yaw, r.pitch, r.roll); r.ship.group.visible = Math.abs(r.s - p.s) < 900; r.ship.animate(dt, { throttle: 0.7, boost: r.on, g: clamp(r.yaw * 3, -1, 1) }); const q = R.pts[3 + i]; r.ship.at(0, 0, 3.2, V); q.w = 0.1 + r.on * 0.14; q.a = r.ship.group.visible ? 0.3 + r.on * 0.4 : 0; q.c.set(r.colour).multiplyScalar(1.7); add ? R.push(3 + i, V) : R.head(3 + i, V); });
    if (this.ghost) { const g = this.ghost, d = g.d, k = Math.min(d.length / 4 - 1.001, this.clock * 10), i = Math.floor(k) * 4, f = k % 1, at = (j) => lerp(d[i + j], d[i + 4 + j], f), s = at(0); this.pose(g.ship, s, at(1), this.track.base(s) + at(2), 0, 0, at(3)); g.ship.group.visible = this.state !== "over" && Math.abs(s - p.s) > 7; g.s = s; g.ship.animate(dt, {}); }
  }
  spark(x, y, z, sp) { const s = this.ship, p = this.pilot; s.at(x, y, z, V); const h = this.track.heading(p.s), v = p.v * 0.55; this.sparks.add(V.x, V.y, V.z, Math.sin(h) * v + (Math.random() - 0.5) * sp, Math.random() * sp * 0.8, -Math.cos(h) * v + (Math.random() - 0.5) * sp, 0.16 + Math.random() * 0.3, 0.3 + Math.random() * 0.5, 5, 2.2, 0.6, 1, { fall: 26, drag: 0.8 }); }
  particles(dt) {
    const p = this.pilot, t = this.track, h = t.heading(p.s), low = this.level === 0 ? 0.4 : 1; if (this.dead <= 0 && p.v > 30) {
      if (Math.random() < dt * (14 + p.on * 60) * low) { const e = this.ship.eng[Math.floor(Math.random() * this.ship.eng.length)]; this.ship.at(e[0], e[1], e[2] + 1, V); const c = W.set(1, 1, 1), k = this.ship.glow.color; this.sparks.add(V.x, V.y, V.z, Math.sin(h) * p.v * 0.35 + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, -Math.cos(h) * p.v * 0.35, 0.18 + Math.random() * 0.2, 0.5, k.r * 0.7, k.g * 0.7, k.b * 0.7, 0.9, { drag: 1 }); }
      // spray off the river, dust off the banks
      if (p.floorDist < 8) { const water = Math.abs(p.x - t.river(p.s)) < 11, k = 1 - p.floorDist / 8; for (let i = 0; i < 2; i++) if (Math.random() < k * dt * 60 * low) { t.place(p.s - 3, p.x + (i ? 2.4 : -2.4), t.base(p.s) + 0.4, V); const c = water ? U.uFoam.value : U.uFloor.value; this.dust.add(V.x, V.y, V.z, Math.sin(h) * p.v * 0.4 + (i ? 1 : -1) * Math.cos(h) * 9, 6 + 9 * k, -Math.cos(h) * p.v * 0.4 + (i ? 1 : -1) * Math.sin(h) * 9, 0.9, 0.8, c.r, c.g, c.b, water ? 0.5 : 0.32, { grow: 5, fall: 14 }); } }
    }
    for (const f of this.world.falls) if (f.s > p.s - 20 && f.s < p.s + 420 && Math.random() < dt * 5 * low) { t.place(f.s + (Math.random() - 0.5) * 14, f.x, t.base(f.s) + 2, V); const c = U.uFoam.value; this.dust.add(V.x, V.y, V.z, (Math.random() - 0.5) * 8, 4 + Math.random() * 7, (Math.random() - 0.5) * 8, 7, 2.6, c.r * 0.9, c.g * 0.9, c.b * 0.9, 0.3, { grow: 5, drag: 0.6 }); }
    const w = BIOMES[t.biomeAt(p.s)].weather, S = this.streaks.u, amt = save.calm ? 0.12 : clamp((p.v - 60) / 90, 0, 1); S.uVel.value.set(-Math.sin(h) * p.v, 0, Math.cos(h) * p.v).multiplyScalar(-1).multiplyScalar(0.8 + p.on * 1.2); S.uAmt.value = amt; S.uSize.value = w === "snow" ? 0.075 : w === "dust" ? 0.035 : 0.026; S.uCol.value.set(w === "snow" ? "#ffffff" : w === "dust" ? "#ffdcae" : "#eafff6").multiplyScalar(0.9);
    const D = S.uDrift.value; D.y -= dt * (w === "snow" ? 5 : 0.8); D.x += dt * ((p.wind || 0) * 4 + 1.5) * Math.cos(h); D.z += dt * (p.wind || 0) * 4 * Math.sin(h); D.x %= 76; D.y %= 52; D.z %= 76;
    this.sparks.update(dt, this.H); this.dust.update(dt, this.H); this.ribbons.update(this.cam);
  }

  // ---- camera: worked out in track coordinates, so it can never leave the canyon ----
  camera(dt, real) {
    const p = this.pilot, t = this.track, c = this.camS, cam = this.cam, menu = this.state === "menu", mode = menu || this.state === "over" ? (this.hangar ? 4 : 3) : this.state === "count" ? 0 : save.cam; this.view = mode;
    c.x = damp(c.x, p.x, 9.5, dt); c.y = damp(c.y || p.y, p.y, 9, dt); if (Math.abs(c.y - p.y) > 30) c.y = p.y; if (Math.abs(c.x - p.x) > 20) c.x = p.x; c.on = damp(c.on || 0, p.on, 3.2, dt); c.v = damp(c.v ?? p.v, p.v, 3, dt); c.shake = damp(c.shake, 0, 3.6, real);
    const calm = save.calm ? 0 : 1, rush = clamp((c.v - 70) / 120, 0, 1), sh = calm * (c.shake * 0.5 + p.on * 0.055 + rush * 0.012 + (p.buffet || 0) * 0.2 + (1 - smooth(0, 5, p.wallDist ?? 9)) * 0.05), n = (k) => Math.sin(this.time * k) * 0.6 + Math.sin(this.time * k * 1.7 + 2) * 0.4;
    let fov = 62, ds, dx, dy, look = 34, lx, ly, roll = 0; const tall = high() > wide(); cam.near = 0.3; this.cockpit.g.visible = false; box.classList.toggle("pit", mode === 1); const bal = p.roll;
    if (mode === 0) { ds = -(10.8 - c.on * 1.1 + (this.state === "count" ? Math.max(0, this.count - 0.7) * 1.5 : 0)); dx = lerp(c.x, 0, 0.03) - p.yaw * 4.5; dy = c.y + 3.1 - p.pitch * 2.6; fov = 64 + rush * 13 + c.on * 13; lx = p.x + p.yaw * 26; ly = p.y + p.pitch * 21 + 0.6; roll = bal * 0.36; if (this.state === "count") dx += Math.sin(clamp(this.count - 0.6, 0, 3) * 0.7) * 6; }
    else if (mode === 1) { ds = 0; fov = 74 + rush * 10 + c.on * 13; roll = bal * 0.72; }
    else if (mode === 2) { const a = this.time * 0.23, w = Math.sin(a) * 4.8; ds = -(14 + 3 * Math.sin(a * 0.7) - c.on * 3); dx = damp(c.cx ?? p.x, p.x, 3, dt); c.cx = dx; dx += w; dy = c.y + 0.7 + 1.8 * Math.sin(a * 1.31); fov = 48 + rush * 10 + c.on * 16; lx = p.x + p.yaw * 14; ly = p.y + p.pitch * 14 + 1.2; look = 22; roll = bal * 0.22 + Math.sin(a) * 0.05; }
    else { const a = this.time * (mode === 4 ? 0.35 : 0.16) + 0.6, rr = mode === 4 ? 9.5 : 12.5 + 2 * Math.sin(a); ds = mode === 4 ? Math.cos(a) * rr * 0.9 : -rr; dx = p.x + (mode === 4 ? Math.sin(a) * rr : 5.5 * Math.sin(a * 1.3)); dy = p.y + (mode === 4 ? 2.4 : 2.6 + 1.6 * Math.sin(a * 0.9)); look = mode === 4 ? 0 : 26; lx = p.x; ly = p.y + (mode === 4 ? 0 : 1.5); fov = 56; }
    if (mode === 1) { this.ship.at(0, 0.72, -this.ship.spec.len * 0.12, cam.position); const h = t.heading(p.s) + p.yaw * 0.9, e = p.pitch; LOOK.set(Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)).add(cam.position); cam.near = 0.06; this.cockpit.g.visible = this.dead <= 0; this.cockpit.g.position.set(-p.rate * 0.02, (p.pitch - c.yaw) * 0.02 + 0.02, 0); const boosty = p.boost / 100; this.cockpit.screen(this.time, { speed: Math.round(p.v * 3.6), boost: boosty, hull: p.hull / 100, roll: bal }); }
    else {
      const s = p.s + ds, b = t.base(s); let h = dy - b; const isl = t.islandAt(s); let lo = -t.wall(s, -1, Math.max(0, h)) + 1.6, hi = t.wall(s, 1, Math.max(0, h)) - 1.6; if (isl && h < isl.top + 3) { const cx = t.islandX(isl, s), k = t.islandHalf(isl, s, Math.max(0, h), p.x > cx ? 1 : -1) + 1.4; if (p.x > cx) lo = cx + k; else hi = cx - k; }
      dx = clamp(dx, lo, Math.max(lo, hi)); h = Math.max(h, Math.max(0, t.floor(s, dx)) + 1.4); const br = t.bridgeAt(s); if (br && h < br.h + br.thick) h = Math.min(h, t.under(br, s, dx) - 1.2); t.place(s, dx, b + h, cam.position);
      const k = t.heading(p.s + look * 0.5); if (look) { t.place(p.s + look, lerp(lx, p.x, 0.15), ly + (t.base(p.s + look) - t.base(p.s)) * 0.35, LOOK); t.place(p.s, p.x, p.y, W); LOOK.lerp(W, mode === 2 ? 0.55 : 0.25); } else t.place(p.s, lx, ly, LOOK);
    }
    if (tall) fov = Math.min(100, fov * 1.22); cam.position.x += n(37) * sh * 0.5; cam.position.y += n(43) * sh * 0.5; cam.up.set(0, 1, 0); cam.lookAt(LOOK); c.roll = damp(c.roll, roll, 9, dt); cam.rotateZ(c.roll + n(29) * sh * 0.03); c.fov = damp(c.fov, fov * (this.fx.slow > 0 ? 0.88 : 1), 5, real); cam.fov = c.fov; if (mode === 4) { const w = Math.max(16, wide()), h = Math.max(16, high()), s = w > 640; cam.setViewOffset(w, h, s ? Math.min(200, w / 4) : 0, s ? 0 : h * 0.27, w, h); } else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // where the picture streams from: the way the glider is heading
    V.copy(cam.position); const hh = t.heading(p.s) + p.yaw; W.set(V.x + Math.sin(hh) * 60, V.y + Math.sin(p.pitch) * 60, V.z - Math.cos(hh) * 60).project(cam); (this.focus ??= new THREE.Vector2(0.5, 0.5)).set(clamp(W.x * 0.5 + 0.5, 0.2, 0.8), clamp(W.y * 0.5 + 0.5, 0.25, 0.75));
  }
  draw() { const F = this.post.final.uniforms, f = this.fx, g = this.world.grade; F.uFocus.value.copy(this.focus); F.uBlur.value = this.hangar && this.state === "menu" ? 0 : f.blur * (this.state === "menu" ? 0.5 : 1); F.uAb.value = save.calm ? 0 : Math.min(1.2, this.pilot.on * 0.5 + this.camS.shake * 0.5); F.uFlash.value = f.flash; F.uHurt.value = f.hurt; F.uTime.value = this.time % 10; F.uDes.value = f.des; F.uLetter.value = f.letter; F.uGrade.value.set(...g); F.uRayCol.value.copy(U.uSunCol.value).multiplyScalar(0.62 * (1 - U.uCave.value * 0.3)); this.r.info.reset(); this.post.render(this.scene, this.cam, SUN_DIR); }

  // ---- display ----
  say(t) { const e = $("say"); e.textContent = t; e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); }
  warn(t) { const e = $("warn"); e.textContent = t; e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); sound.play("warn"); }
  pop(t, c) { const b = $("pop"), e = document.createElement("p"); e.className = c; e.textContent = t; b.append(e); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => e.remove(), 1300); }
  hud(force) {
    const p = this.pilot, set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; }; this.shown = force ? 0 : damp(this.shown, this.score, 9, 0.016); set("speed", String(Math.round(p.v * 3.6))); set("clock", fmt(this.clock)); set("score", Math.round(this.shown).toLocaleString());
    const m = Math.min(5, 1 + Math.floor(this.chain / 3)); set("chain", this.chain ? `${this.chain} in a row, ×${m}` : ""); if (!this.endless) { set("place", String(this.place)); $("me").style.bottom = clamp(p.s / RACE_LENGTH, 0, 1) * 100 + "%"; this.rivals.forEach((r, i) => ($("marks").children[i].style.bottom = clamp(r.s / RACE_LENGTH, 0, 1) * 100 + "%")); } else set("score2", (p.s / 1000).toFixed(2) + " km");
    $("boost").style.transform = `scaleX(${p.boost / 100})`; $("boostbox").classList.toggle("on", p.on > 0.3); $("boostbox").classList.toggle("ready", p.boost > 95); $("hull").style.transform = `scaleX(${p.hull / 100})`; $("hullbox").classList.toggle("low", p.hull < 36); $("score2").hidden = !this.endless; if (this.clock > 9) $("hint").hidden = true;
  }

  // ---- input: keys, a drag anywhere, or a gamepad ----
  readInput() {
    const k = this.keys, i = this.inp, on = (...a) => a.some((c) => k[c]); let x = (on("ArrowRight", "KeyD") ? 1 : 0) - (on("ArrowLeft", "KeyA") ? 1 : 0), y = (on("ArrowUp", "KeyW") ? 1 : 0) - (on("ArrowDown", "KeyS") ? 1 : 0), b = on("Space") || this.tBoost, br = on("ShiftLeft", "ShiftRight") || this.tBrake;
    if (this.stick.on) { x = this.stick.x; y = this.stick.y; }
    const pads = navigator.getGamepads?.() || []; for (const g of pads) if (g?.connected) { const d = (v) => (Math.abs(v) < 0.14 ? 0 : v), B = g.buttons; if (d(g.axes[0]) || d(g.axes[1])) { x = d(g.axes[0]); y = -d(g.axes[1]); } b ||= B[0]?.pressed || B[7]?.value > 0.3; br ||= B[1]?.pressed || B[6]?.value > 0.3; if (B[3]?.pressed && !this.padY) this.nextCam(); this.padY = B[3]?.pressed; break; }
    i.x = Math.sign(x) * Math.pow(Math.abs(clamp(x, -1, 1)), 1.25); i.y = clamp(y, -1, 1) * (save.invert ? -1 : 1); i.boost = !!b; i.brake = !!br;
  }
  nextCam() { save.cam = (save.cam + 1) % 3; keep(); this.warnQuiet(["Chase camera", "Cockpit camera", "Cinematic camera"][save.cam]); }
  warnQuiet(t) { const e = $("warn"); e.textContent = t; e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); }
  bind() {
    this.off = new AbortController(); const { signal } = this.off;
    const game = (e) => this.state === "race" || this.state === "count";
    addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; sound.ac && sound.ac.state === "suspended" && this.state !== "pause" && sound.hush(false); if (game()) { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); this.keys[e.code] = true; if (e.repeat) return; if (e.code === "KeyC") this.nextCam(); if (e.code === "KeyP" || e.code === "Escape") this.pause(true); if (e.code === "KeyM") this.toggle("sound"); } else if (this.state === "pause" && !e.repeat && (e.code === "KeyP" || e.code === "Escape")) this.pause(false); else if (this.hangar && e.code === "Escape") this.showHangar(false); }, { signal });
    addEventListener("keyup", (e) => (this.keys[e.code] = false), { signal }); const lost = () => { this.keys = {}; this.stick.on = false; this.tBoost = this.tBrake = false; this.pause(true); }; addEventListener("blur", lost, { signal }); document.addEventListener("visibilitychange", () => document.hidden && lost(), { signal });
    const v = $("view"), R = 78; v.addEventListener("pointerdown", (e) => { if (!game()) return; this.stick = { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; try { v.setPointerCapture(e.pointerId); } catch {} const k = $("stick"); k.hidden = false; const at = v.getBoundingClientRect(); k.style.left = e.clientX - at.left + "px"; k.style.top = e.clientY - at.top + "px"; k.firstElementChild.style.transform = ""; });
    v.addEventListener("pointermove", (e) => { const s = this.stick; if (!s.on || e.pointerId !== s.id) return; const dx = e.clientX - s.ox, dy = e.clientY - s.oy, m = Math.max(1, Math.hypot(dx, dy) / R); s.x = dx / m / R; s.y = -dy / m / R; $("stick").firstElementChild.style.transform = `translate(${s.x * 40}px,${-s.y * 40}px)`; });
    const up = (e) => { if (this.stick.on && e.pointerId === this.stick.id) { this.stick.on = false; $("stick").hidden = true; } }; v.addEventListener("pointerup", up); v.addEventListener("pointercancel", up); v.addEventListener("contextmenu", (e) => e.preventDefault());
    const hold = (id, key) => { const b = $(id); b.addEventListener("pointerdown", (e) => { e.preventDefault(); this[key] = true; try { b.setPointerCapture(e.pointerId); } catch {} }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => (this[key] = false)); b.addEventListener("contextmenu", (e) => e.preventDefault()); }; hold("t-boost", "tBoost"); hold("t-brake", "tBrake");
    const click = (id, f) => $(id).addEventListener("click", () => { sound.start(); sound.play("tap"); f(); }); click("race", () => this.begin(false)); click("endless", () => this.begin(true)); click("again", () => this.begin(this.endless)); click("home", () => this.menu()); click("quit", () => { sound.hush(false); this.menu(); }); click("restart", () => { sound.hush(false); this.begin(this.endless); }); click("resume", () => this.pause(false)); click("b-pause", () => this.pause(true)); click("b-cam", () => this.nextCam()); click("hangar", () => this.showHangar(true)); click("h-back", () => this.showHangar(false)); click("settings", () => $("sheet").showModal()); click("p-settings", () => $("sheet").showModal()); click("s-close", () => $("sheet").close()); click("h-buy", () => this.buy()); click("exit", () => host.exit()); click("full", () => host.setFull(!this.full)); click("share", () => host.say(this.brag)); $("exit").hidden = !host.exit; $("share").hidden = !host.say; this.setFull(false);
    for (const n of ["sound", "music", "calm", "invert"]) { $("s-" + n).checked = save[n]; $("s-" + n).addEventListener("change", (e) => { save[n] = e.target.checked; keep(); this.apply(n); }); }
    $("s-cam").value = String(save.cam); $("s-cam").addEventListener("change", (e) => { save.cam = +e.target.value; keep(); }); $("s-quality").value = String(save.quality); $("s-quality").addEventListener("change", (e) => { save.quality = +e.target.value; keep(); this.auto = save.quality < 0; this.fps30 = false; if (!this.auto) this.setLevel(save.quality); });
  }
  /** The page went full screen, or left it. */
  setFull(on) { this.full = on; $("full").hidden = !host.setFull; $("full").textContent = on ? "Exit full screen" : "Full screen"; }
  /** Stops everything and gives the graphics memory back. */
  destroy() { if (this.gone) return; this.gone = true; this.off.abort(); this.sizer.disconnect(); sound.ac?.close().catch(() => {}); sound.ac = null; this.r.dispose(); this.r.forceContextLoss(); }
  apply(n) { if (n === "sound") sound.setOn(save.sound); if (n === "music") sound.setMusic(save.music); }
  toggle(n) { save[n] = !save[n]; $("s-" + n).checked = save[n]; keep(); this.apply(n); this.warnQuiet(save[n] ? "Sound on" : "Sound off"); }

  // ---- menu and hangar ----
  ui() {
    $("canyons").replaceChildren(...BIOMES.map((b, i) => { const e = document.createElement("button"), n = document.createElement("b"), d = document.createElement("span"), r = document.createElement("em"), best = save.best["r" + b.id]; e.type = "button"; e.setAttribute("aria-pressed", i === save.biome); e.style.setProperty("--a", b.skyTop); e.style.setProperty("--b", b.horizon); e.style.setProperty("--c", b.rockA); n.textContent = b.name; d.textContent = b.blurb; r.textContent = best ? "Best " + fmt(best.time) : "Not flown yet"; e.append(document.createElement("i"), n, d, r); e.onclick = () => { if (save.biome === i) return; sound.start(); sound.play("tap"); save.biome = i; keep(); this.fx.flash = 0.6; this.menu(); }; return e; }));
    $("credits").textContent = save.credits.toLocaleString() + " credits"; const e = save.best["e" + BIOMES[save.biome].id]; $("endless").lastElementChild.textContent = e ? `Best ${(e.dist / 1000).toFixed(2)} km` : "Until you crash";
  }
  showHangar(v) { this.hangar = v; box.dataset.state = v ? "hangar" : "menu"; if (v) { this.pick = { ship: SHIPS.findIndex((s) => s.id === save.ship), paint: save.paint, trail: save.trail }; this.parts(); } else { this.makeShip(); this.ui(); } }
  parts() {
    const P = this.pick, own = { ship: (i) => save.ships.includes(SHIPS[i].id), paint: (i) => save.paints.includes(i), trail: (i) => save.trails.includes(i) }, sets = { ship: SHIPS, paint: PAINTS, trail: TRAILS };
    for (const k in sets) $("h-" + k).replaceChildren(...sets[k].map((o, i) => { const e = document.createElement("button"), n = document.createElement("b"), s = document.createElement("span"); e.type = "button"; e.setAttribute("aria-pressed", P[k] === i); n.textContent = o.name; s.textContent = own[k](i) ? (k === "ship" ? o.note : "Owned") : o.price.toLocaleString(); if (k !== "ship") { const c = document.createElement("i"); c.style.background = o.body ? `linear-gradient(135deg, ${o.body} 58%, ${o.trim} 58%)` : o.colour; e.append(c); } e.append(n, s); e.onclick = () => { P[k] = i; sound.play("tap"); this.parts(); }; return e; }));
    const s = SHIPS[P.ship], cost = (own.ship(P.ship) ? 0 : s.price) + (own.paint(P.paint) ? 0 : PAINTS[P.paint].price) + (own.trail(P.trail) ? 0 : TRAILS[P.trail].price); this.cost = cost; for (const [id, v] of [["st-speed", (s.speed - 0.93) / 0.115], ["st-turn", (s.handling - 0.7) / 0.52], ["st-boost", (s.boost - 0.6) / 0.67]]) $(id).style.transform = `scaleX(${clamp(v, 0.1, 1)})`;
    const b = $("h-buy"); b.disabled = cost > save.credits; b.textContent = cost ? (cost > save.credits ? `${(cost - save.credits).toLocaleString()} more credits needed` : `Unlock and fly for ${cost.toLocaleString()}`) : "Fly this glider"; $("h-credits").textContent = save.credits.toLocaleString() + " credits"; this.makeShip(s, PAINTS[P.paint], TRAILS[P.trail]);
  }
  buy() { const P = this.pick; if (this.cost > save.credits) return; save.credits -= this.cost; const s = SHIPS[P.ship].id; if (!save.ships.includes(s)) save.ships.push(s); if (!save.paints.includes(P.paint)) save.paints.push(P.paint); if (!save.trails.includes(P.trail)) save.trails.push(P.trail); if (this.cost) sound.play("win"); save.ship = s; save.paint = P.paint; save.trail = P.trail; keep(); this.showHangar(false); }
}
const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler(), SS = new THREE.Vector3(), WHITE = new THREE.Color("#fff");
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;

/**
 * Puts the game in `el`, which decides its size, and returns { destroy, setFull }. What `page` may offer, all optional:
 * fonts ({ weight: bytes or "url(...)" }), saved and save(data), best(score), exit(), say(text), setFull(on), failed(error).
 */
export function mount(el, page = {}) {
  host = page; load(); root = el.shadowRoot || el.attachShadow({ mode: "open" });
  const style = document.createElement("style"); style.textContent = CSS; box = document.createElement("div"); box.id = "cg"; box.dataset.state = "load"; box.innerHTML = HTML; root.replaceChildren(style, box);
  for (const [weight, src] of Object.entries(host.fonts || {})) { const f = new FontFace("Saira Condensed", src, { weight }); document.fonts.add(f); f.load().catch(() => {}); }
  sound = new Sound(); sound.on = save.sound; sound.music = save.music;
  let game = null, gone = false, full = false;
  // Let the first words paint, then build the canyon.
  setTimeout(() => {
    if (gone) return;
    try { game = new Game(); game.setFull(full); if (params.has("debug")) window.game = game; $("load").remove(); requestAnimationFrame((t) => game.frame(t)); }
    catch (e) { console.error(e); if (host.failed) host.failed(e); else $("load").querySelector("p").textContent = "Canyon Glide needs WebGL 2, and this browser did not start it. Try a current Chrome, Edge, Firefox or Safari with hardware acceleration on."; }
  }, 30);
  return { destroy() { gone = true; game?.destroy(); root.replaceChildren(); }, setFull(on) { full = on; game?.setFull(on); } };
}
