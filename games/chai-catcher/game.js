// Chai Catcher v1.4.0: 3D café background with per-level themes, Chai Rush waves,
// screen shake/flash, Jalebi bonus item, Fever edge glow, music, SFX, and persistent save.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";

  var CONFIG = {
    maxLives: 5,
    roundSeconds: 60,
    trayY: H - 36,
    baseWidth: 54,
    bigWidth: 84,
    powerDuration: 240,
    feverStreak: 15,
    challengeBonus: 25,
  };

  // Per-level 3D café themes
  var LEVEL_THEMES = dark
    ? [
        { sky: "#1b1210", fog: "#2a1a14", floor: "#3a2418", stripe: "#4a2e1e", mote: "#5c3d2e" },
        { sky: "#1a1423", fog: "#2b1e38", floor: "#362547", stripe: "#4c3463", mote: "#704896" },
        { sky: "#101b24", fog: "#182b3a", floor: "#1e384c", stripe: "#2b4d69", mote: "#4dabf7" },
        { sky: "#241410", fog: "#3b2016", floor: "#4a281c", stripe: "#663626", mote: "#ff922b" },
      ]
    : [
        { sky: "#ffe8b8", fog: "#ffd89b", floor: "#d9b382", stripe: "#c99e67", mote: "#fff3bf" },
        { sky: "#ffd8d8", fog: "#ffc2c2", floor: "#e0a399", stripe: "#c9867b", mote: "#fff0f0" },
        { sky: "#d8f0ff", fog: "#bfe3ff", floor: "#9ec4e0", stripe: "#7da8c9", mote: "#ffffff" },
        { sky: "#e6d8ff", fog: "#d4bfff", floor: "#b8a3e0", stripe: "#9880c9", mote: "#f8f0ff" },
      ];

  var TRAY_COL = dark ? "#c97b36" : "#6b3a1a";
  var TRAY_RIM = dark ? "#e6a460" : "#9c5a2e";
  var FEVER_COL = dark ? "#ffd43b" : "#f59f00";

  var CHALLENGES = [
    { kind: "cup", goal: 5, label: "Challenge: Catch 5 Chai (+25)" },
    { kind: "bis", goal: 3, label: "Challenge: Catch 3 Biscuits (+25)" },
    { kind: "samosa", goal: 2, label: "Challenge: Catch 2 Samosas (+25)" },
    { kind: "streak", goal: 8, label: "Challenge: 8 Streak (+25)" },
  ];

  function pickChallenge(rand) {
    var c = CHALLENGES[kit.int(rand, 0, CHALLENGES.length - 1)];
    return { kind: c.kind, goal: c.goal, prog: 0, label: c.label };
  }

  function makeMotes(rand) {
    var motes = [];
    for (var i = 0; i < 12; i++) {
      motes.push({
        x: kit.int(rand, 10, W - 10),
        y: kit.int(rand, 20, H - 60),
        r: 1 + rand() * 1.5,
        vy: 0.18 + rand() * 0.2,
      });
    }
    return motes;
  }

  function start(rand, save) {
    var ch = pickChallenge(rand);
    var saved = save && typeof save === "object" ? save : { bestScore: 0, bestStreak: 0 };
    var s = {
      score: 0,
      over: false,
      won: false,
      lives: CONFIG.maxLives,
      level: 1,
      x: W / 2,
      bounce: 0,
      shake: 0,
      flash: 0,
      rush: 0,
      tick: 0,
      drops: [],
      motes: makeMotes(rand),
      wait: 28,
      caught: 0,
      streak: 0,
      maxStreak: 0,
      combo: 1,
      shield: 0,
      big: 0,
      magnet: 0,
      slow: 0,
      ch: ch,
      save: {
        bestScore: saved.bestScore || 0,
        bestStreak: saved.bestStreak || 0,
      },
    };
    kit.timer(s, "clock", CONFIG.roundSeconds);
    kit.music(s, "C4 E4 G4 A4 G4 E4 D4 F4", { tempo: 112, wave: "triangle", volume: 0.08, loop: true });
    s.time = kit.secondsLeft(s, "clock");
    s.progress = 0;
    s.status = ch.label;
    return s;
  }

  function spawnItem(s, rand) {
    var r = rand();
    var t = "cup";
    if (s.rush > 0) {
      // Chai Rush: no chillies, extra snacks & jalebi!
      if (r > 0.85) t = "jalebi";
      else if (r > 0.65) t = "samosa";
      else if (r > 0.4) t = "bis";
    } else {
      var chiliCut = Math.max(0.68, 0.80 - s.level * 0.02);
      if (r > 0.975) t = "kettle";
      else if (r > 0.945) t = "jalebi";
      else if (r > 0.90) {
        var pups = ["shield", "big", "magnet", "slow"];
        t = pups[kit.int(rand, 0, pups.length - 1)];
      } else if (r > 0.83) t = "samosa";
      else if (r > 0.74) t = "bis";
      else if (r > chiliCut) t = "chili";
    }

    var x = kit.int(rand, 16, W - 16);
    // Keep consecutive items within reachable horizontal distance so opposite-side items don't force a miss
    for (var i = s.drops.length - 1; i >= 0; i--) {
      if (s.drops[i].y < 70 && s.drops[i].t !== "chili") {
        x = kit.clamp(x, s.drops[i].x - 85, s.drops[i].x + 85);
        x = kit.clamp(x, 16, W - 16);
        break;
      }
    }

    s.drops.push({
      x: x,
      y: -12,
      t: t,
      v: (s.rush > 0 ? 1.25 : 1.0) + s.level * 0.16 + rand() * 0.35,
    });
  }

  function loseLife(s, x, y) {
    if (s.shield > 0) {
      s.status = "Shield blocked!";
      kit.sfx(s, "blip", { pitch: 0.8 });
      kit.fx.burst(s, x, y, { colour: "#4dabf7", count: 8, speed: 60 });
      return;
    }
    s.lives--;
    s.combo = 1;
    s.streak = 0;
    s.shake = 8;
    s.flash = 6;
    s.status = "Ouch! -1 life · " + s.ch.label;
    kit.sfx(s, "hit");
    kit.fx.burst(s, x, y, { colour: "#e03131", count: 12, speed: 90 });
  }

  function updateChallenge(s, d, rand, fever, pts) {
    if (s.ch.kind === d.t) s.ch.prog++;
    else if (s.ch.kind === "streak") s.ch.prog = s.streak;

    if (s.ch.prog >= s.ch.goal) {
      s.score += CONFIG.challengeBonus;
      kit.sfx(s, "win");
      kit.fx.burst(s, s.x, H - 40, { colour: "#ffd43b", count: 18, speed: 110 });
      s.ch = pickChallenge(rand);
      s.status = "Challenge Done +25! " + s.ch.label;
    } else if (d.t === "kettle" && s.lives < CONFIG.maxLives) {
      s.lives++;
      s.status = "Golden Kettle! +1 life";
      kit.sfx(s, "win");
      kit.fx.burst(s, d.x, d.y, { colour: "#ffd43b", count: 16, speed: 100 });
    } else if (d.t === "jalebi") {
      s.status = "Sweet Jalebi! +" + pts;
      kit.sfx(s, "power");
      kit.fx.burst(s, d.x, d.y, { colour: "#ff922b", count: 14, speed: 95 });
    } else {
      kit.sfx(s, "coin", { pitch: Math.min(1.8, 0.9 + s.combo * 0.15) });
      kit.fx.burst(s, d.x, d.y, { colour: fever ? "#ffd43b" : "#f3d9b1", count: 8, speed: 70 });
      if (s.rush > 0) s.status = "CHAI RUSH! +" + pts;
      else if (fever) s.status = "CHAI FEVER 2x! +" + pts;
      else s.status = s.ch.label + " (" + s.ch.prog + "/" + s.ch.goal + ")";
    }
  }

  function step(s, input, rand) {
    s.tick++;
    var tw = s.big > 0 ? CONFIG.bigWidth : CONFIG.baseWidth;
    if (input.left) s.x -= 5;
    if (input.right) s.x += 5;
    if (input.pointer && input.pointer.down && typeof input.pointer.x === "number") {
      s.x += (input.pointer.x - s.x) * 0.35;
    }
    s.x = kit.clamp(s.x, tw / 2, W - tw / 2);

    if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - 0.18);
    if (s.shake > 0) s.shake--;
    if (s.flash > 0) s.flash--;
    if (s.rush > 0) s.rush--;
    if (s.shield > 0) s.shield--;
    if (s.big > 0) s.big--;
    if (s.magnet > 0) s.magnet--;
    if (s.slow > 0) s.slow--;

    // Trigger 5-second Chai Rush every 20 seconds (at 1200 ticks)
    if (s.tick > 0 && s.tick % 1200 === 0) {
      s.rush = 300;
      s.status = "CHAI RUSH! No Chillies!";
      kit.sfx(s, "win");
    }

    for (var m = 0; m < s.motes.length; m++) {
      s.motes[m].y -= s.motes[m].vy;
      if (s.motes[m].y < 10) s.motes[m].y = H - 55;
    }

    var fever = s.streak >= CONFIG.feverStreak;
    if (--s.wait <= 0) {
      s.wait = s.rush > 0 ? 12 : Math.max(18, kit.int(rand, 24, 42) - s.level * 2);
      spawnItem(s, rand);
    }

    var tray = { x: s.x - tw / 2, y: CONFIG.trayY, w: tw, h: 14 };
    var speedMult = s.slow > 0 ? 0.5 : 1;

    s.drops = s.drops.filter(function (d) {
      d.y += d.v * speedMult;
      if (s.magnet > 0 && d.t !== "chili" && d.y > 40) {
        d.x += (s.x - d.x) * 0.08;
      }

      if (kit.circleBox(d.x, d.y, 8, tray)) {
        s.bounce = 1;
        if (d.t === "chili") {
          loseLife(s, d.x, d.y);
        } else if (d.t === "shield" || d.t === "big" || d.t === "magnet" || d.t === "slow") {
          s[d.t] = CONFIG.powerDuration;
          s.score += 5;
          s.status = "Power-up: " + d.t + "!";
          kit.sfx(s, "power");
          kit.fx.burst(s, d.x, d.y, { colour: "#4dabf7", count: 12, speed: 80 });
        } else {
          var base = d.t === "jalebi" ? 6 : d.t === "kettle" ? 5 : d.t === "samosa" ? 4 : d.t === "bis" ? 3 : 1;
          var pts = base * s.combo * (fever ? 2 : 1);
          s.score += pts;
          s.caught++;
          s.streak++;
          if (s.streak > s.maxStreak) s.maxStreak = s.streak;
          if (s.streak % 5 === 0 && s.combo < 5) s.combo++;
          updateChallenge(s, d, rand, fever, pts);
        }
        return false;
      }

      if (d.y > H + 12) {
        if (d.t === "cup" || d.t === "bis" || d.t === "samosa") {
          loseLife(s, d.x, H - 14);
        }
        return false;
      }
      return true;
    });

    var newLevel = 1 + Math.floor(s.caught / 10);
    if (newLevel > s.level) {
      s.level = newLevel;
      s.status = "Level " + s.level + "! New Café Theme";
      kit.sfx(s, "power");
    }
    s.progress = (s.caught % 10) / 10;

    if (kit.tick(s, "clock")) {
      s.over = true;
      s.won = true;
      s.status = "Time up! Score: " + s.score;
      kit.music(s, null);
      kit.sfx(s, "win");
    }
    if (s.lives <= 0) {
      s.over = true;
      s.status = "Chai spilled! Score: " + s.score;
      kit.music(s, null);
      kit.sfx(s, "lose");
    }
    if (s.over) {
      if (s.score > s.save.bestScore) s.save.bestScore = s.score;
      if (s.maxStreak > s.save.bestStreak) s.save.bestStreak = s.maxStreak;
    }
    s.time = kit.secondsLeft(s, "clock");
    return s;
  }

  function drawBackground3D(s) {
    var th = LEVEL_THEMES[(s.level - 1) % LEVEL_THEMES.length];
    var cam = d3.camera({ x: 0, y: 4.8, z: -7.5, pitch: -0.35, fov: 60, far: 35, width: W, height: H });
    var scene = [
      d3.plane(0, -1.8, 2, 16, 18, th.floor),
      d3.plane(0, -1.78, 0, 8, 0.35, th.stripe),
    ];

    var out = [kit.shape.rect(0, 0, W, H, th.sky)];
    for (var m = 0; m < s.motes.length; m++) {
      out.push(kit.shape.circle(s.motes[m].x, s.motes[m].y, s.motes[m].r, th.mote));
    }
    out = out.concat(d3.render(cam, scene, { fog: th.fog, fogStart: 15, fogEnd: 32 }));

    // Chai Fever golden edge glow
    if (s.streak >= CONFIG.feverStreak) {
      out.push(kit.shape.rect(0, 0, W, 3, FEVER_COL));
      out.push(kit.shape.rect(0, H - 3, W, 3, FEVER_COL));
      out.push(kit.shape.rect(0, 0, 3, H, FEVER_COL));
      out.push(kit.shape.rect(W - 3, 0, 3, H, FEVER_COL));
    }

    // Tray drawn at exact hitbox y (CONFIG.trayY)
    var sx = s.shake > 0 ? (s.tick % 2 === 0 ? 3 : -3) : 0;
    var tw = s.big > 0 ? CONFIG.bigWidth : CONFIG.baseWidth;
    var ty = CONFIG.trayY + s.bounce * 3;
    var trayCol = s.streak >= CONFIG.feverStreak ? FEVER_COL : TRAY_COL;
    if (s.shield > 0) {
      out.push(kit.shape.rect(s.x + sx - tw / 2 - 4, ty - 4, tw + 8, 22, "#4dabf7", 7));
    }
    out.push(kit.shape.rect(s.x + sx - tw / 2, ty + 3, tw, 12, "#2b1608", 5));
    out.push(kit.shape.rect(s.x + sx - tw / 2, ty, tw, 12, trayCol, 5));
    out.push(kit.shape.rect(s.x + sx - tw / 2 + 4, ty + 2, tw - 8, 3, TRAY_RIM, 2));
    return out;
  }

  function drawItems(s, out) {
    var steamShift = Math.sin(s.tick * 0.15) * 1.8;
    s.drops.forEach(function (d) {
      if (d.t === "cup") {
        out.push(kit.shape.circle(d.x + 7, d.y, 4, "#b5651d"));
        out.push(kit.shape.rect(d.x - 6, d.y - 5, 13, 12, "#c97b36", 3));
        out.push(kit.shape.rect(d.x - 5, d.y - 5, 11, 3, "#f3d9b1", 1));
        out.push(kit.shape.circle(d.x - 2 + steamShift, d.y - 9, 2, "#ffffff"));
        out.push(kit.shape.circle(d.x + 2 - steamShift, d.y - 12, 1.8, "#ffffff"));
      } else if (d.t === "bis") {
        out.push(kit.shape.rect(d.x - 8, d.y - 6, 16, 12, "#c98a2c", 4));
        out.push(kit.shape.rect(d.x - 7, d.y - 5, 14, 10, "#e8a838", 3));
        out.push(kit.shape.circle(d.x - 3, d.y - 1, 1.5, "#8c5319"));
        out.push(kit.shape.circle(d.x + 3, d.y + 1, 1.5, "#8c5319"));
      } else if (d.t === "samosa") {
        out.push(["poly", "#d48c28", d.x, d.y - 8, d.x - 9, d.y + 6, d.x + 9, d.y + 6]);
        out.push(["poly", "#b87318", d.x, d.y - 4, d.x - 5, d.y + 4, d.x + 5, d.y + 4]);
      } else if (d.t === "jalebi") {
        out.push(kit.shape.circle(d.x, d.y, 8, "#ff922b"));
        out.push(kit.shape.circle(d.x, d.y, 5, "#ffd43b"));
        out.push(kit.shape.circle(d.x, d.y, 2.5, "#e8590c"));
      } else if (d.t === "kettle") {
        out.push(kit.shape.rect(d.x - 9, d.y - 4, 5, 3, "#e6a800", 1));
        out.push(kit.shape.circle(d.x, d.y, 7, "#ffd43b"));
        out.push(kit.shape.rect(d.x + 5, d.y - 5, 4, 7, "#ffd43b", 2));
        out.push(kit.shape.rect(d.x - 3, d.y - 9, 6, 3, "#fff3bf", 1));
      } else if (d.t === "chili") {
        out.push(kit.shape.rect(d.x - 2, d.y - 9, 4, 4, "#2b8a3e", 1));
        out.push(kit.shape.rect(d.x - 4, d.y - 5, 8, 8, "#e03131", 3));
        out.push(kit.shape.rect(d.x - 2, d.y + 2, 5, 6, "#c92a2a", 2));
      } else {
        var col = d.t === "shield" ? "#4dabf7" : d.t === "big" ? "#74c0fc" : d.t === "magnet" ? "#b197fc" : "#63e6be";
        out.push(kit.shape.circle(d.x, d.y, 8, col));
        out.push(kit.shape.circle(d.x, d.y, 4, "#ffffff"));
      }
    });
  }

  function drawPowerBars(s, out) {
    var bars = [
      { v: s.shield, col: "#4dabf7" },
      { v: s.big, col: "#74c0fc" },
      { v: s.magnet, col: "#b197fc" },
      { v: s.slow, col: "#63e6be" },
    ];
    var y = 10;
    for (var i = 0; i < bars.length; i++) {
      if (bars[i].v > 0) {
        var w = Math.max(4, Math.round((bars[i].v / CONFIG.powerDuration) * 36));
        out.push(kit.shape.rect(8, y, w, 4, bars[i].col, 2));
        y += 7;
      }
    }
    if (s.flash > 0) {
      out.push(kit.shape.rect(0, 0, W, 4, "#e03131"));
      out.push(kit.shape.rect(0, H - 4, W, 4, "#e03131"));
    }
  }

  function draw(s) {
    var out = drawBackground3D(s);
    drawItems(s, out);
    drawPowerBars(s, out);
    return out.concat(kit.fx.draw(s));
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right"],
    help: "How to Play: Move tray with Left/Right keys (or drag). Catch Chai, Biscuits, Samosas, Jalebi & Kettles, complete random Challenges (+25), ride Chai Rush waves, and dodge Chillies!",
    start: start,
    step: step,
    draw: draw,
  };
}
