// Cargo Drop: crates are lowered into a ship's hold. Slide and turn each load so it lands snugly; a row filled from
// wall to wall is unloaded and the crates above settle. Loads come as a pair, a row of three, a corner, a square or a
// cross. The hold is 9 crates wide and 15 deep.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/cargo-drop, MIT). The HUD shows the
// level (state.level) and the progress to the next one (state.progress). 2.0 repaints the hold (kit 2.2: gradients,
// glows, rings): painted steel crates under the crane's lamp, loads that glide down, rows that burn away in sparks,
// and a work tune that picks up speed with the crane. On an older kit it plays drawn plainly and without the tune.
function game(ctx) {
  var kit = ctx.kit;
  var fx = kit.fx;
  var NEW = kit.version >= 2.2;
  var C = 16; // one crate, in the game's units
  var COLS = 9;
  var ROWS = 15;
  var SIDE = 64; // the panel on the right: the next load and the rows unloaded
  var HW = COLS * C;
  var HH = ROWS * C;
  var CLEAR = 20; // the steps a full row takes to burn away
  var LOADS = [
    { cells: [[0, 0], [1, 0]], mark: "#35a7cc", weight: 3 },
    { cells: [[0, 0], [1, 0], [2, 0]], mark: "#e2583f", weight: 3 },
    { cells: [[0, 0], [0, 1], [1, 1]], mark: "#3fa35e", weight: 3 },
    { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], mark: "#e6ac3c", weight: 2 },
    { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], mark: "#7d6be6", weight: 1 },
  ];
  var TOTAL = LOADS.reduce(function (n, l) { return n + l.weight; }, 0);
  var light = ctx && ctx.mode === "light";
  var tint = kit.d3.tint;
  // Each load's paint, worked out once: lit from the top left, in shade at the bottom right.
  LOADS.forEach(function (l) {
    l.hi = tint(l.mark, 0.32);
    l.lo = tint(l.mark, -0.38);
    l.mid = tint(l.mark, -0.14);
    l.ink = tint(l.mark, -0.55);
  });
  var HOLD1 = light ? "#dfe6ee" : "#13202f";
  var HOLD2 = light ? "#c3cedb" : "#070d16";
  var RIB = light ? "#b3c0d0" : "#0c1622";
  var RIVET = light ? "#98a8bc" : "#243649";
  var PANEL1 = light ? "#eef2f6" : "#1d2836";
  var PANEL2 = light ? "#d5dde6" : "#0e141d";
  var INSET = light ? "#c9d3de" : "#080c12";
  var INK = light ? "#2c3848" : "#e6edf5";
  var DIM = light ? "#5d6b7d" : "#8798ab";
  var STEEL = light ? "#7d8b9c" : "#5d6c80";
  var GOLD = light ? "#a86a00" : "#ffd45a";
  // The tune: a bass that loops every four bars under an eight-bar melody (kit.song).
  var SONG = kit.song
    ? kit.song({
        bpm: 116,
        tracks: [
          { wave: "triangle", volume: 0.2, notes: "D2 . D3 . A2 . D3 . D2 . D3 . A2 . D3 . | Bb1 . Bb2 . F2 . Bb2 . Bb1 . Bb2 . F2 . Bb2 . | C2 . C3 . G2 . C3 . C2 . C3 . G2 . C3 . | A1 . A2 . E2 . A2 . A1 . A2 . C#3 . E3 ." },
          { wave: "square", volume: 0.05, notes: "D5 . F5 . A5 - G5 F5 E5 . F5 . D5 - . . | Bb4 . D5 . F5 - E5 D5 C5 . D5 . Bb4 - . . | C5 . E5 . G5 - F5 E5 D5 . E5 . C5 - G5 - | A5 - - G5 F5 - E5 - C#5 - E5 - A4 - . . | A5 . A5 . D6 - C6 A5 G5 . A5 . F5 - . . | F5 . F5 . Bb5 - A5 F5 E5 . F5 . D5 - . . | E5 . G5 . C6 - Bb5 G5 F5 . G5 . E5 - C5 - | E5 - - F5 E5 - C#5 - A4 - C#5 - E5 - . ." },
          { wave: "sine", volume: 0.07, notes: "A4 - - - . . . . F4 - - - . . . . | F4 - - - . . . . D4 - - - . . . . | G4 - - - . . . . E4 - - - . . . . | E4 - - - . . . . C#4 - - - . . . ." },
          { wave: "drums", volume: 0.17, notes: "k . h . s . h h k . k . s . h . | k . h . s . h h k . k h s . s ." },
        ],
      })
    : null;
  function ringFx(s, x, y, o) {
    if (fx.ring) fx.ring(s, x, y, o);
  }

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
    if (!fits(s, s.kind, s.turn, s.x, s.y)) end(s);
  }
  function end(s) {
    if (s.over) return;
    s.over = true;
    fx.shake(s, 8, 0.5);
    fx.flash(s, "#ff4a3a", 0.5);
    kit.sfx(s, "boom", { pitch: 0.8 });
    kit.sfx(s, "lose");
  }
  function start(rand) {
    var s = { score: 0, over: false, rows: 0, level: 1, hold: [], fall: 0, slide: 0, flash: [], flashT: 0, t: 0, danger: false };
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
  function land(s, rand, fast) {
    var cells = shape(s.kind, s.turn);
    var i;
    for (i = 0; i < cells.length; i++) {
      var cy = s.y + cells[i][1];
      if (cy < 0) return end(s);
      s.hold[cy][s.x + cells[i][0]] = s.kind;
    }
    // Dust where the load came to rest.
    for (i = 0; i < cells.length; i++) {
      var bx = s.x + cells[i][0], by = s.y + cells[i][1] + 1;
      if (by >= ROWS || s.hold[by][bx] >= 0)
        if (!cells.some(function (c) { return c[0] === cells[i][0] && c[1] === cells[i][1] + 1; }))
          fx.burst(s, (bx + 0.5) * C, by * C, { colours: [light ? "#8a97a8" : "#b9c4d2", LOADS[s.kind].hi], count: 4, speed: 1.1, angle: -Math.PI / 2, spread: 2.6, gravity: 0.05, seconds: 0.35, size: 1.4 });
    }
    kit.sfx(s, kit.sounds.indexOf("thud") < 0 ? "hit" : "thud", { pitch: fast ? 0.9 : 1.2 });
    if (fast) fx.shake(s, 2, 0.12);
    var full = [];
    for (var y = 0; y < ROWS; y++) if (s.hold[y].every(function (v) { return v >= 0; })) full.push(y);
    if (full.length) {
      var gain = [0, 10, 30, 60, 100, 150][full.length] * s.level;
      var was = s.level;
      s.flash = full;
      s.flashT = CLEAR;
      s.score += gain;
      s.rows += full.length;
      s.level = 1 + Math.floor(s.rows / 8);
      full.forEach(function (fy, n) {
        fx.burst(s, HW / 2, (fy + 0.5) * C, { colours: ["#fff6d8", "#ffd45a", "#ff9a3a"], count: 16, speed: 3.2, seconds: 0.55, kind: "spark", glow: n === 0 });
        ringFx(s, HW / 2, (fy + 0.5) * C, { colour: "#ffd45a", radius: 90, width: 2, seconds: 0.45 });
      });
      fx.pop(s, HW / 2, (full[0] + 0.5) * C, (full.length > 1 ? full.length + " rows  +" : "+") + gain, { colour: light ? "#7a4a00" : "#fff6d8", size: full.length > 1 ? 13 : 11, seconds: 0.9, rise: 18 });
      fx.flash(s, "#fff6d8", 0.15 + full.length * 0.05);
      if (full.length > 1) fx.shake(s, 2 + full.length * 1.5, 0.3);
      kit.sfx(s, kit.sounds.indexOf("clear") < 0 ? "coin" : "clear", { pitch: 0.85 + full.length * 0.15 });
      if (full.length > 2) kit.sfx(s, "boom", { pitch: 1.4 });
      if (s.level > was) {
        fx.pop(s, HW / 2, HH / 2 - 26, "Level " + s.level, { colour: GOLD, size: 16, seconds: 1.4, rise: 10 });
        kit.sfx(s, "power");
      }
    } else spawn(s, rand);
  }
  function step(s, input, rand) {
    s.t++;
    fx.step(s);
    if (kit.music) kit.music(s, SONG, { tempo: Math.min(1.7, 1 + (s.level - 1) * 0.06 + (s.danger ? 0.12 : 0)) });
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
        kit.sfx(s, "thud", { pitch: 0.7 });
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
          kit.sfx(s, "blip", { pitch: 1.3 });
          break;
        }
    }
    // Slide: once on a press, then again every 5 steps while it is held.
    var dir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0;
    if (dir === 0) s.slide = 0;
    else {
      if (hit.left || hit.right || s.slide === 0 || (s.slide > 10 && s.slide % 5 === 0))
        if (fits(s, s.kind, s.turn, s.x + dir, s.y)) {
          s.x += dir;
          kit.sfx(s, "tick", { pitch: 1.2 });
        }
      s.slide++;
    }
    s.fall += input.down ? 8 : 1;
    if (s.fall >= pace(s)) {
      s.fall = 0;
      if (fits(s, s.kind, s.turn, s.x, s.y + 1)) {
        s.y++;
        if (input.down) s.score += 1;
      } else land(s, rand, Boolean(input.down));
    }
    // The hold is nearly full: the lamp turns red and the tune hurries.
    var high = false;
    for (var c = 0; c < COLS; c++) if (s.hold[3][c] >= 0) high = true;
    if (high && !s.danger) kit.sfx(s, "sweep", { pitch: 1.4 });
    s.danger = high;
    if (high && s.t % 40 === 0 && !s.over) kit.sfx(s, "tick", { pitch: 0.6 });
    s.status = status(s);
    return s;
  }

  // ---- The picture ----

  // One crate: painted steel, lit from the top left, with its load's own stencil (so colour is not the only sign).
  function crate(out, x, y, size, kind) {
    var l = LOADS[kind];
    var u = size / 16;
    if (NEW) out.push(["grad", x + 0.5, y + 0.5, size - 1, size - 1, l.hi, l.lo, "down", 2.5 * u]);
    else out.push(["rect", x + 0.5, y + 0.5, size - 1, size - 1, l.mark, 2.5 * u]);
    out.push(["rect", x + 2.6 * u, y + 2.6 * u, size - 5.2 * u, size - 5.2 * u, l.mid, 1.5 * u]);
    out.push(["rect", x + 2 * u, y + 1.2 * u, size - 4 * u, 1.2 * u, "#ffffff59", 0.6 * u], ["rect", x + 1.2 * u, y + 2 * u, 1 * u, size - 4.5 * u, "#ffffff30", 0.5 * u], ["rect", x + 2 * u, y + size - 2.4 * u, size - 4 * u, 1.3 * u, "#00000059", 0.6 * u]);
    var cx = x + size / 2, cy = y + size / 2;
    if (kind === 0) out.push(["rect", x + 4.5 * u, cy - 3 * u, size - 9 * u, 1.8 * u, l.hi, 0.8 * u], ["rect", x + 4.5 * u, cy + 1.2 * u, size - 9 * u, 1.8 * u, l.hi, 0.8 * u]);
    else if (kind === 1) out.push(["line", x + 4.6 * u, y + 4.6 * u, x + size - 4.6 * u, y + size - 4.6 * u, l.ink, 1.5 * u], ["line", x + size - 4.6 * u, y + 4.6 * u, x + 4.6 * u, y + size - 4.6 * u, l.ink, 1.5 * u]);
    else if (kind === 2) out.push(["circle", cx, cy, 3.2 * u, l.ink], ["circle", cx, cy, 1.6 * u, l.hi]);
    else if (kind === 3) out.push(["rect", x + 4 * u, cy - 3.6 * u, size - 8 * u, 1.3 * u, l.ink, 0.6 * u], ["rect", x + 4 * u, cy - 0.65 * u, size - 8 * u, 1.3 * u, l.ink, 0.6 * u], ["rect", x + 4 * u, cy + 2.3 * u, size - 8 * u, 1.3 * u, l.ink, 0.6 * u]);
    else out.push(["poly", l.hi, cx, cy - 3.6 * u, cx + 3.6 * u, cy, cx, cy + 3.6 * u, cx - 3.6 * u, cy], ["circle", cx, cy, 1.2 * u, l.ink]);
  }
  function hold(s, out, lampX) {
    out.push(["rect", 0, 0, HW, HH, HOLD1], ["grad", 0, 0, HW, HH, HOLD1, HOLD2]);
    var x, y;
    for (x = 1; x < COLS; x++) out.push(["line", x * C, 4, x * C, HH, RIB, x % 3 === 0 ? 1.6 : 0.6]);
    for (y = 3; y < ROWS; y += 3) {
      out.push(["line", 0, y * C, HW, y * C, RIB, 1.2]);
      for (x = 0; x <= COLS; x += 3) out.push(["circle", x * C + (x === 0 ? 2 : x === COLS ? -2 : 0), y * C, 1, RIVET]);
    }
    // The crane's lamp: a cone of light down into the hold.
    var lamp = s.danger ? (light ? "#ff5a4a" : "#ff6a5a") : light ? "#ffffff" : "#ffe9b0";
    out.push(["poly", lamp + (s.danger ? "14" : light ? "40" : "0d"), lampX - 5, 6, lampX + 5, 6, lampX + 46, HH, lampX - 46, HH]);
    out.push(["glow", lampX, 8, 58, lamp + (light ? "55" : "2e")]);
  }
  function panel(s, out) {
    var px = HW;
    out.push(["rect", px, 0, SIDE, HH, PANEL1], ["grad", px, 0, SIDE, HH, PANEL1, PANEL2], ["line", px + 0.5, 0, px + 0.5, HH, light ? "#ffffff" : "#34455a", 1]);
    for (var i = 0; i < 8; i++) out.push(["poly", i % 2 ? "#20242b" : "#f2b632", px + i * 9 - 4, 0, px + i * 9 + 5, 0, px + i * 9 + 1, 6, px + i * 9 - 8, 6]);
    out.push(["rect", px, 6, SIDE, 1, "#00000055"]);
    out.push(["text", px + 9, 20, "NEXT", DIM, 7, "left"], ["rect", px + 8, 27, 48, 46, INSET, 4], ["rect", px + 8, 27, 48, 1, "#00000044", 1]);
    var cells = shape(s.next, 0);
    var w = Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1;
    var h = Math.max.apply(null, cells.map(function (c) { return c[1]; })) + 1;
    cells.forEach(function (c) {
      crate(out, px + 32 - (w * 12) / 2 + c[0] * 12, 50 - (h * 12) / 2 + c[1] * 12, 12, s.next);
    });
    out.push(["text", px + 9, 90, "ROWS", DIM, 7, "left"], ["text", px + 9, 105, String(s.rows), INK, 15, "left"]);
    out.push(["text", px + 9, 128, "LEVEL", DIM, 7, "left"], ["text", px + 9, 143, String(s.level), GOLD, 15, "left"]);
    out.push(["rect", px + 8, 156, 48, 4, INSET, 2], ["rect", px + 8, 156, 48 * ((s.rows % 8) / 8), 4, GOLD, 2]);
    // A porthole: the sea going by outside.
    var cx = px + 32, cy = 202;
    out.push(["circle", cx, cy, 19, STEEL], ["circle", cx, cy, 16.5, light ? "#4d596a" : "#27313f"], ["circle", cx, cy, 14, light ? "#8fd0f2" : "#0d3350"]);
    if (NEW) out.push(["glow", cx, cy + 8, 13, light ? "#3f9fd0aa" : "#1f7fb0aa"]);
    for (var k = 0; k < 3; k++) {
      var wy = cy + 2 + k * 4, half = Math.sqrt(Math.max(0, 14 * 14 - (wy - cy) * (wy - cy))) - 2;
      var sway = Math.sin(s.t / 26 + k * 1.9) * 3;
      out.push(["line", cx - half * 0.7 + sway, wy, cx + half * 0.5 + sway, wy, light ? "#ffffffaa" : "#8fd6ff55", 1]);
    }
    out.push(["circle", cx - 5, cy - 6, 2.6, "#ffffff40"]);
    for (k = 0; k < 6; k++) out.push(["circle", cx + Math.cos(k * 1.047 + 0.5) * 17.7, cy + Math.sin(k * 1.047 + 0.5) * 17.7, 1, light ? "#3a4656" : "#8798ab"]);
  }
  function draw(s) {
    var out = [];
    var cells = shape(s.kind, s.turn);
    var wide = Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1;
    var lampX = (s.x + wide / 2) * C;
    hold(s, out, lampX);
    var burn = s.flash.length ? 1 - s.flashT / CLEAR : 0;
    var x, y;
    for (y = 0; y < ROWS; y++)
      for (x = 0; x < COLS; x++) {
        var v = s.hold[y][x];
        if (v < 0) continue;
        if (s.flash.indexOf(y) >= 0) {
          // A full row burns away from the middle out.
          var k = kit.clamp(burn * 2.2 - Math.abs(x - 4) * 0.14, 0, 1);
          if (k < 0.3) crate(out, x * C, y * C, C, v);
          if (k < 1) out.push(["rect", x * C + (C * k) / 2, y * C + (C * k) / 2, C * (1 - k), C * (1 - k), k < 0.3 ? "#fff6d8" + ["33", "66", "aa"][Math.floor(k * 10)] : "#fff6d8", 2]);
        } else crate(out, x * C, y * C, C, v);
      }
    if (s.flash.length)
      s.flash.forEach(function (fy) {
        out.push(["glow", HW / 2, (fy + 0.5) * C, 30 + burn * 80, "#ffd45a" + (burn < 0.5 ? "88" : "44")], ["rect", HW / 2 - burn * HW * 0.6, (fy + 0.5) * C - 1, burn * HW * 1.2, 2, "#ffffffcc", 1]);
      });
    if (!s.flash.length && !s.over) {
      // Where the load would land: its outline on the floor of the hold.
      var gy = s.y;
      while (fits(s, s.kind, s.turn, s.x, gy + 1)) gy++;
      var mark = LOADS[s.kind].mark;
      var beat = 0.5 + 0.5 * Math.sin(s.t / 9);
      cells.forEach(function (c) {
        var ox = (s.x + c[0]) * C, oy = (gy + c[1]) * C;
        out.push(["rect", ox + 1.5, oy + 1.5, C - 3, C - 3, mark + (beat > 0.5 ? "33" : "26"), 2.5]);
        out.push(["line", ox + 2, oy + 1.5, ox + C - 2, oy + 1.5, mark + "aa", 1], ["line", ox + 2, oy + C - 1.5, ox + C - 2, oy + C - 1.5, mark + "aa", 1], ["line", ox + 1.5, oy + 2, ox + 1.5, oy + C - 2, mark + "aa", 1], ["line", ox + C - 1.5, oy + 2, ox + C - 1.5, oy + C - 2, mark + "aa", 1]);
      });
      // The load glides down between rows, on the crane's cable.
      var off = fits(s, s.kind, s.turn, s.x, s.y + 1) ? Math.min(1, s.fall / pace(s)) * C : 0;
      var topY = s.y * C + off;
      out.push(["line", lampX, 5, lampX, Math.max(5, topY - 3), STEEL, 1.2]);
      out.push(["line", lampX, Math.max(5, topY - 3), (s.x + 0.5) * C, topY + 1, STEEL, 0.8], ["line", lampX, Math.max(5, topY - 3), (s.x + wide - 0.5) * C, topY + 1, STEEL, 0.8]);
      if (NEW) out.push(["glow", lampX, topY + C, 30, mark + "33"]);
      cells.forEach(function (c) {
        if (s.y + c[1] >= 0) crate(out, (s.x + c[0]) * C, (s.y + c[1]) * C + off, C, s.kind);
      });
    }
    // The crane: a rail along the top of the hold and the trolley the load hangs from.
    out.push(["rect", 0, 0, HW, 4, light ? "#6c7a8c" : "#2a3646"], ["rect", 0, 3, HW, 1, "#00000066"]);
    out.push(["rect", lampX - 9, 0, 18, 6.5, "#f2b632", 1.5], ["rect", lampX - 9, 4.6, 18, 1.9, "#b07d12", 1], ["circle", lampX - 5, 2.6, 1.3, "#20242b"], ["circle", lampX + 5, 2.6, 1.3, "#20242b"], ["circle", lampX, 7, 1.8, s.danger && s.t % 20 < 10 ? "#ff4a3a" : "#fff6d8"]);
    if (s.danger) out.push(["grad", 0, 4, HW, 4 * C, "#ff3a2a" + (s.t % 40 < 20 ? "44" : "22"), "#ff3a2a00"], ["line", 0, 4 * C, HW, 4 * C, "#ff5a4a66", 0.6]);
    panel(s, out);
    return fx.draw(s, out);
  }
  return {
    width: HW + SIDE,
    height: HH,
    controls: ["left", "down", "right", "a"],
    action: "Turn",
    help: "Left and right slide the load, up or Turn turns it, down lowers it faster. Fill a row from wall to wall to unload it.",
    start: start,
    step: step,
    draw: draw,
  };
}
