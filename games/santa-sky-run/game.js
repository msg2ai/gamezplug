// Santa Sky Run: 3D-perspective endless sleigh runner built with ctx.kit.
function game(ctx) {
  var kit = ctx.kit;
  var W = 240;
  var H = 320;
  var HORIZON_Y = 104;
  var PLAYER_Y = 266;
  var TRACK_HALF_WIDTH = 9.2;
  var MAX_X = TRACK_HALF_WIDTH - 1.35;
  var STEER_SPEED = 16.5;
  var DT = 1 / 60;
  var MAX_LIVES = 5;
  var light = ctx.mode === "light";

  var WORM_LANES = [-4.2, 0, 4.2, -3.4, 3.4];
  var GIFT_COLORS = [
    { box: "#ef233c", rib: "#ffd166" },
    { box: "#10b981", rib: "#f8fafc" },
    { box: "#38bdf8", rib: "#ffd166" },
    { box: "#a855f7", rib: "#f8fafc" },
  ];

  function start(rand, saved) {
    var bestDist = saved && typeof saved === "object" && typeof saved.bestDist === "number" && saved.bestDist > 0 ? Math.floor(saved.bestDist) : 0;
    var stars = [];
    for (var i = 0; i < 42; i++) {
      stars.push({
        x: rand() * W,
        y: rand() * (HORIZON_Y + 8),
        r: 0.7 + rand() * 1.1,
        c: i % 5 === 0 ? "#fde047" : i % 4 === 0 ? "#7dd3fc" : "#f8fafc",
      });
    }
    var flakes = [];
    for (var f = 0; f < 26; f++) {
      flakes.push({ x: rand() * W, y: rand() * H, v: 26 + rand() * 38, r: 0.9 + rand() * 1.3 });
    }
    var s = {
      score: 0,
      over: false,
      won: false,
      lives: MAX_LIVES,
      level: 1,
      status: "Space Solar System",
      distance: 0,
      bestDist: bestDist,
      speed: 26,
      realm: "space",
      wormIdx: 0,
      nextWorm: 120,
      playerX: 0,
      targetX: 0,
      bank: 0,
      invuln: 0,
      shake: 0,
      fovKick: 0,
      t: 0,
      scroll: 0,
      spawnTimer: 0.25,
      gifts: [],
      obs: [],
      worms: [],
      stars: stars,
      flakes: flakes,
      save: { bestDist: bestDist },
    };
    seedInitialWave(s, rand);
    return s;
  }

  function makeGift(x, z, gold, rand) {
    var pal = GIFT_COLORS[kit.int(rand, 0, GIFT_COLORS.length - 1)];
    return {
      x: x,
      z: z,
      gold: gold,
      pts: gold ? 30 : 10,
      r: gold ? 1.35 : 1.2,
      col: gold ? "#ffd700" : pal.box,
      rib: gold ? "#ffffff" : pal.rib,
      phase: rand() * 6.28,
    };
  }

  function seedInitialWave(s, rand) {
    for (var z = -34; z >= -106; z -= 18) {
      var ox = (rand() * 2 - 1) * (MAX_X - 0.8);
      s.obs.push({ x: ox, z: z, phase: rand() * 6.28 });
      var gx = ox > 0 ? -Math.min(MAX_X - 0.8, rand() * 4.5 + 1.5) : Math.min(MAX_X - 0.8, rand() * 4.5 + 1.5);
      s.gifts.push(makeGift(gx, z - 6, rand() < 0.2, rand));
    }
  }

  function spawnWave(s, rand) {
    var spawnZ = -125;
    var used = [];
    var count = s.distance > 320 && rand() < 0.45 ? 2 : 1;

    for (var c = 0; c < count; c++) {
      for (var tries = 0; tries < 10; tries++) {
        var ox = (rand() * 2 - 1) * (MAX_X - 0.6);
        var ok = true;
        for (var u = 0; u < used.length; u++) {
          if (Math.abs(ox - used[u]) < 3.4) ok = false;
        }
        for (var w = 0; w < s.worms.length; w++) {
          if (Math.abs(s.worms[w].z - spawnZ) < 18 && Math.abs(ox - s.worms[w].x) < 3.6) ok = false;
        }
        if (ok) {
          used.push(ox);
          s.obs.push({ x: ox, z: spawnZ, phase: rand() * 6.28 });
          break;
        }
      }
    }

    var gCount = rand() < 0.55 ? 2 : 1;
    for (var g = 0; g < gCount; g++) {
      for (var gt = 0; gt < 10; gt++) {
        var gx = (rand() * 2 - 1) * (MAX_X - 0.8);
        var gok = true;
        for (var gu = 0; gu < used.length; gu++) {
          if (Math.abs(gx - used[gu]) < 2.8) gok = false;
        }
        if (gok) {
          used.push(gx);
          s.gifts.push(makeGift(gx, spawnZ - 6 - g * 7.5, rand() < 0.22, rand));
          break;
        }
      }
    }
  }

  function proj(wx, wz, camX, fovScale) {
    var depth = Math.max(2, -wz + 12);
    var sc = (12 / depth) * fovScale;
    var sx = W / 2 + (wx - camX) * 11.2 * sc;
    var sy = HORIZON_Y + (PLAYER_Y - HORIZON_Y) * sc;
    return { x: sx, y: sy, s: sc };
  }

  function step(s, input, rand) {
    kit.fx.step(s);
    s.t += DT;

    // Speed & progression
    s.speed = Math.min(48, 26 + s.distance * 0.018);
    s.distance += s.speed * DT * 0.75;
    s.scroll += s.speed * DT;
    s.level = 1 + Math.floor(s.distance / 150);
    s.progress = (s.distance % 150) / 150;

    if (s.distance > s.bestDist) {
      s.bestDist = Math.floor(s.distance);
      s.save = { bestDist: s.bestDist };
    }

    if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - DT);
    if (s.shake > 0) s.shake = Math.max(0, s.shake - DT);
    if (s.fovKick > 0) s.fovKick = Math.max(0, s.fovKick - DT * 1.4);

    // Steering: keyboard + pointer drag/touch
    var steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    if (steer !== 0) {
      s.targetX = kit.clamp(s.targetX + steer * STEER_SPEED * DT, -MAX_X, MAX_X);
    } else if (input.pointer && input.pointer.down) {
      var norm = (input.pointer.x / W - 0.5) * 2;
      s.targetX = kit.clamp(norm * MAX_X * 1.15, -MAX_X, MAX_X);
    }

    var prevX = s.playerX;
    s.playerX += (s.targetX - s.playerX) * Math.min(1, DT * 11);
    var vx = (s.playerX - prevX) / DT;
    s.bank = kit.clamp(vx * 0.04, -1, 1);

    // Wormhole spawning
    if (s.distance >= s.nextWorm) {
      var lx = WORM_LANES[s.wormIdx % WORM_LANES.length];
      s.wormIdx++;
      s.nextWorm += 160;
      s.worms.push({ x: lx, z: -128 });
      if (s.spawnTimer < 0.85) s.spawnTimer = 0.85;
    }

    // Dynamic wave spawning
    s.spawnTimer -= DT;
    if (s.spawnTimer <= 0) {
      spawnWave(s, rand);
      s.spawnTimer = Math.max(0.46, 0.92 - (s.speed - 26) * 0.016);
    }

    // Move ambient flakes
    for (var fi = 0; fi < s.flakes.length; fi++) {
      var fl = s.flakes[fi];
      fl.y += fl.v * DT * (1 + (s.speed - 26) * 0.03);
      fl.x += Math.sin(s.t * 2 + fi) * 10 * DT;
      if (fl.y > H + 4) { fl.y = -4; fl.x = rand() * W; }
      if (fl.x < -4) fl.x = W + 4;
      if (fl.x > W + 4) fl.x = -4;
    }

    var dzMove = s.speed * DT;
    var camX = s.playerX * 0.65;
    var fovScale = 1 + s.fovKick * 0.14;

    // Collect gifts
    s.gifts = s.gifts.filter(function (g) {
      g.z += dzMove;
      if (Math.abs(g.z) < 1.9 && Math.abs(g.x - s.playerX) < g.r + 0.85) {
        s.score += g.pts;
        var p = proj(g.x, g.z, camX, fovScale);
        kit.fx.pop(s, p.x, p.y - 18, "+" + g.pts, { colour: g.gold ? "#ffd700" : "#48e5ff", size: g.gold ? 10 : 8, seconds: 0.7 });
        kit.fx.burst(s, p.x, p.y - 8, { colour: g.gold ? "#ffd700" : g.col, count: g.gold ? 12 : 7, speed: 65, size: 2 });
        kit.sfx(s, "coin", { pitch: g.gold ? 1.4 : 1.05 });
        return false;
      }
      return g.z < 14;
    });

    // Wormhole warps
    s.worms = s.worms.filter(function (w) {
      w.z += dzMove;
      if (Math.abs(w.z) < 2.2 && Math.abs(w.x - s.playerX) < 2.75) {
        s.realm = s.realm === "space" ? "snow" : "space";
        s.fovKick = 1;
        s.status = s.realm === "space" ? "Space Solar System" : "Snowy Forest";
        kit.fx.flash(s, s.realm === "space" ? "#c084fc" : "#38bdf8", 0.24);
        kit.fx.shake(s, 3, 0.2);
        kit.fx.burst(s, W / 2, PLAYER_Y - 12, { colour: "#c084fc", count: 16, speed: 95, size: 2.5 });
        kit.sfx(s, "power", { pitch: 1.25 });
        return false;
      }
      return w.z < 14;
    });

    // Ice crystal collisions
    s.obs = s.obs.filter(function (o) {
      o.z += dzMove;
      if (s.invuln <= 0 && Math.abs(o.z) < 1.75 && Math.abs(o.x - s.playerX) < 1.15 + 0.72) {
        s.lives--;
        s.invuln = 1.25;
        s.shake = 0.36;
        kit.fx.shake(s, 6, 0.36);
        kit.fx.flash(s, "#ff3355", 0.17);
        kit.fx.burst(s, W / 2 + (o.x - camX) * 11.2, PLAYER_Y - 10, { colour: "#7dd3fc", count: 14, speed: 85, size: 2.5 });
        kit.sfx(s, "hit");
        if (s.lives <= 0) {
          s.over = true;
          s.won = false;
          s.status = "Sleigh wrecked! " + Math.floor(s.distance) + "m";
          kit.sfx(s, "lose");
        }
        return false;
      }
      return o.z < 14;
    });

    return s;
  }

  function drawSkyAndTrack(s, out, camX, fovScale) {
    var space = s.realm === "space";
    if (light) {
      out.push(kit.shape.grad(0, 0, W, HORIZON_Y + 6, "#bfe3ff", "#e8f4ff"));
      out.push(kit.shape.rect(0, HORIZON_Y, W, H - HORIZON_Y, space ? "#dbeafe" : "#f0f9ff"));
    } else if (space) {
      out.push(kit.shape.grad(0, 0, W, HORIZON_Y + 6, "#030514", "#0a0d2e"));
      out.push(kit.shape.rect(0, HORIZON_Y, W, H - HORIZON_Y, "#060a22"));
    } else {
      out.push(kit.shape.grad(0, 0, W, HORIZON_Y + 6, "#07122b", "#132a52"));
      out.push(kit.shape.rect(0, HORIZON_Y, W, H - HORIZON_Y, "#0b1936"));
    }

    // Stars (dark mode or faint in snow)
    if (!light) {
      var sLimit = space ? s.stars.length : 22;
      for (var si = 0; si < sLimit; si++) {
        var st = s.stars[si];
        out.push(kit.shape.circle(st.x, st.y, st.r, st.c));
      }
    }

    if (space) {
      // Solar system accents: Sun (left), Saturn (right), Earth (mid-left)
      out.push(kit.shape.glow(28, 42, 34, "#fbbf24", light ? 0.35 : 0.45));
      out.push(kit.shape.circle(28, 42, 10, light ? "#f59e0b" : "#fde047"));

      // Saturn with ring
      out.push(kit.shape.rect(182, 35, 32, 4, "#fde68a", 2));
      out.push(kit.shape.circle(198, 37, 9, "#d97706"));
      out.push(kit.shape.rect(185, 37, 26, 2, "#fef3c7", 1));

      // Earth + moon
      out.push(kit.shape.circle(68, 66, 7, "#38bdf8"));
      out.push(kit.shape.circle(66, 64, 3, "#10b981"));
      out.push(kit.shape.circle(80, 62, 2.2, "#e2e8f0"));

      // 4-layer glowing Earth Core horizon orb
      var pulse = 1 + Math.sin(s.t * 2.4) * 0.035;
      out.push(kit.shape.glow(W / 2, HORIZON_Y - 10, 44 * pulse, "#dc2626", light ? 0.3 : 0.55));
      out.push(kit.shape.circle(W / 2, HORIZON_Y - 10, 26 * pulse, "#f97316"));
      out.push(kit.shape.circle(W / 2, HORIZON_Y - 10, 18 * pulse, "#fbbf24"));
      out.push(kit.shape.circle(W / 2, HORIZON_Y - 10, 10 * pulse, "#fef9c3"));
    } else {
      // Snowy forest moon / sun + hills
      if (light) {
        out.push(kit.shape.glow(186, 44, 42, "#fde68a", 0.55));
        out.push(kit.shape.circle(186, 44, 14, "#fef08a"));
      } else {
        out.push(kit.shape.glow(186, 44, 36, "#e0f2fe", 0.35));
        out.push(kit.shape.circle(186, 44, 13, "#f8fafc"));
        out.push(kit.shape.circle(191, 40, 11, "#0d1f44"));
      }
      out.push(kit.shape.poly(light ? "#e2e8f0" : "#1e3a5f", [0, HORIZON_Y + 6, 46, HORIZON_Y - 22, 106, HORIZON_Y + 6]));
      out.push(kit.shape.poly(light ? "#f8fcff" : "#25466e", [130, HORIZON_Y + 6, 188, HORIZON_Y - 26, W, HORIZON_Y + 6]));
    }

    // Perspective track bridge polygon
    var farL = proj(-TRACK_HALF_WIDTH, -128, camX, fovScale);
    var farR = proj(TRACK_HALF_WIDTH, -128, camX, fovScale);
    var nearL = proj(-TRACK_HALF_WIDTH, 10, camX, fovScale);
    var nearR = proj(TRACK_HALF_WIDTH, 10, camX, fovScale);

    var deckCol = light ? (space ? "#1e3a8a" : "#ffffff") : (space ? "#101c42" : "#dbeafe");
    var railCol = light ? "#0284c7" : (space ? "#38bdf8" : "#60a5fa");
    var dashCol = light ? "#d97706" : "#fde047";

    out.push(kit.shape.poly(deckCol, [farL.x, farL.y, farR.x, farR.y, nearR.x, nearR.y, nearL.x, nearL.y]));
    out.push(kit.shape.line(farL.x, farL.y, nearL.x, nearL.y, railCol, 2.5));
    out.push(kit.shape.line(farR.x, farR.y, nearR.x, nearR.y, railCol, 2.5));

    // Scrolling center dashes & side snow trees / crystals
    var step = 14;
    var offset = s.scroll % step;
    for (var dz = -126 + offset; dz < 10; dz += step) {
      var p1 = proj(0, dz, camX, fovScale);
      var p2 = proj(0, dz + 5.5, camX, fovScale);
      out.push(kit.shape.line(p1.x, p1.y, p2.x, p2.y, dashCol, Math.max(1, 2.2 * p1.s)));

      // Side props: pine trees in snow realm, crystal markers in space realm
      for (var side = -1; side <= 1; side += 2) {
        var sp = proj(side * (TRACK_HALF_WIDTH + 3.2), dz, camX, fovScale);
        if (space) {
          var cr = Math.max(1.2, 4 * sp.s);
          out.push(kit.shape.circle(sp.x, sp.y - cr * 1.4, cr, side < 0 ? "#a855f7" : "#38bdf8"));
        } else {
          var tw = Math.max(2, 8 * sp.s);
          var th = Math.max(4, 18 * sp.s);
          out.push(kit.shape.poly("#065f46", [sp.x - tw, sp.y, sp.x, sp.y - th, sp.x + tw, sp.y]));
          out.push(kit.shape.poly("#f8fafc", [sp.x - tw * 0.55, sp.y - th * 0.5, sp.x, sp.y - th, sp.x + tw * 0.55, sp.y - th * 0.5]));
        }
      }
    }
  }

  function drawWormhole(w, out, camX, fovScale, t) {
    var p = proj(w.x, w.z, camX, fovScale);
    var r = Math.max(4.5, 25 * p.s);
    var cy = p.y - r * 0.9;
    // Floor reflection
    out.push(kit.shape.glow(p.x, p.y, r * 1.15, "#38bdf8", 0.35));
    // Outer vortex aura & layered rings
    out.push(kit.shape.glow(p.x, cy, r * 1.65, "#c084fc", 0.52));
    out.push(kit.shape.circle(p.x, cy, r * 1.04, "#0ea5e9"));
    out.push(kit.shape.circle(p.x, cy, r * 0.90, "#38bdf8"));
    out.push(kit.shape.circle(p.x, cy, r * 0.78, "#d946ef"));
    out.push(kit.shape.circle(p.x, cy, r * 0.64, "#7e22ce"));
    out.push(kit.shape.circle(p.x, cy, r * 0.48, "#2e1065"));
    out.push(kit.shape.circle(p.x, cy, r * 0.24, "#090218"));
    // Rotating energy nodes
    for (var n = 0; n < 6; n++) {
      var ang = t * 3.8 + n * 1.047;
      var nx = p.x + Math.cos(ang) * r * 0.92;
      var ny = cy + Math.sin(ang) * r * 0.92;
      out.push(kit.shape.circle(nx, ny, Math.max(1.2, 2.4 * p.s), n % 2 === 0 ? "#fde047" : "#bae6fd"));
    }
    // Inner swirl highlights
    for (var k = 0; k < 3; k++) {
      var ka = -t * 5 + k * 2.09;
      out.push(kit.shape.circle(p.x + Math.cos(ka) * r * 0.42, cy + Math.sin(ka) * r * 0.42, Math.max(0.9, 1.5 * p.s), "#f0abfc"));
    }
  }

  function drawCrystal(o, out, camX, fovScale, t) {
    var p = proj(o.x, o.z, camX, fovScale);
    var s = Math.max(0.16, p.s);
    var cw = 13 * s;
    var ch = 33 * s;
    var pulse = 0.38 + Math.sin(t * 4.5 + o.phase) * 0.1;
    // Ground shadow & glowing ice ring
    out.push(kit.shape.rect(p.x - cw * 1.15, p.y - 1.5 * s, cw * 2.3, 4 * s, "#082f4966", 2 * s));
    out.push(kit.shape.glow(p.x, p.y - ch * 0.45, 26 * s, "#38bdf8", pulse));
    out.push(kit.shape.rect(p.x - cw * 1.05, p.y - 2 * s, cw * 2.1, 3 * s, "#7dd3fc", 1.5 * s));

    // Left flanking shard (shaded + lit face)
    out.push(kit.shape.poly("#0369a1", [p.x - cw * 1.2, p.y, p.x - cw * 0.72, p.y - ch * 0.62, p.x - cw * 0.2, p.y]));
    out.push(kit.shape.poly("#bae6fd", [p.x - cw * 1.2, p.y, p.x - cw * 0.72, p.y - ch * 0.62, p.x - cw * 0.68, p.y]));

    // Right flanking shard (shaded + lit face)
    out.push(kit.shape.poly("#0284c7", [p.x + cw * 0.15, p.y, p.x + cw * 0.76, p.y - ch * 0.56, p.x + cw * 1.22, p.y]));
    out.push(kit.shape.poly("#e0f2fe", [p.x + cw * 0.15, p.y, p.x + cw * 0.76, p.y - ch * 0.56, p.x + cw * 0.62, p.y]));

    // Central main spire (dark right facet, vibrant left facet, bright ridge)
    out.push(kit.shape.poly("#0284c7", [p.x - cw * 0.68, p.y, p.x, p.y - ch, p.x + cw * 0.68, p.y]));
    out.push(kit.shape.poly("#7dd3fc", [p.x - cw * 0.68, p.y, p.x, p.y - ch, p.x - cw * 0.04, p.y]));
    out.push(kit.shape.poly("#e0f2fe", [p.x - cw * 0.22, p.y, p.x, p.y - ch, p.x + cw * 0.16, p.y - ch * 0.35]));

    // Front mini shard
    out.push(kit.shape.poly("#38bdf8", [p.x - cw * 0.42, p.y + 1 * s, p.x - cw * 0.12, p.y - ch * 0.34, p.x + cw * 0.2, p.y + 1 * s]));
    out.push(kit.shape.poly("#f0f9ff", [p.x - cw * 0.42, p.y + 1 * s, p.x - cw * 0.12, p.y - ch * 0.34, p.x - cw * 0.1, p.y + 1 * s]));

    // Tip sparkle
    if (s > 0.32) {
      out.push(kit.shape.circle(p.x, p.y - ch, Math.max(1, 2.2 * s), "#ffffff"));
      out.push(kit.shape.circle(p.x - cw * 0.72, p.y - ch * 0.62, Math.max(0.8, 1.4 * s), "#e0f2fe"));
    }
  }

  function drawGift(g, out, camX, fovScale, t) {
    var p = proj(g.x, g.z, camX, fovScale);
    var s = Math.max(0.16, p.s);
    var bob = Math.sin(t * 3.5 + g.phase) * 3.2 * s;
    var sz = (g.gold ? 18 : 15) * s;
    var gx = p.x;
    var gy = p.y - sz * 0.65 - bob;
    var d = sz * 0.28;
    var darkCol = g.gold ? "#b45309" : g.col === "#ef233c" ? "#991b1b" : g.col === "#10b981" ? "#047857" : g.col === "#38bdf8" ? "#0369a1" : "#6b21a8";
    var topCol = g.gold ? "#fef08a" : g.col === "#ef233c" ? "#f87171" : g.col === "#10b981" ? "#34d399" : g.col === "#38bdf8" ? "#7dd3fc" : "#c084fc";

    // Ground shadow
    out.push(kit.shape.rect(gx - sz * 0.52, p.y - 1.5 * s, sz * 1.04, 3.2 * s, "#00000044", 1.5 * s));

    // Gold gift halo aura
    if (g.gold) {
      var gp = 1 + Math.sin(t * 5 + g.phase) * 0.14;
      out.push(kit.shape.glow(gx, gy, sz * 1.55 * gp, "#ffd700", 0.58));
      out.push(kit.shape.rect(gx - sz * 0.85, gy + sz * 0.42, sz * 1.7, Math.max(1.2, 2.2 * s), "#fde04788", 1.5 * s));
    }

    // 3D top face (lid)
    out.push(kit.shape.poly(topCol, [gx - sz / 2, gy - sz / 2, gx - sz / 2 + d, gy - sz / 2 - d, gx + sz / 2 + d, gy - sz / 2 - d, gx + sz / 2, gy - sz / 2]));
    // 3D shaded right side
    out.push(kit.shape.poly(darkCol, [gx + sz / 2, gy - sz / 2, gx + sz / 2 + d, gy - sz / 2 - d, gx + sz / 2 + d, gy + sz / 2 - d, gx + sz / 2, gy + sz / 2]));
    // Front face
    out.push(kit.shape.rect(gx - sz / 2, gy - sz / 2, sz, sz, g.col, Math.max(1, 1.5 * s)));
    // Slight overhanging lid rim
    out.push(kit.shape.rect(gx - sz * 0.54, gy - sz * 0.52, sz * 1.08, Math.max(1.5, sz * 0.2), topCol, Math.max(0.8, 1 * s)));

    // Crossed ribbons on front
    var rw = Math.max(1.2, sz * 0.24);
    out.push(kit.shape.rect(gx - rw / 2, gy - sz / 2, rw, sz, g.rib));
    out.push(kit.shape.rect(gx - sz / 2, gy - rw / 2, sz, rw, g.rib));
    // Ribbon on top lid
    out.push(kit.shape.poly(g.rib, [gx - rw / 2, gy - sz / 2, gx - rw / 2 + d, gy - sz / 2 - d, gx + rw / 2 + d, gy - sz / 2 - d, gx + rw / 2, gy - sz / 2]));

    // Bow loops & knot
    if (sz > 5.5) {
      var by = gy - sz / 2 - d * 0.45;
      var bx = gx + d * 0.35;
      out.push(kit.shape.circle(bx - sz * 0.2, by - sz * 0.08, Math.max(1.2, sz * 0.16), g.rib));
      out.push(kit.shape.circle(bx + sz * 0.2, by - sz * 0.08, Math.max(1.2, sz * 0.16), g.rib));
      out.push(kit.shape.circle(bx, by, Math.max(1, sz * 0.12), g.gold ? "#ffffff" : "#fef08a"));
    }
    // Corner sparkle on gold gifts
    if (g.gold && sz > 6) {
      var sp = Math.sin(t * 7 + g.phase) * sz * 0.1;
      out.push(kit.shape.circle(gx + sz * 0.48 + d * 0.5, gy - sz * 0.48 + sp, Math.max(1, 2 * s), "#ffffff"));
    }
  }

  function drawPlayer(s, out, camX, fovScale) {
    if (s.invuln > 0 && Math.floor(s.invuln * 18) % 2 === 0) return;
    var p = proj(s.playerX, 0, camX, fovScale);
    var x = p.x;
    var y = PLAYER_Y + Math.sin(s.t * 3.6) * 1.8;
    var tilt = s.bank * 4.5;
    var leg = Math.sin(s.t * 11.5) * 3.2;

    // Grounded sleigh shadow & subtle magic glow
    out.push(kit.shape.glow(x + tilt * 0.5, PLAYER_Y + 3, 28, "#38bdf8", 0.18));
    out.push(kit.shape.rect(x - 23 + tilt * 0.3, PLAYER_Y + 2, 46, 7, "#00000050", 3.5));

    // Reins & two detailed galloping reindeer
    for (var side = -1; side <= 1; side += 2) {
      var rx = x + side * 11 + tilt * 1.35;
      var ry = y - 31 + (side > 0 ? Math.sin(s.t * 11.5) : Math.cos(s.t * 11.5)) * 1.4;
      // Golden harness rein
      out.push(kit.shape.line(x + side * 8 + tilt * 0.6, y - 16, rx, ry + 2, "#facc15", 1.3));
      // Articulated legs + hooves
      var l1 = side > 0 ? leg : -leg;
      var l2 = side > 0 ? -leg : leg;
      out.push(kit.shape.rect(rx - 4, ry + 4 + l1, 2.2, 6, "#5c260a", 1));
      out.push(kit.shape.rect(rx - 4, ry + 9 + l1, 2.2, 2, "#1c1917"));
      out.push(kit.shape.rect(rx + 1.8, ry + 4 + l2, 2.2, 6, "#5c260a", 1));
      out.push(kit.shape.rect(rx + 1.8, ry + 9 + l2, 2.2, 2, "#1c1917"));
      // Reindeer torso + cream belly highlight + tail
      out.push(kit.shape.rect(rx - 4.8, ry - 5, 9.6, 12, "#92400e", 3.5));
      out.push(kit.shape.rect(rx - 2.8, ry - 3, 5.6, 7, "#b45309", 2));
      out.push(kit.shape.circle(rx, ry + 5.5, 1.8, "#fef3c7"));
      // Harness collar + tiny gold bell
      out.push(kit.shape.rect(rx - 4.8, ry - 4.5, 9.6, 2, "#dc143c", 1));
      out.push(kit.shape.circle(rx, ry - 2.5, 1.2, "#ffd166"));
      // Head, ears, branched antlers
      out.push(kit.shape.circle(rx, ry - 8.5, 4.4, "#78350f"));
      out.push(kit.shape.circle(rx - 4.2, ry - 10, 1.7, "#92400e"));
      out.push(kit.shape.circle(rx + 4.2, ry - 10, 1.7, "#92400e"));
      out.push(kit.shape.line(rx - 2.5, ry - 11.5, rx - 5.5, ry - 16.5, "#d6b07a", 1.2));
      out.push(kit.shape.line(rx - 4, ry - 14, rx - 2.2, ry - 16.5, "#d6b07a", 1));
      out.push(kit.shape.line(rx + 2.5, ry - 11.5, rx + 5.5, ry - 16.5, "#d6b07a", 1.2));
      out.push(kit.shape.line(rx + 4, ry - 14, rx + 2.2, ry - 16.5, "#d6b07a", 1));
      // Nose (Rudolph glowing red on right lead)
      if (side > 0) {
        out.push(kit.shape.glow(rx, ry - 11.2, 7.5, "#ff1e42", 0.72));
        out.push(kit.shape.circle(rx, ry - 11.2, 2.2, "#ff1e42"));
        out.push(kit.shape.circle(rx - 0.5, ry - 11.7, 0.7, "#ffffff"));
      } else {
        out.push(kit.shape.circle(rx, ry - 11, 1.6, "#1c1917"));
      }
    }

    // Curved golden sleigh runners & struts
    out.push(kit.shape.line(x - 14 + tilt, y - 4, x - 14 + tilt, y + 1, "#d97706", 2));
    out.push(kit.shape.line(x + 14 + tilt, y - 4, x + 14 + tilt, y + 1, "#d97706", 2));
    out.push(kit.shape.rect(x - 20 + tilt, y - 1, 40, 3.8, "#facc15", 2));
    out.push(kit.shape.circle(x - 20 + tilt, y - 2.5, 2.6, "#fde047"));
    out.push(kit.shape.circle(x + 20 + tilt, y - 2.5, 2.6, "#fde047"));

    // Detailed sleigh hull (outer red, dark shadow base, glossy highlight, gold trim)
    out.push(kit.shape.rect(x - 18 + tilt, y - 17, 36, 15, "#991b1b", 4.5));
    out.push(kit.shape.rect(x - 17 + tilt, y - 17, 34, 12, "#dc143c", 4));
    out.push(kit.shape.rect(x - 15 + tilt, y - 16.5, 30, 3, "#f87171", 1.5));
    out.push(kit.shape.rect(x - 18 + tilt, y - 18, 36, 2.5, "#ffd166", 1.2));
    out.push(kit.shape.rect(x - 14 + tilt, y - 20, 28, 4, "#7f1d1d", 2));
    // Gift sack with colorful wrapped presents peeking out
    out.push(kit.shape.circle(x - 9 + tilt, y - 21, 7, "#92400e"));
    out.push(kit.shape.circle(x - 10 + tilt, y - 22, 4.5, "#b45309"));
    out.push(kit.shape.rect(x - 13 + tilt, y - 27, 5, 5, "#10b981", 1));
    out.push(kit.shape.rect(x - 8 + tilt, y - 26, 4.5, 4.5, "#ffd700", 1));

    // Seated Santa (broad coat, white fur trim, belt + buckle, mittens, head, beard, sculpted hat)
    out.push(kit.shape.rect(x - 4 + tilt, y - 31, 16, 13, "#dc143c", 4));
    out.push(kit.shape.rect(x - 4 + tilt, y - 23, 16, 3.2, "#1e293b"));
    out.push(kit.shape.rect(x + 2 + tilt, y - 23, 4.5, 3.2, "#fbbf24", 0.8));
    // Shoulders fur trim & mittens
    out.push(kit.shape.rect(x - 5 + tilt, y - 31, 18, 3.2, "#f8fafc", 1.5));
    out.push(kit.shape.circle(x - 5 + tilt, y - 24, 2.8, "#f8fafc"));
    out.push(kit.shape.circle(x + 13 + tilt, y - 24, 2.8, "#f8fafc"));
    // Head, rosy cheeks, eyes & fluffy beard
    out.push(kit.shape.circle(x + 4 + tilt, y - 35, 5.8, "#fde68a"));
    out.push(kit.shape.circle(x + 1.5 + tilt, y - 34, 1.3, "#fda4af"));
    out.push(kit.shape.circle(x + 6.5 + tilt, y - 34, 1.3, "#fda4af"));
    out.push(kit.shape.circle(x + 2 + tilt, y - 36, 0.9, "#0f172a"));
    out.push(kit.shape.circle(x + 6 + tilt, y - 36, 0.9, "#0f172a"));
    out.push(kit.shape.circle(x + 4 + tilt, y - 31.5, 4.4, "#ffffff"));
    out.push(kit.shape.circle(x + 2.2 + tilt, y - 32.8, 2.1, "#f8fafc"));
    out.push(kit.shape.circle(x + 5.8 + tilt, y - 32.8, 2.1, "#f8fafc"));
    // Santa hat with curved droop, fur brim & pom-pom
    out.push(kit.shape.poly("#dc143c", [x - 2 + tilt, y - 37.5, x + 10 + tilt, y - 37.5, x + 2 + tilt, y - 47]));
    out.push(kit.shape.poly("#991b1b", [x + 4 + tilt, y - 37.5, x + 10 + tilt, y - 37.5, x + 2 + tilt, y - 47]));
    out.push(kit.shape.rect(x - 2.5 + tilt, y - 38.8, 13, 3.2, "#ffffff", 1.5));
    out.push(kit.shape.circle(x + 0.5 + tilt, y - 46.8, 2.5, "#ffffff"));
  }

  function draw(s) {
    var out = [];
    var camX = s.playerX * 0.65;
    var fovScale = 1 + s.fovKick * 0.14;

    drawSkyAndTrack(s, out, camX, fovScale);

    // Collect renderables sorted far-to-near (ascending z)
    var list = [];
    for (var wi = 0; wi < s.worms.length; wi++) list.push({ k: "w", z: s.worms[wi].z, o: s.worms[wi] });
    for (var oi = 0; oi < s.obs.length; oi++) list.push({ k: "o", z: s.obs[oi].z, o: s.obs[oi] });
    for (var gi = 0; gi < s.gifts.length; gi++) list.push({ k: "g", z: s.gifts[gi].z, o: s.gifts[gi] });
    list.sort(function (a, b) { return a.z - b.z; });

    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.z > 6) continue;
      if (e.k === "w") drawWormhole(e.o, out, camX, fovScale, s.t);
      else if (e.k === "o") drawCrystal(e.o, out, camX, fovScale, s.t);
      else drawGift(e.o, out, camX, fovScale, s.t);
    }

    drawPlayer(s, out, camX, fovScale);

    // Snow / stardust foreground particles
    var fcol = s.realm === "space" ? "#e0f2fe" : "#ffffff";
    for (var fi = 0; fi < s.flakes.length; fi++) {
      var fl = s.flakes[fi];
      out.push(kit.shape.circle(fl.x, fl.y, fl.r, fcol));
    }

    // Minimal diegetic distance pill top-center
    var pillBg = light ? "#ffffffcc" : "#061028b8";
    var pillInk = light ? "#0f172a" : "#ffd166";
    out.push(kit.shape.rect(W / 2 - 30, 8, 60, 16, pillBg, 6));
    out.push(kit.shape.text(W / 2, 19, Math.floor(s.distance) + "m", pillInk, 9, "center"));

    return kit.fx.draw(s, out);
  }

  function bot(s) {
    // Steer away from closest approaching ice crystal
    var danger = null;
    for (var i = 0; i < s.obs.length; i++) {
      var o = s.obs[i];
      if (o.z > -40 && o.z < 1 && Math.abs(o.x - s.playerX) < 2.2) {
        if (!danger || o.z > danger.z) danger = o;
      }
    }
    if (danger) {
      return danger.x >= s.playerX ? { left: true } : { right: true };
    }
    // Otherwise steer slightly toward nearest gold gift ahead
    var target = null;
    for (var g = 0; g < s.gifts.length; g++) {
      var gf = s.gifts[g];
      if (gf.gold && gf.z > -55 && gf.z < 0) {
        if (!target || gf.z > target.z) target = gf;
      }
    }
    if (target) {
      if (target.x < s.playerX - 0.8) return { left: true };
      if (target.x > s.playerX + 0.8) return { right: true };
    }
    return {};
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right"],
    pointer: true,
    help: "Steer left and right (or drag) to collect gifts and dodge ice crystals.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
