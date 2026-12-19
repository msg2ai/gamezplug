// Cargo Drop: crates are lowered into a ship's hold. Slide and turn each load so it lands snugly; a row filled from
// wall to wall is unloaded and the crates above settle. Loads come as a pair, a row of three, a corner, a square or a
// cross. The hold is 9 crates wide and 15 deep.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/cargo-drop, MIT) and moved here
// unchanged in play. The HUD shows the level (state.level) and the progress to the next one (state.progress).
function game(ctx) {
  var C = 16; // one crate, in the game's units
  var COLS = 9;
  var ROWS = 15;
  var SIDE = 64; // the panel on the right: the next load and the rows unloaded
  var LOADS = [
    { cells: [[0, 0], [1, 0]], mark: "#3b8ea5", weight: 3 },
    { cells: [[0, 0], [1, 0], [2, 0]], mark: "#c94f3d", weight: 3 },
    { cells: [[0, 0], [0, 1], [1, 1]], mark: "#2f7d4a", weight: 3 },
    { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], mark: "#d9a03a", weight: 2 },
    { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], mark: "#5a4fb0", weight: 1 },
  ];
  var TOTAL = LOADS.reduce(function (n, l) { return n + l.weight; }, 0);
  var light = ctx && ctx.mode === "light";
  var HOLD = light ? "#e7e1d6" : "#1c1915";
  var PLANK = light ? "#d8cfc0" : "#26221c";
  var PANEL = light ? "#efe9df" : "#15130f";
  var INK = light ? "#3a3128" : "#e8dcc8";
  var WOOD = "#b98a52";
  var EDGE = "#7a5631";

  function pick(rand) {
    var r = rand() * TOTAL;
    for (var i = 0; i < LOADS.length; i++) {
      r -= LOADS[i].weight;
      if (r < 0) return i;
    }
    return 0;
  }
  // The cells of a load turned `turn` quarter turns, moved so its top-left cell is at 0,0.
  function shape(kind, turn) {
    var cells = LOADS[kind].cells.map(function (c) { return [c[0], c[1]]; });
    for (var t = 0; t < (turn % 4); t++) cells = cells.map(function (c) { return [-c[1], c[0]]; });
    var mx = Math.min.apply(null, cells.map(function (c) { return c[0]; }));
    var my = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
    return cells.map(function (c) { return [c[0] - mx, c[1] - my]; });
  }
  function fits(s, kind, turn, x, y) {
    var cells = shape(kind, turn);
    for (var i = 0; i < cells.length; i++) {
      var cx = x + cells[i][0];
      var cy = y + cells[i][1];
      if (cx < 0 || cx >= COLS || cy >= ROWS) return false;
      if (cy >= 0 && s.hold[cy][cx] >= 0) return false;
    }
    return true;
  }
  function spawn(s, rand) {
    s.kind = s.next;
    s.next = pick(rand);
    s.turn = 0;
    var w = Math.max.apply(null, shape(s.kind, 0).map(function (c) { return c[0]; })) + 1;
    s.x = Math.floor((COLS - w) / 2);
    s.y = 0;
    s.fall = 0;
    if (!fits(s, s.kind, s.turn, s.x, s.y)) s.over = true;
  }
  function start(rand) {
    var s = { score: 0, over: false, rows: 0, level: 1, hold: [], fall: 0, slide: 0, flash: [], flashT: 0 };
    for (var y = 0; y < ROWS; y++) {
      var row = [];
      for (var x = 0; x < COLS; x++) row.push(-1);
      s.hold.push(row);
    }
    s.next = pick(rand);
    spawn(s, rand);
    s.status = status(s);
    return s;
  }
  function status(s) {
    s.progress = (s.rows % 8) / 8;
    return s.rows + (s.rows === 1 ? " row" : " rows") + " unloaded";
  }
  function pace(s) {
    return Math.max(6, 42 - (s.level - 1) * 4);
  }
  function land(s, rand) {
    var cells = shape(s.kind, s.turn);
    for (var i = 0; i < cells.length; i++) {
      var cy = s.y + cells[i][1];
      if (cy < 0) {
        s.over = true;
        return;
      }
      s.hold[cy][s.x + cells[i][0]] = s.kind;
    }
    var full = [];
    for (var y = 0; y < ROWS; y++) if (s.hold[y].every(function (v) { return v >= 0; })) full.push(y);
    if (full.length) {
      s.flash = full;
      s.flashT = 12;
      s.score += [0, 10, 30, 60, 100, 150][full.length] * s.level;
      s.rows += full.length;
      s.level = 1 + Math.floor(s.rows / 8);
    } else spawn(s, rand);
  }
  function step(s, input, rand) {
    if (s.flashT > 0) {
      s.flashT--;
      if (s.flashT === 0) {
        s.hold = s.hold.filter(function (row, y) { return s.flash.indexOf(y) < 0; });
        while (s.hold.length < ROWS) {
          var row = [];
          for (var x = 0; x < COLS; x++) row.push(-1);
          s.hold.unshift(row);
        }
        s.flash = [];
        spawn(s, rand);
      }
      s.status = status(s);
      return s;
    }
    var hit = input.hit || {};
    // Turn: up or the action button. A load next to a wall is nudged away from it when it turns.
    if (hit.up || hit.a) {
      var t = (s.turn + 1) % 4;
      var kicks = [0, -1, 1, -2, 2];
      for (var k = 0; k < kicks.length; k++)
        if (fits(s, s.kind, t, s.x + kicks[k], s.y)) {
          s.turn = t;
          s.x += kicks[k];
          break;
        }
    }
    // Slide: once on a press, then again every 5 steps while it is held.
    var dir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0;
    if (dir === 0) s.slide = 0;
    else {
      if (hit.left || hit.right || s.slide === 0 || (s.slide > 10 && s.slide % 5 === 0)) if (fits(s, s.kind, s.turn, s.x + dir, s.y)) s.x += dir;
      s.slide++;
    }
    s.fall += input.down ? 8 : 1;
    if (s.fall >= pace(s)) {
      s.fall = 0;
      if (fits(s, s.kind, s.turn, s.x, s.y + 1)) {
        s.y++;
        if (input.down) s.score += 1;
      } else land(s, rand);
    }
    s.status = status(s);
    return s;
  }
  function crate(out, x, y, size, mark) {
    out.push(["rect", x + 0.5, y + 0.5, size - 1, size - 1, EDGE, 2]);
    out.push(["rect", x + 2, y + 2, size - 4, size - 4, WOOD, 1]);
    out.push(["line", x + 3, y + 3, x + size - 3, y + size - 3, EDGE, 1]);
    out.push(["line", x + size - 3, y + 3, x + 3, y + size - 3, EDGE, 1]);
    out.push(["rect", x + size / 2 - size / 6, y + size / 2 - size / 6, size / 3, size / 3, mark, 1]);
  }
  function draw(s) {
    var out = [["rect", 0, 0, COLS * C + SIDE, ROWS * C, PANEL], ["rect", 0, 0, COLS * C, ROWS * C, HOLD]];
    for (var p = 1; p < ROWS; p += 2) out.push(["rect", 0, p * C, COLS * C, C, PLANK]);
    for (var y = 0; y < ROWS; y++)
      for (var x = 0; x < COLS; x++) {
        var v = s.hold[y][x];
        if (v < 0) continue;
        if (s.flash.indexOf(y) >= 0 && s.flashT % 4 < 2) out.push(["rect", x * C, y * C, C, C, "#fff6d8"]);
        else crate(out, x * C, y * C, C, LOADS[v].mark);
      }
    if (!s.flash.length && !s.over) {
      // Where the load would land: its outline on the floor of the hold.
      var gy = s.y;
      while (fits(s, s.kind, s.turn, s.x, gy + 1)) gy++;
      shape(s.kind, s.turn).forEach(function (c) {
        out.push(["rect", (s.x + c[0]) * C + 3, (gy + c[1]) * C + 3, C - 6, C - 6, light ? "#00000014" : "#ffffff14", 2]);
      });
      shape(s.kind, s.turn).forEach(function (c) {
        if (s.y + c[1] >= 0) crate(out, (s.x + c[0]) * C, (s.y + c[1]) * C, C, LOADS[s.kind].mark);
      });
      // The crane's line down to the load.
      out.push(["line", (s.x + 0.5) * C, 0, (s.x + 0.5) * C, Math.max(0, s.y * C), "#8a8a8a", 1]);
    }
    var px = COLS * C + 8;
    out.push(["text", px, 14, "NEXT", INK, 8, "left"]);
    shape(s.next, 0).forEach(function (c) { crate(out, px + c[0] * 12, 24 + c[1] * 12, 12, LOADS[s.next].mark); });
    out.push(["text", px, 88, "ROWS", INK, 8, "left"]);
    out.push(["text", px, 102, String(s.rows), INK, 14, "left"]);
    out.push(["text", px, 128, "LEVEL", INK, 8, "left"]);
    out.push(["text", px, 142, String(s.level), INK, 14, "left"]);
    return out;
  }
  // The demo docker. For each new load it tries every turn and column it can still reach at a person's tapping pace,
  // lets the load drop there, does the same for the load that comes next, and keeps the spot that leaves the hold
  // lowest, flattest and with the fewest covered gaps. Then it taps the load into place and lowers it. A hold this
  // small never fills under a careful hand, so after nine minutes (BOT_SHIFT steps) it takes its hands off the
  // controls and lets the loads pile up, and the demo ends.
  var BOT_SHIFT = 32400;
  var BOT_TAP = 6; // a tap: three steps down, three steps up
  var FULL = (1 << COLS) - 1;
  var TURNS = LOADS.map(function (l, kind) {
    var seen = [];
    return [0, 1, 2, 3].map(function (t) {
      var cells = shape(kind, t);
      var key = cells.map(function (c) { return c[0] + c[1] * 4; }).sort().join();
      var twin = seen.indexOf(key) >= 0;
      seen.push(key);
      return { cells: cells, twin: twin };
    });
  });
  // The hold as one number a row (a bit for each crate), which is quick to try things on.
  function botFits(m, cells, x, y) {
    for (var i = 0; i < cells.length; i++) {
      var cx = x + cells[i][0];
      var cy = y + cells[i][1];
      if (cx < 0 || cx >= COLS || cy >= ROWS) return false;
      if (cy >= 0 && (m[cy] >> cx) & 1) return false;
    }
    return true;
  }
  // Every place a load can be brought to from (x0, y0, turn0) while it sinks a row every `pace` steps.
  function botSpots(m, kind, x0, y0, turn0, fall, pace) {
    var spots = [];
    for (var t = 0; t < 4; t++) {
      if (TURNS[kind][t].twin) continue;
      var cells = TURNS[kind][t].cells;
      var turns = (t - turn0 + 4) % 4;
      for (var x = 0; x < COLS; x++) {
        var taps = Math.max(turns, Math.abs(x - x0));
        var ok = true;
        var y = y0;
        for (var k = 0; ok && k <= taps; k++) {
          y = y0 + Math.floor((k * BOT_TAP + fall) / pace);
          var at = x0 + (x > x0 ? 1 : -1) * Math.min(k, Math.abs(x - x0));
          ok = botFits(m, k >= turns ? cells : TURNS[kind][(turn0 + k) % 4].cells, at, y) || (k < taps && botFits(m, cells, at, y));
        }
        if (!ok) continue;
        while (botFits(m, cells, x, y + 1)) y++;
        var rows = m.slice();
        var out = false;
        for (var i = 0; i < cells.length; i++) {
          if (y + cells[i][1] < 0) out = true;
          else rows[y + cells[i][1]] |= 1 << (x + cells[i][0]);
        }
        if (out) continue;
        var kept = rows.filter(function (r) { return r !== FULL; });
        var done = ROWS - kept.length;
        while (kept.length < ROWS) kept.unshift(0);
        spots.push({ t: t, x: x, m: kept, v: done * 0.76 + botWorth(kept) - taps * 0.002 });
      }
    }
    return spots;
  }
  function botWorth(m) {
    var total = 0;
    var gaps = 0;
    var bumps = 0;
    var before = -1;
    var tallest = 0;
    for (var x = 0; x < COLS; x++) {
      var h = 0;
      for (var y = 0; y < ROWS; y++) {
        if ((m[y] >> x) & 1) {
          if (!h) h = ROWS - y;
        } else if (h) gaps++;
      }
      total += h;
      if (before >= 0) bumps += Math.abs(h - before);
      before = h;
      if (h > tallest) tallest = h;
    }
    return -total * 0.51 - gaps * 1.1 - bumps * 0.18 - Math.max(0, tallest - 7) * 2;
  }
  function botPlan(s) {
    var m = s.hold.map(function (row) { return row.reduce(function (n, v, x) { return v >= 0 ? n | (1 << x) : n; }, 0); });
    var spots = botSpots(m, s.kind, s.x, s.y, s.turn, s.fall, pace(s)).sort(function (a, b) { return b.v - a.v; });
    var best = null;
    var w = Math.max.apply(null, TURNS[s.next][0].cells.map(function (c) { return c[0]; })) + 1;
    spots.slice(0, 4).forEach(function (a) {
      var v = -1e6;
      botSpots(a.m, s.next, Math.floor((COLS - w) / 2), 0, 0, 0, pace(s)).forEach(function (b) { v = Math.max(v, b.v); });
      a.v = v + (a.v - botWorth(a.m));
      if (!best || a.v > best.v) best = a;
    });
    return best ? [best.t, best.x] : [s.turn, s.x];
  }
  function bot(s) {
    s.botN = (s.botN || 0) + 1;
    if (s.botN > BOT_SHIFT || s.flashT > 0) return {};
    // A new load, or one that sank a row before it was in place: look again from where it hangs now.
    var placed = s.botPlan && s.turn === s.botPlan[0] && s.x === s.botPlan[1];
    if (!s.botPlan || s.y < s.botY || (s.y > s.botY && !placed)) s.botPlan = botPlan(s);
    s.botY = s.y;
    var want = {};
    if (s.turn !== s.botPlan[0]) want.up = true;
    if (s.x < s.botPlan[1]) want.right = true;
    if (s.x > s.botPlan[1]) want.left = true;
    if (!want.up && !want.left && !want.right) return { down: true };
    return s.botN % BOT_TAP < 3 ? want : {};
  }
  return {
    width: COLS * C + SIDE,
    height: ROWS * C,
    controls: ["left", "down", "right", "a"],
    action: "Turn",
    help: "Left and right slide the load, up or Turn turns it, down lowers it faster. Fill a row from wall to wall to unload it.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
