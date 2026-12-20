// Chai Catcher: 3D café background & wooden tray with crisp 2D items,
// cozy background music, sound effects, particle bursts, and random challenges.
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

  var PALETTE = dark
    ? {
        sky: "#1b1210",
        fog: "#2a1a14",
        floor: "#3a2418",
        stripe: "#4a2e1e",
        tray: "#c97b36",
        trayRim: "#e6a460",
        fever: "#ffd43b",
        mote: "#5c3d2e",
      }
    : {
        sky: "#ffe8b8",
        fog: "#ffd89b",
        floor: "#d9b382",
        stripe: "#c99e67",
        tray: "#6b3a1a",
        trayRim: "#9c5a2e",
        fever: "#f59f00",
        mote: "#fff3bf",
      };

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
    for (var i = 0; i < 10; i++) {
      motes.push({
        x: kit.int(rand, 10, W - 10),
        y: kit.int(rand, 20, H - 60),
        r: 1 + rand() * 1.5,
        vy: 0.18 + rand() * 0.2,
      });
    }
    return motes;
  }

  function start(rand) {
    var ch = pickChallenge(rand);
    var s = {
      score: 0,
      over: false,
      won: false,
      lives: CONFIG.maxLives,
      level: 1,
      x: W / 2,
      vx: 0,
      bounce: 0,
      tick: 0,
      drops: [],
      motes: makeMotes(rand),
      wait: 28,
      caught: 0,
      streak: 0,
      combo: 1,
      shield: 0,
      big: 0,
      magnet: 0,
      slow: 0,
      ch: ch,
    };
    kit.timer(s, "clock", CONFIG.roundSeconds);
    kit.music(s, "C4 E4 G4 A4 G4 E4 D4 F4", { tempo: 110, wave: "triangle", volume: 0.08, loop: true });
    s.time = kit.secondsLeft(s, "clock");
    s.progress = 0;
    s.status = ch.label;
    return s;
  }

  function spawnItem(s, rand) {
    var r = rand();
    var t = "cup";
    var chiliCut = Math.max(0.68, 0.80 - s.level * 0.02);
    if (r > 0.97) t = "kettle";
    else if (r > 0.92) {
      var pups = ["shield", "big", "magnet", "slow"];
      t = pups[kit.int(rand, 0, pups.length - 1)];
    } else if (r > 0.85) t = "samosa";
    else if (r > 0.76) t = "bis";
    else if (r > chiliCut) t = "chili";

    s.drops.push({
      x: kit.int(rand, 16, W - 16),
      y: -12,
      t: t,
      v: 1.0 + s.level * 0.16 + rand() * 0.35,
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
    } else {
      kit.sfx(s, "coin", { pitch: Math.min(1.8, 0.9 + s.combo * 0.15) });
      kit.fx.burst(s, d.x, d.y, { colour: fever ? "#ffd43b" : "#f3d9b1", count: 8, speed: 70 });
      s.status = fever ? "CHAI FEVER 2x! +" + pts : s.ch.label + " (" + s.ch.prog + "/" + s.ch.goal + ")";
    }
  }

  function step(s, input, rand) {
    s.tick++;
    var tw = s.big > 0 ? CONFIG.bigWidth : CONFIG.baseWidth;
    var prevX = s.x;
    if (input.left) s.x -= 5;
    if (input.right) s.x += 5;
    if (input.pointer && input.pointer.down && typeof input.pointer.x === "number") {
      s.x += (input.pointer.x - s.x) * 0.35;
    }
    s.x = kit.clamp(s.x, tw / 2, W - tw / 2);
    s.vx = s.x - prevX;
    if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - 0.18);

    if (s.shield > 0) s.shield--;
    if (s.big > 0) s.big--;
    if (s.magnet > 0) s.magnet--;
    if (s.slow > 0) s.slow--;

    for (var m = 0; m < s.motes.length; m++) {
      s.motes[m].y -= s.motes[m].vy;
      if (s.motes[m].y < 10) s.motes[m].y = H - 55;
    }

    var fever = s.streak >= CONFIG.feverStreak;
    if (--s.wait <= 0) {
      s.wait = Math.max(18, kit.int(rand, 24, 42) - s.level * 2);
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
          var base = d.t === "kettle" ? 5 : d.t === "samosa" ? 4 : d.t === "bis" ? 3 : 1;
          var pts = base * s.combo * (fever ? 2 : 1);
          s.score += pts;
          s.caught++;
          s.streak++;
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

    s.level = 1 + Math.floor(s.caught / 10);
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
    s.time = kit.secondsLeft(s, "clock");
    return s;
  }

  function drawBackground3D(s) {
    var cam = d3.camera({ x: 0, y: 4.8, z: -7.5, pitch: -0.35, fov: 60, far: 35, width: W, height: H });
    var scene = [
      d3.plane(0, -1.8, 2, 16, 18, PALETTE.floor),
      d3.plane(0, -1.78, 0, 8, 0.35, PALETTE.stripe),
    ];

    var out = [kit.shape.rect(0, 0, W, H, PALETTE.sky)];
    for (var m = 0; m < s.motes.length; m++) {
      out.push(kit.shape.circle(s.motes[m].x, s.motes[m].y, s.motes[m].r, PALETTE.mote));
    }
    out = out.concat(d3.render(cam, scene, { fog: PALETTE.fog, fogStart: 15, fogEnd: 32 }));

    // Tray drawn at exact hitbox y (CONFIG.trayY) so every catch lines up 100%
    var tw = s.big > 0 ? CONFIG.bigWidth : CONFIG.baseWidth;
    var ty = CONFIG.trayY + s.bounce * 3;
    var trayCol = s.streak >= CONFIG.feverStreak ? PALETTE.fever : PALETTE.tray;
    if (s.shield > 0) {
      out.push(kit.shape.rect(s.x - tw / 2 - 4, ty - 4, tw + 8, 22, "#4dabf7", 7));
    }
    out.push(kit.shape.rect(s.x - tw / 2, ty + 3, tw, 12, "#2b1608", 5));
    out.push(kit.shape.rect(s.x - tw / 2, ty, tw, 12, trayCol, 5));
    out.push(kit.shape.rect(s.x - tw / 2 + 4, ty + 2, tw - 8, 3, PALETTE.trayRim, 2));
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
    help: "How to Play: Move tray with Left/Right keys (or drag). Catch Chai, Biscuits, Samosas & Kettles, complete random Challenges (+25), and dodge Chillies!",
    start: start,
    step: step,
    draw: draw,
  };
}
