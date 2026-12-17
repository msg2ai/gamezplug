// Lanyard Rush | GamezPlug
// A 3D roller coaster through a conference park at golden hour: lean through the lane gates, scream on the drops, let go
// before the turns and boost the straights. Whose ride it is arrives as data (ctx.brand): the host's name, colours, logo
// and sponsors, on the entrance sign, the billboards and the results panel. Without a brand, the ride is the game's own.
function game(ctx) {
  var kit = ctx.kit, d3 = kit.d3, mix = d3.mix;
  var M = Math, sin = M.sin, cos = M.cos, abs = M.abs, min = M.min, max = M.max, floor = M.floor, sqrt = M.sqrt, PI = M.PI;
  var W = 480, H = 360, DEG = PI / 180, STEP = 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(f) { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); }
  function noise(i) { var f = sin(i * 127.1 + 311.7) * 43758.545; return f - floor(f); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(v) { var l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function rotY(v, a) { var c = cos(a), s = sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
  function rotAxis(v, k, a) {
    var c = cos(a), s = sin(a), d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2];
    return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c)];
  }
  function off(p, v, d) { return [p[0] + v[0] * d, p[1] + v[1] * d, p[2] + v[2] * d]; }
  function add(a, b, d) { return [a[0] + b[0] * d, a[1] + b[1] * d, a[2] + b[2] * d]; }
  function fmt(n) { n = String(M.round(n)); return n.length > 3 ? n.slice(0, -3) + "," + n.slice(-3) : n; }
  function fade(c, t) { t = clamp(t, 0, 1); var h = floor(t * 255).toString(16); return c + (h.length < 2 ? "0" : "") + h; }

  // ---- The brand: ctx.brand is plain data the host hands over (framework/README.md). Checked before use.
  var HEX = /^#[0-9a-f]{6}$/i, PIC = /^[a-z0-9-]{1,32}$/, KEYS = ["a1", "a2", "ink", "bg", "fg"];
  function word(v, n) { return typeof v === "string" ? v.trim().slice(0, n) : ""; }
  function brandOf(b) {
    var o = { name: "", tagline: "", colours: {}, logo: null, sponsors: [] }, i, c, sp;
    if (!b || typeof b !== "object") return o;
    o.name = word(b.name, 60);
    o.tagline = word(b.tagline, 60);
    c = b.colours;
    if (c && typeof c === "object") for (i = 0; i < 5; i++) if (HEX.test(String(c[KEYS[i]] || ""))) o.colours[KEYS[i]] = String(c[KEYS[i]]);
    o.logo = typeof b.logo === "string" && PIC.test(b.logo) ? b.logo : null;
    if (b.sponsors && typeof b.sponsors.length === "number") for (i = 0; i < min(12, b.sponsors.length); i++) {
      sp = b.sponsors[i];
      if (sp && typeof sp === "object" && word(sp.name, 40)) o.sponsors.push({ name: word(sp.name, 40), logo: typeof sp.logo === "string" && PIC.test(sp.logo) ? sp.logo : null, ratio: isFinite(Number(sp.ratio)) && Number(sp.ratio) > 0 ? clamp(Number(sp.ratio), 0.25, 5) : 1 });
    }
    return o;
  }
  var OWN = { name: "Lanyard Rush", tagline: "The conference coaster", colours: { a1: "#ff7a1f", a2: "#1fc8ff", ink: "#1b1300", bg: "#141a2e", fg: "#fff6e4" }, sponsors: [{ name: "Example Systems" }, { name: "Villa Azul" }, { name: "Harbor Lane Arcade" }, { name: "Juniper Coffee" }, { name: "Tidewater Bank" }] };
  var B = brandOf(ctx.brand), NAME = B.name || OWN.name, TAG = B.tagline || (B.name ? "" : OWN.tagline), LOGO = B.logo;
  var SP = B.sponsors.length ? B.sponsors : OWN.sponsors, C = {}, k;
  for (k = 0; k < 5; k++) C[KEYS[k]] = B.colours[KEYS[k]] || OWN.colours[KEYS[k]];

  // ---- The track: elements [length m, kind, pitch, pitch to, turn deg, bank deg], then a frame carried along.
  // Kinds: 0 a slope (the pitch turns from the first angle to the second), 1 a hill (the pitch swings by the angle, up
  // then down), 2 a loop (a teardrop: 360 degrees of pitch). Pitch and turn are changes from what the track was doing.
  var OPS = [
    [24, 0, 0, 0, 0, 0], [36, 0, 0, 0, 0, 0], [24, 0, 0, 25, 0, 0], [46, 0, 0, 0, 0, 0],
    [22, 0, 0, -80, 0, 0], [18, 0, 0, 0, 0, 0], [34, 0, 0, 65, 0, 0], [22, 0, 0, -10, 0, 0],
    [68, 1, 13, 0, 0, 0], [66, 0, 0, 0, 90, 55], [20, 0, 0, 0, 0, 0], [64, 2, 0, 0, 0, 0], [24, 0, 0, 0, 0, 0],
    [16, 0, 0, 18, 0, 0], [20, 0, 0, 0, 0, 0], [16, 0, 0, -44, 0, 0], [12, 0, 0, 0, 0, 0], [26, 0, 0, 26, 0, 0],
    [56, 1, 11, 0, 0, 0], [56, 1, 11, 0, 0, 0], [36, 0, 0, 0, 0, 0], [18, 0, 0, 24, 0, 0], [34, 0, 0, 0, 0, 0],
    [18, 0, 0, -44, 0, 0], [20, 0, 0, 0, 0, 0], [24, 0, 0, 20, 0, 0], [150, 0, 0, 0, -270, 48], [40, 0, 0, 0, 0, 0],
    [56, 1, 9, 0, 0, 0], [56, 1, 9, 0, 0, 0], [72, 0, 0, 0, 180, 45], [36, 0, 0, 0, 0, 0]
  ];
  // Where the ride does what: the chain lift 60-130, the loop 380-444, the boost strip 670-706, the lift 706-758, brakes from 1194.
  var LIFT = [60, 130], LOOP = [380, 444], STRIP = [670, 706], LIFT2 = [706, 758], BRAKE = 1194, START = 40, TUNNEL = [970, 1010];
  var GATES = [
    [250, 100, 200, 100], [286, 250, 100, 0], [325, 0, 100, 250], [372, 300, 0, 100], [452, 150, 300, 0], [496, 0, 0, 400],
    [580, 350, 100, 100], [640, 100, 400, 0], [716, 0, 250, 250], [890, 500, 0, 100], [990, 200, 200, 200], [1080, 300, 500, 300]
  ];
  var BOARDS = [[44, 1, 9], [44, -1, 9], [56, 1, 10], [56, -1, 10], [96, 1, 10], [122, -1, 11], [180, -1, 10], [240, 1, 10], [318, -1, 12], [350, 1, 10],
    [404, -1, 11], [440, 1, 11], [480, -1, 10], [540, 1, 10], [600, -1, 10], [660, 1, 10], [690, -1, 10], [740, 1, 12], [790, -1, 10], [880, 1, 12], [940, 1, 12], [1000, -1, 10], [1060, 1, 10], [1150, -1, 12]];
  var S = [], END = 0, LAKE = [0, 0, 0];
  (function build() {
    var p = [0, 10, 0], t = [0, 0, 1], nb = [0, 1, 0], s = 0, oi, i, n, ds, f, f2, pr, tr, bk, l, rt, nn, op, kind, p0, p1, turn, bank, hx = 0, hz = 0, c = 0;
    for (oi = 0; oi < OPS.length; oi++) {
      op = OPS[oi]; kind = op[1]; p0 = op[2] * DEG; p1 = op[3] * DEG; turn = op[4] * DEG; bank = op[5] * DEG;
      n = M.round(op[0] / STEP); ds = op[0] / n;
      for (i = 0; i < n; i++) {
        f = i / n; f2 = (i + 0.5) / n;
        pr = kind === 1 ? p0 * 2 * PI * cos(2 * PI * f2) / op[0] : kind === 2 ? 2 * PI * (0.25 + 0.75 * sin(PI * f2) * sin(PI * f2)) / 0.625 / op[0] : (p1 - p0) * (smooth(f + 1 / n) - smooth(f)) / ds;
        tr = turn * 6 * f2 * (1 - f2) / op[0];
        bk = bank * sin(PI * f2);
        l = cross(t, nb);
        t = rotAxis(t, l, pr * ds); nb = rotAxis(nb, l, pr * ds);
        t = rotY(t, tr * ds); nb = rotY(nb, tr * ds);
        rt = cross(nb, t);
        nn = norm([nb[0] * cos(bk) + rt[0] * sin(bk), nb[1] * cos(bk) + rt[1] * sin(bk), nb[2] * cos(bk) + rt[2] * sin(bk)]);
        p = [p[0] + t[0] * ds, p[1] + t[1] * ds, p[2] + t[2] * ds];
        s += ds;
        // zone: 1 a drop or the loop (scream), 2 a sharp banked turn (hold on)
        S.push({ p: p, t: t, n: nn, r: cross(nn, t), s: s, z: kind === 2 || t[1] < -0.24 ? 1 : abs(tr) > 0.02 && bk > 0.45 ? 2 : 0 });
        if (s > 820 && s < 970) { hx += p[0]; hz += p[2]; c++; }
      }
    }
    END = s;
    LAKE = [hx / c, 0, hz / c];
  })();
  function frame(s) {
    s = max(0, min(s, END - 2));
    var i = floor(s / STEP), f = s / STEP - i, a = S[i], b = S[i + 1];
    var t = norm([a.t[0] + (b.t[0] - a.t[0]) * f, a.t[1] + (b.t[1] - a.t[1]) * f, a.t[2] + (b.t[2] - a.t[2]) * f]);
    var n = norm([a.n[0] + (b.n[0] - a.n[0]) * f, a.n[1] + (b.n[1] - a.n[1]) * f, a.n[2] + (b.n[2] - a.n[2]) * f]);
    return { p: [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f, a.p[2] + (b.p[2] - a.p[2]) * f], t: t, n: n, r: cross(n, t) };
  }
  function zone(s) { return S[clamp(floor(s / STEP), 0, S.length - 1)].z; }

  // ---- The park: everything stands where the track is. beside(s, side, dist) is a point left or right of the track.
  function beside(s, side, dist, up) { var q = frame(s), o = side * dist; return [q.p[0] + q.r[0] * o, q.p[1] + (up || 0), q.p[2] + q.r[2] * o]; }
  function yawAt(s) { var t = frame(s).t; return M.atan2(t[0], t[2]); }
  var HALLS = [
    [42, -1, 15, 14, 9, 30, 1], [86, 1, 26, 20, 12, 40, 0], [86, -1, 28, 18, 10, 36, 0], [126, -1, 30, 24, 15, 28, 0], [262, -1, 32, 30, 8, 24, 0],
    [412, -1, 32, 0, 0, 0, 2], [560, 1, 30, 22, 9, 26, 0], [742, -1, 34, 14, 40, 14, 3], [884, 1, 40, 20, 10, 30, 0], [1040, -1, 30, 16, 9, 28, 0], [1102, 1, 32, 14, 8, 24, 0]
  ].map(function (h) { return { at: beside(h[0], h[1], h[2], 0), w: h[3], h: h[4], dep: h[5], kind: h[6], yaw: yawAt(h[0]) }; });
  var TENTS = [[70, 1, 18], [70, 1, 30], [82, -1, 22], [36, 1, 22]].map(function (t) { return beside(t[0], t[1], t[2], 0); });
  var MOUNTS = [], TOWERS = [], CLOUDS = [], i, j, a, r;
  for (i = 0; i < 11; i++) { a = i / 11 * 2 * PI + 0.3; r = 310 + noise(i + 5) * 90; MOUNTS.push({ at: [245 + cos(a) * r, 0, 170 + sin(a) * r], h: 60 + noise(i + 17) * 60, r: 70 + noise(i + 29) * 50 }); }
  for (i = 0; i < 16; i++) TOWERS.push({ at: [-250 - noise(i + 3) * 70, 0, 30 + i * 19 + noise(i + 9) * 8], w: 12 + noise(i + 40) * 10, h: 30 + noise(i + 50) * 60 });
  for (i = 0; i < 7; i++) CLOUDS.push({ at: [-150 + noise(i + 60) * 700, 120 + noise(i + 70) * 70, -120 + noise(i + 80) * 560], w: 70 + noise(i + 90) * 90, d: 30 + noise(i + 95) * 30 });
  // Trees: a loose grid over the park, kept off the track, the lake, the plaza and the halls, grouped in 40 m cells.
  var CELLS = {}, MINX = -70, MINZ = -70, GREEN = ["#4f8f3a", "#58993f", "#4a8538", "#61a244"];
  for (i = 0; i < 42; i++) for (j = 0; j < 33; j++) {
    var x = MINX + i * 14 + noise(i * 33 + j) * 10, z = MINZ + j * 14 + noise(i * 33 + j + 900) * 10, ok = noise(i * 33 + j + 300) > 0.42, m, d;
    if (!ok) continue;
    for (m = 0; m < S.length && ok; m += 2) { d = S[m].p; if (abs(d[0] - x) < 9 && abs(d[2] - z) < 9) ok = false; }
    if (ok && ((x - 8) * (x - 8) + (z - 14) * (z - 14) < 34 * 34 || (x - LAKE[0]) * (x - LAKE[0]) + (z - LAKE[2]) * (z - LAKE[2]) < 30 * 30)) ok = false;
    for (m = 0; ok && m < HALLS.length; m++) if (abs(HALLS[m].at[0] - x) < HALLS[m].w / 2 + 10 && abs(HALLS[m].at[2] - z) < HALLS[m].dep / 2 + 10 && HALLS[m].kind !== 2) ok = false;
    if (!ok) continue;
    var key = floor((x - MINX) / 40) * 1000 + floor((z - MINZ) / 40), h = 5 + noise(i * 33 + j + 500) * 4, g = floor(noise(i * 33 + j + 700) * 3), c = CELLS[key] || (CELLS[key] = { at: [0, 0, 0], pts: [], faces: [], cols: [], n: 0 });
    c.pts.push([x, 0.6, z], [x + h * 0.18, h * 0.45, z], [x, h, z], [x - h * 0.18, h * 0.45, z], [x, 0.6, z], [x, h * 0.45, z + h * 0.18], [x, h, z], [x, h * 0.45, z - h * 0.18]);
    c.faces.push([c.n * 8, c.n * 8 + 1, c.n * 8 + 2, c.n * 8 + 3], [c.n * 8 + 4, c.n * 8 + 5, c.n * 8 + 6, c.n * 8 + 7]);
    c.cols.push(["#2f6b35", "#3a7d3b", "#53904a"][g], ["#2a6231", "#347336", "#4b8643"][g]);
    c.at = [c.at[0] + x, c.at[1], c.at[2] + z];
    c.n++;
  }
  CELLS = Object.keys(CELLS).map(function (key) { var c = CELLS[key]; c.at = [c.at[0] / c.n, 0, c.at[2] / c.n]; return c; });

  // ---- The game
  var PAR = 10000;
  function start(rand) {
    return { score: 0, over: false, won: false, progress: 0, time: 0, t: 0, s: START, v: 0, x: 0, vx: 0, combo: 0, bestCombo: 0, scream: 0, screamSteps: 0, bestScream: 0, hands: 0, holdOn: 0, boost: 50, boosting: 0, vmax: 0, lost: 0,
      gates: GATES.map(function (g) { return { s: g[0], w: rand() < 0.5 ? [g[3], g[2], g[1]] : [g[1], g[2], g[3]], hit: -1 }; }), gi: 0, hits: 0, perfect: 0, pops: [], parts: [], shake: 0, phase: 0, phaseEnd: 0, bonus: 0, status: "Lean to pick a lane through the gates" };
  }
  function pop(s, at, text, colour, size) { s.pops.push({ p: at, text: text, c: colour, age: 0, size: size || 13 }); if (s.pops.length > 6) s.pops.shift(); }
  function burst(s, at, n, colours, rand, speed, up) {
    for (var q = 0; q < n; q++) {
      var a = rand() * 2 * PI, b = (rand() - 0.5) * PI, v = speed * (0.5 + rand());
      s.parts.push({ p: [at[0], at[1], at[2]], v: [cos(a) * cos(b) * v, sin(b) * v + (up || 0), sin(a) * cos(b) * v], age: 0, life: 40 + rand() * 30, c: colours[q % colours.length], r: 1.5 + rand() * 1.5 });
    }
    if (s.parts.length > 90) s.parts.splice(0, s.parts.length - 90);
  }
  function sfx(s, name, pitch) { if (kit.sfx) kit.sfx(s, name, { pitch: pitch || 1 }); }
  function step(s, input, rand) {
    if (s.over) return s;
    if (kit.fx) kit.fx.step(s);
    s.t++;
    s.time = floor(s.t / 60);
    s.holdOn = max(0, s.holdOn - 1);
    s.shake = max(0, s.shake - 1);
    s.boosting = max(0, s.boosting - 1);
    var q, k;
    for (q = 0; q < s.pops.length; q++) s.pops[q].age++;
    for (q = s.pops.length - 1; q >= 0; q--) if (s.pops[q].age > 110) s.pops.splice(q, 1);
    for (q = s.parts.length - 1; q >= 0; q--) { k = s.parts[q]; k.age++; k.v[1] -= 0.16; k.p[0] += k.v[0] * 0.4; k.p[1] += k.v[1] * 0.4; k.p[2] += k.v[2] * 0.4; if (k.age > k.life) s.parts.splice(q, 1); }
    if (s.phase === 1) {
      s.v = max(2, s.v - 0.3);
      s.s = min(END - 18, s.s + s.v / 60);
      if (s.t > s.phaseEnd || input.hit.a) { s.over = true; s.status = "Ride complete" + (s.won ? " - gold pass!" : ""); }
      return s;
    }
    // Speed: gravity along the slope, drag, the chain lifts, the boost strip and the player's boost.
    var f = frame(s.s), a = -9.8 * f.t[1] - 0.008 * s.v - 0.0006 * s.v * s.v;
    if (s.s < LIFT[0]) s.v = max(s.v, min(16, 3 + (s.s - START) * 0.7));
    if (s.s >= LIFT[0] && s.s < LIFT[1]) s.v = max(s.v, 16);
    if (s.s >= LOOP[0] - 4 && s.s < LOOP[1]) s.v = max(s.v, 20);
    if (s.s >= STRIP[0] && s.s < STRIP[1] && s.v < 22) a += 14;
    if (s.s >= LIFT2[0] && s.s < LIFT2[1]) s.v = max(s.v, 18);
    if (s.s >= BRAKE) s.v = min(s.v, max(5, s.v - 0.25));
    else if (s.s > 1122) s.v = max(s.v, 14);
    s.boosting = input.up && s.boost > 0 ? 12 : 0;
    if (s.boosting && s.v < 38) { a += 9; s.boost = max(0, s.boost - 0.45); }
    s.v = max(0, s.v + a / 60);
    s.vmax = max(s.vmax, s.v);
    if (s.v > 28) { s.bonus += (s.v - 28) * 0.25; if (s.bonus >= 1) { s.score += floor(s.bonus); s.bonus -= floor(s.bonus); } }
    var was = s.s;
    s.s = min(END - 18, s.s + s.v / 60);
    s.progress = min(1, s.s / BRAKE);
    // Lean: slower while the hands are up.
    s.hands += ((input.a ? 1 : 0) - s.hands) * 0.2;
    var want = (input.right ? 1 : 0) - (input.left ? 1 : 0), rate = input.a ? 0.95 : 1.9;
    s.vx += (want * rate - s.vx) * 0.28;
    s.x = clamp(s.x + s.vx / 60, -1, 1);
    if (s.x === -1 || s.x === 1) s.vx = 0;
    // Scream: hands up through a drop build it; a sharp banked turn takes it.
    var z = zone(s.s + 3) || zone(s.s);
    if (input.a && z === 2) {
      if (s.holdOn === 0) { sfx(s, "hit", 0.8); s.shake = 14; if (kit.fx) kit.fx.flash(s, "#ff4a3a", 0.4); pop(s, f.p, "Hold on!", "#ff6b5a", 15); s.lost++; }
      s.scream = 0; s.screamSteps = 0; s.holdOn = 50;
    } else if (input.a && z === 1) {
      s.scream = min(100, s.scream + 0.8); s.screamSteps++; s.bestScream = max(s.bestScream, s.screamSteps); s.boost = min(100, s.boost + 0.07);
    } else { s.scream = max(0, s.scream - 0.14); s.screamSteps = 0; }
    // Gates: the front car crosses the line in one lane.
    var g = s.gates[s.gi];
    if (g && was < g.s && s.s >= g.s) {
      var lane = s.x < -0.34 ? 0 : s.x > 0.34 ? 2 : 1, value = g.w[lane], gf = frame(g.s), perfect = abs(s.x - (lane - 1) * 0.7) < 0.15, at = add(gf.p, gf.r, (lane - 1) * 1.1);
      at[1] += 2.4;
      g.hit = value > 0 ? 1 : 0;
      if (value > 0) {
        s.combo++; s.bestCombo = max(s.bestCombo, s.combo); s.hits++; if (perfect) s.perfect++;
        var mult = (1 + 0.25 * min(s.combo - 1, 12)) * (1 + s.scream / 100), pts = M.round(value * mult * (perfect ? 1.5 : 1));
        s.score += pts; s.boost = min(100, s.boost + 12);
        pop(s, at, "+" + pts + (perfect ? " perfect" : "") + "  x" + (mult >= 10 ? "10" : mult.toFixed(1)), perfect ? "#ffe680" : C.a2, 15);
        burst(s, at, perfect ? 18 : 10, [C.a2, "#ffffff", "#ffe680"], rand, 9, 3);
        sfx(s, perfect ? "power" : "coin", 1 + min(s.combo, 8) * 0.06);
      } else { s.combo = 0; s.shake = 10; pop(s, at, "Bump", "#ff8a7a", 15); sfx(s, "hit", 1.2); }
      s.gi++;
    }
    var next = s.gates[s.gi], z30 = zone(s.s + 30);
    if (s.s >= BRAKE && s.phase === 0) {
      s.phase = 1; s.phaseEnd = s.t + 330; s.won = s.score >= PAR; s.progress = 1;
      burst(s, beside(BRAKE + 4, 0, 0, 7), 70, [C.a1, C.a2, "#ffffff", "#ffe680"], rand, 7, 4);
      sfx(s, "win");
    }
    s.status = s.phase ? "Finish! " + fmt(s.score) + " points" : next ? "Gate " + (s.gi + 1) + "/" + s.gates.length + " in " + max(0, M.round(next.s - s.s)) + " m" + (z30 === 1 ? " - hands up" : z30 === 2 ? " - hold on" : "") : "Finish ahead";
    return s;
  }

  // ---- Drawing: a chase camera on the track's own frame (it banks and rolls with the ride), the world in passes.
  var BOX_F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]], RINGS = 8, SEGS = 12, DOME = 600;
  var SKY = (function () {
    var pts = [], faces = [], k, g, phi, rho;
    for (k = 0; k <= RINGS; k++) { phi = k / RINGS * PI / 2; rho = DOME * cos(phi); for (g = 0; g < SEGS; g++) pts.push([rho * cos(g / SEGS * 2 * PI), DOME * sin(phi), rho * sin(g / SEGS * 2 * PI)]); }
    for (k = 0; k < RINGS; k++) for (g = 0; g < SEGS; g++) faces.push(k === RINGS - 1 ? [k * SEGS + g, k * SEGS + (g + 1) % SEGS, RINGS * SEGS] : [k * SEGS + g, k * SEGS + (g + 1) % SEGS, (k + 1) * SEGS + (g + 1) % SEGS, (k + 1) * SEGS + g]);
    pts.push([0, DOME, 0]);
    return { p: pts, f: faces, c: "#000000", fc: null, two: true, convex: false, at: [0, 0, 0] };
  })();
  // The light along the ride, golden hour to dusk: zenith, haze at the horizon, the sun's way, the park's ambient light, the windows.
  var DAY = [["#3a78cf", "#f4c48a", [-0.55, 0.3, 0.78], 0.58, "#3a4a6a", "#fff3d2"], ["#2b3f8c", "#ff9a5c", [-0.75, 0.14, 0.65], 0.5, "#6a5a7a", "#ffd9a0"], ["#0c1440", "#c0507a", [-0.2, 0.55, -0.8], 0.42, "#ffd27a", "#9fb4ff"]];
  function day(t, k) {
    var f = t * 2, i = min(1, floor(f)), u = smooth(f - i);
    return k === 2 ? norm([lerp(DAY[i][2][0], DAY[i + 1][2][0], u), lerp(DAY[i][2][1], DAY[i + 1][2][1], u), lerp(DAY[i][2][2], DAY[i + 1][2][2], u)]) : k === 3 ? lerp(DAY[i][3], DAY[i + 1][3], u) : mix(DAY[i][k], DAY[i + 1][k], u);
  }
  function draw(s) {
    var fov = 72 + 16 * clamp((s.v - 14) / 24, 0, 1) + (s.boosting ? 4 : 0), f = H / 2 / M.tan(fov * DEG / 2), i, q, a, c;
    // The camera: behind the last car on the track's frame, looking at the train and a little ahead.
    var s0 = s.s - 24, sh = s.shake ? (noise(s.t) - 0.5) * s.shake * 0.05 : 0, cf = frame(s0), tp = frame(s.s - 8).p;
    var cp = [cf.p[0] + cf.n[0] * 7 + cf.r[0] * (s.x * 0.9) + sh, cf.p[1] + cf.n[1] * 7 + sh * 0.5, cf.p[2] + cf.n[2] * 7 + cf.r[2] * (s.x * 0.9) - sh];
    var fw = norm([cf.t[0] * 0.6 + (tp[0] - cp[0]) * 0.08, cf.t[1] * 0.6 + (tp[1] - cp[1]) * 0.08 + 0.02, cf.t[2] * 0.6 + (tp[2] - cp[2]) * 0.08]), up = cf.n;
    var d = fw[0] * up[0] + fw[1] * up[1] + fw[2] * up[2], ux = cross(up, fw);
    up = norm([up[0] - fw[0] * d, up[1] - fw[1] * d, up[2] - fw[2] * d]);
    var ax = ux[0], ay = ux[1], az = ux[2], bx = up[0], by = up[1], bz = up[2], dx = fw[0], dy = fw[1], dz = fw[2], cx = cp[0], cy = cp[1], cz = cp[2];
    function V(p) { var x = p[0] - cx, y = p[1] - cy, z = p[2] - cz; return [x * ax + y * ay + z * az, x * bx + y * by + z * bz, x * dx + y * dy + z * dz]; }
    function depth(p) { return (p[0] - cx) * dx + (p[1] - cy) * dy + (p[2] - cz) * dz; }
    function seen(p, r) { var z = depth(p); return z > -r && z < 540 && abs((p[0] - cx) * ax + (p[1] - cy) * ay + (p[2] - cz) * az) < z * 0.95 + r && abs((p[0] - cx) * bx + (p[1] - cy) * by + (p[2] - cz) * bz) < z * 0.8 + r; }
    function prj(p) { var v = V(p); return v[2] < 0.4 ? null : [W / 2 + v[0] * f / v[2], H / 2 - v[1] * f / v[2], v[2]]; }
    function mesh(pts, faces, colour, o) { return { p: pts.map(V), f: faces, c: colour, fc: o.fc || null, two: !!o.two, convex: !!o.convex, at: o.at ? V(o.at) : [0, 0, 0] }; }
    function put(m) { return { p: m.p.map(V), f: m.f, c: m.c, fc: m.fc, two: m.two, convex: m.convex, at: V(m.at) }; }
    function box8(c, ux, uy, uz, w, h, d) {
      var o = [], e, sx, sy, sz;
      for (e = 0; e < 8; e++) { sx = (e & 1 ? 0.5 : -0.5) * w; sy = (e & 2 ? 0.5 : -0.5) * h; sz = (e & 4 ? 0.5 : -0.5) * d; o.push([c[0] + ux[0] * sx + uy[0] * sy + uz[0] * sz, c[1] + ux[1] * sx + uy[1] * sy + uz[1] * sz, c[2] + ux[2] * sx + uy[2] * sy + uz[2] * sz]); }
      return o;
    }
    function axes(yaw) { var c = cos(yaw), sn = sin(yaw); return [[c, 0, -sn], [0, 1, 0], [sn, 0, c]]; }
    function cube(c, yaw, w, h, d, colours, base) { var A = axes(yaw || 0), cc = [c[0], c[1] + (base ? h / 2 : 0), c[2]]; return mesh(box8(cc, A[0], A[1], A[2], w, h, d), BOX_F, null, { convex: true, fc: colours, at: cc }); }
    function cone(c, r, h, n, colours) {
      var pts = [], faces = [], e;
      for (e = 0; e < n; e++) pts.push([c[0] + cos(e / n * 2 * PI) * r, c[1], c[2] + sin(e / n * 2 * PI) * r]);
      pts.push([c[0], c[1] + h, c[2]]);
      for (e = 0; e < n; e++) faces.push([e, (e + 1) % n, n]);
      return mesh(pts, faces, null, { convex: true, fc: faces.map(function (v, k) { return colours[k % colours.length]; }), at: [c[0], c[1] + h * 0.3, c[2]] });
    }
    function pyramid(c, yaw, w, h, d, colour) {
      var A = axes(yaw), b = box8(c, A[0], A[1], A[2], w, 0, d), apex = [c[0], c[1] + h, c[2]];
      return mesh([b[3], b[2], b[6], b[7], apex], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], colour, { convex: true, at: [c[0], c[1] + h * 0.25, c[2]] });
    }
    function quad(a, b, c, d, colour) { return mesh([a, b, c, d], [[0, 1, 2, 3]], colour, { two: true }); }
    function fan(c, r, n, y, colour) { var pts = [], faces = [], e; for (e = 0; e < n; e++) pts.push([c[0] + cos(e / n * 2 * PI) * r, y, c[2] + sin(e / n * 2 * PI) * r]); pts.push([c[0], y, c[2]]); for (e = 0; e < n; e++) faces.push([e, (e + 1) % n, n]); return mesh(pts, faces, colour, { two: true }); }
    var cam = d3.camera({ x: 0, y: 0, z: 0, fov: fov, far: 640, width: W, height: H });
    var t = clamp(s.s / BRAKE, 0, 1), zenith = day(t, 0), haze = day(t, 1), sun = day(t, 2), amb = day(t, 3), glow = day(t, 4), sunCol = day(t, 5);
    var opts = { fog: haze, fogStart: 80, fogEnd: 500, light: sun, ambient: amb };
    // 1. The sky: a dome from the haze at the horizon to the zenith, the sun and its halo.
    SKY.fc = SKY.f.map(function (v, k) { return mix(haze, zenith, M.pow(floor(k / SEGS) / RINGS, 0.75)); });
    var sb = norm(cross(sun, abs(sun[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), sc = cross(sun, sb), sc0 = [cx + sun[0] * DOME * 0.95, cy + sun[1] * DOME * 0.95, cz + sun[2] * DOME * 0.95], disc = [], halo = [];
    for (i = 0; i < 12; i++) { a = i / 12 * 2 * PI; disc.push(add(add(sc0, sb, cos(a) * 30), sc, sin(a) * 30)); halo.push(add(add(sc0, sb, cos(a) * 105), sc, sin(a) * 105)); }
    var ring = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    var out = d3.render(cam, [SKY, mesh(halo, [ring], fade(sunCol, 0.25), { two: true }), mesh(disc, [ring], sunCol, { two: true })], { ambient: 1, maxFaces: 200 });
    // 2. Far ground, mountains, the city and clouds.
    var far = [], fd = [];
    for (i = 0; i < 16; i++) { a = i / 16 * 2 * PI; fd.push([cx + cos(a) * 620, -0.3, cz + sin(a) * 620]); }
    far.push(mesh(fd, [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]], GREEN[1], { two: true }));
    for (i = 0; i < MOUNTS.length; i++) if (seen(MOUNTS[i].at, MOUNTS[i].r)) far.push(cone(MOUNTS[i].at, MOUNTS[i].r, MOUNTS[i].h, 7, ["#6d7fa3"]));
    for (i = 0; i < TOWERS.length; i++) if (seen(TOWERS[i].at, 12)) far.push(cube(TOWERS[i].at, 0, TOWERS[i].w, TOWERS[i].h, TOWERS[i].w, ["#7a86a8", "#7a86a8", "#8f9ab8", "#8f9ab8", "#5e6a8a", "#5e6a8a"], true));
    for (i = 0; i < CLOUDS.length; i++) if (seen(CLOUDS[i].at, 80)) far.push(quad([CLOUDS[i].at[0] - CLOUDS[i].w, CLOUDS[i].at[1], CLOUDS[i].at[2] - CLOUDS[i].d], [CLOUDS[i].at[0] + CLOUDS[i].w, CLOUDS[i].at[1], CLOUDS[i].at[2] - CLOUDS[i].d], [CLOUDS[i].at[0] + CLOUDS[i].w, CLOUDS[i].at[1], CLOUDS[i].at[2] + CLOUDS[i].d], [CLOUDS[i].at[0] - CLOUDS[i].w, CLOUDS[i].at[1], CLOUDS[i].at[2] + CLOUDS[i].d], "#ffffff9c"));
    out = out.concat(d3.render(cam, far, opts));
    // 3. The ground: 45 m tiles of grass around the camera, fading into the haze.
    var gp = [], gf = [], gc = [];
    for (i = -4; i < 5; i++) for (q = -4; q < 5; q++) {
      var x0 = (floor(cx / 45) + i) * 45 - 22.5, z0 = (floor(cz / 45) + q) * 45 - 22.5;
      gp.push([x0, 0, z0], [x0 + 45, 0, z0], [x0 + 45, 0, z0 + 45], [x0, 0, z0 + 45]);
      gf.push([gp.length - 4, gp.length - 3, gp.length - 2, gp.length - 1]);
      gc.push(GREEN[floor(noise((x0 + 500) * 0.37 + (z0 + 500) * 0.11) * 4)]);
    }
    out = out.concat(d3.render(cam, mesh(gp, gf, null, { two: true, fc: gc }), opts));
    var objs = [fan(LAKE, 26, 14, 0.05, "#3f7fc4"), fan([8, 0, 14], 30, 12, 0.04, "#b9bec6")];
    // 4. The halls (with lit window bands), tents and the tower.
    for (i = 0; i < HALLS.length; i++) {
      var hl = HALLS[i];
      if (!seen(hl.at, max(hl.w, hl.dep))) continue;
      if (hl.kind === 2) { objs.push(put(d3.sphere(hl.at[0], hl.at[1] + 2, hl.at[2], 16, "#e7e0d4", { detail: 1 }))); continue; }
      var roof = hl.kind === 1 ? C.a1 : hl.kind === 3 ? "#6d84ad" : "#c0503a", wall = hl.kind === 3 ? "#8fa3c8" : "#efe8da", A = axes(hl.yaw), wc = fade(glow, 0.9);
      objs.push(cube(hl.at, hl.yaw, hl.w, hl.h, hl.dep, [wall, wall, wall, wall, roof, "#555c66"], true));
      if (hl.kind !== 3) objs.push(pyramid([hl.at[0], hl.at[1] + hl.h, hl.at[2]], hl.yaw, hl.w + 1.5, hl.w * 0.28, hl.dep + 1.5, roof));
      var b1 = box8([hl.at[0], hl.at[1] + hl.h * 0.62, hl.at[2]], A[0], A[1], A[2], hl.w * 0.86, hl.h * 0.26, hl.dep + 0.12), b2 = box8([hl.at[0], hl.at[1] + hl.h * 0.62, hl.at[2]], A[0], A[1], A[2], hl.w + 0.12, hl.h * 0.26, hl.dep * 0.86);
      objs.push(mesh([b1[4], b1[5], b1[6], b1[7]], [[0, 1, 2, 3]], wc, { two: true }), mesh([b1[0], b1[1], b1[2], b1[3]], [[0, 1, 2, 3]], wc, { two: true }), mesh([b2[1], b2[5], b2[6], b2[2]], [[0, 1, 2, 3]], wc, { two: true }), mesh([b2[4], b2[0], b2[3], b2[7]], [[0, 1, 2, 3]], wc, { two: true }));
    }
    for (i = 0; i < TENTS.length; i++) if (seen(TENTS[i], 8)) objs.push(cone(TENTS[i], 5.5, 7.5, 8, ["#ffffff", i % 2 ? C.a2 : C.a1]));
    // 5. Trees, by cell.
    for (i = 0; i < CELLS.length; i++) if (seen(CELLS[i].at, 32)) objs.push(mesh(CELLS[i].pts, CELLS[i].faces, null, { two: true, fc: CELLS[i].cols }));
    // 6. The track: rails, ties and a spine nearby, rails only far away; supports; the tunnel; the station.
    var i0 = max(0, floor((s0 - 8) / STEP)), i1 = min(S.length - 2, floor((s0 + 210) / STEP)), railC = "#d6dde6", railS = "#9aa4b2", U = [0, 1, 0];
    for (i = i0; i <= i1; i += S[i].s - s0 < 70 ? 1 : 2) {
      var A1 = S[i], B1 = S[min(S.length - 1, i + (S[i].s - s0 < 70 ? 1 : 2))], L = off(A1.p, A1.r, -1.6), R = off(A1.p, A1.r, 1.6), L2 = off(B1.p, B1.r, -1.6), R2 = off(B1.p, B1.r, 1.6);
      objs.push(quad(off(L, A1.r, 0.18), off(L2, B1.r, 0.18), off(R2, B1.r, -0.18), off(R, A1.r, -0.18), railC));
      if (S[i].s - s0 >= 70 || A1.s - s0 < -4) continue;
      var tie = A1.z === 2 ? (i % 2 ? "#e8413f" : "#f4f4f4") : A1.z === 1 ? "#ffcf58" : "#6b4a3a", sp = off(A1.p, A1.n, -1.1), sp2 = off(B1.p, B1.n, -1.1);
      objs.push(quad(off(L, A1.r, 0.18), off(L, A1.n, -0.3), off(L2, B1.n, -0.3), off(L2, B1.r, 0.18), railS), quad(off(R, A1.r, -0.18), off(R, A1.n, -0.3), off(R2, B1.n, -0.3), off(R2, B1.r, -0.18), railS));
      if (i % 2 === 0) objs.push(quad(off(off(A1.p, A1.r, -1.9), A1.n, -0.2), off(off(A1.p, A1.r, 1.9), A1.n, -0.2), off(off(off(A1.p, A1.t, 0.5), A1.r, 1.9), A1.n, -0.2), off(off(off(A1.p, A1.t, 0.5), A1.r, -1.9), A1.n, -0.2), tie));
      objs.push(quad(off(sp, A1.r, -0.5), off(sp, A1.r, 0.5), off(sp2, B1.r, 0.5), off(sp2, B1.r, -0.5), "#c9ced6"), quad(off(off(A1.p, A1.n, -0.45), A1.r, -0.5), off(off(A1.p, A1.n, -0.45), A1.r, 0.5), off(off(B1.p, B1.n, -0.45), B1.r, 0.5), off(off(B1.p, B1.n, -0.45), B1.r, -0.5), "#f2f4f7"));
      objs.push(quad(off(off(A1.p, A1.n, -0.45), A1.r, -0.5), off(sp, A1.r, -0.5), off(sp2, B1.r, -0.5), off(off(B1.p, B1.n, -0.45), B1.r, -0.5), "#b9bfc8"), quad(off(off(A1.p, A1.n, -0.45), A1.r, 0.5), off(sp, A1.r, 0.5), off(sp2, B1.r, 0.5), off(off(B1.p, B1.n, -0.45), B1.r, 0.5), "#b9bfc8"));
      if (i % 6 === 0 && A1.p[1] > 3.5) { var col = off(A1.p, A1.n, -1.1), cc = [col[0], col[1] / 2, col[2]]; objs.push(mesh(box8(cc, [1, 0, 0], U, [0, 0, 1], 0.7, col[1], 0.7), BOX_F, "#e3e6ea", { convex: true, at: cc })); }
    }
    if (s0 > TUNNEL[0] - 230 && s0 < TUNNEL[1]) for (i = max(0, floor(TUNNEL[0] / STEP)); i < floor(TUNNEL[1] / STEP); i += 2) {
      var T1 = S[i], T2 = S[min(S.length - 1, i + 2)];
      objs.push(quad(off(off(T1.p, T1.r, -4.5), T1.n, 6), off(off(T1.p, T1.r, 4.5), T1.n, 6), off(off(T2.p, T2.r, 4.5), T2.n, 6), off(off(T2.p, T2.r, -4.5), T2.n, 6), "#2a2f3a"), quad(off(off(T1.p, T1.r, -4.5), T1.n, -1.2), off(off(T1.p, T1.r, -4.5), T1.n, 6), off(off(T2.p, T2.r, -4.5), T2.n, 6), off(off(T2.p, T2.r, -4.5), T2.n, -1.2), "#343a47"), quad(off(off(T1.p, T1.r, 4.5), T1.n, -1.2), off(off(T1.p, T1.r, 4.5), T1.n, 6), off(off(T2.p, T2.r, 4.5), T2.n, 6), off(off(T2.p, T2.r, 4.5), T2.n, -1.2), "#343a47"));
    }
    if (s0 < 130) {
      objs.push(cube(beside(42, 1, 4.2, 0.6), yawAt(42), 3, 1.2, 38, ["#d9dde3", "#d9dde3", "#d9dde3", "#d9dde3", "#f4f6f8", "#8a9099"], false));
      objs.push(cube(beside(42, 0, 0, 9.5), yawAt(42), 10, 0.5, 34, ["#8d949e", "#8d949e", "#8d949e", "#8d949e", C.a1, "#aab0b9"], false));
      for (i = 0; i < 4; i++) for (q = -1; q <= 1; q += 2) objs.push(cube(beside(28 + i * 9.5, q, 4.6, 0), yawAt(42), 0.6, 9.3, 0.6, ["#e3e6ea", "#e3e6ea", "#e3e6ea", "#e3e6ea", "#e3e6ea", "#e3e6ea"], true));
    }
    // 7. Signs over the track: the entrance (whose ride this is) and the finish.
    function arch(sAt, hgt, wd, hgt2, words, small) {
      var fa = frame(sAt), ux = fa.r, uy = fa.n, uz = fa.t, c0 = fa.p, e, pc, panel = [c0[0] + uy[0] * (hgt + hgt2 / 2), c0[1] + uy[1] * (hgt + hgt2 / 2), c0[2] + uy[2] * (hgt + hgt2 / 2)];
      for (e = -1; e <= 1; e += 2) { pc = add(c0, ux, e * (wd / 2 + 0.4)); pc[1] += hgt / 2 - 0.6; objs.push(mesh(box8(pc, ux, uy, uz, 0.7, hgt + 0.6, 0.7), BOX_F, "#e3e6ea", { convex: true, at: pc })); }
      objs.push(mesh(box8(panel, ux, uy, uz, wd, hgt2, 0.5), BOX_F, null, { convex: true, colours: ["#fffffffe", "#6a6f7a", "#6a6f7a", "#6a6f7a", "#6a6f7a", "#6a6f7a"], at: panel }));
      return { panel: panel, w: wd, h: hgt2, words: words, small: small };
    }
    var signs = [];
    if (seen(frame(60).p, 20)) signs.push(arch(60, 6.5, 13, 4, NAME, TAG));
    if (seen(frame(BRAKE + 4).p, 20)) signs.push(arch(BRAKE + 4, 6, 12, 3.6, "Finish", "Thanks for riding  -  " + NAME));
    // 8. Billboards: a panel on a leg, facing the oncoming train, for a sponsor's name or logo.
    var texts = [];
    for (i = 0; i < BOARDS.length; i++) {
      var bd = BOARDS[i], pos = beside(bd[0], bd[1], bd[2], 0), fb = frame(bd[0]);
      if (!seen(pos, 8)) continue;
      var facing = norm([-fb.t[0], 0, -fb.t[2]]), across = norm(cross(U, facing)), pc2 = [pos[0], 4.6, pos[2]];
      objs.push(mesh(box8([pos[0], 2.3, pos[2]], across, U, facing, 0.5, 4.6, 0.5), BOX_F, "#8d949e", { convex: true, at: [pos[0], 2.3, pos[2]] }));
      objs.push(mesh(box8(pc2, across, U, facing, 7.4, 3.6, 0.45), BOX_F, null, { convex: true, colours: ["#5a606b", "#fffffffe", C.a2, C.a2, C.a2, C.a2], at: pc2 }));
      texts.push({ sp: SP[(floor(i / 2) + (bd[1] > 0 ? 0 : 1)) % SP.length], at: add(pc2, facing, 0.3), w: 7.4, h: 3.6 });
    }
    var lamps = [];
    for (i = 20; i < BRAKE; i += 24) if (abs(i - s0) < 200) { var lp = beside(i, floor(i / 24) % 2 ? 1 : -1, 4.5, 0); if (seen(lp, 6)) { objs.push(cube([lp[0], 2.7, lp[2]], 0, 0.22, 5.4, 0.22, ["#dfe3ea", "#dfe3ea", "#dfe3ea", "#dfe3ea", "#dfe3ea", "#dfe3ea"], true)); lamps.push([lp[0], 5.4, lp[2]]); } }
    // 9. Gates: two pillars, a beam and three lit windows over the lanes.
    var glows = [], labels = [];
    for (i = s.gi; i < s.gates.length; i++) {
      var gt = s.gates[i], gf = frame(gt.s);
      if (!seen(gf.p, 10) || gt.s - s0 > 230) continue;
      var gux = gf.r, guy = gf.n, guz = gf.t, pc3, bm = add(gf.p, guy, 5.2);
      for (q = -1; q <= 1; q += 2) { pc3 = add(gf.p, gux, q * 2.7); pc3[1] += 2.3; objs.push(mesh(box8(pc3, gux, guy, guz, 0.5, 5.6, 0.5), BOX_F, C.a2, { convex: true, at: pc3 })); }
      objs.push(mesh(box8(bm, gux, guy, guz, 6, 0.5, 0.5), BOX_F, C.a2, { convex: true, at: bm }));
      labels.push({ at: add(bm, guy, 0.6), v: -1, n: i + 1 });
      for (q = 0; q < 3; q++) {
        var v2 = gt.w[q], cx2 = (q - 1) * 1.1, hw = q === 1 ? 0.42 : 0.58, col2 = gt.hit >= 0 ? (gt.hit ? "#ffffff30" : "#ff4a4a30") : v2 === 0 ? "#ff4a4aa8" : v2 >= 300 ? "#ffd34db0" : v2 >= 150 ? fade(C.a2, 0.7) : "#ffffffa0";
        glows.push(quad(off(add(gf.p, gux, cx2 - hw), guy, 0.3), off(add(gf.p, gux, cx2 + hw), guy, 0.3), off(add(gf.p, gux, cx2 + hw), guy, 4.6), off(add(gf.p, gux, cx2 - hw), guy, 4.6), col2));
        labels.push({ at: off(add(gf.p, gux, cx2), guy, 4.95), v: v2, hit: gt.hit });
      }
    }
    out = out.concat(d3.render(cam, objs, opts));
    out = out.concat(d3.render(cam, glows, opts));
    // 10. The train: five cars on the rail, each leaning and rolling with the player.
    var train = [], riders = [], SKIN = ["#f1c9a5", "#d9a06b", "#8d5a3b", "#5c3a21", "#f6d7bb"], SHIRT = [C.a2, "#ffffff", "#ffe066", C.a1, "#7bd389"], lean = s.x * 1.1, roll = s.x * 0.16;
    for (i = 0; i < 5; i++) {
      var cfr = frame(s.s - i * 3.4), cr = cfr.r, cn = cfr.n, ct = cfr.t, n3 = [cn[0] * cos(roll) - cr[0] * sin(roll), cn[1] * cos(roll) - cr[1] * sin(roll), cn[2] * cos(roll) - cr[2] * sin(roll)], r3 = cross(n3, ct);
      var cc = add(add(cfr.p, n3, 0.8), r3, lean), body = [C.a1, C.a1, C.a1, C.a1, "#2a2622", "#3a3330"], tc = add(cc, n3, 0.47);
      train.push(mesh(box8(cc, r3, n3, ct, 2.4, 0.9, 3.0), BOX_F, null, { convex: true, fc: body, at: cc }), mesh(box8(tc, r3, n3, ct, 2.5, 0.1, 3.1), BOX_F, null, { convex: true, fc: [C.ink, C.ink, C.ink, C.ink, C.ink, C.ink], at: tc }));
      if (i === 0) { var nc = add(add(cc, ct, 1.7), n3, -0.05); train.push(mesh(box8(nc, r3, n3, ct, 2.2, 0.7, 0.8), BOX_F, null, { convex: true, fc: [C.a1, C.a1, C.a1, C.a1, C.a1, "#3a3330"], at: nc })); }
      for (q = 0; q < 4; q++) riders.push({ p: add(add(add(cc, n3, 0.85), r3, q % 2 ? 0.55 : -0.55), ct, q < 2 ? 0.55 : -0.55), skin: SKIN[(i * 4 + q) % 5], shirt: SHIRT[(i * 4 + q) % 5] });
    }
    out = out.concat(d3.render(cam, train, opts));
    // 11. On top: the riders with their lanyards, words and logos, lamp bulbs, sparks, then the HUD.
    var over = [], hands = s.hands;
    for (i = 0; i < riders.length; i++) {
      var pp = prj(riders[i].p);
      if (!pp || pp[2] > 90) continue;
      var k3 = f / pp[2], hx = pp[0], hy = pp[1], hr = 0.17 * k3, skin = riders[i].skin;
      over.push(["rect", hx - 0.3 * k3, hy + 0.1 * k3, 0.6 * k3, 0.26 * k3, riders[i].shirt, 0.08 * k3], ["circle", hx, hy - 0.02 * k3, hr, skin], ["rect", hx - 0.07 * k3, hy + 0.17 * k3, 0.14 * k3, 0.11 * k3, C.a2]);
      if (hands > 0.05) {
        var wob = sin(s.t * 0.5 + i) * 0.12 * hands, la = 0.55 * k3 * hands, aw = max(1, 0.09 * k3);
        over.push(["line", hx - 0.28 * k3, hy + 0.1 * k3, hx - (0.42 + wob) * k3, hy + 0.1 * k3 - la, skin, aw], ["line", hx + 0.28 * k3, hy + 0.1 * k3, hx + (0.42 - wob) * k3, hy + 0.1 * k3 - la, skin, aw], ["circle", hx - (0.42 + wob) * k3, hy + 0.1 * k3 - la, hr * 0.7, skin], ["circle", hx + (0.42 - wob) * k3, hy + 0.1 * k3 - la, hr * 0.7, skin]);
      }
    }
    for (i = 0; i < signs.length; i++) {
      var sg = signs[i], sc2 = prj(sg.panel), kw = sc2 ? f / sc2[2] : 0, wid = sg.w * kw, hei = sg.h * kw;
      if (!sc2 || sc2[2] > 280 || wid < 8) continue;
      if (i === 0 && LOGO) over.push(["image", LOGO, sc2[0] - hei * 1.3, sc2[1] - hei / 2, hei * 2.6, hei]);
      else { var size = min(hei * (sg.small ? 0.42 : 0.5), wid * 0.9 / (0.56 * sg.words.length)); over.push(["text", sc2[0], sc2[1] - (sg.small ? hei * 0.14 : 0), sg.words, C.bg, size, "center"]); if (sg.small) over.push(["text", sc2[0], sc2[1] + hei * 0.3, sg.small, C.a1, size * 0.42, "center"]); }
    }
    for (i = 0; i < texts.length; i++) {
      var tx = texts[i], bc = prj(tx.at);
      if (!bc || bc[2] > 220) continue;
      var bk = f / bc[2], bw = tx.w * bk, bh = tx.h * bk;
      if (tx.sp.logo) over.push(["image", tx.sp.logo, bc[0] - bh * 0.78 * tx.sp.ratio / 2, bc[1] - bh * 0.39, bh * 0.78 * tx.sp.ratio, bh * 0.78]);
      else over.push(["text", bc[0], bc[1] - bh * 0.08, tx.sp.name, C.bg, max(4, min(bh * 0.42, bw * 0.84 / (0.56 * tx.sp.name.length))), "center"]);
      over.push(["rect", bc[0] - bw / 2, bc[1] + bh * 0.36, bw, bh * 0.12, C.a1]);
    }
    for (i = 0; i < lamps.length; i++) { var lc = prj(lamps[i]); if (lc) { over.push(["circle", lc[0], lc[1], 7, t > 0.45 ? "#ffe9a870" : "#00000000"]); over.push(["circle", lc[0], lc[1], 2.2, t > 0.45 ? "#fff4c8" : "#f4f6f8"]); } }
    for (i = 0; i < labels.length; i++) {
      var lb = labels[i], gc2 = prj(lb.at);
      if (!gc2 || gc2[2] > 160) continue;
      if (lb.v < 0) over.push(["text", gc2[0], gc2[1], "Gate " + lb.n, "#ffffff", max(5, 0.6 * f / gc2[2]), "center"]);
      else over.push(["text", gc2[0], gc2[1], lb.hit > 0 ? "✓" : lb.hit === 0 ? "✗" : String(lb.v), lb.v === 0 ? "#ffb3b3" : "#ffffff", max(5, 0.75 * f / gc2[2]), "center"]);
    }
    for (i = 0; i < s.parts.length; i++) { var pt = s.parts[i], pc4 = prj(pt.p); if (pc4) over.push(["circle", pc4[0], pc4[1], max(0.6, pt.r * f / pc4[2] * 0.1), fade(pt.c, (pt.life - pt.age) / 25)]); }
    for (i = 0; i < s.pops.length; i++) { var po = s.pops[i], pc5 = prj(po.p); if (pc5) over.push(["text", pc5[0], pc5[1] - po.age * 0.25, po.text, fade(po.c, (110 - po.age) / 50), po.size, "center"]); }
    if (s.boosting && s.v > 20) for (i = 0; i < 10; i++) { a = noise(i + 3) * 2 * PI + s.t * 0.02; var r1 = 120 + noise(i + 8) * 60, r2 = r1 + 30 + (s.v - 20) * 2; over.push(["line", W / 2 + cos(a) * r1, H / 2 + sin(a) * r1 * 0.7, W / 2 + cos(a) * r2, H / 2 + sin(a) * r2 * 0.7, "#ffffff50", 1.5]); }
    if (s.holdOn > 36) over.push(["rect", 0, 0, W, H, s.holdOn > 46 ? "#ff3a2a40" : "#ff3a2a18"]);
    // 12. The HUD: speed, the multiplier, the next gate's lanes with where the train is leaning, boost and scream.
    function bar(x, y, w2, v, col, label) { over.push(["rect", x, y, w2, 9, "#0e112bd0", 4], ["rect", x + 1, y + 1, (w2 - 2) * clamp(v, 0, 1), 7, col, 3], ["text", x + w2 / 2, y - 7, label, "#ffffff", 9, "center"]); }
    var ng = s.gates[s.gi], nx = W / 2 - 78, nz = zone(s.s + 30), mult = (1 + 0.25 * min(s.combo, 12)) * (1 + s.scream / 100), mi = s.x < -0.34 ? 0 : s.x > 0.34 ? 2 : 1;
    over.push(["rect", 8, 8, 96, 22, "#0e112bd0", 6], ["text", 56, 19, M.round(s.v * 3.6) + " km/h", "#ffffff", 12, "center"]);
    over.push(["rect", W - 128, 8, 120, 22, "#0e112bd0", 6], ["text", W - 68, 19, "x" + (mult >= 10 ? "10" : mult.toFixed(1)) + (s.combo ? "  combo " + s.combo : ""), s.combo ? "#ffe680" : "#ffffff", 11, "center"]);
    if (s.phase === 0) {
      if (ng) {
        over.push(["rect", nx - 6, H - 50, 168, 44, "#0e112bd0", 8], ["text", W / 2, H - 56, "Gate " + (s.gi + 1) + " in " + max(0, M.round(ng.s - s.s)) + " m", "#ffffff", 9, "center"]);
        for (i = 0; i < 3; i++) { var vx = nx + i * 54, lit = ng.w[i] > 0, col3 = ng.w[i] >= 300 ? "#ffd34d" : ng.w[i] >= 150 ? C.a2 : "#ffffff"; over.push(["rect", vx, H - 46, 50, 24, lit ? col3 : "#ff4a4a", 5], ["text", vx + 25, H - 34, lit ? String(ng.w[i]) : "x", lit ? "#141a2e" : "#ffffff", 11, "center"]); }
        over.push(["rect", nx + mi * 54, H - 22, 50, 3, C.fg, 1]);
      }
      var mx = W / 2 + s.x * 78;
      over.push(["poly", C.fg, mx - 6, H - 4, mx + 6, H - 4, mx, H - 11]);
      bar(10, H - 14, 70, s.boost / 100, C.a2, "Boost");
      bar(W - 80, H - 14, 70, s.scream / 100, "#ffcf58", "Scream x" + (1 + s.scream / 100).toFixed(1));
      if (nz) over.push(["rect", W / 2 - 56, 36, 112, 18, nz === 1 ? "#ffb400e0" : "#ff3a2ae0", 9], ["text", W / 2, 45, nz === 1 ? "HANDS UP" : "HOLD ON", "#141a2e", 11, "center"]);
    } else {
      var py = 66;
      over.push(["rect", 40, py, W - 80, 208, "#0e112bd8", 14]);
      if (LOGO) over.push(["image", LOGO, W / 2 - 26, py + 12, 52, 52]);
      over.push(["text", W / 2, py + (LOGO ? 78 : 42), NAME, C.a1, 20, "center"], ["text", W / 2, py + (LOGO ? 98 : 60), TAG || "Thanks for riding", "#ffffff", 10, "center"]);
      over.push(["text", W / 2, py + 130, fmt(s.score), "#ffe680", 30, "center"]);
      over.push(["text", W / 2, py + 152, (s.won ? "Gold pass" : "Ride complete") + "  -  " + s.hits + "/" + s.gates.length + " gates  -  " + M.round(s.vmax * 3.6) + " km/h", "#ffffff", 10, "center"]);
      over.push(["text", W / 2, py + 166, "Best combo " + s.bestCombo + "  -  longest scream " + (s.bestScream / 60).toFixed(1) + " s" + (s.lost ? "  -  grip lost " + s.lost + "x" : ""), "#c9d2e6", 9, "center"]);
      var sw = min(56, (W - 100) / SP.length);
      for (i = 0; i < SP.length; i++) { var sx = 50 + i * sw + sw / 2; if (SP[i].logo) over.push(["image", SP[i].logo, sx - 16, py + 174, 32, 32]); else over.push(["rect", sx - 24, py + 178, 48, 24, "#ffffff", 4], ["text", sx, py + 190, SP[i].name.split(" ")[0], C.bg, 7, "center"]); }
      over.push(["text", W / 2, py + 200, "Sponsors  -  press Hands up to continue", "#c9d2e6", 7, "center"]);
    }
    out = out.concat(over);
    return kit.fx ? kit.fx.draw(s, out) : out;
  }
  return { width: W, height: H, controls: ["left", "right", "up", "a"], action: "Hands up", help: "Lean with left and right to line up a lane through each gate. Hold Hands up on drops to build the scream multiplier; let go before the sharp turns or lose it. Up boosts.", start: start, step: step, draw: draw };
}
