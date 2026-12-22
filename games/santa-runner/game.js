// Santa's Christmas Adventure: endless side-scrolling festive runner built with ctx.kit.
function game(ctx) {
  var kit = ctx.kit;
  var W = 240;
  var H = 320;
  var GROUND_Y = 258;
  var DT = 1 / 60;
  var MAX_LIVES = 5;
  var START_TIME = 60;
  var MAX_TIME = 99;
  var light = ctx.mode === "light";

  var ZONES = [
    { name: "North Pole Outskirts", min: 0, speed: 115, minMs: 1150, maxMs: 1750 },
    { name: "Frosty Pine Woods", min: 350, speed: 138, minMs: 980, maxMs: 1520 },
    { name: "Crystal Glacier", min: 850, speed: 162, minMs: 820, maxMs: 1320 },
    { name: "Starlight Village", min: 1500, speed: 188, minMs: 700, maxMs: 1160 },
    { name: "Midnight Sleigh Express", min: 2400, speed: 214, minMs: 600, maxMs: 1020 },
  ];

  var GRAVITY = 1180;
  var JUMP1 = -400;
  var JUMP2 = -355;
  var MAX_FALL = 520;
  var MOVE_SPEED = 125;

  function pickGiftType(rand) {
    var r = rand();
    if (r < 0.52) return { kind: "gift", col: "#ef233c", rib: "#ffd166", pts: 10, w: 15, h: 15 };
    if (r < 0.86) return { kind: "gift", col: "#10b981", rib: "#f8fafc", pts: 20, w: 15, h: 15 };
    return { kind: "gift", col: "#fbbf24", rib: "#ef233c", pts: 50, w: 15, h: 15 };
  }

  function makeCoin(x, y) {
    return { kind: "coin", x: x, y: y, baseY: y, r: 6, pts: 5, phase: x * 0.08 };
  }

  function makeGift(x, y, rand, forceGold) {
    var g = forceGold ? { kind: "gift", col: "#fbbf24", rib: "#ef233c", pts: 50, w: 15, h: 15 } : pickGiftType(rand);
    return { kind: "gift", x: x, y: y, baseY: y, r: 8, pts: g.pts, col: g.col, rib: g.rib, phase: x * 0.07 };
  }

  function makeObstacle(type, x) {
    if (type === "snowman") return { type: type, x: x, w: 16, h: 28, off: 0 };
    if (type === "rock") return { type: type, x: x, w: 22, h: 16, off: 0 };
    if (type === "tree") return { type: type, x: x, w: 18, h: 36, off: 0 };
    if (type === "ice") return { type: type, x: x, w: 16, h: 28, off: 0 };
    return { type: "icicle", x: x, w: 30, h: 24, off: -25 };
  }

  function zoneForScore(score) {
    var idx = 0;
    for (var i = 1; i < ZONES.length; i++) {
      if (score >= ZONES[i].min) idx = i;
    }
    return idx;
  }

  function start(rand, saved) {
    var bestGifts = saved && typeof saved === "object" && typeof saved.bestGifts === "number" && saved.bestGifts > 0 ? Math.floor(saved.bestGifts) : 0;
    var flakes = [];
    for (var i = 0; i < 24; i++) {
      flakes.push({ x: rand() * W, y: rand() * GROUND_Y, r: 1 + rand() * 1.4, v: 20 + rand() * 32, d: rand() * 6.28 });
    }
    return {
      score: 0,
      over: false,
      won: false,
      lives: MAX_LIVES,
      level: 1,
      timeFrames: START_TIME * 60,
      time: START_TIME,
      progress: 0,
      status: ZONES[0].name,
      gifts: 0,
      bestGifts: bestGifts,
      coins: 0,
      streak: 0,
      dist: 0,
      nextWorm: 120,
      zone: 0,
      realm: "winter",
      scroll: 0,
      t: 0,
      px: 58,
      py: GROUND_Y,
      vy: 0,
      jumps: 0,
      sliding: false,
      slideTimer: 0,
      swipeVx: 0,
      swipeTimer: 0,
      hurtTimer: 0,
      invuln: 0,
      sx: 1,
      sy: 1,
      magnet: 0,
      shield: 0,
      speed: 0,
      mult2: 0,
      items: [],
      obs: [],
      worms: [],
      flakes: flakes,
      patTimer: 0.75,
      bellTimer: 12.5 + rand() * 5,
      pupTimer: 9.5 + rand() * 5,
      save: { bestGifts: bestGifts },
    };
  }

  function award(s, pts, x, y, col) {
    var gain = pts * (s.mult2 > 0 ? 2 : 1);
    s.score += gain;
    if (y !== undefined) {
      kit.fx.pop(s, x, y, "+" + gain, { colour: col || "#ffd166", size: 9, seconds: 0.65, rise: 20 });
    }
    return gain;
  }

  function spawnPattern(s, rand) {
    var x = W + 28;
    var r = rand();
    var z = s.zone;
    var groundPool = z >= 1 ? ["snowman", "rock", "tree", "ice"] : ["snowman", "rock", "tree"];

    if (r < 0.30) {
      var gt = groundPool[kit.int(rand, 0, groundPool.length - 1)];
      s.obs.push(makeObstacle(gt, x));
      var midY = gt === "tree" ? GROUND_Y - 68 : GROUND_Y - 52;
      s.items.push(makeCoin(x - 26, GROUND_Y - 30));
      s.items.push(makeGift(x, midY, rand, false));
      s.items.push(makeCoin(x + 26, GROUND_Y - 30));
      return 0;
    }
    if (r < 0.50) {
      s.obs.push(makeObstacle("icicle", x));
      s.items.push(makeCoin(x - 24, GROUND_Y - 11));
      s.items.push(makeGift(x, GROUND_Y - 11, rand, false));
      s.items.push(makeCoin(x + 24, GROUND_Y - 11));
      return 0;
    }
    if (r < 0.74) {
      var baseH = GROUND_Y - kit.int(rand, 30, 56);
      for (var i = 0; i < 5; i++) {
        var ix = x + i * 22;
        var iy = baseH + Math.sin(i * 0.9) * 18;
        if (i === 1 || i === 3) s.items.push(makeGift(ix, iy, rand, false));
        else s.items.push(makeCoin(ix, iy));
      }
      return 0;
    }
    if (r < 0.90 && z >= 1) {
      var t1 = groundPool[kit.int(rand, 0, groundPool.length - 1)];
      var t2 = groundPool[kit.int(rand, 0, groundPool.length - 1)];
      var gap = Math.max(96, 128 - z * 6);
      s.obs.push(makeObstacle(t1, x));
      s.obs.push(makeObstacle(t2, x + gap));
      s.items.push(makeGift(x + gap / 2, GROUND_Y - 48, rand, false));
      return 0.38;
    }
    s.obs.push(makeObstacle("tree", x));
    s.items.push(makeCoin(x - 20, GROUND_Y - 64));
    s.items.push(makeGift(x, GROUND_Y - 82, rand, true));
    s.items.push(makeCoin(x + 20, GROUND_Y - 64));
    return 0;
  }

  function doJump(s) {
    if (s.hurtTimer > 0) return;
    if (s.jumps < 2) {
      s.vy = s.jumps === 0 ? JUMP1 : JUMP2;
      s.jumps++;
      s.sliding = false;
      s.slideTimer = 0;
      s.sx = 0.88;
      s.sy = 1.14;
      kit.fx.burst(s, s.px, s.py - 2, { colour: s.realm === "core" ? "#f97316" : "#e2e8f0", count: 5, speed: 42, size: 2, seconds: 0.35 });
      kit.sfx(s, "jump", { pitch: s.jumps === 1 ? 1 : 1.25 });
    }
  }

  function playerBox(s) {
    if (s.sliding) return { x: s.px - 13, y: s.py - 18, w: 26, h: 18 };
    return { x: s.px - 9, y: s.py - 34, w: 18, h: 34 };
  }

  function step(s, input, rand) {
    kit.fx.step(s);
    s.t += DT;

    var prevZone = s.zone;
    s.zone = zoneForScore(s.score);
    s.level = s.zone + 1;
    if (s.zone > prevZone) {
      s.status = ZONES[s.zone].name;
      kit.fx.pop(s, W / 2, 74, ZONES[s.zone].name, { colour: "#ffd166", size: 10, seconds: 1.2, rise: 12 });
      kit.sfx(s, "power", { pitch: 1.2 });
    }

    var zone = ZONES[s.zone];
    var baseSpeed = Math.min(260, zone.speed + s.score * 0.015);
    var scrollSpeed = baseSpeed * (s.speed > 0 ? 1.45 : 1);
    s.scroll += scrollSpeed * DT;
    s.dist += (scrollSpeed * DT) / 14;

    if (s.magnet > 0) s.magnet = Math.max(0, s.magnet - DT);
    if (s.shield > 0) s.shield = Math.max(0, s.shield - DT);
    if (s.speed > 0) s.speed = Math.max(0, s.speed - DT);
    if (s.mult2 > 0) s.mult2 = Math.max(0, s.mult2 - DT);
    if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - DT);
    if (s.hurtTimer > 0) s.hurtTimer = Math.max(0, s.hurtTimer - DT);
    if (s.slideTimer > 0) s.slideTimer = Math.max(0, s.slideTimer - DT);
    if (s.swipeTimer > 0) s.swipeTimer = Math.max(0, s.swipeTimer - DT);

    // Touch swipe controls
    var swipe = kit.pointer.swipe(input.pointer, 16);
    if (swipe === "up") doJump(s);
    else if (swipe === "down") {
      if (s.py < GROUND_Y - 1) {
        s.vy = Math.min(MAX_FALL, Math.max(s.vy + 45, MAX_FALL * 0.72));
      } else {
        s.slideTimer = 0.56;
      }
    } else if (swipe === "right") {
      s.swipeVx = 1.28;
      s.swipeTimer = 0.28;
    } else if (swipe === "left") {
      s.swipeVx = -1.12;
      s.swipeTimer = 0.28;
    }

    // Keyboard / button controls
    var mv = MOVE_SPEED * (s.speed > 0 ? 1.18 : 1);
    var dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    if (dir === 0 && s.swipeTimer > 0) dir = s.swipeVx;
    if (s.hurtTimer <= 0) {
      s.px = kit.clamp(s.px + dir * mv * DT, 22, 178);
    }

    if (input.hit.a || input.hit.up) doJump(s);

    var grounded = s.py >= GROUND_Y - 0.5;
    if (input.down || s.slideTimer > 0) {
      if (grounded && s.hurtTimer <= 0) {
        s.sliding = true;
      } else if (!grounded) {
        s.vy = Math.min(MAX_FALL, Math.max(s.vy + 45, MAX_FALL * 0.72));
      }
    } else {
      s.sliding = false;
    }

    // Vertical physics
    if (!grounded || s.vy < 0) {
      s.vy = Math.min(MAX_FALL, s.vy + GRAVITY * DT);
      s.py += s.vy * DT;
      if (s.py >= GROUND_Y) {
        s.py = GROUND_Y;
        s.vy = 0;
        s.jumps = 0;
        s.sx = 1.14;
        s.sy = 0.86;
      }
    } else {
      s.py = GROUND_Y;
      s.vy = 0;
      s.jumps = 0;
    }

    s.sx += (1 - s.sx) * 0.18;
    s.sy += (1 - s.sy) * 0.18;

    // Ambient snow / ember particles
    for (var fi = 0; fi < s.flakes.length; fi++) {
      var fl = s.flakes[fi];
      fl.x -= (scrollSpeed * 0.25 + 14) * DT;
      fl.y += fl.v * DT * (s.realm === "core" ? -0.7 : 1);
      if (fl.x < -4) fl.x = W + 4;
      if (s.realm === "core" && fl.y < -4) fl.y = GROUND_Y;
      if (s.realm === "winter" && fl.y > GROUND_Y) fl.y = -4;
    }

    // Spawners
    s.patTimer -= DT;
    if (s.patTimer <= 0) {
      var extra = spawnPattern(s, rand);
      s.patTimer = (zone.minMs + rand() * (zone.maxMs - zone.minMs)) / 1000 + extra;
    }

    s.bellTimer -= DT;
    if (s.bellTimer <= 0) {
      var by = kit.int(rand, GROUND_Y - 86, GROUND_Y - 46);
      s.items.push({ kind: "bell", x: W + 24, y: by, baseY: by, r: 8, pts: 15, phase: rand() * 6 });
      var urgent = s.time <= 22;
      s.bellTimer = urgent ? 7.5 + rand() * 3 : 12.5 + rand() * 5;
    }

    s.pupTimer -= DT;
    if (s.pupTimer <= 0) {
      var pkinds = ["magnet", "shield", "speed", "mult2"];
      var pk = pkinds[kit.int(rand, 0, pkinds.length - 1)];
      var py = kit.int(rand, GROUND_Y - 92, GROUND_Y - 50);
      s.items.push({ kind: pk, x: W + 28, y: py, baseY: py, r: 9, phase: rand() * 6 });
      s.pupTimer = 9.5 + rand() * 5;
    }

    if (s.dist >= s.nextWorm) {
      var isFirst = s.nextWorm === 120;
      s.worms.push({ x: W + 30, y: isFirst ? GROUND_Y - 26 : GROUND_Y - 78, r: 16 });
      s.nextWorm += 160;
    }

    var pb = playerBox(s);
    var pcx = pb.x + pb.w / 2;
    var pcy = pb.y + pb.h / 2;

    // Move & collect items
    s.items = s.items.filter(function (it) {
      it.x -= scrollSpeed * DT;
      it.phase += DT * 4.5;
      it.y = it.baseY + Math.sin(it.phase) * 3;

      if (s.magnet > 0 && (it.kind === "gift" || it.kind === "coin")) {
        var dx = pcx - it.x;
        var dy = pcy - it.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > 1 && d < 95) {
          it.x += (dx / d) * 280 * DT;
          it.baseY += (dy / d) * 280 * DT;
          it.y = it.baseY;
        }
      }

      if (kit.circleBox(it.x, it.y, it.r, pb)) {
        if (it.kind === "gift") {
          s.gifts++;
          s.streak++;
          if (s.gifts > s.bestGifts) {
            s.bestGifts = s.gifts;
            s.save = { bestGifts: s.bestGifts };
          }
          award(s, it.pts, it.x, it.y - 8, it.col);
          kit.fx.burst(s, it.x, it.y, { colour: it.col, count: 8, speed: 55, size: 2 });
          kit.sfx(s, "coin", { pitch: it.pts >= 50 ? 1.35 : 1.05 });
          if (s.streak >= 10) {
            s.streak = 0;
            s.timeFrames = Math.min(MAX_TIME * 60, s.timeFrames + 3 * 60);
            s.status = "10 Gift Streak! +3s";
            kit.fx.pop(s, s.px, s.py - 42, "+3s!", { colour: "#34d399", size: 10, seconds: 0.9 });
            kit.sfx(s, "power");
          }
        } else if (it.kind === "coin") {
          s.coins++;
          award(s, it.pts, undefined, undefined);
          kit.sfx(s, "coin", { pitch: 1.25 });
        } else if (it.kind === "bell") {
          s.timeFrames = Math.min(MAX_TIME * 60, s.timeFrames + 5 * 60);
          award(s, it.pts, it.x, it.y - 8, "#fbbf24");
          kit.fx.burst(s, it.x, it.y, { colour: "#fbbf24", count: 10, speed: 60, size: 2 });
          s.status = "Time Bell! +5s";
          kit.sfx(s, "power", { pitch: 1.15 });
        } else {
          if (it.kind === "magnet") { s.magnet = 9; s.status = "Magnet Active!"; }
          else if (it.kind === "shield") { s.shield = 14; s.status = "Shield Ready!"; }
          else if (it.kind === "speed") { s.speed = 6.5; s.status = "Speed Dash!"; }
          else if (it.kind === "mult2") { s.mult2 = 10; s.status = "2x Points!"; }
          kit.fx.burst(s, it.x, it.y, { colour: "#38bdf8", count: 12, speed: 68, size: 2 });
          kit.fx.pop(s, it.x, it.y - 10, it.kind === "mult2" ? "2X!" : it.kind.toUpperCase(), { colour: "#ffd166", size: 9 });
          kit.sfx(s, "power");
        }
        return false;
      }
      return it.x > -32;
    });

    // Move & enter wormholes
    s.worms = s.worms.filter(function (w) {
      w.x -= scrollSpeed * DT;
      if (kit.circleBox(w.x, w.y, w.r, pb)) {
        s.realm = s.realm === "winter" ? "core" : "winter";
        award(s, 50, w.x, w.y - 12, "#c084fc");
        kit.fx.flash(s, s.realm === "core" ? "#f97316" : "#38bdf8", 0.3);
        kit.fx.shake(s, 4, 0.25);
        kit.sfx(s, "power", { pitch: 0.85 });
        s.status = s.realm === "core" ? "Earth's Core Realm!" : "Winter Night Realm!";
        return false;
      }
      return w.x > -40;
    });

    // Move & collide obstacles
    s.obs = s.obs.filter(function (o) {
      o.x -= scrollSpeed * DT;
      var box = { x: o.x - o.w / 2, y: GROUND_Y + o.off - o.h, w: o.w, h: o.h };
      if (kit.overlap(pb, box)) {
        if (s.speed > 0) {
          award(s, 25, o.x, box.y, "#fbbf24");
          kit.fx.burst(s, o.x, box.y + o.h / 2, { colour: "#fbbf24", count: 12, speed: 80, size: 3 });
          kit.fx.shake(s, 3, 0.15);
          kit.sfx(s, "hit", { pitch: 1.5 });
          return false;
        }
        if (s.shield > 0) {
          s.shield = 0;
          s.invuln = 1.1;
          kit.fx.burst(s, o.x, box.y + o.h / 2, { colour: "#38bdf8", count: 12, speed: 70, size: 2 });
          kit.fx.flash(s, "#38bdf8", 0.22);
          kit.fx.shake(s, 3, 0.18);
          kit.sfx(s, "hit", { pitch: 1.2 });
          s.status = "Shield Absorbed Hit!";
          return false;
        }
        if (s.invuln <= 0) {
          s.lives--;
          s.invuln = 1.5;
          s.hurtTimer = 0.26;
          s.vy = -195;
          s.streak = 0;
          kit.fx.shake(s, 6, 0.28);
          kit.fx.flash(s, "#ef233c", 0.26);
          kit.fx.pop(s, s.px, s.py - 38, "-1 LIFE", { colour: "#ef233c", size: 9 });
          kit.sfx(s, "hit");
          s.status = "Ouch! Watch out!";
        }
      }
      return o.x > -48;
    });

    // Countdown & HUD fields
    s.timeFrames = Math.max(0, s.timeFrames - 1);
    s.time = Math.ceil(s.timeFrames / 60);
    s.progress = s.streak / 10;

    if (s.lives <= 0) {
      s.over = true;
      s.won = false;
      s.status = "Out of Lives!";
      kit.sfx(s, "lose");
    } else if (s.timeFrames <= 0) {
      s.over = true;
      s.won = true;
      s.status = "Midnight Reached!";
      kit.sfx(s, "win");
    }

    return s;
  }

  function drawSkyAndGround(s, out) {
    var core = s.realm === "core";
    var skyTop, skyMid, skyBot, hill1, hill2, gTop, gMid, gBot, rim;
    if (light) {
      if (core) {
        skyTop = "#fff1e6"; skyMid = "#ffd6ba"; skyBot = "#fca5a5";
        hill1 = "#f59e0b"; hill2 = "#d97706";
        gTop = "#e7e5e4"; gMid = "#d6d3d1"; gBot = "#a8a29e"; rim = "#ea580c";
      } else {
        skyTop = "#cfe9ff"; skyMid = "#eef6ff"; skyBot = "#ffffff";
        hill1 = "#bfdbfe"; hill2 = "#93c5fd";
        gTop = "#ffffff"; gMid = "#dbeafe"; gBot = "#93c5fd"; rim = "#38bdf8";
      }
    } else {
      if (core) {
        skyTop = "#110308"; skyMid = "#450a0a"; skyBot = "#7c1d10";
        hill1 = "#450a0a"; hill2 = "#290609";
        gTop = "#292524"; gMid = "#7c2d12"; gBot = "#450a0a"; rim = "#f97316";
      } else {
        skyTop = "#060d20"; skyMid = "#1a3b68"; skyBot = "#245085";
        hill1 = "#162d50"; hill2 = "#0f213d";
        gTop = "#f1f5f9"; gMid = "#93c5fd"; gBot = "#64748b"; rim = "#e2e8f0";
      }
    }

    out.push(kit.shape.grad(0, 0, W, GROUND_Y * 0.65, skyTop, skyMid));
    out.push(kit.shape.grad(0, GROUND_Y * 0.65, W, GROUND_Y * 0.35 + 4, skyMid, skyBot));

    // Sky accents: aurora/moon (winter) or magma glow (core)
    if (core) {
      out.push(kit.shape.glow(W * 0.72, 68, 72, light ? "#ea580c" : "#f97316", light ? 0.3 : 0.45));
      out.push(kit.shape.glow(W * 0.25, 130, 56, "#e11d48", 0.25));
    } else if (light) {
      out.push(kit.shape.glow(W * 0.78, 52, 62, "#fde68a", 0.6));
      out.push(kit.shape.circle(W * 0.78, 52, 16, "#fef08a"));
    } else {
      out.push(kit.shape.glow(68, 52, 64, "#34d399", 0.22));
      out.push(kit.shape.glow(165, 44, 70, "#38bdf8", 0.20));
      out.push(kit.shape.glow(118, 66, 56, "#c084fc", 0.16));
      out.push(kit.shape.circle(196, 42, 13, "#fef9c3"));
      out.push(kit.shape.circle(201, 39, 11, "#122a4d"));
    }

    // Parallax ridges
    out.push(kit.scene.ridge(W, GROUND_Y - 76, GROUND_Y, hill1, s.scroll * 0.15, { height: 34, length: 70, seed: 3 }));
    out.push(kit.scene.ridge(W, GROUND_Y - 46, GROUND_Y, hill2, s.scroll * 0.38, { height: 22, length: 48, seed: 9 }));

    // Ambient flakes / embers
    var fcol = core ? (light ? "#ea580c" : "#fbbf24") : "#ffffff";
    for (var i = 0; i < s.flakes.length; i++) {
      var fl = s.flakes[i];
      out.push(kit.shape.circle(fl.x, fl.y, fl.r, fcol));
    }

    // Ground layers
    out.push(kit.shape.rect(0, GROUND_Y, W, H - GROUND_Y, gBot));
    out.push(kit.shape.rect(0, GROUND_Y, W, 28, gMid));
    out.push(kit.shape.rect(0, GROUND_Y, W, 10, gTop));
    out.push(kit.shape.rect(0, GROUND_Y, W, 3, rim));

    // Scrolling ground ticks
    var step = 28;
    var off = -(s.scroll % step);
    for (var gx = off; gx < W + step; gx += step) {
      out.push(kit.shape.rect(gx, GROUND_Y + 14, 10, 3, core ? "#f97316" : (light ? "#bfdbfe" : "#e2e8f0"), 1));
    }
  }

  function drawObstacle(o, out, core) {
    var topY = GROUND_Y + o.off - o.h;
    if (o.type === "snowman") {
      out.push(kit.shape.circle(o.x, GROUND_Y - 8, 9, "#f8fafc"));
      out.push(kit.shape.circle(o.x, GROUND_Y - 21, 7, "#f1f5f9"));
      out.push(kit.shape.rect(o.x - 5, GROUND_Y - 30, 10, 5, "#1e293b", 1));
      out.push(kit.shape.rect(o.x - 7, GROUND_Y - 26, 14, 2, "#ef233c", 1));
      out.push(kit.shape.rect(o.x - 6, GROUND_Y - 16, 12, 3, "#ef233c", 1));
      out.push(kit.shape.circle(o.x - 2, GROUND_Y - 22, 1, "#0f172a"));
      out.push(kit.shape.circle(o.x + 2, GROUND_Y - 22, 1, "#0f172a"));
      out.push(kit.shape.rect(o.x + 1, GROUND_Y - 20, 4, 2, "#f97316", 1));
    } else if (o.type === "rock") {
      out.push(kit.shape.poly(core ? "#57534e" : "#475569", [o.x - 11, GROUND_Y, o.x - 8, topY + 3, o.x + 2, topY, o.x + 10, topY + 5, o.x + 11, GROUND_Y]));
      out.push(kit.shape.rect(o.x - 7, topY + 1, 13, 4, core ? "#a8a29e" : "#e2e8f0", 2));
    } else if (o.type === "tree") {
      out.push(kit.shape.rect(o.x - 3, GROUND_Y - 8, 6, 8, "#78350f"));
      out.push(kit.shape.poly(core ? "#9a3412" : "#065f46", [o.x - 11, GROUND_Y - 6, o.x, topY + 10, o.x + 11, GROUND_Y - 6]));
      out.push(kit.shape.poly(core ? "#c2410c" : "#047857", [o.x - 9, GROUND_Y - 16, o.x, topY, o.x + 9, GROUND_Y - 16]));
      out.push(kit.shape.circle(o.x, topY + 1, 2.2, "#ffd166"));
    } else if (o.type === "ice") {
      out.push(kit.shape.rect(o.x - 8, topY, 16, o.h, "#38bdf8", 3));
      out.push(kit.shape.rect(o.x - 5, topY + 2, 4, o.h - 4, "#e0f2fe", 1));
    } else {
      // Hanging icicle bar (groundOffset leaves 25px clearance for 18px slide)
      out.push(kit.shape.rect(o.x - 15, topY, 30, 8, "#7dd3fc", 2));
      out.push(kit.shape.poly("#bae6fd", [o.x - 13, topY + 8, o.x - 9, topY + 24, o.x - 5, topY + 8]));
      out.push(kit.shape.poly("#e0f2fe", [o.x - 4, topY + 8, o.x, topY + 22, o.x + 4, topY + 8]));
      out.push(kit.shape.poly("#bae6fd", [o.x + 5, topY + 8, o.x + 9, topY + 24, o.x + 13, topY + 8]));
    }
  }

  function drawItem(it, out) {
    if (it.kind === "gift") {
      out.push(kit.shape.rect(it.x - 7, it.y - 7, 14, 14, it.col, 2));
      out.push(kit.shape.rect(it.x - 2, it.y - 7, 4, 14, it.rib));
      out.push(kit.shape.rect(it.x - 7, it.y - 2, 14, 4, it.rib));
    } else if (it.kind === "coin") {
      out.push(kit.shape.circle(it.x, it.y, 6, "#fbbf24"));
      out.push(kit.shape.circle(it.x, it.y, 3.2, "#fef08a"));
    } else if (it.kind === "bell") {
      out.push(kit.shape.glow(it.x, it.y, 16, "#fbbf24", 0.4));
      out.push(kit.shape.circle(it.x, it.y - 2, 6, "#fbbf24"));
      out.push(kit.shape.rect(it.x - 7, it.y - 1, 14, 6, "#f59e0b", 2));
      out.push(kit.shape.circle(it.x, it.y + 6, 2.2, "#fef08a"));
    } else {
      var col = it.kind === "magnet" ? "#f43f5e" : it.kind === "shield" ? "#38bdf8" : it.kind === "speed" ? "#fbbf24" : "#10b981";
      var label = it.kind === "magnet" ? "M" : it.kind === "shield" ? "S" : it.kind === "speed" ? ">" : "2x";
      out.push(kit.shape.glow(it.x, it.y, 16, col, 0.42));
      out.push(kit.shape.circle(it.x, it.y, 9, col));
      out.push(kit.shape.circle(it.x, it.y, 7, "#0f172a"));
      out.push(kit.shape.text(it.x, it.y + 3, label, col, 7, "center"));
    }
  }

  function drawSanta(s, out) {
    if (s.invuln > 0 && Math.floor(s.invuln / 0.07) % 2 === 0) return;
    var x = s.px;
    var y = s.py;
    var leg = Math.sin(s.t * 16) * 4;
    if (s.speed > 0) out.push(kit.shape.glow(x, y - 16, 24, "#fbbf24", 0.5));
    if (s.shield > 0) out.push(kit.shape.circle(x, y - 17, 22, "#38bdf840"));

    if (s.sliding) {
      // Sliding Santa low pose
      out.push(kit.shape.rect(x - 13, y - 14, 24, 10, "#ef233c", 4));
      out.push(kit.shape.rect(x - 13, y - 9, 24, 3, "#1e293b"));
      out.push(kit.shape.circle(x + 8, y - 12, 6, "#fde68a"));
      out.push(kit.shape.circle(x + 11, y - 10, 4, "#ffffff"));
      out.push(kit.shape.poly("#ef233c", [x + 3, y - 15, x + 9, y - 20, x + 13, y - 14]));
      out.push(kit.shape.circle(x + 2, y - 18, 2.5, "#ffffff"));
      out.push(kit.shape.rect(x - 15, y - 8, 7, 6, "#1e293b", 2));
    } else {
      var h = Math.round(16 * s.sy);
      var w = Math.round(14 * s.sx);
      // Boots
      out.push(kit.shape.rect(x - 6 + leg * 0.6, y - 6, 6, 6, "#1e293b", 2));
      out.push(kit.shape.rect(x + 1 - leg * 0.6, y - 6, 6, 6, "#1e293b", 2));
      // Body & belt
      out.push(kit.shape.rect(x - w / 2, y - 6 - h, w, h, "#ef233c", 4));
      out.push(kit.shape.rect(x - w / 2, y - 11, w, 3, "#1e293b"));
      out.push(kit.shape.rect(x - 2, y - 11, 4, 3, "#ffd166"));
      out.push(kit.shape.rect(x - w / 2, y - 7 - h, w, 3, "#ffffff", 1));
      // Head, beard & hat
      var hy = y - 12 - h;
      out.push(kit.shape.circle(x + 1, hy, 6.5, "#fde68a"));
      out.push(kit.shape.circle(x + 3, hy + 2, 5, "#ffffff"));
      out.push(kit.shape.circle(x + 3, hy - 1.5, 1, "#0f172a"));
      out.push(kit.shape.poly("#ef233c", [x - 6, hy - 4, x + 7, hy - 4, x - 3, hy - 13]));
      out.push(kit.shape.rect(x - 6, hy - 5, 13, 3, "#ffffff", 1));
      out.push(kit.shape.circle(x - 5, hy - 13, 2.5, "#ffffff"));
    }
  }

  function drawHudOverlay(s, out) {
    var ink = light ? "#0f172a" : "#f8fafc";
    var muted = light ? "#334155" : "#bae6fd";
    out.push(kit.shape.text(8, GROUND_Y + 26, Math.floor(s.dist) + "m", ink, 8, "left"));
    out.push(kit.shape.text(W - 8, GROUND_Y + 26, "Gifts: " + s.gifts, light ? "#be123c" : "#ffd166", 8, "right"));
    out.push(kit.shape.text(W / 2, GROUND_Y + 26, ZONES[s.zone].name, muted, 7, "center"));

    // Active power-up bars along the bottom strip
    var bars = [];
    if (s.magnet > 0) bars.push(["M", s.magnet / 9, "#f43f5e"]);
    if (s.shield > 0) bars.push(["S", s.shield / 14, "#38bdf8"]);
    if (s.speed > 0) bars.push(["SPD", s.speed / 6.5, "#fbbf24"]);
    if (s.mult2 > 0) bars.push(["2X", s.mult2 / 10, "#10b981"]);
    for (var i = 0; i < bars.length; i++) {
      var bx = 8 + i * 56;
      var by = H - 20;
      out.push(kit.shape.rect(bx, by, 50, 9, light ? "#cbd5e1" : "#0f172a", 3));
      out.push(kit.shape.rect(bx, by, Math.max(2, 50 * bars[i][1]), 9, bars[i][2], 3));
      out.push(kit.shape.text(bx + 25, by + 7, bars[i][0], "#0f172a", 6, "center"));
    }
  }

  function draw(s) {
    var out = [];
    drawSkyAndGround(s, out);

    // Wormholes
    for (var wi = 0; wi < s.worms.length; wi++) {
      var wm = s.worms[wi];
      out.push(kit.shape.glow(wm.x, wm.y, 26, "#c084fc", 0.55));
      out.push(kit.shape.circle(wm.x, wm.y, 15, "#6d28d9"));
      out.push(kit.shape.circle(wm.x, wm.y, 10, "#38bdf8"));
      out.push(kit.shape.circle(wm.x, wm.y, 5, "#f8fafc"));
    }

    for (var ii = 0; ii < s.items.length; ii++) drawItem(s.items[ii], out);
    for (var oi = 0; oi < s.obs.length; oi++) drawObstacle(s.obs[oi], out, s.realm === "core");
    drawSanta(s, out);
    drawHudOverlay(s, out);

    return kit.fx.draw(s, out);
  }

  function bot(s) {
    var want = {};
    for (var i = 0; i < s.obs.length; i++) {
      var o = s.obs[i];
      var dx = o.x - s.px;
      if (dx > 0 && dx < 56) {
        if (o.type === "icicle") {
          want.down = true;
          return want;
        }
        if (s.jumps === 0) {
          want.a = true;
          return want;
        }
        if (o.type === "tree" && s.jumps === 1 && s.vy > -60) {
          want.a = true;
          return want;
        }
      }
    }
    return want;
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right", "down", "a"],
    action: "Jump",
    pointer: true,
    help: "Left/right move, Jump jumps (double jump!), Down slides or fast-falls.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
