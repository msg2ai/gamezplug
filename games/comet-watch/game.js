// Comet Watch: an observatory on a hill keeps the town below safe from a field of space rocks drifting down. Slide the
// telescope, fire light beams, and break up every rock before the field reaches the hill. Rocks throw embers back; a
// falling star gives two beams at once for a while, and a comet crossing the sky is worth a bonus.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/comet-watch, MIT). The HUD shows the
// lives and the wave (state.lives, state.level). 2.0 redraws the whole game with the kit's gradients, glows and rings
// (kit 2.2), adds the comet, and plays a tune that speeds up as the field thins out: a full example of kit.fx,
// kit.sfx and kit.music. On an older kit the game still plays, drawn plainly and without the tune.
function game(ctx) {
  var kit = ctx.kit;
  var fx = kit.fx;
  var W = 240;
  var H = 300;
  var GROUND = 272;
  var light = ctx && ctx.mode === "light";
  var P = light
    ? { sky: "#cfe0f7", sky1: "#9fbdea", sky2: "#e9d9ee", sky3: "#ffd9c2", star: "#6f86b8", neb1: "#b68cff33", neb2: "#5fd0e033", far: "#a9b6d6", near: "#8795bd", hill1: "#8fbf78", hill2: "#5f9457", town: "#5b6788", roof: "#3f4a68", dome1: "#ffffff", dome2: "#c9d2e6", base1: "#dfe4f0", base2: "#aab3cb", ink: "#33415c", gold: "#a86a00", text: "#2b3a5e" }
    : { sky: "#070a1f", sky1: "#04061a", sky2: "#151b4d", sky3: "#43275f", star: "#dbe4ff", neb1: "#7a4cff2e", neb2: "#22c3d626", far: "#1d2350", near: "#141a3c", hill1: "#2c5a3c", hill2: "#12281c", town: "#2b3355", roof: "#1b2140", dome1: "#f3f6ff", dome2: "#9aa6c6", base1: "#c9d1e6", base2: "#6f7b9c", ink: "#0b1022", gold: "#ffe066", text: "#fff6b0" };
  var KINDS = [
    { fill: "#b9dcff", edge: "#5f8fc4", lit: "#eef8ff", glow: "#7fc8ff", pts: 30 }, // ice
    { fill: "#b9977a", edge: "#6b4f3c", lit: "#e2c6a8", glow: "", pts: 20 }, // stone
    { fill: "#f08a4b", edge: "#9a4420", lit: "#ffd08a", glow: "#ff7a2e", pts: 10 }, // ember rock
  ];
  // The tune: four bars in A minor, a sixteenth to a token (kit.song).
  var SONG = kit.song
    ? kit.song({
        bpm: 126,
        tracks: [
          { wave: "triangle", volume: 0.2, notes: "A2 . A2 . A3 . A2 . A2 . A2 . A3 . G2 . | F2 . F2 . F3 . F2 . F2 . F2 . F3 . E2 . | C3 . C3 . C4 . C3 . C3 . C3 . C4 . B2 . | G2 . G2 . G3 . G2 . G2 . G3 . B2 . D3 ." },
          { wave: "square", volume: 0.045, notes: "A4 C5 E5 C5 A4 C5 E5 A5 A4 C5 E5 C5 A4 C5 E5 C5 | F4 A4 C5 A4 F4 A4 C5 F5 F4 A4 C5 A4 F4 A4 C5 A4 | C5 E5 G5 E5 C5 E5 G5 C6 C5 E5 G5 E5 C5 E5 G5 E5 | G4 B4 D5 B4 G4 B4 D5 G5 G4 B4 D5 B4 G5 D5 B4 G4" },
          { wave: "sawtooth", volume: 0.05, notes: "E5 - - - . . D5 - E5 - - - . . A5 - | - - . . G5 - F5 - E5 - C5 - . . . . | G5 - - - . . E5 - G5 - - - . . C6 - | B5 - - - A5 - G5 - D5 - - - . . . ." },
          { wave: "drums", volume: 0.2, notes: "k . h . s . h . k . h k s . h . | k . h . s . h . k k h . s . h h" },
        ],
      })
    : null;
  function ringFx(s, x, y, o) {
    if (fx.ring) fx.ring(s, x, y, o);
  }
  function glowFx(s, x, y, o) {
    if (fx.glow) fx.glow(s, x, y, o);
  }
  // Each rock's outline: 8 points around its centre, from the rock's own seed so it keeps its shape.
  function outline(seed) {
    var pts = [];
    var a = seed;
    for (var i = 0; i < 8; i++) {
      a = (a * 9301 + 49297) % 233280;
      var r = 0.72 + (a / 233280) * 0.38;
      var ang = (i / 8) * Math.PI * 2;
      pts.push(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    return pts;
  }
  function wave(s, rand) {
    s.rocks = [];
    var rows = Math.min(5, 3 + Math.floor((s.wave - 1) / 2));
    for (var r = 0; r < rows; r++)
      for (var c = 0; c < 7; c++)
        s.rocks.push({ c: c, r: r, kind: r === 0 ? 0 : r < 3 ? 1 : 2, shape: outline(Math.floor(rand() * 10000)), spin: rand() * 6, turn: (rand() - 0.5) * 0.04 });
    s.fx = 24;
    s.fy = 34;
    s.vx = 0.25 + s.wave * 0.05;
    s.drop = 0;
    s.ready = 70;
  }
  function start(rand) {
    var s = { score: 0, over: false, lives: 3, wave: 1, x: W / 2, lean: 0, kick: 0, beams: [], embers: [], stars: [], comet: null, cometIn: 600, power: 0, cool: 0, hurt: 0, t: 0, sky: [] };
    for (var i = 0; i < 54; i++) s.sky.push([Math.floor(rand() * W), Math.floor(rand() * (GROUND - 46)), rand() < 0.18 ? 1.3 : rand() < 0.5 ? 0.8 : 0.5, 1 + Math.floor(rand() * 3)]);
    wave(s, rand);
    s.status = status(s);
    return s;
  }
  function status(s) {
    s.level = s.wave;
    return "Wave " + s.wave + (s.power > 0 ? " · two beams" : "");
  }
  function pos(s, k) {
    return { x: s.fx + k.c * 28, y: s.fy + k.r * 24 };
  }
  function shatter(s, x, y, kind) {
    fx.burst(s, x, y, { colours: [kind.fill, kind.edge, kind.lit], count: 12, speed: 1.9, gravity: 0.06, seconds: 0.6, size: 2.4, glow: Boolean(kind.glow) });
    fx.burst(s, x, y, { colour: "#fff6b0", count: 6, speed: 3, seconds: 0.3, kind: "spark" });
    ringFx(s, x, y, { colour: kind.glow || "#fff6b0", radius: 20, width: 2, seconds: 0.35 });
    glowFx(s, x, y, { colour: kind.glow || "#fff1c2", radius: 22, seconds: 0.25 });
  }
  function step(s, input, rand) {
    s.t++;
    if (s.hurt > 0) s.hurt--;
    if (s.power > 0) s.power--;
    if (s.cool > 0) s.cool--;
    if (s.kick > 0) s.kick--;
    fx.step(s);
    if (kit.music) kit.music(s, SONG, { tempo: Math.min(1.6, 0.92 + s.wave * 0.04 + (35 - s.rocks.length) / 90), volume: s.ready > 0 ? 0.6 : 1 });
    if (s.ready > 0) {
      if (s.ready === 70) kit.sfx(s, "warp");
      s.ready--;
      s.status = status(s);
      return s;
    }
    // The telescope.
    var move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    s.x = kit.clamp(s.x + move * 2.2, 14, W - 14);
    s.lean += (move * 0.38 - s.lean) * 0.2;
    if ((input.a || input.up) && s.cool === 0 && s.beams.length < (s.power ? 4 : 2)) {
      if (s.power) s.beams.push({ x: s.x - 5, y: GROUND - 22 }, { x: s.x + 5, y: GROUND - 22 });
      else s.beams.push({ x: s.x, y: GROUND - 22 });
      s.cool = 14;
      s.kick = 6;
      kit.sfx(s, kit.sounds.indexOf("laser") < 0 ? "shoot" : "laser", { pitch: s.power ? 1.25 : 1 });
    }
    s.beams = s.beams.filter(function (b) {
      b.y -= 5;
      return b.y > -10;
    });
    // The field drifts side to side and comes lower at each wall.
    var alive = s.rocks;
    var minC = 9, maxC = -1, maxR = 0;
    alive.forEach(function (k) {
      minC = Math.min(minC, k.c);
      maxC = Math.max(maxC, k.c);
      maxR = Math.max(maxR, k.r);
      k.spin += k.turn || 0.01;
    });
    var speed = s.vx * (1 + (35 - alive.length) / 25);
    s.fx += speed;
    var left = s.fx + minC * 28;
    var right = s.fx + maxC * 28;
    if (right > W - 16 || left < 16) {
      s.vx = -s.vx;
      s.fx += s.vx * 2;
      s.fy += 8;
      kit.sfx(s, "thud", { pitch: 0.8 });
    }
    // A comet crosses the top of the sky now and then: a bonus for a good shot.
    if (!s.comet) {
      if (--s.cometIn <= 0) {
        var dir = rand() < 0.5 ? 1 : -1;
        s.comet = { x: dir > 0 ? -20 : W + 20, y: 15, v: dir * (1.1 + s.wave * 0.05) };
        kit.sfx(s, "sweep");
      }
    } else {
      s.comet.x += s.comet.v;
      if (s.comet.x < -40 || s.comet.x > W + 40) {
        s.comet = null;
        s.cometIn = 700 + Math.floor(rand() * 500);
      }
    }
    // Beams against the comet and the rocks.
    for (var i = s.beams.length - 1; i >= 0; i--) {
      var b = s.beams[i];
      if (s.comet && Math.abs(b.x - s.comet.x) < 11 && Math.abs(b.y - s.comet.y) < 9) {
        s.score += 150;
        fx.burst(s, s.comet.x, s.comet.y, { colours: ["#bff3ff", "#ffffff", "#7fd6ff"], count: 22, speed: 2.6, seconds: 0.8, glow: true });
        ringFx(s, s.comet.x, s.comet.y, { colour: "#bff3ff", radius: 46, width: 3, seconds: 0.6 });
        fx.pop(s, kit.clamp(s.comet.x, 30, W - 30), s.comet.y + 16, "Comet! +150", { colour: P.text, size: 11, seconds: 1.1, rise: 8 });
        fx.flash(s, "#bff3ff", 0.25);
        kit.sfx(s, "chime");
        kit.sfx(s, "boom", { pitch: 1.6 });
        s.comet = null;
        s.cometIn = 900 + Math.floor(rand() * 500);
        s.beams.splice(i, 1);
        continue;
      }
      for (var j = 0; j < alive.length; j++) {
        var p = pos(s, alive[j]);
        if (Math.abs(b.x - p.x) < 10 && Math.abs(b.y - p.y) < 10) {
          var k = alive[j];
          var kind = KINDS[k.kind];
          s.score += kind.pts;
          shatter(s, p.x, p.y, kind);
          fx.pop(s, p.x, p.y, "+" + kind.pts, { colour: P.text, size: 9, seconds: 0.6, rise: 14 });
          kit.sfx(s, "pop", { pitch: 0.7 + kind.pts / 50 });
          kit.sfx(s, "blip", { pitch: 0.8 + kind.pts / 60 });
          alive.splice(j, 1);
          s.beams.splice(i, 1);
          if (rand() < 0.06) s.stars.push({ x: p.x, y: p.y });
          break;
        }
      }
    }
    // Embers from the lowest rock of a random column.
    if (alive.length && rand() < 0.005 + s.wave * 0.003) {
      var col = alive[Math.floor(rand() * alive.length)].c;
      var low = null;
      alive.forEach(function (k) {
        if (k.c === col && (!low || k.r > low.r)) low = k;
      });
      var lp = pos(s, low);
      s.embers.push({ x: lp.x, y: lp.y + 8 });
      kit.sfx(s, "tick", { pitch: 0.6 });
    }
    var hitMe = false;
    s.embers = s.embers.filter(function (e) {
      e.y += 1.8 + s.wave * 0.1;
      if (s.hurt === 0 && e.y > GROUND - 22 && e.y < GROUND - 4 && Math.abs(e.x - s.x) < 11) {
        hitMe = true;
        return false;
      }
      if (e.y >= GROUND) {
        fx.burst(s, e.x, GROUND - 2, { colours: ["#ffb35a", "#ff6b3d"], count: 6, speed: 1.4, gravity: 0.1, angle: -Math.PI / 2, spread: 2, seconds: 0.4 });
        return false;
      }
      return true;
    });
    s.stars = s.stars.filter(function (st) {
      st.y += 1.2;
      if (st.y > GROUND - 24 && st.y < GROUND && Math.abs(st.x - s.x) < 12) {
        s.power = 480;
        s.score += 50;
        fx.pop(s, st.x, GROUND - 34, "Two beams!", { colour: P.gold, size: 11, seconds: 1.1 });
        fx.burst(s, st.x, GROUND - 18, { colours: ["#ffe066", "#fff6b0"], count: 18, speed: 2.2, glow: true });
        ringFx(s, s.x, GROUND - 12, { colour: "#ffe066", radius: 36, width: 3, seconds: 0.6 });
        kit.sfx(s, "power");
        kit.sfx(s, "chime");
        return false;
      }
      return st.y < GROUND;
    });
    if (hitMe) {
      s.lives--;
      s.hurt = 90;
      s.embers = [];
      fx.burst(s, s.x, GROUND - 14, { colours: ["#ffd27a", "#ff9a4a", "#ff5a2a"], count: 24, speed: 2.6, gravity: 0.08, angle: -Math.PI / 2, spread: Math.PI, glow: true });
      ringFx(s, s.x, GROUND - 12, { colour: "#ff9a4a", radius: 44, width: 4, seconds: 0.5 });
      fx.shake(s, 7, 0.4);
      fx.flash(s, "#ff6b3d", 0.3);
      kit.sfx(s, "boom");
      kit.sfx(s, "hit");
      if (s.lives <= 0) s.over = true;
    }
    // The field reached the hill.
    if (alive.length && s.fy + maxR * 24 + 10 >= GROUND - 26) {
      s.lives = 0;
      s.over = true;
      for (var q = 0; q < 4; q++) fx.burst(s, 30 + q * 60, GROUND - 6, { colours: ["#ffd27a", "#ff7a2e"], count: 10, speed: 2.4, angle: -Math.PI / 2, spread: 2.4, glow: true });
      fx.shake(s, 10, 0.6);
      fx.flash(s, "#ff6b3d", 0.5);
      kit.sfx(s, "boom", { pitch: 0.7 });
    }
    if (!alive.length && !s.over) {
      s.wave++;
      s.score += 100 * s.wave;
      fx.pop(s, W / 2, 175, "Field cleared  +" + 100 * s.wave, { colour: P.gold, size: 12, seconds: 1.3 });
      for (var w = 0; w < 3; w++) fx.burst(s, 60 + w * 60, 90 + (w % 2) * 30, { colours: ["#ffe066", "#7fd6ff", "#ff9ad5"], count: 14, speed: 2.2, gravity: 0.03, seconds: 0.9, glow: true });
      kit.sfx(s, "clear");
      kit.sfx(s, "coin");
      s.beams = [];
      s.embers = [];
      wave(s, rand);
    }
    if (s.over) kit.sfx(s, "lose");
    s.status = status(s);
    return s;
  }

  // ---- The picture ----

  function sky(s, out) {
    out.push(["rect", 0, 0, W, H, P.sky]);
    out.push(["grad", 0, 0, W, 170, P.sky1, P.sky2], ["grad", 0, 170, W, GROUND - 168, P.sky2, P.sky3]);
    out.push(["glow", 46, 96, 92, P.neb1], ["glow", 196, 150, 80, P.neb2], ["glow", 132, 40, 60, P.neb1]);
    var drift = (s.x - W / 2) * 0.012;
    s.sky.forEach(function (st, i) {
      var tw = (s.t + i * 13) % 97 < 7 ? 0.45 : 1;
      var x = st[0] - drift * st[3];
      if (st[2] > 1 && !light) out.push(["glow", x, st[1], 4.5, "#bcd0ff55"]);
      out.push(["circle", x, st[1], st[2] * tw, P.star]);
    });
    // A ringed planet low in the sky, half in shadow.
    var px = 196 - drift * 5, py = 64;
    out.push(["glow", px, py, 34, light ? "#ffb98a44" : "#ff9a6a2a"]);
    ellipse(out, px, py, 25, 5.5, -0.35, light ? "#c9a58d" : "#8a6a78", 1.6, false);
    out.push(["circle", px, py, 13, "#e8a06a"], ["rect", px - 12, py - 5, 24, 2.4, "#f3c08e", 1], ["rect", px - 13, py + 2, 26, 2, "#c97c50", 1], ["circle", px + 4, py + 3, 12.5, light ? "#7a4a5a55" : "#1a0f2a99"]);
    ellipse(out, px, py, 25, 5.5, -0.35, light ? "#e6c7ae" : "#d8b6a0", 1.6, true);
    // A shooting star crosses now and then.
    var sh = s.t % 540;
    if (sh < 26 && !light) {
      var sx = 30 + ((Math.floor(s.t / 540) * 71) % 120) + sh * 3.4, sy = 20 + sh * 1.5;
      out.push(["line", sx - 22, sy - 9.6, sx, sy, "#ffffff44", 1], ["line", sx - 8, sy - 3.5, sx, sy, "#ffffffcc", 1.2], ["glow", sx, sy, 5, "#ffffffaa"]);
    }
    // Far ridges, hazy against the horizon.
    out.push(["poly", P.far, 0, GROUND - 4, 0, 236, 26, 222, 48, 232, 78, 210, 104, 228, 130, 218, 162, 234, 190, 214, 216, 229, W, 216, W, GROUND - 4]);
    out.push(["poly", P.near, 0, GROUND, 0, 250, 34, 240, 62, 252, 96, 244, 140, 256, 176, 243, 210, 254, W, 246, W, GROUND]);
    if (!light) out.push(["glow", W / 2, GROUND + 6, 150, "#ff8a5a22"]);
  }
  // A tilted ellipse outline as short lines: the planet's ring, the far half or the near half.
  function ellipse(out, cx, cy, rx, ry, tilt, colour, width, front) {
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    for (var i = 0; i < 9; i++) {
      var a0 = (front ? 0 : Math.PI) + (i / 9) * Math.PI, a1 = (front ? 0 : Math.PI) + ((i + 1) / 9) * Math.PI;
      var x0 = Math.cos(a0) * rx, y0 = Math.sin(a0) * ry, x1 = Math.cos(a1) * rx, y1 = Math.sin(a1) * ry;
      out.push(["line", cx + x0 * ct - y0 * st, cy + x0 * st + y0 * ct, cx + x1 * ct - y1 * st, cy + x1 * st + y1 * ct, colour, width]);
    }
  }
  function rock(s, out, k) {
    var p = pos(s, k);
    var kind = KINDS[k.kind];
    var y = p.y + Math.sin(s.t / 22 + k.c * 0.9) * 1.4;
    var cr = Math.cos(k.spin), sr = Math.sin(k.spin);
    var edge = ["poly", kind.edge];
    var body = ["poly", kind.fill];
    var lit = ["poly", kind.lit];
    for (var i = 0; i < k.shape.length; i += 2) {
      var rx = k.shape[i] * cr - k.shape[i + 1] * sr;
      var ry = k.shape[i] * sr + k.shape[i + 1] * cr;
      edge.push(p.x + rx * 10, y + ry * 10);
      body.push(p.x + rx * 8 - 0.7, y + ry * 8 - 0.7);
      lit.push(p.x + rx * 4.2 - 2.4, y + ry * 4.2 - 2.6);
    }
    if (kind.glow) out.push(["glow", p.x, y, k.kind === 2 ? 15 + Math.sin(s.t / 5 + k.c) * 1.5 : 14, kind.glow + (k.kind === 2 ? "66" : "4d")]);
    out.push(edge, body, lit);
    out.push(["circle", p.x + (2.5 * cr - 2 * sr), y + (2.5 * sr + 2 * cr), 1.7, kind.edge], ["circle", p.x + (-3 * cr - 3.4 * sr), y + (-3 * sr + 3.4 * cr), 1.1, kind.edge]);
  }
  function town(s, out) {
    out.push(["grad", 0, GROUND - 8, W, H - GROUND + 8, P.hill1, P.hill2]);
    out.push(["poly", P.near, 0, GROUND - 9, 0, GROUND, 60, GROUND - 6, 120, GROUND - 2, 180, GROUND - 7, W, GROUND, W, GROUND - 9]);
    if (!light) out.push(["glow", s.x, GROUND - 4, 46, "#bcd0ff22"]);
    for (var t = 0; t < 9; t++) {
      var tx = 8 + t * 26.5;
      var th = 8 + ((t * 7) % 5) * 2;
      var ty = H - th - 3;
      out.push(["rect", tx, ty, 15, th + 3, P.town, 1]);
      if (t % 3 === 1) out.push(["rect", tx + 5.5, ty - 5, 4, 5, P.town], ["poly", P.roof, tx + 3.5, ty - 5, tx + 7.5, ty - 10, tx + 11.5, ty - 5]);
      else out.push(["poly", P.roof, tx - 1.5, ty + 0.5, tx + 7.5, ty - 5, tx + 16.5, ty + 0.5]);
      var on = kit.hash ? kit.hash(t * 17 + Math.floor(s.t / 140)) > 0.16 : true;
      if (on) {
        if (!light) out.push(["glow", tx + 5, ty + 5, 7, "#ffcf6a55"]);
        out.push(["rect", tx + 3, ty + 3.5, 3.4, 3.4, "#ffd27a", 0.6]);
        if (th > 10) out.push(["rect", tx + 9, ty + 3.5, 3.4, 3.4, t % 2 ? "#ffd27a" : "#ffb35a", 0.6]);
      }
    }
  }
  function observatory(s, out) {
    if (s.hurt > 0 && s.t % 10 < 5) return;
    var x = s.x, by = GROUND - 10;
    var len = 14 - s.kick * 0.5;
    var tx = x + Math.sin(s.lean) * len, ty = by - 3 - Math.cos(s.lean) * len;
    var hot = s.power > 0;
    if (hot) out.push(["glow", x, by, 26 + Math.sin(s.t / 6) * 2, "#ffe06655"], ["ring", x, by - 1, 15 + Math.sin(s.t / 6), "#ffe06699", 1]);
    out.push(["line", x, by - 3, tx, ty, hot ? "#b8860b" : "#56617e", 6.4], ["line", x, by - 3, tx, ty, hot ? "#ffe066" : "#aeb9d4", 4]);
    out.push(["circle", tx, ty, 2.6, hot ? "#fff6b0" : "#7fd6ff"]);
    if (s.kick > 0) out.push(["glow", tx, ty - 2, 5 + s.kick * 2.2, hot ? "#ffe066cc" : "#bff3ffcc"]);
    out.push(["circle", x, by, 10, P.dome2], ["circle", x - 1.6, by - 1.8, 7.6, P.dome1], ["line", x, by - 1, x + Math.sin(s.lean) * 9, by - 1 - Math.cos(s.lean) * 9, light ? "#56617e" : "#2a3350", 2.2]);
    out.push(["rect", x - 13, by, 26, 10, P.base1, 2], ["grad", x - 13, by, 26, 10, P.base1, P.base2, "down", 2], ["rect", x - 13, by, 26, 1.6, "#ffffff66", 1], ["rect", x - 3, by + 3.5, 6, 6.5, light ? "#56617e" : "#2a3350", 1]);
  }
  function draw(s) {
    var out = [];
    sky(s, out);
    if (s.comet) {
      var c = s.comet, back = c.v > 0 ? -1 : 1;
      for (var i = 6; i >= 1; i--) out.push(["glow", c.x + back * i * 7, c.y + Math.sin((s.t + i * 9) / 7) * 0.8, 9 - i, "#7fd6ff" + ["66", "55", "44", "33", "22", "18"][i - 1]]);
      out.push(["poly", "#bff3ff88", c.x, c.y - 4, c.x + back * 44, c.y, c.x, c.y + 4], ["glow", c.x, c.y, 13, "#bff3ffcc"], ["circle", c.x, c.y, 4.6, "#ffffff"], ["circle", c.x - back * 1.2, c.y - 1, 2.2, "#bff3ff"]);
    }
    s.rocks.forEach(function (k) {
      rock(s, out, k);
    });
    s.beams.forEach(function (b) {
      var hot = s.power > 0;
      out.push(["glow", b.x, b.y + 3, 9, hot ? "#ffe06699" : "#7fd6ff99"]);
      out.push(["line", b.x, b.y + 4, b.x, b.y + 20, hot ? "#ffe06633" : "#7fd6ff33", 3]);
      out.push(["line", b.x, b.y, b.x, b.y + 11, hot ? "#ffe066" : "#9be7ff", 3.2], ["line", b.x, b.y, b.x, b.y + 9, "#ffffff", 1.4]);
    });
    s.embers.forEach(function (e) {
      out.push(["glow", e.x, e.y, 9, "#ff7a2e88"]);
      for (var i = 1; i <= 3; i++) out.push(["circle", e.x + Math.sin((s.t + i * 5) / 3) * 0.8, e.y - i * 4, 2.6 - i * 0.6, "#ff9a4a" + ["aa", "66", "33"][i - 1]]);
      out.push(["circle", e.x, e.y, 3, "#ff8a3a"], ["circle", e.x, e.y + 0.4, 1.5, "#fff1c2"]);
    });
    s.stars.forEach(function (st) {
      var a = s.t / 14, r1 = 7 + Math.sin(s.t / 5) * 0.8;
      var pts = ["poly", "#ffe066"];
      for (var i = 0; i < 8; i++) {
        var r = i % 2 ? 2.4 : r1;
        pts.push(st.x + Math.cos(a + (i * Math.PI) / 4) * r, st.y + Math.sin(a + (i * Math.PI) / 4) * r);
      }
      out.push(["glow", st.x, st.y, 15, "#ffe06688"], ["line", st.x, st.y - 8, st.x, st.y - 20, "#ffe06644", 2], pts, ["circle", st.x, st.y, 1.8, "#ffffff"]);
    });
    town(s, out);
    observatory(s, out);
    if (s.ready > 0) {
      var grow = Math.min(1, (70 - s.ready) / 12);
      out.push(["glow", W / 2, 150, 70 * grow, light ? "#ffffffaa" : "#7a4cff55"]);
      out.push(["text", W / 2, 150, "WAVE " + s.wave, P.gold, 10 + 8 * grow]);
      out.push(["line", W / 2 - 44 * grow, 163, W / 2 + 44 * grow, 163, P.gold, 1]);
      if (s.wave === 1) out.push(["text", W / 2, 174, "Keep the rocks off the hill", P.text, 7]);
    }
    return fx.draw(s, out);
  }
  return {
    width: W,
    height: H,
    controls: ["left", "right", "a"],
    action: "Fire",
    help: "Left and right move the telescope, space or Fire sends a beam. Catch a falling star for two beams at once, and shoot the comet for a bonus.",
    start: start,
    step: step,
    draw: draw,
  };
}
