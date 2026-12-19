// Marble Chimes: a felt table, a glass marble and a set of brass bells. Pull back and let go (or aim with the arrows
// and press Space) to send the marble across the table; ring every bell before the shots run out. Fewer shots, more
// stars. Later tables add cushions to bank off, spring posts that kick, heavy stones to shove, holes that swallow a
// shot, and tables that tilt so everything rolls downhill.
//
// A full example of kit.balls: one list of round bodies (the marble, loose stones, and bells and posts that never
// move) stepped by kit.balls.step with bounce, drag, the table's bounds and boxes for cushions, and gravity on the
// tilted tables. The dotted line is the same step run ahead on a copy. Also kit.fx, kit.sfx (pitch follows the speed
// of a hit), kit.music, kit.tween, kit.ui (the table picker and the panels) and state.save (stars per table).
// The table and the pieces are pictures (art/, drawn from artwork/marble-chimes/); the light of a ringing bell is a
// glow on top. The bot at the end plays a proven three-star line for every table: it is the demo.
function game(ctx) {
  var kit = ctx.kit, B = kit.balls, FX = kit.fx, TW = kit.tween, UI = kit.ui, SH = kit.shape, clamp = kit.clamp;
  var light = ctx && ctx.mode === "light", ART = light ? "table-light" : "table-dark";
  var W = 280, H = 330, OX = 12, OY = 40, FW = 256, FH = 264;
  var FIELD = { x: OX, y: OY, w: FW, h: FH };
  var R = 7, VMIN = 120, VMAX = 560, RAD = Math.PI / 180;
  var C = light
    ? { bg: "#efe9dd", rail: "#a9794a", railHi: "#c99a68", edge: "#7d9c8a", felt: "#cfe6d8", glow: "#e2f3e8", wall: "#9a6f44", wallHi: "#d2a676", wallD: "#5e4023", lamp: "#ffffff", flare: "#fff3c0", deep: "#7fc4f2", brass: "#c58a16", brassD: "#74500c", lit: "#ffd24a", spring: "#e2533f", springHi: "#ffb3a3", stone: "#7d8a97", stoneHi: "#b9c4cf", pit: "#1c2a26", marble: "#ffffff", swirl: "#2f8fd8", rim: "#27343c", dot: "#1f2f38", spark: "#d9780f", gold: "#e0a100", shade: "#0b1a14" }
    : { bg: "#0d1114", rail: "#5b3d27", railHi: "#7c5737", edge: "#0a1a20", felt: "#15323c", glow: "#1b3f4b", wall: "#7b5837", wallHi: "#b88d5c", wallD: "#3a2515", lamp: "#bfeff5", flare: "#fff6cf", deep: "#1f86d6", brass: "#d9a441", brassD: "#7a5518", lit: "#ffe9a0", spring: "#ff7a66", springHi: "#ffc4b8", stone: "#93a1af", stoneHi: "#c8d3de", pit: "#04090b", marble: "#f3f9ff", swirl: "#55c2ff", rim: "#0a1a20", dot: "#ffffff", spark: "#ffd27a", gold: "#ffc84a", shade: "#000000" };
  var NOTES = [1, 1.125, 1.26, 1.5, 1.68, 2];
  var ALPHA = ["f0", "d8", "c0", "a8", "90", "78", "60", "48"];
  var TUNE = ["F#4 A4 B4:2 A4 F#4 E4:2 D4 E4 F#4 A4 E4:4 F#4 A4 D5:2 B4 A4 F#4:2 E4 D4 E4 F#4 D4:4", "D3:4 B2:4 G2:4 A2:4 D3:4 B2:4 G2:2 A2:2 D3:4"];
  var SLOPE = ["B4 D5 E5:2 D5 B4 A4:2 F#4 A4 B4 D5 A4:4 B4 D5 F#5:2 E5 D5 B4:2 A4 F#4 A4 B4 B4:4", "B2:4 G2:4 D3:4 A2:4 B2:4 G2:4 E3:2 F#3:2 B2:4"];
  var FANFARE = ["D4:0.5 F#4:0.5 A4:0.5 D5:1.5 B4:0.5 D5:0.5 F#5:1 E5:1 F#5:3", "D3:2 A2:2 B2:2 A2:1 D3:3"];
  var MBOX = UI.grid({ x: 20, y: 104, w: 240, h: 116 }, 5, 2, 6);
  var LBTN = { x: 222, y: 4, w: 46, h: 15 };
  // A table: n its name, h a tip, m the marble, b the bells, w the cushions (x, y, w, h), sp spring posts, st loose
  // stones, p holes (x, y, r), g the tilt (gravity, 0 for a flat table), par the shots for three stars. All in the
  // table's own units: 256 wide, 264 high.
  var LEVELS = [
    { n: "First Ring", h: "Or aim with arrows and Shoot", m: [128, 228], b: [[128, 64]], par: 1 },
    { n: "Off the Cushion", h: "Bank it off a side cushion", m: [128, 228], b: [[128, 72]], w: [[78, 128, 100, 12]], par: 1 },
    { n: "Triangle", h: "One shot can ring more than one", m: [128, 228], b: [[70, 90], [128, 50], [186, 90]], par: 2 },
    { n: "Spring Posts", h: "Red posts kick the marble away", m: [40, 236], b: [[60, 56], [196, 56]], w: [[120, 0, 16, 150]], sp: [[128, 176], [236, 120]], par: 2 },
    { n: "Mind the Gap", h: "A hole swallows the shot", m: [128, 232], b: [[128, 56], [40, 120]], p: [[128, 140, 13], [84, 100, 11]], par: 2 },
    { n: "Heavy Stone", h: "Shove the stone into the bell", m: [128, 236], b: [[128, 42], [40, 60]], w: [[107, 30, 10, 100], [139, 30, 10, 100], [107, 20, 42, 10]], st: [[128, 100]], par: 2 },
    { n: "Tilted Table", h: "This table tilts: lob it", m: [128, 250], b: [[60, 120], [196, 120], [128, 60]], g: 300, par: 2 },
    { n: "Chime Garden", h: "Four rooms, four bells", m: [128, 236], b: [[100, 85], [156, 85], [100, 145], [156, 145]], w: [[123, 60, 10, 110], [50, 110, 156, 10]], sp: [[20, 20], [236, 20]], par: 3 },
    { n: "Downhill", h: "Land on a ledge, shoot from it", m: [128, 250], b: [[40, 146], [216, 86], [100, 36], [200, 200]], w: [[0, 170, 100, 10], [156, 110, 100, 10], [60, 60, 80, 10]], g: 300, par: 3 },
    { n: "Grand Carillon", h: "Everything at once", m: [128, 240], b: [[128, 32], [24, 24], [232, 24], [70, 100], [186, 100], [128, 176]], w: [[107, 20, 10, 70], [139, 20, 10, 70], [107, 10, 42, 10], [40, 130, 70, 10], [146, 130, 70, 10]], sp: [[20, 112], [236, 112]], st: [[128, 76]], p: [[62, 44, 11], [194, 44, 11]], par: 3 },
  ];
  var N = LEVELS.length;

  function mk(x, y, r, k, m) {
    var b = B.ball(OX + x, OY + y, r, { m: m || 1, still: !m });
    b.k = k;
    b.lit = 0;
    b.z = 0;
    return b;
  }
  function tally(s) {
    var sum = 0, any = false;
    for (var i = 0; i < N; i++) {
      sum += s.best[i];
      if (s.best[i]) any = true;
    }
    s.stars = sum;
    s.score = sum * 100;
    if (any) s.save = { v: 1, st: s.best.slice() };
  }
  function open(s, i) {
    return i === 0 || s.best[i - 1] > 0;
  }
  function tune(s) {
    if (s.mode === "win") kit.music(s, FANFARE, { tempo: 112, volume: 0.3, loop: false });
    else if (s.mode !== "menu" && s.g) kit.music(s, SLOPE, { tempo: 92, volume: 0.28 });
    else kit.music(s, TUNE, { tempo: 84, volume: 0.28 });
  }
  function words(s) {
    if (s.mode === "menu") s.status = "Stars " + s.stars + " of " + N * 3;
    else s.status = "Table " + (s.lv + 1) + ": bells " + s.rung + " of " + s.bells;
  }
  function toMenu(s, fresh) {
    s.mode = "menu";
    s.drag = 0;
    var at = 0;
    while (at < N - 1 && s.best[at] > 0) at++;
    s.pick = fresh || s.best[s.lv] > 0 ? at : s.lv;
    TW.to(s, "menu", 0, 1, 0.4, "out");
    tune(s);
    words(s);
    return s;
  }
  function load(s, i) {
    var L = LEVELS[i];
    s.lv = i;
    s.level = i + 1;
    s.balls = [mk(L.m[0], L.m[1], R, 0, 1)];
    (L.st || []).forEach(function (q) { s.balls.push(mk(q[0], q[1], 9, 3, 2.6)); });
    L.b.forEach(function (q) { s.balls.push(mk(q[0], q[1], 8, 1, 0)); });
    (L.sp || []).forEach(function (q) { s.balls.push(mk(q[0], q[1], 9, 2, 0)); });
    s.boxes = (L.w || []).map(function (q) { return { x: OX + q[0], y: OY + q[1], w: q[2], h: q[3] }; });
    s.pits = (L.p || []).map(function (q) { return { x: OX + q[0], y: OY + q[1], r: q[2] || 11 }; });
    s.g = L.g || 0;
    s.used = 0;
    s.shots = L.par + (i > 5 ? 3 : 2);
    s.rung = 0;
    s.bells = L.b.length;
    s.mode = "aim";
    s.t0 = s.t;
    s.pk = "";
    s.path = [];
    s.imp = null;
    s.trail = [];
    s.sq = 0;
    s.done = 0;
    s.drag = 0;
    s.live = 0;
    s.kh = 0;
    s.uh = 0;
    s.ang = -90;
    s.pw = 12;
    TW.to(s, "in", 0, 1, 0.5, "back");
    tune(s);
    words(s);
    return s;
  }
  function start(rand, saved) {
    var s = { score: 0, over: false, won: false, t: 0, best: [], stars: 0, mode: "menu", pick: 0, lv: 0, level: 1, balls: [], boxes: [], pits: [], path: [], trail: [] };
    var st = saved && typeof saved === "object" && Array.isArray(saved.st) ? saved.st : [];
    var any = false;
    for (var i = 0; i < N; i++) {
      var v = Math.floor(Number(st[i]));
      v = v >= 1 && v <= 3 && (i === 0 || s.best[i - 1] > 0) ? v : 0;
      s.best.push(v);
      if (v) any = true;
    }
    tally(s);
    load(s, 0);
    if (any) toMenu(s, true);
    return s;
  }

  // One step of the table. The same for the real balls and for the copy that draws the dotted line.
  function advance(list, boxes, g) {
    var fast = 0, calm = true, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].still) continue;
      fast = Math.max(fast, Math.abs(list[i].vx) + Math.abs(list[i].vy));
      if (Math.abs(list[i].vy) > 3) calm = false;
    }
    // The felt grips a slow ball, so a shot ends soon after it has nothing left to do.
    var hits = B.step(list, { gravity: g, bounce: 0.82, drag: fast < 80 && (!g || calm) ? 0.95 : 0.6, bounds: FIELD, boxes: boxes });
    for (i = 0; i < hits.length; i++) {
      var h = hits[i];
      if (typeof h.b !== "number" || list[h.b].k !== 2) continue;
      // A spring post kicks: the ball leaves faster than it came.
      var a = list[h.a], v = Math.sqrt(a.vx * a.vx + a.vy * a.vy) || 1, to = Math.min(VMAX, Math.max(v * 1.3, 300));
      a.vx *= to / v;
      a.vy *= to / v;
    }
    return hits;
  }
  function aimAt(m, s) {
    var v = VMIN + (VMAX - VMIN) * (s.pw / 20);
    m.vx = Math.cos(s.ang * RAD) * v;
    m.vy = Math.sin(s.ang * RAD) * v;
  }
  function predict(s) {
    var key = s.ang + "," + s.pw;
    if (s.pk === key) return;
    s.pk = key;
    var list = s.balls.map(function (b) { return { x: b.x, y: b.y, r: b.r, vx: 0, vy: 0, m: b.m, still: b.still, k: b.k }; });
    aimAt(list[0], s);
    var out = [], end = 84, n, j;
    s.imp = null;
    for (n = 1; n <= end; n++) {
      var hits = advance(list, s.boxes, s.g);
      if (!s.imp) for (j = 0; j < hits.length; j++) if (hits[j].a === 0 && hits[j].speed > 12) {
        s.imp = [list[0].x, list[0].y];
        end = Math.min(end, n + (s.lv < 2 ? 26 : 15));
      }
      if (n % 3 === 0) out.push(list[0].x, list[0].y);
    }
    s.path = out;
  }
  function shoot(s) {
    var m = s.balls[0];
    aimAt(m, s);
    s.sx = m.x;
    s.sy = m.y;
    s.used++;
    s.mode = "roll";
    s.rt = 0;
    s.calm = 0;
    s.drag = 0;
    s.live = 0;
    kit.sfx(s, "shoot", { pitch: 0.7 + s.pw / 25 });
    FX.burst(s, m.x, m.y, { colour: C.dot, count: 6, speed: 1.6, size: 1.5, seconds: 0.3, angle: (s.ang + 180) * RAD, spread: 1.2 });
    return s;
  }
  function ringBell(s, o, v) {
    if (o.lit) {
      if (v > 22) {
        o.z = 14;
        kit.sfx(s, "blip", { pitch: clamp(0.7 + v / 400, 0.5, 2) });
      }
      return;
    }
    o.lit = 1;
    o.z = 34;
    s.rung++;
    kit.sfx(s, "coin", { pitch: NOTES[(s.rung - 1) % 6] * clamp(0.9 + v / 2800, 0.9, 1.1) });
    FX.burst(s, o.x, o.y, { colours: [C.lit, C.gold, "#ffffff"], count: 16, speed: 2.4, size: 2, seconds: 0.55 });
    FX.pop(s, o.x, o.y - 12, s.rung + "/" + s.bells, { colour: C.gold, size: 11, seconds: 0.7 });
    if (s.rung === s.bells) {
      s.done = 42;
      FX.flash(s, C.lit, 0.4);
      s.balls.forEach(function (q) { if (q.k === 1) q.z = 34; });
    }
    words(s);
  }
  function settle(s) {
    s.balls.forEach(function (b) {
      b.vx = 0;
      b.vy = 0;
    });
  }
  function clear(s) {
    var par = LEVELS[s.lv].par;
    s.got = s.used <= par ? 3 : s.used <= par + 1 ? 2 : 1;
    if (s.got > s.best[s.lv]) s.best[s.lv] = s.got;
    tally(s);
    settle(s);
    s.trail = [];
    s.mode = "clear";
    s.ct = 0;
    s.pick = 0;
    TW.to(s, "panel", 0, 1, 0.45, "back");
    kit.sfx(s, "win");
    return s;
  }
  function roll(s) {
    var m = s.balls[0], vx0 = m.vx, vy0 = m.vy, i, j;
    var hits = advance(s.balls, s.boxes, s.g);
    var loud = 0, kind = "";
    for (i = 0; i < hits.length; i++) {
      var h = hits[i], a = s.balls[h.a], o = typeof h.b === "number" ? s.balls[h.b] : null, v = h.speed;
      if (o && o.k === 1) ringBell(s, o, v);
      if (v < 22) continue;
      if (o && o.k === 2) {
        o.z = 14;
        kit.sfx(s, "jump", { pitch: clamp(0.8 + v / 500, 0.5, 2) });
        FX.burst(s, o.x, o.y, { colours: [C.spring, C.springHi], count: 9, speed: 2.2, seconds: 0.35 });
      }
      var px = o ? a.x + ((o.x - a.x) * a.r) / (a.r + o.r) : a.x, py = o ? a.y + ((o.y - a.y) * a.r) / (a.r + o.r) : a.y;
      if (h.a === 0) {
        s.sq = clamp(v / 420, 0.2, 0.62);
        s.sa = Math.atan2(m.vy - vy0, m.vx - vx0);
        if (!o) {
          px = m.x - Math.cos(s.sa) * R;
          py = m.y - Math.sin(s.sa) * R;
        }
      }
      if (v > loud && !(o && o.k)) {
        loud = v;
        kind = o || a.k === 3 ? "hit" : "tick";
      }
      if (v > 70) FX.burst(s, px, py, { colours: [C.spark, "#ffffff"], count: Math.min(12, 3 + Math.floor(v / 70)), speed: 1 + v / 260, size: 1.6, seconds: 0.3 });
      // Only a hard knock shakes the table.
      if (v > 400) FX.shake(s, Math.min(5, v / 110), 0.18);
    }
    if (kind) kit.sfx(s, kind, { pitch: clamp(0.55 + loud / 380, 0.5, 2) });
    s.trail.push(m.x, m.y);
    if (s.trail.length > 18) s.trail.splice(0, 2);
    for (i = s.balls.length - 1; i >= 0; i--) {
      var b = s.balls[i];
      if (b.still) continue;
      for (j = 0; j < s.pits.length; j++) {
        var p = s.pits[j];
        if (kit.dist(b.x, b.y, p.x, p.y) >= p.r - 2) continue;
        if (i === 0) {
          if (s.done) break;
          s.mode = "sink";
          s.sk = 26;
          s.hx = p.x;
          s.hy = p.y;
          m.vx = 0;
          m.vy = 0;
          kit.sfx(s, "lose", { pitch: 1.3 });
        } else {
          s.balls.splice(i, 1);
          kit.sfx(s, "boom", { pitch: 0.7 });
          FX.burst(s, p.x, p.y, { colours: [C.stone, C.stoneHi], count: 10, speed: 1.6, seconds: 0.4 });
        }
        break;
      }
    }
    s.rt++;
    if (s.done > 0) {
      s.done--;
      if (!s.done) return clear(s);
    } else if (s.mode === "roll") {
      s.calm = B.rest(s.balls, 6) ? s.calm + 1 : 0;
      if (s.calm >= 10 || s.rt > 560) {
        settle(s);
        s.trail = [];
        if (s.used >= s.shots) {
          s.mode = "fail";
          s.ct = 0;
          s.pick = 0;
          TW.to(s, "panel", 0, 1, 0.45, "back");
          kit.sfx(s, "lose");
        } else {
          s.mode = "aim";
          s.pk = "";
        }
      }
    }
    return s;
  }
  function sink(s) {
    var m = s.balls[0];
    s.sk--;
    m.x += (s.hx - m.x) * 0.25;
    m.y += (s.hy - m.y) * 0.25;
    if (s.done > 0) {
      s.done--;
      if (!s.done) {
        m.x = s.sx;
        m.y = s.sy;
        return clear(s);
      }
    }
    if (s.sk <= 0) {
      m.x = s.sx;
      m.y = s.sy;
      s.trail = [];
      s.mode = "roll";
      s.calm = 0;
      TW.to(s, "back", 0, 1, 0.3, "back");
      FX.pop(s, m.x, m.y - 12, "Shot lost", { colour: C.spring, size: 10 });
    }
    return s;
  }
  function aim(s, input) {
    var p = input.pointer || {};
    if (p.hit) {
      if (kit.pointer.inside(p, LBTN)) {
        kit.sfx(s, "blip");
        return toMenu(s);
      }
      s.drag = 1;
      s.live = 0;
    }
    if (s.drag) {
      var dx = p.fromX - p.x, dy = p.fromY - p.y, d = Math.sqrt(dx * dx + dy * dy);
      s.dg = [p.fromX, p.fromY, p.x, p.y];
      if (p.down || p.up) {
        s.live = d >= 8 ? 1 : 0;
        if (s.live) {
          s.ang = Math.atan2(dy, dx) / RAD;
          s.pw = clamp((d - 8) / 4, 0, 20);
        }
      }
      if (!p.down) {
        s.drag = 0;
        if (p.up && s.live) return shoot(s);
        s.live = 0;
      }
    }
    var turn = (input.right || input.hit.right ? 1 : 0) - (input.left || input.hit.left ? 1 : 0);
    if (turn) {
      s.kh = s.kd === turn ? s.kh + 1 : 1;
      s.kd = turn;
      if (s.kh === 1 || (s.kh > 16 && (s.kh > 50 || s.kh % 2 === 0))) {
        s.ang = turn > 0 ? Math.floor(s.ang) + 1 : Math.ceil(s.ang) - 1;
        if (s.ang > 180) s.ang -= 360;
        if (s.ang <= -180) s.ang += 360;
      }
    } else s.kh = 0;
    var more = (input.up || input.hit.up ? 1 : 0) - (input.down || input.hit.down ? 1 : 0);
    if (more) {
      s.uh = s.ud === more ? s.uh + 1 : 1;
      s.ud = more;
      if (s.uh === 1 || (s.uh > 16 && s.uh % 4 === 0)) s.pw = more > 0 ? Math.min(20, Math.floor(s.pw) + 1) : Math.max(0, Math.ceil(s.pw) - 1);
    } else s.uh = 0;
    if (input.hit.a) return shoot(s);
    predict(s);
    return s;
  }
  function menu(s, input) {
    var was = s.pick, i = UI.pick(s, input, MBOX, { cols: 5 });
    if (s.pick !== was) kit.sfx(s, "blip", { pitch: 1.2 });
    if (i < 0) return s;
    if (open(s, i)) {
      kit.sfx(s, "power");
      return load(s, i);
    }
    kit.sfx(s, "hit", { pitch: 0.6 });
    FX.pop(s, W / 2, 246, "Clear table " + i + " first", { colour: C.gold, size: 11, rise: 8, seconds: 1 });
    return s;
  }
  function pbox(n) {
    return UI.grid({ x: 50, y: 196, w: 180, h: 24 }, n, 1, 6);
  }
  function panel(s, input) {
    var won = s.mode === "clear", i;
    s.ct++;
    if (won) for (i = 0; i < s.got; i++) if (s.ct === 22 + i * 15) {
      kit.sfx(s, "coin", { pitch: NOTES[i * 2] });
      FX.burst(s, 104 + i * 36, 150, { colours: [C.gold, "#ffffff"], count: 12, speed: 2, seconds: 0.5 });
    }
    if (s.ct < (won ? 22 + s.got * 15 : 24)) return s;
    var was = s.pick;
    i = UI.pick(s, input, pbox(won ? 3 : 2));
    if (s.pick !== was) kit.sfx(s, "blip", { pitch: 1.2 });
    if (i < 0) return s;
    kit.sfx(s, "power");
    if (!won) i++;
    if (i === 2) return toMenu(s);
    if (i === 1) return load(s, s.lv);
    if (s.lv < N - 1) return load(s, s.lv + 1);
    s.mode = "win";
    s.wt = 0;
    TW.to(s, "win", 0, 1, 0.6, "back");
    tune(s);
    return s;
  }
  function step(s, input, rand) {
    FX.step(s);
    TW.step(s);
    s.t++;
    if (s.sq > 0.01) s.sq *= 0.84;
    for (var i = 0; i < s.balls.length; i++) if (s.balls[i].z > 0) s.balls[i].z--;
    if (s.mode === "menu") return menu(s, input);
    if (s.mode === "aim") return aim(s, input);
    if (s.mode === "roll") return roll(s);
    if (s.mode === "sink") return sink(s);
    if (s.mode === "win") {
      s.wt++;
      if (s.wt % 12 === 1 && s.wt < 200) {
        FX.burst(s, 30 + rand() * 220, 60 + rand() * 170, { colours: [C.gold, C.spring, C.swirl, "#ffffff"], count: 22, speed: 2.6, size: 2.2, gravity: 0.05, seconds: 0.9 });
        kit.sfx(s, "coin", { pitch: NOTES[Math.floor(s.wt / 12) % 6] });
      }
      if (s.wt > 230) {
        s.over = true;
        s.won = true;
      }
      return s;
    }
    return panel(s, input);
  }

  // ---- Drawing ----

  function star(out, x, y, r, col) {
    var p = ["poly", col];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
      p.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    out.push(p);
  }
  function ring(out, x, y, r, col, w) {
    for (var i = 0; i < 12; i++) {
      var a = (i * Math.PI) / 6, b = ((i + 1) * Math.PI) / 6;
      out.push(["line", x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, col, w]);
    }
  }
  function stars(out, x, y, r, gap, n, on, off) {
    for (var i = 0; i < 3; i++) {
      if (i < n) star(out, x + (i - 1) * gap, y, r, on);
      else out.push(["circle", x + (i - 1) * gap, y, r * 0.32, off]);
    }
  }
  // One of the eight pieces of the picture "bits", 40 units a side, drawn round x, y.
  function bit(out, i, x, y, kx, ky, a) {
    ky = ky || kx;
    out.push(SH.image("bits", x - 20 * kx, y - 20 * ky, 40 * kx, 40 * ky, a, { x: (i % 4) * 128, y: i > 3 ? 128 : 0, w: 128, h: 128 }));
  }
  function table(out, s) {
    out.push(["rect", OX - 9, OY - 9, FW + 18, FH + 18, C.rail, 11], ["rect", OX, OY, FW, FH, C.felt, 2], SH.image(ART, 0, OY - 12, 280, 288));
    // A tilted table is darker downhill; a table warms up as its bells ring.
    if (s.g) out.push(SH.grad(OX, OY, FW, FH, C.lamp + "1c", C.shade + (light ? "38" : "70"), 2));
    if (s.rung) out.push(SH.glow(OX + FW / 2, OY + FH / 2, 170, C.lit, (light ? 0.18 : 0.16) * (s.rung / s.bells) + (s.done > 0 ? s.done / 140 : 0)));
  }
  function marble(out, x, y, k, s) {
    var sq = s.sq > 0.02 ? s.sq : 0, ca = Math.cos(s.sa || 0), sa = Math.sin(s.sa || 0), ra = k * (1 - 0.4 * sq), rb = k * (1 + 0.28 * sq);
    var kx = ra * ca * ca + rb * sa * sa, ky = ra * sa * sa + rb * ca * ca, ph = (x + y) * 0.13, ux = Math.cos(ph) * 2.3, uy = Math.sin(ph * 0.7) * 2.3;
    out.push(SH.glow(x + 2.5 * k, y + 3.5 * k, 15 * k, C.swirl, light ? 0.3 : 0.4));
    bit(out, 4, x, y, kx, ky);
    // The coloured twist inside the glass turns as the marble rolls.
    out.push(["circle", x + ux * kx, y + uy * ky, 3 * k, C.swirl], ["circle", x - ux * 0.9 * kx, y - uy * 0.9 * ky, 1.9 * k, C.deep], ["circle", x + ux * 1.2 * kx, y + uy * 1.2 * ky, 1.3 * k, "#ffffffc0"]);
    bit(out, 5, x, y, kx, ky);
  }
  function things(out, s) {
    var k = TW.at(s, "in", 1), i, b, t = s.t;
    if (s.g) for (i = 0; i < 12; i++) {
      var cx = OX + 50 + (i % 3) * 78, cy = OY + 6 + ((Math.floor(i / 3) * 63 + (i % 3) * 21 + t * 0.35) % (FH - 12));
      out.push(["line", cx - 7, cy - 4, cx, cy + 3, C.dot + "30", 2], ["line", cx + 7, cy - 4, cx, cy + 3, C.dot + "30", 2]);
    }
    s.pits.forEach(function (p) {
      out.push(["circle", p.x, p.y, p.r, C.pit]);
      bit(out, 6, p.x, p.y, p.r / 11);
    });
    s.boxes.forEach(function (q) {
      out.push(["rect", q.x + 2, q.y + 3.5, q.w, q.h, C.shade + "40", 4], ["rect", q.x + 1, q.y + 2, q.w, q.h, C.shade + "50", 3]);
    });
    s.boxes.forEach(function (q) {
      out.push(["rect", q.x, q.y, q.w, q.h, C.wallD, 3], SH.grad(q.x + 0.7, q.y + 0.7, q.w - 1.4, q.h - 2, C.wallHi, C.wall, 2.4), ["rect", q.x + 2, q.y + 1.6, q.w - 4, 1.3, C.lamp + "70", 0.6]);
    });
    for (i = 1; i < s.balls.length; i++) {
      b = s.balls[i];
      var z = b.z > 0 ? b.z : 0;
      if (b.k === 1) {
        var wob = z ? Math.sin(z * 1.3) * z * 0.05 : 0, r = b.r * k;
        if (b.lit) {
          // Light on the felt: a steady pool that breathes, and a flare that fades after the strike.
          out.push(SH.glow(b.x, b.y, 30 + Math.sin(t * 0.09 + i) * 3, C.lit, light ? 0.5 : 0.34));
          if (z) out.push(SH.glow(b.x, b.y, 26 + z * 1.3, C.flare, z / 40));
          for (var q = 0; q < 6; q++) {
            var an = (q * Math.PI) / 3 + t * 0.02;
            out.push(["line", b.x + Math.cos(an) * (r + 2.5), b.y + Math.sin(an) * (r + 2.5), b.x + Math.cos(an) * (r + 6), b.y + Math.sin(an) * (r + 6), C.gold, 1.6]);
          }
          if (z > 4) ring(out, b.x, b.y, r + (34 - z) * 0.9, C.lit + ALPHA[Math.min(7, Math.floor((34 - z) / 4))], 1.5);
        }
        bit(out, b.lit ? 1 : 0, b.x + wob * 2, b.y, k * (1 + (b.lit ? z * 0.004 : 0)));
      } else if (b.k === 2) {
        if (z) out.push(SH.glow(b.x, b.y, 18 + z, C.spring, z / 16));
        bit(out, 2, b.x, b.y, k * (1 + z * 0.025));
      } else bit(out, 3, b.x, b.y, 1);
    }
  }
  function hud(out, s) {
    var L = LEVELS[s.lv], par = L.par, n = s.mode === "aim" ? s.used + 1 : Math.max(1, s.used), i;
    out.push(["text", 12, 12, s.lv + 1 + ". " + L.n, "fg", 11, "left"]);
    out.push(["rect", LBTN.x, LBTN.y, LBTN.w, LBTN.h, "card2", 5], ["text", LBTN.x + LBTN.w / 2, LBTN.y + 8, "Tables", "fg", 8]);
    out.push(["text", 12, 27, "Shots", "muted", 9, "left"]);
    for (i = 0; i < s.shots; i++) {
      out.push(["circle", 47 + i * 10, 27, 3.6, i >= s.used ? C.rim : "line"]);
      if (i >= s.used) out.push(["circle", 47 + i * 10, 27, 2.7, C.marble], ["circle", 47.6 + i * 10, 27.5, 1.2, C.swirl]);
    }
    out.push(["text", 158, 27, "Bells " + s.rung + "/" + s.bells, "muted", 9]);
    stars(out, 252, 26.5, 5.5, 13, n <= par ? 3 : n <= par + 1 ? 2 : 1, C.gold, "muted");
    out.push(["text", 12, 320, "Power", "muted", 8, "left"], ["rect", 42, 316, 62, 8, "card2", 4], ["rect", 42, 316, Math.max(8, 62 * (0.1 + 0.9 * s.pw / 20)), 8, "a1", 4]);
    out.push(["text", W - 12, 320, L.h, "muted", 8, "right"]);
  }
  function aimUi(out, s) {
    var m = s.balls[0], a = s.ang * RAD, ca = Math.cos(a), sa = Math.sin(a), i;
    for (i = 0; i < s.path.length; i += 2) out.push(["circle", s.path[i], s.path[i + 1], 1.7, C.dot + ALPHA[Math.min(7, Math.floor(i / 8))]]);
    if (s.imp) ring(out, s.imp[0], s.imp[1], R, C.dot + "a0", 1.2);
    var back = 9 + s.pw * 1.5;
    out.push(["line", m.x - ca * R, m.y - sa * R, m.x - ca * (R + back), m.y - sa * (R + back), C.gold, 3], ["circle", m.x - ca * (R + back), m.y - sa * (R + back), 3.6, C.gold], ["circle", m.x - ca * (R + back), m.y - sa * (R + back), 1.6, C.rim]);
    out.push(["poly", C.gold, m.x + ca * (R + 12), m.y + sa * (R + 12), m.x + ca * (R + 4) - sa * 4, m.y + sa * (R + 4) + ca * 4, m.x + ca * (R + 4) + sa * 4, m.y + sa * (R + 4) - ca * 4]);
    if (s.drag && s.dg) {
      out.push(["line", s.dg[0], s.dg[1], s.dg[2], s.dg[3], C.dot + "70", 1.5]);
      ring(out, s.dg[0], s.dg[1], 5, C.dot + "b0", 1.2);
      out.push(["circle", s.dg[2], s.dg[3], 9, C.dot + "30"]);
    } else if (s.lv === 0 && s.used === 0) {
      // The first table shows the pull once: a ghost finger that draws back and lets go.
      var u = (s.t % 130) / 130, pull = u < 0.55 ? kit.ease.inOut(u / 0.55) * 52 : u < 0.75 ? 52 : 0, gx = OX + 204, gy = OY + 118;
      ring(out, gx, gy, 5, C.dot + "b0", 1.2);
      if (pull) out.push(["line", gx, gy, gx, gy + pull, C.dot + "80", 1.5], ["circle", gx, gy + pull, 8, C.dot + "40"], ["circle", gx, gy + pull, 4, C.dot + "90"]);
      out.push(["text", OX + 66, OY + 130, "Pull back anywhere,", C.dot, 9], ["text", OX + 66, OY + 143, "then let go", C.dot, 9]);
    }
  }
  function panelUi(out, s) {
    var won = s.mode === "clear", k = TW.at(s, "panel", 1), L = LEVELS[s.lv], i;
    out.push(["rect", 0, 0, W, H, "#00000070"]);
    var w = 208 * k, h = 140 * k;
    out.push(["rect", 140 - w / 2, 162 - h / 2, w, h, "line", 13], ["rect", 142 - w / 2, 164 - h / 2, w - 4, h - 4, "card", 11]);
    if (k < 0.9) return;
    out.push(["text", 140, 114, won ? (s.lv === N - 1 ? "Last table clear!" : "Table clear!") : "Out of shots", "fg", 15]);
    if (won) {
      for (i = 0; i < 3; i++) {
        var age = s.ct - (22 + i * 15);
        if (i < s.got && age >= 0) {
          out.push(SH.glow(104 + i * 36, 148, 24, C.gold, Math.min(0.5, age / 16)));
          bit(out, 7, 104 + i * 36, 148, age < 8 ? kit.ease.back(age / 8) : 1);
        }
        else ring(out, 104 + i * 36, 148, 6, "muted", 1.2);
      }
      out.push(["text", 140, 178, s.used + (s.used === 1 ? " shot" : " shots") + ". Three stars: " + L.par + " or fewer", "muted", 8.5]);
    } else {
      out.push(["text", 140, 146, s.rung + " of " + s.bells + " bells rung", "fg", 11], ["text", 140, 170, "Watch the dotted line, then try again", "muted", 8.5]);
    }
    if (s.ct >= (won ? 22 + s.got * 15 : 24)) UI.buttons(pbox(won ? 3 : 2), won ? [s.lv === N - 1 ? "Finish" : "Next", "Again", "Tables"] : ["Again", "Tables"], s.pick, { size: 10 }).forEach(function (q) { out.push(q); });
  }
  function menuUi(out, s) {
    var k = TW.at(s, "menu", 1), i;
    out.push(["rect", 4, 6, W - 8, H - 12, C.rail, 12], ["rect", 13, 16, W - 26, H - 32, C.felt, 4], SH.image(ART, 0, 3, 280, 324), SH.glow(140, 60, 120, C.lamp, light ? 0.5 : 0.16));
    out.push(["text", 140, 42 - (1 - k) * 10, "Marble Chimes", C.dot, 20], ["text", 140, 62, "Ring every bell. Fewer shots, more stars.", C.dot + "c0", 8.5]);
    for (i = 0; i < 5; i++) {
      var bx = 76 + i * 32, by = 84 + Math.sin(s.t * 0.05 + i) * 1.5;
      bit(out, i < 3 ? 1 : 0, bx, by, 0.85);
    }
    UI.buttons(MBOX, null, s.pick).forEach(function (q) { out.push(q); });
    MBOX.forEach(function (b, j) {
      var on = j === s.pick, ok = open(s, j), ink = on ? "ink" : ok ? "fg" : "muted", mx = b.x + b.w / 2;
      out.push(["text", mx, b.y + 19, String(j + 1), ink, 15]);
      if (ok) stars(out, mx, b.y + 41, 4.6, 11, s.best[j], on ? "ink" : C.gold, ink);
      else out.push(["rect", mx - 5, b.y + 38, 10, 8, ink, 2], ["line", mx - 3, b.y + 38, mx - 3, b.y + 34.5, ink, 1.6], ["line", mx + 3, b.y + 38, mx + 3, b.y + 34.5, ink, 1.6], ["line", mx - 3, b.y + 34.5, mx + 3, b.y + 34.5, ink, 1.6]);
    });
    star(out, 96, 246, 7, C.gold);
    out.push(["text", 108, 247, s.stars + " of " + N * 3 + " stars", C.dot, 11, "left"]);
    out.push(["text", 140, 272, s.stars === N * 3 ? "Perfect: every table in three stars" : "Tap a table, or arrows and Space", C.dot + "c0", 8.5]);
    out.push(["text", 140, 296, LEVELS[s.pick].n + (open(s, s.pick) ? "" : " (locked)"), C.dot, 10]);
  }
  function draw(s) {
    var out = [["rect", 0, 0, W, H, "bg"]], i;
    if (s.mode === "menu") {
      menuUi(out, s);
      return FX.draw(s, out);
    }
    table(out, s);
    things(out, s);
    for (i = 0; i < s.trail.length; i += 2) out.push(SH.glow(s.trail[i], s.trail[i + 1], 4 + i * 0.45, C.swirl, 0.12 + i * 0.03));
    var m = s.balls[0], age = s.t - s.t0;
    if (s.mode === "aim") aimUi(out, s);
    marble(out, m.x, m.y, s.mode === "sink" ? Math.max(0.05, s.sk / 26) : TW.at(s, "back", 1) * Math.min(1, TW.at(s, "in", 1) + 0.2), s);
    if (age < 64 && s.mode !== "clear" && s.mode !== "fail") out.push(["text", 140, OY + 96 - Math.min(1, age / 14) * 6, "Table " + (s.lv + 1), C.dot + ALPHA[Math.max(0, Math.floor((age - 32) / 4))], 15]);
    hud(out, s);
    if (s.mode === "clear" || s.mode === "fail") panelUi(out, s);
    if (s.mode === "win") {
      var k = TW.at(s, "win", 1);
      out.push(["rect", 0, 0, W, H, "#00000070"], SH.glow(140, 92, 130, C.gold, 0.3 + 0.08 * Math.sin(s.t * 0.1)), ["text", 140, 84, "Every bell rings!", "#ffffff", 20 * k]);
      star(out, 96, 110, 9, C.gold);
      out.push(["text", 110, 111, s.stars + " of " + N * 3 + " stars", "#ffffff", 13, "left"]);
    }
    return FX.draw(s, out);
  }
  // The demo: a proven three-star line for every table, as [angle, power] pairs, played with the same keys as a
  // person: turn, set the power, wait a beat, shoot.
  var PLAN = [[-90, 6], [-150, 12], [-149, 12, -147, 3], [-41, 3, 42, 18], [-144, 6, -130, 12], [-92, 20, -105, 20], [-88, 18, -126, 18], [80, 20, -154, 15, -159, 20], [-45, 15, -114, 15, 1, 3], [-157, 15, 60, 18, -135, 15]];
  function bot(s) {
    var w = {};
    if (s.mode === "menu" || s.mode === "clear" || s.mode === "fail") return kit.bot.pulse(s, { a: true });
    if (s.mode !== "aim") return w;
    var p = PLAN[s.lv], i = 2 * Math.min(s.used, p.length / 2 - 1), d = ((p[i] - s.ang + 540) % 360) - 180, id = s.lv * 9 + s.used;
    if (s.botId !== id) {
      s.botId = id;
      s.botW = 0;
    }
    s.botW++;
    if (s.botW < 24) return w;
    if (d) w[d > 0 ? "right" : "left"] = true;
    else if (s.pw !== p[i + 1]) w[p[i + 1] > s.pw ? "up" : "down"] = true;
    else if (s.botW > 44) w.a = true;
    if (w.left || w.right || w.up || w.down) s.botW = 25;
    return w;
  }
  return {
    width: W,
    height: H,
    controls: ["left", "up", "down", "right", "a"],
    action: "Shoot",
    help: "Drag back anywhere on the table and let go to shoot, or aim with left and right, set the power with up and down, and press Shoot. Ring every bell.",
    pointer: true,
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
