// Firefly Maze: guide a firefly through a hedge garden at night, collecting every dew drop while beetles roam the
// paths. A lantern makes the beetles pale and slow for a few seconds, and a pale beetle can be caught. Clear the
// garden to go on to a faster night.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/firefly-maze, MIT) and moved here
// unchanged in play. The HUD shows the lives and the night (state.lives, state.level); the status line names the night.
function game(ctx) {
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
  var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  var NAMES = ["left", "right", "up", "down"];
  var BACK = { left: "right", right: "left", up: "down", down: "up" };
  var COLOURS = ["#c66bf0", "#f0745f", "#5fb4f0"];
  var light = ctx && ctx.mode === "light";
  var SOIL = light ? "#e9efe2" : "#152019";
  var HEDGE = light ? "#4f9a63" : "#2c6e43";
  var LEAF = light ? "#6cb87f" : "#3d8c57";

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
  }
  function place(s) {
    s.fly = { x: HOME.x, y: HOME.y, dir: "left", want: "left", p: 0 };
    s.bugs = [];
    for (var i = 0; i < 3; i++) s.bugs.push({ x: NEST.x, y: NEST.y, dir: i === 1 ? "right" : "left", p: 0, wait: 60 + i * 90, pale: false, home: false });
    s.ready = 90;
  }
  function start() {
    var s = { score: 0, over: false, lives: 3, level: 1, pale: 0, chain: 0, t: 0, flash: 0, pops: [] };
    fill(s);
    place(s);
    s.status = status(s);
    return s;
  }
  function status(s) {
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
        s.pops.push({ x: px(b), y: py(b), text: "+" + pts, t: 45 });
        b.pale = false;
        b.home = true;
      } else {
        s.lives--;
        s.flash = 40;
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
    if (s.flash > 0) s.flash--;
    s.pops = s.pops.filter(function (p) {
      p.t--;
      p.y -= 0.3;
      return p.t > 0;
    });
    if (s.ready > 0) {
      s.ready--;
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
          if (d === 2) {
            s.pale = 360;
            s.chain = 0;
            s.bugs.forEach(function (b) {
              if (!b.home) b.pale = true;
            });
          }
        }
      }
    }
    if (s.pale > 0) {
      s.pale--;
      if (s.pale === 0) s.bugs.forEach(function (b) {
        b.pale = false;
      });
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
      fill(s);
      place(s);
    }
    s.status = status(s);
    return s;
  }
  function draw(s) {
    var out = [["rect", 0, 0, W * T, H * T, SOIL]];
    for (var y = 0; y < H; y++)
      for (var x = 0; x < W; x++) {
        if (MAP[y].charAt(x) !== "#") continue;
        out.push(["rect", x * T + 0.5, y * T + 0.5, T - 1, T - 1, HEDGE, 3]);
        if ((x + y) % 3 === 0) out.push(["circle", x * T + T / 2, y * T + T / 2, 2.2, LEAF]);
      }
    var glow = Math.sin(s.t / 6) * 0.8;
    for (var key in s.dew) {
      var p = key.split(",");
      var cx = Number(p[0]) * T + T / 2;
      var cy = Number(p[1]) * T + T / 2;
      if (s.dew[key] === 2) {
        out.push(["circle", cx, cy, 5 + glow, "#ffcf5a44"]);
        out.push(["rect", cx - 2.5, cy - 3.5, 5, 7, "#ffcf5a", 1.5]);
      } else out.push(["circle", cx, cy, 1.7, "#9be7ff"]);
    }
    s.bugs.forEach(function (b, i) {
      if (b.wait > 0 && s.t % 20 < 10) return;
      var bx = px(b);
      var by = py(b);
      var body = b.home ? "#ffffff55" : b.pale ? (s.pale < 90 && s.t % 16 < 8 ? "#ffffff" : "#9fb2c6") : COLOURS[i % COLOURS.length];
      out.push(["line", bx - 5, by - 3, bx + 5, by + 3, "#00000066", 1.2]);
      out.push(["line", bx - 5, by + 3, bx + 5, by - 3, "#00000066", 1.2]);
      out.push(["circle", bx, by, 4.6, body]);
      out.push(["line", bx, by - 4, bx, by + 4, "#00000055", 1]);
      out.push(["circle", bx + DIRS[b.dir][0] * 4, by + DIRS[b.dir][1] * 4, 2, "#1b1b1b"]);
    });
    var fx = px(s.fly);
    var fy = py(s.fly);
    var flick = s.flash > 0 && s.flash % 8 < 4;
    if (!flick) {
      out.push(["circle", fx, fy, 8 + glow, "#fff27a33"]);
      out.push(["poly", "#ffffffaa", fx - 1, fy - 1, fx - 7, fy - 5, fx - 4, fy + 1]);
      out.push(["poly", "#ffffffaa", fx + 1, fy - 1, fx + 7, fy - 5, fx + 4, fy + 1]);
      out.push(["circle", fx, fy, 3.6, "#fff27a"]);
    }
    s.pops.forEach(function (p) {
      out.push(["text", p.x, p.y, p.text, "#ffffff", 8]);
    });
    if (s.ready > 0) out.push(["text", (W * T) / 2, 9 * T + T / 2, s.level > 1 && s.ready > 60 ? "Night " + s.level : "Ready", "#fff27a", 12]);
    return out;
  }
  // The demo player (and the checker's proof). It knows how far every path tile is from every other, so at each tile
  // it takes the nearest dew drop it can reach well before any beetle can, hunts pale beetles while the lantern
  // lasts, and otherwise keeps its distance. A garden has no last night, so after about nine minutes (step 32,000)
  // it stops being careful and lets the beetles end the game: the checker needs a game that ends.
  var DIST = null;
  var ROOM = 8; // fewer safe tiles than this ahead is a trap
  function dists() {
    DIST = [];
    for (var a = 0; a < W * H; a++) {
      if (wall(a % W, Math.floor(a / W))) continue;
      var d = (DIST[a] = []), q = [a], i = 0;
      d[a] = 0;
      while (i < q.length) {
        var c = q[i++];
        for (var k = 0; k < 4; k++) {
          var v = DIRS[NAMES[k]], n = c + v[0] + v[1] * W;
          if (d[n] === undefined && !wall(n % W, Math.floor(n / W))) {
            d[n] = d[c] + 1;
            q.push(n);
          }
        }
      }
    }
  }
  function bot(s) {
    var f = s.fly, fp = flyPace(s), here = f.y * W + f.x, end = s.t > 32000, th = [], prey = [], want = {}, M = end ? -1e9 : 13;
    var nest = NEST.y * W + NEST.x, np = Math.max(6, 11 - s.level), i, k, v, n, c;
    if (s.over || s.ready > 0) return want;
    if (!DIST) dists();
    // Every beetle is a threat: [the tile it is at or going to, steps until it can leave it, steps a tile].
    s.bugs.forEach(function (b) {
      var w = DIRS[b.dir], at = b.p > 0 ? b.x + w[0] + (b.y + w[1]) * W : b.x + b.y * W;
      if (b.home) th.push([nest, 60, np]);
      else if (b.wait > 0) th.push([nest, b.wait, np]);
      else if (b.pale) {
        if (s.pale > 30) prey.push(at, b.x + b.y * W);
        th.push([at, s.pale, np]);
      } else {
        th.push([at, b.p > 0 ? (1 - b.p) * np : 0, np]);
        if (b.p > 0 && b.p < 0.6) th.push([b.x + b.y * W, 0, np]);
        if (end) prey.push(at);
      }
    });
    // How long before a beetle could be on a tile, counted from when the firefly gets there.
    function slack(tile, t) {
      var m = 1e9;
      for (var j = 0; j < th.length; j++) m = Math.min(m, th[j][1] + DIST[th[j][0]][tile] * th[j][2] - t);
      return m;
    }
    if (f.p > 0) {
      v = DIRS[f.dir];
      if (slack(here + v[0] + v[1] * W, (1 - f.p) * fp) <= M && slack(here, f.p * fp) > M) want[BACK[f.dir]] = true;
      return want;
    }
    // At a tile: for each way on, look outwards along safe tiles and note how much room there is, and how far the
    // nearest pale beetle and dew drop are. Take a pale beetle first, else the dew, but never a way with little room.
    var order = [f.dir].concat(NAMES), best = null, bestV = -1e9, far = f.dir, farS = -1e9, done = {};
    for (k = 0; k < order.length; k++) {
      v = DIRS[order[k]];
      n = here + v[0] + v[1] * W;
      if (done[n] || wall(n % W, Math.floor(n / W))) continue;
      done[n] = 1;
      c = slack(n, fp);
      if (c > farS) {
        farS = c;
        far = order[k];
      }
      if (c <= M) continue;
      var q = [[n, fp]], seen = {}, dew = 0, hunt = 0, j, e, x;
      seen[n] = 1;
      for (i = 0; i < q.length; i++) {
        e = q[i];
        if (!hunt && prey.indexOf(e[0]) >= 0 && (end || e[1] < s.pale - 10)) hunt = e[1];
        if (!dew && s.dew[(e[0] % W) + "," + Math.floor(e[0] / W)]) dew = e[1];
        for (j = 0; j < 4; j++) {
          v = DIRS[NAMES[j]];
          x = e[0] + v[0] + v[1] * W;
          if (seen[x] || wall(x % W, Math.floor(x / W))) continue;
          seen[x] = 1;
          if (slack(x, e[1] + fp) > M) q.push([x, e[1] + fp]);
        }
      }
      if (!dew) {
        // No dew within safe reach this way: still drift towards the nearest drop.
        dew = 1e4;
        for (x in s.dew) {
          e = x.split(",");
          dew = Math.min(dew, 1e3 + DIST[n][Number(e[0]) + Number(e[1]) * W]);
        }
      }
      c = q.length < ROOM ? q.length - 1e6 : hunt ? 1e6 - hunt : -dew;
      if (c > bestV) {
        bestV = c;
        best = order[k];
      }
    }
    want[best || far] = true;
    return want;
  }
  return {
    width: W * T,
    height: H * T,
    controls: ["left", "up", "down", "right"],
    help: "Arrow keys or the buttons. Collect every dew drop; a lantern makes the beetles pale, and a pale beetle can be caught.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
