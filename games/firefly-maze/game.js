// Firefly Maze: guide a firefly through a hedge garden at night, collecting every dew drop while beetles roam the
// paths. A lantern makes the beetles pale and slow for a few seconds, and a pale beetle can be caught. Clear the
// garden to go on to a faster night.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/firefly-maze, MIT). The HUD shows the
// lives and the night (state.lives, state.level); the status line names the night. 2.0 turns the lights out: the
// garden is dark but for the firefly's own light, the dew and the lanterns (kit 2.2: glows, gradients, rings), every
// dew drop is a note of a scale, and the tune changes while a lantern burns. On an older kit it plays drawn plainly.
function game(ctx) {
  var kit = ctx.kit;
  var fx = kit.fx;
  var T = 12; // one tile, in the game's units
  var MAP = [
    "###################",
    "#L.......#.......L#",
    "#.###.##.#.##.###.#",
    "#.................#",
    "#.#.####.#.####.#.#",
    "#.#......#......#.#",
    "#.##.###.#.###.##.#",
    "#........B........#",
    "##.#.#.#####.#.#.##",
    "#..#.#...#...#.#..#",
    "#.##.###.#.###.##.#",
    "#........P........#",
    "#.###.#.###.#.###.#",
    "#.....#..#..#.....#",
    "###.#.##.#.##.#.###",
    "#...#.........#...#",
    "#.#.#.###.###.#.#.#",
    "#.#...#.....#...#.#",
    "#L###.#.###.#.###L#",
    "#.................#",
    "###################",
  ];
  var W = MAP[0].length;
  var H = MAP.length;
  var BW = W * T;
  var BH = H * T;
  var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  var NAMES = ["left", "right", "up", "down"];
  var BACK = { left: "right", right: "left", up: "down", down: "up" };
  var COLOURS = ["#c66bf0", "#f0745f", "#5fb4f0"];
  var light = ctx && ctx.mode === "light";
  var SOIL = light ? "#dfe8d6" : "#101a14";
  var SOIL2 = light ? "#cfdcc4" : "#0b130f";
  var PEBBLE = light ? "#b9c8ad" : "#1c2a21";
  var DARK = light ? "#2a3a5a3d" : "#02060c9c";
  var WARM = light ? "#ffb84d2e" : "#ffb84d24";
  // The hedges change with the night: [shade, body, leaf, bloom].
  var HEDGES = [
    ["#143d26", "#236b3f", "#3f9a5c", "#ffd1e8"],
    ["#12404a", "#1f6f7a", "#3aa3a8", "#fff3b0"],
    ["#3a2456", "#5c3d8c", "#8562c0", "#bff3ff"],
    ["#5a3a16", "#8f6424", "#c08f3c", "#ffe9c9"],
  ];
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  var CALM = kit.song
    ? kit.song({
        bpm: 92,
        tracks: [
          { wave: "triangle", volume: 0.16, notes: "D3 . . . A3 . . . D3 . . . A3 . C4 . | Bb2 . . . F3 . . . Bb2 . . . F3 . A3 . | G2 . . . D3 . . . G2 . . . D3 . F3 . | A2 . . . E3 . . . A2 . . . C#3 . E3 ." },
          { wave: "sine", volume: 0.11, notes: "F5 - - . A5 - - . D5 - - - . . E5 F5 | D5 - - . F5 - - . Bb4 - - - . . C5 D5 | Bb4 - - . D5 - - . G4 - - - . . A4 Bb4 | A4 - - - C#5 - - - E5 - - - . . . ." },
          { wave: "square", volume: 0.022, notes: "D4 . A4 . F4 . A4 . D4 . A4 . F4 . A4 . | Bb3 . F4 . D4 . F4 . Bb3 . F4 . D4 . F4 . | G3 . D4 . Bb3 . D4 . G3 . D4 . Bb3 . D4 . | A3 . E4 . C#4 . E4 . A3 . E4 . C#4 . E4 ." },
          { wave: "drums", volume: 0.07, notes: "h . . . h . . . h . . . h . h ." },
        ],
      })
    : null;
  var CHASE = kit.song
    ? kit.song({
        bpm: 150,
        tracks: [
          { wave: "triangle", volume: 0.2, notes: "D3 D3 . D3 . D3 F3 . G3 G3 . G3 . G3 A3 . | Bb2 Bb2 . Bb2 . Bb2 D3 . A2 A2 . A2 . C#3 E3 ." },
          { wave: "square", volume: 0.05, notes: "D5 F5 A5 D6 A5 F5 D5 F5 G5 Bb5 D6 G6 D6 Bb5 A5 C#6 | Bb4 D5 F5 Bb5 F5 D5 Bb4 D5 A4 C#5 E5 A5 E5 C#5 A4 E5" },
          { wave: "drums", volume: 0.18, notes: "k h s h k k s h" },
        ],
      })
    : null;
  function ringFx(s, x, y, o) {
    if (fx.ring) fx.ring(s, x, y, o);
  }
  // A number from 0 to 1 that is always the same for a tile: where its leaves and pebbles are.
  function rnd(n) {
    var f = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return f - Math.floor(f);
  }

  function find(ch) {
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (MAP[y].charAt(x) === ch) return { x: x, y: y };
    return { x: 1, y: 1 };
  }
  var HOME = find("P");
  var NEST = find("B");
  function wall(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    return MAP[y].charAt(x) === "#";
  }
  function open(e, d) {
    var v = DIRS[d];
    return !wall(e.x + v[0], e.y + v[1]);
  }
  function fill(s) {
    s.dew = {};
    s.left = 0;
    for (var y = 0; y < H; y++)
      for (var x = 0; x < W; x++) {
        var c = MAP[y].charAt(x);
        if (c === "." || c === "L") {
          s.dew[x + "," + y] = c === "L" ? 2 : 1;
          s.left++;
        }
      }
    s.all = s.left;
  }
  function place(s) {
    s.fly = { x: HOME.x, y: HOME.y, dir: "left", want: "left", p: 0 };
    s.bugs = [];
    for (var i = 0; i < 3; i++) s.bugs.push({ x: NEST.x, y: NEST.y, dir: i === 1 ? "right" : "left", p: 0, wait: 60 + i * 90, pale: false, home: false });
    s.trail = [];
    s.ready = 90;
  }
  function start() {
    var s = { score: 0, over: false, lives: 3, level: 1, pale: 0, chain: 0, t: 0, flash: 0, run: 0, runT: 0, glow: 84 };
    fill(s);
    place(s);
    s.status = status(s);
    return s;
  }
  function status(s) {
    s.progress = 1 - s.left / (s.all || 1);
    return "Night " + s.level + (s.pale > 0 ? " · lantern lit" : "");
  }
  // How many steps one tile takes.
  function flyPace(s) {
    return Math.max(5, 8 - Math.floor((s.level - 1) / 2));
  }
  function bugPace(s, b) {
    if (b.home) return 4;
    if (b.pale) return 16;
    return Math.max(6, 11 - s.level);
  }
  function chase(s, b, rand) {
    var choices = NAMES.filter(function (d) {
      return d !== BACK[b.dir] && open(b, d);
    });
    if (!choices.length) return BACK[b.dir];
    var target = b.home ? NEST : s.fly;
    var best = choices[0];
    var bestD = b.pale ? -1 : 1e9;
    for (var i = 0; i < choices.length; i++) {
      var v = DIRS[choices[i]];
      var dx = b.x + v[0] - target.x;
      var dy = b.y + v[1] - target.y;
      var d = dx * dx + dy * dy;
      if (b.pale ? d > bestD : d < bestD) {
        bestD = d;
        best = choices[i];
      }
    }
    // Beetles are not perfect hunters: now and then one wanders.
    if (!b.home && rand() < (b.pale ? 0.5 : 0.35)) return choices[Math.floor(rand() * choices.length)];
    return best;
  }
  function hitBugs(s) {
    for (var i = 0; i < s.bugs.length; i++) {
      var b = s.bugs[i];
      if (b.wait > 0 || b.home) continue;
      var near = Math.abs(px(b) - px(s.fly)) < T * 0.7 && Math.abs(py(b) - py(s.fly)) < T * 0.7;
      if (!near) continue;
      if (b.pale) {
        s.chain++;
        var pts = 100 * Math.pow(2, Math.min(3, s.chain));
        s.score += pts;
        fx.pop(s, px(b), py(b) - 4, "+" + pts, { colour: light ? "#33415c" : "#ffffff", size: 9, seconds: 0.8, rise: 14 });
        fx.burst(s, px(b), py(b), { colours: ["#dff3ff", "#9fb2c6", COLOURS[i % 3]], count: 14, speed: 2, seconds: 0.6, glow: true });
        ringFx(s, px(b), py(b), { colour: "#dff3ff", radius: 22, width: 2, seconds: 0.4 });
        kit.sfx(s, "zap", { pitch: 0.8 + s.chain * 0.15 });
        kit.sfx(s, "coin", { pitch: 0.8 + s.chain * 0.15 });
        b.pale = false;
        b.home = true;
      } else {
        s.lives--;
        s.flash = 40;
        fx.burst(s, px(s.fly), py(s.fly), { colours: ["#fff27a", "#ffd24a", "#ffffff"], count: 26, speed: 2.4, seconds: 0.9, glow: true });
        ringFx(s, px(s.fly), py(s.fly), { colour: "#fff27a", radius: 40, width: 3, seconds: 0.6 });
        fx.shake(s, 6, 0.4);
        fx.flash(s, "#ff5a4a", 0.35);
        kit.sfx(s, "hit");
        kit.sfx(s, "lose");
        if (s.lives <= 0) {
          s.over = true;
        } else place(s);
        return;
      }
    }
  }
  function px(e) {
    var v = DIRS[e.dir];
    return (e.x + v[0] * e.p) * T + T / 2;
  }
  function py(e) {
    var v = DIRS[e.dir];
    return (e.y + v[1] * e.p) * T + T / 2;
  }
  function step(s, input, rand) {
    s.t++;
    fx.step(s);
    if (s.flash > 0) s.flash--;
    if (s.runT > 0 && --s.runT === 0) s.run = 0;
    s.glow += ((s.pale > 0 ? 160 : 84) - s.glow) * 0.08;
    if (kit.music) kit.music(s, s.pale > 0 ? CHASE : CALM, { tempo: s.pale > 0 ? 1 : Math.min(1.4, 0.94 + s.level * 0.06), volume: s.ready > 0 ? 0.6 : 1 });
    if (s.ready > 0) {
      s.ready--;
      if (s.ready === 0) kit.sfx(s, "blip", { pitch: 1.4 });
      return s;
    }
    var f = s.fly;
    for (var k = 0; k < NAMES.length; k++) if (input[NAMES[k]]) f.want = NAMES[k];
    // Turning back is allowed at any time; other turns at the next tile.
    if (f.want === BACK[f.dir] && f.p > 0) {
      f.x += DIRS[f.dir][0];
      f.y += DIRS[f.dir][1];
      f.p = 1 - f.p;
      f.dir = f.want;
    }
    if (f.p === 0) {
      if (open(f, f.want)) f.dir = f.want;
    }
    if (f.p > 0 || open(f, f.dir)) {
      f.p += 1 / flyPace(s);
      if (f.p >= 1) {
        f.x += DIRS[f.dir][0];
        f.y += DIRS[f.dir][1];
        f.p = 0;
        var key = f.x + "," + f.y;
        var d = s.dew[key];
        if (d) {
          delete s.dew[key];
          s.left--;
          s.score += d === 2 ? 50 : 10;
          var cx = f.x * T + T / 2, cy = f.y * T + T / 2;
          if (d === 2) {
            s.pale = 360;
            s.chain = 0;
            s.bugs.forEach(function (b) {
              if (!b.home) b.pale = true;
            });
            fx.burst(s, cx, cy, { colours: ["#ffcf5a", "#fff1c2", "#ff9a3a"], count: 20, speed: 2.2, seconds: 0.8, glow: true });
            ringFx(s, cx, cy, { colour: "#ffcf5a", radius: 70, width: 3, seconds: 0.8 });
            fx.flash(s, "#ffcf5a", 0.4);
            fx.pop(s, kit.clamp(cx, 34, BW - 34), cy - 8, "Lantern lit!", { colour: light ? "#8a5a00" : "#ffe9a8", size: 10, seconds: 1 });
            kit.sfx(s, "power");
            kit.sfx(s, "chime");
          } else {
            // Every drop is the next note of a scale, for as long as the firefly keeps finding them.
            fx.burst(s, cx, cy, { colour: "#9be7ff", count: 4, speed: 0.9, seconds: 0.3, size: 1.2 });
            if (kit.tone) kit.tone(s, SCALE[s.run % SCALE.length] * (s.run >= SCALE.length * 2 ? 2 : 1), { wave: "triangle", seconds: 0.09, volume: 0.28 });
            else kit.sfx(s, "tick");
            s.run = (s.run + 1) % (SCALE.length * 3);
            s.runT = 26;
          }
        }
      }
    }
    s.trail.push([px(f), py(f)]);
    if (s.trail.length > 12) s.trail.shift();
    if (s.pale > 0) {
      s.pale--;
      if (s.pale === 90) kit.sfx(s, "tick");
      if (s.pale === 0) {
        s.bugs.forEach(function (b) {
          b.pale = false;
        });
        kit.sfx(s, "sweep", { pitch: 0.7 });
      }
    }
    for (var i = 0; i < s.bugs.length; i++) {
      var b = s.bugs[i];
      if (b.wait > 0) {
        b.wait--;
        continue;
      }
      if (b.p === 0) b.dir = chase(s, b, rand);
      if (b.p > 0 || open(b, b.dir)) {
        b.p += 1 / bugPace(s, b);
        if (b.p >= 1) {
          b.x += DIRS[b.dir][0];
          b.y += DIRS[b.dir][1];
          b.p = 0;
          if (b.home && b.x === NEST.x && b.y === NEST.y) {
            b.home = false;
            b.wait = 45;
          }
        }
      }
    }
    hitBugs(s);
    if (!s.over && s.left <= 0) {
      s.level++;
      s.score += 500;
      fx.pop(s, BW / 2, BH / 2 - 18, "Garden cleared  +500", { colour: light ? "#8a5a00" : "#fff27a", size: 12, seconds: 1.4 });
      for (var w = 0; w < 4; w++) fx.burst(s, 40 + w * 50, 60 + (w % 2) * 110, { colours: ["#fff27a", "#9be7ff", "#ff9ad5"], count: 14, speed: 2, gravity: 0.02, seconds: 1, glow: true });
      kit.sfx(s, "clear");
      kit.sfx(s, "win");
      s.pale = 0;
      fill(s);
      place(s);
    }
    s.status = status(s);
    return s;
  }

  // ---- The picture ----

  function garden(s, out) {
    var hd = HEDGES[(s.level - 1) % HEDGES.length];
    if (light && kit.colour) hd = [kit.colour.tint(hd[0], 0.3), kit.colour.tint(hd[1], 0.28), kit.colour.tint(hd[2], 0.3), hd[3]];
    out.push(["rect", 0, 0, BW, BH, SOIL], ["grad", 0, 0, BW, BH, SOIL, SOIL2]);
    var x, y, n;
    for (y = 1; y < H - 1; y++)
      for (x = 1; x < W - 1; x++) {
        if (wall(x, y)) continue;
        n = x * 31 + y * 17;
        if (rnd(n) > 0.62) out.push(["circle", x * T + 2 + rnd(n + 1) * 8, y * T + 2 + rnd(n + 2) * 8, 0.8 + rnd(n + 3), PEBBLE]);
      }
    // The hedges: a shadow on the path below, a body that joins its neighbours, a rounded top and a few leaves.
    for (y = 0; y < H; y++)
      for (x = 0; x < W; x++) {
        if (!wall(x, y)) continue;
        if (!wall(x, y + 1)) out.push(["rect", x * T, y * T + T - 1, T, 4, "#00000055"]);
        out.push(["rect", x * T, y * T, T, T, hd[0]]);
      }
    for (y = 0; y < H; y++)
      for (x = 0; x < W; x++) {
        if (!wall(x, y)) continue;
        n = x * 53 + y * 29;
        var l = wall(x - 1, y) ? 0 : 0.8, r = wall(x + 1, y) ? 0 : 0.8;
        out.push(["rect", x * T + l, y * T - 1.5, T - l - r, T - 0.5, hd[1], 3.5]);
        out.push(["circle", x * T + 3 + rnd(n) * 6, y * T + 1.5 + rnd(n + 1) * 5, 1.8 + rnd(n + 2), hd[2]]);
        if (rnd(n + 3) > 0.45) out.push(["circle", x * T + 2 + rnd(n + 4) * 8, y * T + 4 + rnd(n + 5) * 4, 1.3, hd[2]]);
        if (rnd(n + 6) > 0.86) out.push(["circle", x * T + 3 + rnd(n + 7) * 6, y * T + 2 + rnd(n + 8) * 5, 1.1, hd[3]]);
      }
  }
  function beetle(s, out, b, i) {
    if (b.wait > 0 && s.t % 20 < 10) return;
    var bx = px(b), by = py(b);
    var dx = DIRS[b.dir][0], dy = DIRS[b.dir][1];
    var sx = -dy, sy = dx; // across the beetle
    var hue = COLOURS[i % COLOURS.length];
    if (b.home) {
      // A caught beetle is only its eyes, hurrying back to the nest.
      out.push(["glow", bx, by, 7, "#ffffff44"], ["circle", bx + dx * 2 + sx * 1.8, by + dy * 2 + sy * 1.8, 1.2, "#ffffff"], ["circle", bx + dx * 2 - sx * 1.8, by + dy * 2 - sy * 1.8, 1.2, "#ffffff"]);
      return;
    }
    var blink = b.pale && s.pale < 90 && s.t % 16 < 8;
    var shell = b.pale ? (blink ? "#ffffff" : "#9fb2c6") : hue;
    var shade = b.pale ? "#5f7286" : kit.colour ? kit.colour.tint(hue, -0.45) : "#00000066";
    var shake = b.pale ? Math.sin(s.t * 1.3 + i) * 0.5 : 0;
    bx += sx * shake;
    by += sy * shake;
    var walk = Math.sin(s.t / (b.pale ? 5 : 2.4) + i * 2);
    for (var k = -1; k <= 1; k++) {
      var sw = (k === 0 ? -walk : walk) * 1.6;
      out.push(["line", bx + dx * k * 2.4, by + dy * k * 2.4, bx + dx * (k * 3 + sw) + sx * 6.4, by + dy * (k * 3 + sw) + sy * 6.4, "#0a0a0acc", 1.1]);
      out.push(["line", bx + dx * k * 2.4, by + dy * k * 2.4, bx + dx * (k * 3 - sw) - sx * 6.4, by + dy * (k * 3 - sw) - sy * 6.4, "#0a0a0acc", 1.1]);
    }
    if (!b.pale) out.push(["glow", bx, by, 11, hue + "44"]);
    out.push(["circle", bx + dx * 3.8, by + dy * 3.8, 2.7, "#17171c"]);
    out.push(["circle", bx - dx * 0.4, by - dy * 0.4, 4.9, shade], ["circle", bx - dx * 0.6 - 0.4, by - dy * 0.6 - 0.5, 4.2, shell]);
    out.push(["line", bx - dx * 4.6, by - dy * 4.6, bx + dx * 2.6, by + dy * 2.6, shade, 0.9]);
    out.push(["circle", bx - dx * 1.8 + sx * 2.1, by - dy * 1.8 + sy * 2.1, 0.9, shade], ["circle", bx + dx * 0.6 - sx * 2.3, by + dy * 0.6 - sy * 2.3, 0.9, shade], ["circle", bx - 1.6, by - 1.9, 1.1, "#ffffff66"]);
    var eye = b.pale ? "#bfe6ff" : "#ff3d3d";
    out.push(["glow", bx + dx * 4.6, by + dy * 4.6, 5, eye + "88"], ["circle", bx + dx * 4.9 + sx * 1.5, by + dy * 4.9 + sy * 1.5, 0.9, eye], ["circle", bx + dx * 4.9 - sx * 1.5, by + dy * 4.9 - sy * 1.5, 0.9, eye]);
  }
  function firefly(s, out) {
    var f = s.fly;
    var x = px(f), y = py(f);
    var dx = DIRS[f.dir][0], dy = DIRS[f.dir][1];
    var sx = -dy, sy = dx;
    var pulse = Math.sin(s.t / 6);
    for (var i = 0; i < s.trail.length - 1; i++) {
      var a = (i + 1) / s.trail.length;
      out.push(["circle", s.trail[i][0], s.trail[i][1], 0.6 + a * 2, "#fff27a" + ["11", "1c", "26", "33"][Math.min(3, Math.floor(a * 4))]]);
    }
    out.push(["glow", x - dx * 3, y - dy * 3, 22 + pulse * 2, "#fff27a77"]);
    var flap = Math.sin(s.t * 0.9) * 2.2;
    out.push(["poly", "#eaf6ffb0", x + sx * 1, y + sy * 1, x + sx * (7 + flap) - dx * 1, y + sy * (7 + flap) - dy * 1, x + sx * 3 - dx * 5, y + sy * 3 - dy * 5]);
    out.push(["poly", "#eaf6ffb0", x - sx * 1, y - sy * 1, x - sx * (7 + flap) - dx * 1, y - sy * (7 + flap) - dy * 1, x - sx * 3 - dx * 5, y - sy * 3 - dy * 5]);
    out.push(["circle", x - dx * 3.2, y - dy * 3.2, 3.2 + pulse * 0.3, "#ffe94a"], ["circle", x - dx * 3.2, y - dy * 3.2, 1.6, "#fffbd6"]);
    out.push(["circle", x, y, 2.5, "#b87420"], ["circle", x + dx * 2.8, y + dy * 2.8, 1.9, "#3a2410"]);
    out.push(["line", x + dx * 3.6 + sx, y + dy * 3.6 + sy, x + dx * 6 + sx * 2.2, y + dy * 6 + sy * 2.2, "#3a2410", 0.7], ["line", x + dx * 3.6 - sx, y + dy * 3.6 - sy, x + dx * 6 - sx * 2.2, y + dy * 6 - sy * 2.2, "#3a2410", 0.7]);
  }
  function draw(s) {
    var out = [];
    garden(s, out);
    var fxp = px(s.fly), fyp = py(s.fly);
    // The night: dark everywhere but around the firefly. A lit lantern pushes it back and warms the garden.
    out.push(["glow", fxp, fyp, s.glow + Math.sin(s.t / 9) * 2, "#00000000", DARK]);
    if (s.pale > 0) out.push(["rect", 0, 0, BW, BH, WARM]);
    // Motes drifting over the hedges.
    for (var m = 0; m < 9; m++) {
      var mx = (rnd(m * 7 + 1) * BW + Math.sin(s.t / 90 + m * 2) * 14 + s.t * 0.05 * (m % 2 ? 1 : -1) + BW * 4) % BW;
      var my = rnd(m * 7 + 2) * BH + Math.cos(s.t / 70 + m) * 10;
      var on = Math.sin(s.t / 24 + m * 1.7) > -0.2;
      if (on) out.push(["circle", mx, my, 2.4, "#d8ff8a22"], ["circle", mx, my, 0.8, "#e8ffb0"]);
    }
    var tw = Math.floor(s.t / 8);
    for (var key in s.dew) {
      var p = key.split(",");
      var gx = Number(p[0]), gy = Number(p[1]);
      var cx = gx * T + T / 2, cy = gy * T + T / 2;
      if (s.dew[key] === 2) {
        var fl = Math.sin(s.t / 4 + gx) * 0.7;
        out.push(["glow", cx, cy, 20 + fl * 2, "#ffcf5a66"]);
        out.push(["line", cx, cy - 6.5, cx, cy - 5, "#6b4a1f", 1], ["rect", cx - 3.6, cy - 5, 7.2, 1.6, "#6b4a1f", 0.8], ["rect", cx - 3, cy - 3.6, 6, 7.6, "#ffcf5a", 1.6], ["rect", cx - 3.6, cy + 3.6, 7.2, 1.6, "#6b4a1f", 0.8]);
        out.push(["circle", cx, cy + 0.6 - fl * 0.4, 1.9, "#fff6d0"], ["line", cx - 3, cy - 3.4, cx - 3, cy + 3.6, "#6b4a1f", 0.7], ["line", cx + 3, cy - 3.4, cx + 3, cy + 3.6, "#6b4a1f", 0.7]);
      } else {
        var spark = rnd(gx * 13 + gy * 7 + tw) > 0.9;
        out.push(["circle", cx, cy, 3.2, "#9be7ff2b"], ["circle", cx, cy, spark ? 2.1 : 1.6, "#9be7ff"], ["circle", cx - 0.5, cy - 0.5, 0.6, "#ffffff"]);
        if (spark) out.push(["line", cx - 3.4, cy, cx + 3.4, cy, "#ffffffaa", 0.5], ["line", cx, cy - 3.4, cx, cy + 3.4, "#ffffffaa", 0.5]);
      }
    }
    s.bugs.forEach(function (b, i) {
      beetle(s, out, b, i);
    });
    if (!(s.flash > 0 && s.flash % 8 < 4)) firefly(s, out);
    if (s.ready > 0) {
      var msg = s.level > 1 && s.ready > 60 ? "Night " + s.level : "Ready";
      out.push(["glow", BW / 2, 9 * T + T / 2, 46, light ? "#ffffffcc" : "#000000aa"], ["text", BW / 2, 9 * T + T / 2, msg, light ? "#8a5a00" : "#fff27a", 13]);
    }
    return fx.draw(s, out);
  }
  return {
    width: BW,
    height: BH,
    controls: ["left", "up", "down", "right"],
    help: "Arrow keys or the buttons. Collect every dew drop; a lantern makes the beetles pale, and a pale beetle can be caught.",
    start: start,
    step: step,
    draw: draw,
  };
}
