// The Last Lamp: a short illustrated story written in Ink's notation for kit.story. The story is the text below;
// the rest paints a picture of where you are above it, lets the words arrive, and takes the choices.
function game(ctx) {
  var kit = ctx.kit, T = kit.story, fx = kit.fx, clamp = kit.clamp;
  var W = 300, H = 444, A = 136, M = 22, TY = A + M + 9, LH = 16, CH = 40;
  var dark = ctx.mode === "dark";

  var story = T.parse([
    "VAR score = 0",
    "VAR miles = 6",
    "VAR oil = 0",
    "VAR wick = 0",
    "VAR rocket = 0",
    "VAR trust = 0",
    "VAR lit = 0",

    "=== shore ===",
    "The supply boat leaves you on the rock at dusk and does not wait. Above you the lighthouse stands dark, and a storm is walking in over the water.",
    "Far out, a single lantern rides the swell: a ship, steering for the reef as if nothing were there.",
    "* [Climb straight to the door] -> door",
    "* [Search the boat shed first] -> shed",
    "* [Shout to the ship]",
    "  You shout until your throat is raw. The wind folds your voice up and puts it away. Only a light will reach her.",

    "=== shed ===",
    "~ miles = miles - 1",
    "~ oil = 1",
    "~ score = score + 10",
    "The shed smells of tar and old rope. Under a folded sail you find a sealed can of lamp oil, heavy and full.",
    "* [Search the shelves as well]",
    "  ~ miles = miles - 1",
    "  ~ rocket = 1",
    "  Fish hooks, a cracked sextant, and a signal rocket in a tin tube, its paper gone soft. It may still fire.",
    "+ [Carry {rocket: it all|the oil} up to the lighthouse] -> door",

    "=== door ===",
    "{miles <= 0: -> wreck}",
    "The door is iron, and locked. {door > 1: It has not changed its mind.|A brass bell hangs beside it, green with salt.}",
    "* [Ring the bell] -> bell",
    "* {demand} [Call up that you are sorry] -> sorry",
    "+ [Go round to the cellar hatch] -> hatch",

    "=== bell ===",
    "~ miles = miles - 1",
    "A shutter bangs open high above. An old woman leans out, white hair flying. 'The lamp is dead,' she shouts. 'Leave it dead. Go home.'",
    "* [Tell her about the ship] -> plead",
    "* [Order her to open the door] -> demand",

    "=== plead ===",
    "~ trust = 1",
    "~ score = score + 15",
    "You point out to sea. She looks for a long moment, and her face changes. Then something small and bright falls, and rings on the step: a key.",
    "+ [Unlock the door] -> hall",

    "=== demand ===",
    "'Thirty years I kept that light,' she says, 'and nobody ordered me.' The shutter slams.",
    "-> door",

    "=== sorry ===",
    "~ miles = miles - 1",
    "'I am sorry,' you shout into the rain. 'There is a ship!' For a while there is only the wind. Then the shutter opens a hand's width.",
    "-> plead",

    "=== hatch ===",
    "~ miles = miles - 1",
    "{miles <= 0: -> wreck}",
    "~ wick = 1",
    "~ score = score + 10",
    "The hatch is rotten and gives at a kick. The cellar is knee deep in sea water, and something pale floats there: a coil of lamp wick, still dry in its wax paper.",
    "+ [Pocket the wick and climb the cellar stairs] -> hall",

    "=== hall ===",
    "{miles <= 0: -> wreck}",
    "{hall == 1: Inside, the air is cold and still. The old keeper sits by a dead stove with a blanket over her knees.|The keeper has not moved from her stove.} {trust: She nods to you.|She does not look up.}",
    "* [Ask why the lamp is out] -> why",
    "* {oil == 0} [Ask her where the oil is kept]",
    "  ~ miles = miles - 2",
    "  ~ oil = 1",
    "  'Boat shed. Under the sail.' You run down the rock and back, and the can nearly takes your arm off.",
    "  -> hall",
    "* {wick == 0 and trust} [Ask her for a wick]",
    "  ~ wick = 1",
    "  She takes a coil of wick from her apron pocket, as if she had been keeping it warm.",
    "* [Read the logbook on the table]",
    "  The last entry is eleven days old, in a careful hand: 'Oil in the boat shed. Spare wick in the cellar. Lamp out. Let it stay out.'",
    "+ [Climb the stairs to the lamp] -> lamp",

    "=== why ===",
    "~ score = score + 10",
    "~ trust = 1",
    "'My brother's boat went on that reef with the lamp burning bright,' she says. 'A light does not save anyone. It only lets you watch.'",
    "You tell her that tonight it might. She says nothing, but she is listening now.",
    "-> hall",

    "=== lamp ===",
    "~ miles = miles - 1",
    "{miles <= 0: -> wreck}",
    "{lamp == 1: A hundred and forty steps.|The stairs again.} The lamp room is all glass and wind. The great lens waits, cold. {oil: You have oil.|The reservoir is dry, and you have no oil.} {wick: You have a wick.|The wick is burnt to nothing.}",
    "+ {oil and wick} [Fill the lamp and light it] -> saved",
    "* {oil and not wick} [Tear a strip from your coat for a wick]",
    "  ~ wick = 1",
    "  ~ miles = miles - 1",
    "  ~ score = score + 5",
    "  It is wool, and thick. It will smoke, but it will burn.",
    "* {rocket} [Fire the signal rocket from the gallery]",
    "  ~ rocket = 0",
    "  ~ miles = miles + 2",
    "  You wedge the tube in the rail and strike. The rocket climbs crooked and bursts red under the cloud. Out on the water the lantern checks: she is shortening sail. You have bought a little time.",
    "+ {not (oil and wick)} [Go back down] -> hall",

    "=== saved ===",
    "~ lit = 1",
    "~ score = score + 40 + miles * 10",
    "The flame catches, shivers, and stands. The lens gathers it into a blade of light that sweeps the rain.",
    "Out on the water the ship's lantern swings, slowly, away from the reef.",
    "{trust: -> kept}",
    "Far below, a shutter opens, and stays open.",
    "-> END",

    "=== kept ===",
    "~ score = score + 20",
    "Behind you the old keeper has climbed every one of the steps. She looks at the flame for a long time. 'Well,' she says. 'Trim it properly, then.'",
    "-> END",

    "=== wreck ===",
    "A sound comes over the water that is not thunder. The ship's lantern tilts, and goes out.",
    "By morning there will be boats to launch and people to pull from the sea. There is a great deal to do, and none of it is the thing you came for.",
    "-> END",
  ]);

  // Where each knot is painted, and the three endings.
  var SCENE = { shore: 0, shed: 1, door: 2, bell: 2, plead: 2, demand: 2, sorry: 2, hatch: 3, hall: 4, why: 4, lamp: 5, saved: 5, kept: 5, wreck: 6 };
  var ENDS = ["saved", "kept", "wreck"];
  var TITLE = ["The Light Holds", "The Keeper's Light", "The Reef"];
  var SUB = ["You lit the lamp, alone on the rock.", "You lit it, and she came back to keep it.", "The lamp stayed dark, and the ship was lost."];
  var NAME = ["Alone", "Together", "The reef"];
  var HINT = ["What if she never came to trust you?", "She might climb the stairs, for a friend.", "And if nobody lights the lamp in time?"];

  // Four tunes of my own: the watch, the last miles, the light, the morning after.
  var CALM = ["E4:3 -:1 A4:2 G4:2 E4:3 -:1 D4:2 C4:2 E4:4 -:4 A3:2 C4:2 B3:4", "A2:8 F2:8 C3:8 E2:8"];
  var TENSE = ["E4:2 A4:1 G4:1 E4:2 D4:1 C4:1 E4:2 -:2 A3:1 C4:1 B3:2", "A2 - A2 - F2 - F2 - C3 - C3 - E2 - E2 -"];
  var WARM = ["C4:2 E4:2 G4:3 -:1 A4:2 G4:2 E4:4 F4:2 A4:2 G4:2 E4:2 D4:2 E4:2 C4:4", "C3:8 F2:8 C3:8 G2:4 C3:4", "-:4 G3:4 -:4 C4:4 -:4 E4:4 -:4 G3:4"];
  var GRIEF = ["A3:4 -:2 G3:2 F3:4 -:4 E3:6 -:2 A3:4 -:4", "A1:8 F1:8 E1:8 A1:8"];

  var SEA = dark ? "#8fa9e060" : "#a9bdf070";
  var ROCK = "#080a13";
  var RAIN = dark ? "#9db0e050" : "#c4d0f25c";
  var GOLD = "#ffd166";

  var o = [];
  function R(x, y, w, h, c, r) { o.push(r ? ["rect", x, y, w, h, c, r] : ["rect", x, y, w, h, c]); }
  function C(x, y, r, c) { o.push(["circle", x, y, r, c]); }
  function L(x1, y1, x2, y2, c, w) { o.push(["line", x1, y1, x2, y2, c, w || 1]); }
  function P(c, pts) { o.push(["poly", c].concat(pts)); }
  function X(x, y, t, c, size, align) { o.push(["text", x, y, t, c, size, align || "center"]); }
  function al(hex, t) { var n = Math.round(clamp(t, 0, 1) * 255); return hex + (n < 16 ? "0" : "") + n.toString(16); }
  function turn(pts, cx, cy, a) {
    var out = [], c = Math.cos(a), s = Math.sin(a);
    for (var i = 0; i < pts.length; i += 2) out.push(cx + (pts[i] - cx) * c - (pts[i + 1] - cy) * s, cy + (pts[i] - cx) * s + (pts[i + 1] - cy) * c);
    return out;
  }
  // A painted picture under everything (with a plain fade below it, for the frame before it has loaded), and light
  // as real glows on top: a halo and a brighter heart.
  function back(name, sky, low) { o.push(["grad", 0, 0, W, A, sky, low]); o.push(kit.shape.image(name, 0, 0, W, A)); }
  function G(x, y, r, c, k) { o.push(["glow", x, y, r, c, clamp(k, 0, 1)]); }
  function light(x, y, r, c, k) { G(x, y, r, c, k * 0.55); G(x, y, r * 0.45, c, k); }
  function storm(t, n) { var l = kit.scene.rain(W, A, n, t, { colour: RAIN, slant: -3, length: 8, speed: 7, seed: 3 }); for (var i = 0; i < l.length; i++) o.push(l[i]); }

  function rain(x, y, w, h, t, n) {
    for (var i = 0; i < n; i++) {
      var px = x + w - ((i * 47 + t * (2 + (i % 3))) % (w - 3)), py = y + ((i * 71 + t * (6 + (i % 4))) % (h - 8));
      L(px, py, px - 3, py + 8, RAIN, 1);
    }
  }
  function waves(x, y, w, h, t, n, c) {
    for (var i = 0; i < n; i++) {
      var row = i % 4, wl = 5 + row * 4, wy = y + 3 + row * (h - 5) / 4 + Math.sin(t * 0.05 + i) * 1.2;
      var wx = x + ((i * 53 + t * (0.15 + row * 0.12)) % (w + wl)) - wl;
      var x0 = Math.max(x, wx), x1 = Math.min(x + w, wx + wl);
      if (x1 > x0 && wy < y + h - 1) L(x0, wy, x1, wy, c || SEA, 1);
    }
  }
  // The ship: a hull, a mast, a scrap of sail and the lantern everything turns on.
  function ship(cx, cy, k, t, tilt) {
    cy += Math.sin(t * 0.07) * k * 0.8;
    var a = tilt + Math.sin(t * 0.05) * 0.06;
    P("#04060b", turn([cx - 9 * k, cy - 3 * k, cx + 10 * k, cy - 3 * k, cx + 7 * k, cy + 1.5 * k, cx - 7 * k, cy + 1.5 * k], cx, cy, a));
    P("#04060b", turn([cx - 0.7 * k, cy - 3 * k, cx - 0.7 * k, cy - 15 * k, cx + 0.7 * k, cy - 15 * k, cx + 0.7 * k, cy - 3 * k], cx, cy, a));
    P("#232a44", turn([cx + 1.5 * k, cy - 13 * k, cx + 7 * k, cy - 5 * k, cx + 1.5 * k, cy - 5 * k], cx, cy, a));
    var p = turn([cx - 5 * k, cy - 6 * k], cx, cy, a);
    L(p[0] - 2 * k, cy + 3 * k, p[0] + 2 * k, cy + 3 * k, al(GOLD, 0.35), 1);
    light(p[0], p[1], 9 * k + Math.sin(t * 0.2) * k, GOLD, 0.8);
    C(p[0], p[1], Math.max(1, 1.1 * k), "#fff1c4");
  }
  function reef(x, y, k, t) {
    P(ROCK, [x - 9 * k, y + 3 * k, x - 5 * k, y - 3 * k, x - 1 * k, y + 1 * k, x + 3 * k, y - 5 * k, x + 8 * k, y + 3 * k]);
    P(ROCK, [x + 9 * k, y + 3 * k, x + 13 * k, y - 2 * k, x + 17 * k, y + 3 * k]);
    L(x - 5 * k, y - 3 * k, x - 1 * k, y + 1 * k, "#5d73a870", 0.8); L(x + 3 * k, y - 5 * k, x + 8 * k, y + 3 * k, "#5d73a870", 0.8);
    L(x - 10 * k, y + 3 * k, x + 18 * k, y + 3 * k, al("#dfe8ff", 0.3 + 0.2 * Math.sin(t * 0.08)), 1);
  }
  // What moves on the painted sea in a door, a window or the lamp room's glass: lightning, waves, the reef, the
  // ship as near as it is, and the rain. `sh` is how deep the open water goes.
  function view(x, y, w, h, s, n, sh) {
    var hy = y + h * 0.56, f = 1 - s.sm / 6, k = w / 190 + 0.35;
    if (s.bolt > 6) R(x, y, w, hy - y, "#cfd8ff38");
    waves(x, hy, w, sh || y + h - hy, s.t, n);
    reef(x + w * 0.84, hy + 4 * k, k * 0.8, s.t);
    ship(x + w * (0.1 + 0.62 * f), hy + 2 * k, k * 0.62, s.t, 0);
    rain(x, y, w, h, s.t, n);
  }
  function swell(t, c) {
    var pts = [0, A];
    for (var i = 0; i <= 6; i++) pts.push(i * 30, A - 7 - Math.sin(t * 0.04 + i * 1.3) * 3);
    pts.push(180, A);
    P(c, pts);
  }

  // The rock from the water: 0 dark, 1 the lamp lit, 2 the morning after the wreck.
  function outside(s, md) {
    var t = s.t, i, f = 1 - s.sm / 6;
    if (md === 2) {
      back("dawn", "#1c2140", "#13162c");
      G(78, 96, 84 + Math.sin(t * 0.02) * 6, "#ffd9a0", 0.32);
      for (i = 0; i < 16; i++) {
        var gy = 99 + ((i * 37) % 34), on = Math.sin(t * 0.07 + i * 2.1);
        var gx = 78 + (((i * 53) % 100) - 50) * (0.2 + (gy - 96) / 50);
        if (on > 0) L(gx, gy, gx + 3 + (i % 4), gy, al("#ffe9c4", on * 0.8), 1);
      }
      for (i = 0; i < 4; i++) {
        var ux = ((i * 83 + t * (0.12 + i * 0.03)) % (W + 40)) - 20, uy = 20 + i * 11 + Math.sin(t * 0.03 + i) * 4, fl = Math.sin(t * 0.15 + i * 2) * 2.2;
        L(ux - 4, uy - fl, ux, uy, "#14121c", 1.1); L(ux, uy, ux + 4, uy - fl, "#14121c", 1.1);
      }
      waves(0, 100, 170, A - 100, t, 12, "#ffd9bd48");
      swell(t, "#12122a");
      return;
    }
    back("rock", "#070b1c", "#0a1024");
    if (s.bolt > 6) {
      var bx = s.bx, by = 14;
      G(bx, 22, 130, "#dfe6ff", 0.6);
      for (i = 0; i < 5; i++) { var nx = bx + (((i * 29 + Math.floor(s.bx)) % 15) - 7), ny = by + 14; L(bx, by, nx, ny, "#f6f8ff", 1.6); bx = nx; by = ny; }
      G(bx, by, 26, "#ffffff", 0.7);
    }
    waves(0, 98, 172, A - 98, t, 24);
    reef(152, 105, 1.5, t);
    if (md === 1) {
      // The beam goes round: wide and faint, with a brighter blade inside it, and it catches the water as it passes.
      var d = Math.cos(t * 0.022), k = Math.abs(d), ax = 238 + d * 290;
      P(al("#fff3b0", 0.1), [238, 31, ax, 14 - k * 18, ax, 50 + k * 30]);
      P(al("#fff3b0", 0.13), [238, 31, ax, 24 - k * 8, ax, 40 + k * 14]);
      P(al("#fff3b0", 0.08), [238, 31, 238 - d * 90, 24, 238 - d * 90, 40]);
      for (i = 0; i < 9; i++) { var lx = 238 + d * (24 + i * 24), ly = 100 + ((i * 11) % 30); if (lx > 4 && lx < 170) L(lx - 5, ly, lx + 5, ly, al("#fff3b0", 0.45 * k), 1); }
    }
    ship(md === 1 ? 108 - Math.min(64, s.et * 0.06) : 22 + f * 112, 102, 1, t, md === 1 ? -0.08 : 0);
    if (md === 1) {
      R(231.6, 25.6, 12.8, 11.6, "#fff3b0");
      L(235.6, 25, 235.6, 37.5, "#20212c", 0.9); L(240.4, 25, 240.4, 37.5, "#20212c", 0.9);
      if (s.tale.vars.trust) { R(232.6, 30.5, 1.8, 6, "#1a1a22"); C(233.5, 29.6, 1.1, "#1a1a22"); R(242.4, 30.5, 1.8, 6, "#1a1a22"); C(243.3, 29.6, 1.1, "#1a1a22"); }
      G(238, 62, 46, "#ffdf9a", 0.2);
      light(238, 31, 46 + Math.sin(t * 0.1) * 3, "#fff3b0", 0.95);
    }
    storm(t, md === 1 ? 26 : 44);
    swell(t, "#060a1a");
  }

  function shed(s) {
    var t = s.t, fl = Math.sin(t * 0.3) + Math.sin(t * 0.17);
    back("shed", "#17110b", "#0d0a07");
    view(16, 16, 74, 94, s, 7);
    if (!s.tale.used["shed/0"]) {
      R(167, 67.4, 31, 6.6, "#8a939c", 2); R(192, 67.4, 6, 6.6, "#b5482f", 2); L(169, 68.8, 190, 68.8, "#d5dbe0", 0.8);
      G(182, 70, 12, "#ffd9a0", 0.25);
    }
    light(128, 37, 42 + fl * 2, "#ffc470", 0.6);
    G(150, 108, 17 + Math.sin(t * 0.1) * 2, GOLD, 0.4);
  }

  function door(s) {
    var t = s.t, kn = s.tale.knot, open = kn === "bell" || kn === "plead";
    back("door", "#070b1c", "#0a1024");
    view(0, 0, 100, A, s, 9, 30);
    if (s.bolt > 6) G(110, 20, 170, "#cfd8ff", 0.4);
    // The bell on its bracket, swinging when it has been rung.
    var sw = Math.sin(s.ring * 0.45) * (s.ring / 50) * 0.6;
    var bc = turn([262, 40], 262, 37, sw);
    C(bc[0], bc[1], 4.2, "#4f866a");
    P("#4f866a", turn([257.8, 40, 266.2, 40, 267.4, 50, 271.5, 56, 252.5, 56, 256.6, 50], 262, 37, sw));
    P("#86c4a1", turn([258.4, 40, 260.4, 39, 259, 50, 256.4, 55.4, 253.4, 55.4, 257, 50], 262, 37, sw));
    P("#2c4a3a", turn([252, 55.4, 272, 55.4, 272, 57.6, 252, 57.6], 262, 37, sw));
    var cl = turn([262, 60], 262, 37, sw * 1.6); C(cl[0], cl[1], 2.2, "#2c4a3a");
    L(cl[0], cl[1], cl[0] + 1, cl[1] + 16, "#8a744a", 1);
    // Her window, high in the wall: shuttered in the picture, thrown open here.
    if (open) {
      R(124, 11, 36, 34, "#3a2414"); o.push(["grad", 125.5, 12.5, 33, 31, "#f2c070", "#c9823c"]);
      P("#2f2a3d", [132, 43.5, 135, 31, 149, 31, 152, 43.5]); C(142, 24, 6.4, "#eeeef4"); C(142, 27, 4.6, "#d9c3ae"); C(140.4, 26.6, 0.7, "#1a1a22"); C(143.6, 26.6, 0.7, "#1a1a22");
      L(137, 23, 131 + Math.sin(t * 0.3) * 2, 18, "#eeeef4", 1.5); L(139, 21, 135 + Math.sin(t * 0.25 + 1) * 2, 14, "#eeeef4", 1.5);
      o.push(["grad", 112, 11, 11, 34, "#5a4630", "#33271a"]); o.push(["grad", 161, 11, 11, 34, "#5a4630", "#33271a"]);
      L(113, 20, 122, 20, "#1f170f", 0.8); L(113, 36, 122, 36, "#1f170f", 0.8); L(162, 20, 171, 20, "#1f170f", 0.8); L(162, 36, 171, 36, "#1f170f", 0.8);
      light(142, 28, 58, "#f0b060", 0.6);
    }
    if (kn === "plead") {
      var ky = A - 6;
      light(198, ky, 14 + Math.sin(t * 0.2) * 2, GOLD, 0.9);
      C(194, ky, 2.6, GOLD); C(194, ky, 1.1, "#262936"); L(196, ky, 204, ky, GOLD, 1.6); L(202, ky, 202, ky + 2.5, GOLD, 1.4);
    }
    storm(t, 34);
  }

  function cellar(s) {
    var i, t = s.t, fl = Math.sin(t * 0.3) + Math.sin(t * 0.17);
    back("cellar", "#0b0e15", "#050f1c");
    rain(18, 0, 60, 96, t, 6);
    light(290, 8, 44 + fl * 2, "#ffb866", 0.4);
    for (i = 0; i < 9; i++) {
      var wx = (i * 41 + t * 0.2) % (W + 20) - 20, wy = 100 + (i % 4) * 9 + Math.sin(t * 0.06 + i);
      L(Math.max(0, wx), wy, Math.min(W, wx + 14 + (i % 3) * 6), wy, "#8fc3de40", 1);
    }
    // Rain rings where the drops come through the hatch.
    for (i = 0; i < 3; i++) { var a = ((t + i * 23) % 70) / 70; L(52 + i * 17 - a * 8, 104 + i * 9, 52 + i * 17 + a * 8, 104 + i * 9, al("#cfe0ff", 0.5 * (1 - a)), 1); }
    var by = 98 + Math.sin(t * 0.06) * 1.5;
    light(86, by, 26 + Math.sin(t * 0.12) * 2, "#f3ead0", 0.75);
    C(86, by, 9, "#efe5c8"); C(86, by, 6, "#b3a682"); C(86, by, 3.4, "#efe5c8"); C(86, by, 1.4, "#b3a682");
    L(74, by + 9, 98, by + 9, "#8fc3de80", 1); L(70, by + 12, 102, by + 12, "#8fc3de40", 1);
  }

  function keeper(x, y, turned) {
    P("#3a2f24", [x - 14, y + 44, x - 14, y - 2, x - 10, y - 2, x - 10, y + 44]);
    P("#4b4566", [x - 11, y + 30, x - 8, y + 8, x + 6, y + 6, x + 10, y + 30]);
    P("#7a4f3c", [x - 10, y + 22, x + 16, y + 20, x + 20, y + 44, x - 10, y + 44]);
    L(x - 6, y + 28, x + 17, y + 26, "#a8745a", 1.5); L(x - 7, y + 36, x + 19, y + 34, "#a8745a", 1.5);
    L(x + 6, y + 6, x + 10, y + 30, "#e0a56a90", 1); L(x + 16, y + 20, x + 20, y + 44, "#e0a56a90", 1);
    var hy = turned ? y : y + 3, hx = turned ? x - 1 : x + 2;
    C(hx, hy, 5.5, "#d9c3ae"); C(hx + (turned ? 1.5 : 0.5), hy - 2.6, 5.6, "#eeeef4"); C(hx + 5, hy - 3, 3, "#eeeef4");
    if (turned) { C(hx - 2.6, hy + 0.6, 0.8, "#1a1a22"); C(hx + 0.4, hy + 0.8, 0.8, "#1a1a22"); }
  }
  function hall(s) {
    var t = s.t, fl = Math.sin(t * 0.3) + Math.sin(t * 0.17);
    back("hall", "#1a1a24", "#110e14");
    view(52, 22, 60, 50, s, 6);
    L(82, 22, 82, 72, "#0b0c12", 2); L(52, 47, 112, 47, "#0b0c12", 2);
    keeper(196, 66, s.tale.vars.trust);
    light(276, 70, 56 + fl * 2.5, "#ffb45a", 0.55);
    P("#ffcf5a", [274.5, 74, 276, 66 - fl, 277.5, 74]); C(276, 72.6, 1.4, "#fff7d0");
  }

  function lamp(s) {
    var i, t = s.t, v = s.tale.vars;
    back("lamp", "#070b1c", "#0c0d14");
    view(0, 0, W, 104, s, 20, 38);
    if (s.red > 0) { R(0, 7, W, 89, al("#ff5a3c", 0.22 * s.red / 60)); light(70, 24, 60, "#ff6a4a", s.red / 60); }
    for (i = 0; i < 7; i++) o.push(["grad", i * 50 - 2, 6.5, 4, 90, "#0a0b11", "#161924"]);
    if (v.lit) {
      var d = Math.cos(t * 0.03), k = Math.abs(d);
      P(al("#fff3b0", 0.07 + 0.12 * k), [150, 60, 150 + d * 230, 26, 150 + d * 230, 96]);
      P(al("#fff3b0", 0.06 + 0.16 * k), [150, 60, 150 + d * 230, 42, 150 + d * 230, 80]);
      P(al("#fff3b0", 0.05 + 0.1 * k), [150, 60, 150 - d * 230, 40, 150 - d * 230, 82]);
      light(150, 60, 92 + Math.sin(t * 0.15) * 4, "#ffe9a0", 0.75);
      G(150, 126, 70, "#ffd98a", 0.3);
    }
    o.push(kit.shape.image("lens", 112, 18, 76, 84));
    if (v.lit) {
      G(150, 60, 40, "#fff3b0", 0.95); G(150, 60, 17, "#ffffff", 1);
      P("#ffcf5a", [146.5, 64, 150, 50 - Math.sin(t * 0.3) * 2, 153.5, 64]); C(150, 61.5, 2.6, "#ffffff");
    }
    if (s.tale.knot === "kept") {
      var x = 246, y = 72;
      P("#4b4566", [x - 10, A, x - 7, y + 8, x + 7, y + 8, x + 11, A]); L(x - 7, y + 12, x - 16, y + 30, "#4b4566", 4);
      C(x, y, 6, "#e6cfb8"); C(x + 1.5, y - 2.8, 6.2, "#f4f4f8"); C(x + 6, y - 3, 3.2, "#f4f4f8");
      C(x - 3, y + 0.6, 0.8, "#1a1a22"); L(x - 16, y + 30, x - 16, A, "#6b5a3a", 2);
      L(x - 7, y + 8, x - 10, A, "#ffe9a0a0", 1.2); G(x - 4, y + 4, 22, "#ffe9a0", 0.3);
    }
  }

  function paint(s, sc) {
    if (sc === 0) outside(s, 0);
    else if (sc === 1) shed(s);
    else if (sc === 2) door(s);
    else if (sc === 3) cellar(s);
    else if (sc === 4) hall(s);
    else if (sc === 5) lamp(s);
    else outside(s, sc === 7 ? 1 : 2);
  }

  function near(v) {
    var m = v.miles;
    return v.lit ? "Turned away" : m <= 0 ? "On the reef" : m === 1 ? "Very close" : m === 2 ? "Close" : m <= 4 ? "Closing" : "Far off";
  }
  // The strip under the picture: how far the ship is from the reef, as a place on a line and a word.
  function meter(s) {
    var v = s.tale.vars, x0 = 96, x1 = 258, y = A + 12, i, hot = !v.lit && v.miles <= 2;
    R(0, A, W, M, "card2"); L(0, A, W, A, "line", 1);
    X(12, y, near(v), hot ? "a2" : "fg", 9.5, "left");
    L(x0, y + 3, x1, y + 3, "line", 2);
    for (i = 0; i <= 6; i++) R(x0 + (x1 - x0) * i / 6 - 0.75, y + 1, 1.5, 5, "muted");
    P("fg", [x1 + 4, y + 6, x1 + 9, y - 5, x1 + 13, y + 1, x1 + 17, y - 7, x1 + 24, y + 6]);
    L(x1 + 2, y + 6, x1 + 28, y + 6, "muted", 1);
    var mx = x0 + (x1 - x0) * clamp(1 - s.sm / 6, 0, 1), pulse = hot ? 1 + Math.sin(s.t * 0.25) * 0.5 : 1;
    C(mx - 2, y - 4, 3.4 * pulse, al("#ffb703", 0.35));
    P("fg", [mx - 7, y - 1, mx + 7, y - 1, mx + 4.5, y + 3, mx - 4.5, y + 3]); L(mx, y - 1, mx, y - 8, "fg", 1.2);
    C(mx - 2, y - 4, 1.6, "#ffb703");
  }

  function labels(s) {
    if (s.end) return ["Finish"];
    if (s.tale.ended) return [s.tale.vars.lit ? "Watch the light" : "Wait for morning"];
    return s.tale.choices.map(function (c) { return c.label; });
  }
  // Lays the page out once for every turn: the lines of the text from the top, the choices as buttons from the bottom.
  function layout(s) {
    var lines = [], btn = [], y = H - 6, n = 0, list = labels(s), i;
    for (i = list.length - 1; i >= 0; i--) {
      var bl = T.wrap(list[i], CH - 4).slice(0, 3), h = bl.length * 15 + 11;
      y -= h + 5;
      btn[i] = { x: 12, y: y, w: W - 24, h: h, lines: bl };
    }
    var ty = TY;
    if (!s.end) s.tale.text.forEach(function (para, k) {
      if (k) ty += 7;
      T.wrap(para, CH).forEach(function (line) { lines.push({ t: line, y: ty + LH / 2 }); ty += LH; n += line.length; });
    });
    // A page that is too long loses its oldest lines (no page of the story is: test it when you change the text).
    var over = Math.ceil((ty - (y - 4)) / LH);
    if (over > 0) { var cut = lines.splice(0, over), up = lines.length ? lines[0].y - TY - LH / 2 : 0; cut.forEach(function (c) { n -= c.t.length; }); lines.forEach(function (ln) { ln.y -= up; }); }
    // On a short page the room between the words and the choices holds a strip: where you are, and what you carry.
    s.lay = { lines: lines, btn: btn, n: n, strip: !s.end && y - 4 - ty >= 58 ? y - 47 : 0 };
    s.rev = 0; s.ch = 0; s.pick = 0;
  }

  function mood(s) {
    var v = s.tale.vars;
    if (s.tale.ended) kit.music(s, v.lit ? WARM : GRIEF, { tempo: v.lit ? 84 : 52, wave: v.lit ? "triangle" : "sine", volume: 0.3 });
    else if (v.miles <= 2) kit.music(s, TENSE, { tempo: 96, wave: "triangle", volume: 0.3 });
    else kit.music(s, CALM, { tempo: 66, wave: "sine", volume: 0.3 });
    s.score = v.score;
    s.progress = v.lit ? 1 : clamp(1 - v.miles / 6, 0, 1);
    s.status = v.lit ? "The lamp is lit. The ship has turned away." : v.miles <= 0 ? "The ship is on the reef." : "The ship: " + near(v).toLowerCase() + ". The lamp is dark.";
  }

  function take(s, n) {
    var v = s.tale.vars, m = v.miles, sc = v.score, oil = v.oil, wick = v.wick, rk = v.rocket, was = SCENE[s.tale.knot];
    if (s.end) { s.over = true; s.won = Boolean(v.lit); return; }
    if (s.tale.ended) {
      s.end = 1; s.et = 0; s.fade = 26;
      kit.sfx(s, v.lit ? "win" : "lose");
      layout(s);
      return;
    }
    s.tale = T.choose(story, s.tale, n);
    v = s.tale.vars;
    var kn = s.tale.knot;
    kit.sfx(s, "blip");
    if (SCENE[kn] !== was) s.fade = 22;
    if (kn === "bell") { s.ring = 50; kit.sfx(s, "coin", { pitch: 0.6 }); }
    if (kn === "door" && s.tale.seen.demand && !s.slam) { s.slam = 1; kit.sfx(s, "hit", { pitch: 0.6 }); fx.shake(s, 3, 0.25); }
    if (kn === "hatch") { kit.sfx(s, "boom", { pitch: 1.5 }); fx.shake(s, 4, 0.3); }
    if (v.oil > oil || v.wick > wick || v.rocket > rk || kn === "plead") kit.sfx(s, "coin", { pitch: kn === "plead" ? 1.5 : 1 });
    if (rk && !v.rocket) {
      s.red = 60;
      kit.sfx(s, "shoot"); kit.sfx(s, "boom", { pitch: 1.6 });
      fx.burst(s, 70, 22, { colours: ["#ff5a3c", "#ffb38a", "#fff3b0"], count: 30, speed: 1.1, gravity: 0.02, seconds: 1.1, size: 2 });
      fx.flash(s, "#ff6a4a", 0.4);
    }
    if (v.score > sc) fx.pop(s, 266, A - 10, "+" + (v.score - sc), { colour: GOLD, size: 13, seconds: 1.1 });
    if (v.miles !== m && !s.tale.ended) fx.pop(s, 96 + 162 * clamp(1 - v.miles / 6, 0, 1), A + 4, v.miles < m ? "nearer" : "slower", { colour: v.miles < m ? "#ff8a6a" : "#8fe0a8", size: 9, rise: 12, seconds: 1 });
    if (s.tale.ended) {
      var e = ENDS.indexOf(kn);
      s.fresh = !s.found[e];
      s.found[e] = 1;
      s.save = { saved: s.found[0] === 1, kept: s.found[1] === 1, wreck: s.found[2] === 1 };
      if (v.lit) { kit.sfx(s, "power"); fx.flash(s, "#fff3b0", 0.7); fx.burst(s, 150, 58, { colour: "#fff3b0", count: 22, speed: 2.4, seconds: 0.9 }); }
      else { kit.sfx(s, "boom", { pitch: 0.5 }); fx.shake(s, 6, 0.6); }
    }
    mood(s);
    layout(s);
  }

  var PLACE = ["Shore", "Shed", "Door", "Cellar", "Hall", "Lamp"];
  function strip(s, y) {
    var v = s.tale.vars, seen = s.tale.seen, cur = SCENE[s.tale.knot], been = [0, 0, 0, 0, 0, 0], k, i, ny = y + 11;
    for (k in seen) if (SCENE[k] < 6) been[SCENE[k]] = 1;
    L(14, y, W - 14, y, "line", 1);
    L(30, ny, 270, ny, "line", 1.5);
    for (i = 0; i < 6; i++) {
      var x = 30 + i * 48, here = i === cur;
      if (here) { C(x, ny, 5.5, "a1"); C(x, ny, 2.2, "card"); }
      else { C(x, ny, 3.2, been[i] ? "fg" : "line"); if (!been[i]) C(x, ny, 1.9, "card"); }
      X(x, ny + 12, PLACE[i], here ? "fg" : "muted", here ? 9.5 : 8.5);
    }
    var bag = [];
    if (v.oil) bag.push("lamp oil");
    if (v.wick) bag.push("a wick");
    if (v.rocket) bag.push("a signal rocket");
    X(W / 2, y + 38, v.lit ? "The lamp is burning." : bag.length ? "You carry " + bag.join(", ") + "." : "You carry nothing yet.", "muted", 9.5);
  }

  // The demo's player: it reads the whole story ahead once (every path, from a copy of the tale) and keeps the list
  // of choices that ends best. It never touches the tale itself.
  function copy(v) {
    if (!v || typeof v !== "object") return v;
    var out = Array.isArray(v) ? [] : {};
    for (var k in v) out[k] = copy(v[k]);
    return out;
  }
  function flat(v) {
    if (!v || typeof v !== "object") return String(v);
    var out = "";
    Object.keys(v).sort().forEach(function (k) { out += k + ":" + flat(v[k]) + ","; });
    return out;
  }
  function plan(tale) {
    var memo = {};
    function best(tl) {
      if (tl.ended) return { score: tl.vars.score + (tl.vars.lit ? 1000 : 0), path: null };
      var key = tl.knot + "|" + flat(tl.vars) + "|" + flat(tl.used) + "|" + flat(tl.seen);
      if (memo[key]) return memo[key];
      var win = null;
      for (var n = 0; n < tl.choices.length; n++) {
        var r = best(T.choose(story, copy(tl), n));
        if (!win || r.score > win.score) win = { score: r.score, path: { n: n, next: r.path } };
      }
      memo[key] = win || { score: -1, path: null };
      return memo[key];
    }
    var list = [];
    for (var p = best(copy(tale)).path; p; p = p.next) list.push(p.n);
    return list;
  }

  // The last card: which ending this was, and the ones still to find.
  function card(s) {
    var v = s.tale.vars, e = ENDS.indexOf(s.tale.knot), i, n = s.found[0] + s.found[1] + s.found[2], k = clamp(s.et / 30, 0, 1), y = TY + 4;
    X(W / 2, y + 12, TITLE[e], v.lit ? "a1" : "fg", 19);
    X(W / 2, y + 32, SUB[e], "muted", 10);
    L(60, y + 46, W - 60, y + 46, "line", 1);
    X(W / 2 - 8, y + 62, "Score", "muted", 10, "right"); X(W / 2 + 2, y + 62, String(Math.round(v.score * k)), "fg", 15, "left");
    if (v.lit) X(W / 2, y + 79, v.miles > 0 ? "with " + v.miles + (v.miles === 1 ? " mile" : " miles") + " of sea to spare" : "with no sea to spare at all", "muted", 9.5);
    for (i = 0; i < 3; i++) {
      var cx = 70 + i * 80, cy = y + 116, on = s.found[i] === 1;
      C(cx, cy, 19, on ? (i === e ? "a1" : "fg") : "line"); C(cx, cy, 16.5, on ? "card" : "card2");
      if (!on) X(cx, cy + 1, "?", "muted", 16);
      else if (i === 0) { P(GOLD, [cx - 5, cy + 8, cx, cy - 10, cx + 5, cy + 8]); C(cx, cy + 5, 5, GOLD); C(cx, cy + 5, 2.2, "#fff7d0"); }
      else if (i === 1) { C(cx - 6, cy, 5, GOLD); C(cx - 6, cy, 2.2, "card"); L(cx - 1, cy, cx + 10, cy, GOLD, 2.4); L(cx + 6, cy, cx + 6, cy + 5, GOLD, 2); L(cx + 9.5, cy, cx + 9.5, cy + 4, GOLD, 2); }
      else { P("#7f9ad8", turn([cx - 9, cy + 1, cx + 9, cy + 1, cx + 6, cy + 5, cx - 6, cy + 5], cx, cy, 0.5)); P("#7f9ad8", turn([cx - 0.8, cy + 1, cx - 0.8, cy - 10, cx + 0.8, cy - 10, cx + 0.8, cy + 1], cx, cy, 0.5)); L(cx - 12, cy + 9, cx + 12, cy + 9, "#7f9ad8", 1.5); }
      X(cx, cy + 30, on ? NAME[i] : "Not found", on ? "fg" : "muted", 9.5);
    }
    X(W / 2, y + 168, n + " of 3 endings found" + (s.fresh ? "  -  a new one!" : ""), s.fresh ? "a1" : "fg", 11);
    var h = n === 3 ? "You have seen every night this rock can have." : HINT[s.found[1] ? (s.found[2] ? 0 : 2) : 1];
    X(W / 2, y + 186, h, "muted", 9.5);
  }

  return {
    width: W,
    height: H,
    controls: ["up", "down", "a"],
    action: "Choose",
    pointer: true,
    help: "Read, then pick what to do: tap a choice, or use up and down and Choose. The ship keeps coming while you decide.",
    start: function (rand, saved) {
      var ok = saved && typeof saved === "object";
      var s = { score: 0, over: false, won: false, pick: 0, t: 0, progress: 0, status: "", sm: 6, fade: 0, ring: 0, bolt: 0, bx: 80, red: 0, end: 0, et: 0, slam: 0, fresh: false, rev: 0, ch: 0 };
      s.found = [ok && saved.saved === true ? 1 : 0, ok && saved.kept === true ? 1 : 0, ok && saved.wreck === true ? 1 : 0];
      s.tale = T.begin(story);
      mood(s);
      layout(s);
      return s;
    },
    step: function (s, input, rand) {
      if (s.over) return s;
      fx.step(s);
      s.t++;
      var v = s.tale.vars, hit = input.hit, p = input.pointer, press = hit.a || hit.up || hit.down || (p && p.hit);
      s.sm += (clamp(v.miles, 0, 6) - s.sm) * 0.035;
      if (s.fade > 0) s.fade--;
      if (s.ring > 0) s.ring--;
      if (s.bolt > 0) s.bolt--;
      if (s.red > 0) s.red--;
      if (s.end) s.et++;
      // Thunder, more often as the ship comes in; none once the story is told.
      if (!s.tale.ended && s.bolt <= 0 && rand() < 0.002 + (6 - clamp(v.miles, 0, 6)) * 0.0006) {
        s.bolt = 16; s.bx = 30 + rand() * 110;
        fx.flash(s, "#cfd8ff", 0.2);
        kit.sfx(s, "boom", { pitch: 0.6 });
      }
      var lay = s.lay;
      if (s.rev < lay.n) {
        // The words arrive; any key or tap brings the rest at once.
        s.rev = press ? lay.n : Math.min(lay.n, s.rev + 2.4);
        return s;
      }
      // The choices slide in, and take no key or tap until they have: a press meant for the words is not a choice.
      if (s.ch < 1) { s.ch = Math.min(1, s.ch + 0.07); return s; }
      var count = lay.btn.length;
      if (hit.down) s.pick = (s.pick + 1) % count;
      if (hit.up) s.pick = (s.pick + count - 1) % count;
      if ((hit.down || hit.up) && count > 1) kit.sfx(s, "tick");
      if (hit.a) take(s, s.pick);
      else if (p && p.hit) {
        for (var n = 0; n < count; n++) if (kit.pointer.inside(p, lay.btn[n])) { take(s, n); break; }
      }
      return s;
    },
    // It lets the words arrive, takes the time a reader would, moves to its choice and presses.
    bot: function (s) {
      var lay = s.lay;
      if (s.rev < lay.n || s.ch < 1) { s.botW = 0; return {}; }
      if (!s.botPlan) { s.botPlan = plan(s.tale); s.botAt = 0; }
      s.botW = (s.botW || 0) + 1;
      var want = s.end || s.tale.ended ? 0 : s.botPlan[s.botAt] || 0;
      if (s.botW < (s.end ? 320 : clamp(lay.n * 0.9, 120, 360))) { s.botGo = 0; return {}; }
      if (s.pick !== want) { s.botGo = 0; return s.botW % 18 === 0 ? { down: true } : {}; }
      s.botGo = (s.botGo || 0) + 1;
      if (s.botGo < 36) return {};
      if (!s.end && !s.tale.ended) s.botAt++;
      return { a: true };
    },
    draw: function (s) {
      var i, lay = s.lay, left = Math.floor(s.rev);
      o = [];
      paint(s, s.end ? (s.tale.vars.lit ? 7 : 6) : SCENE[s.tale.knot]);
      if (s.fade > 0) R(0, 0, W, A, al("#000000", s.fade / 22));
      R(0, A, W, H - A, "card");
      meter(s);
      if (s.end) card(s);
      else if (lay.strip) strip(s, lay.strip);
      for (i = 0; i < lay.lines.length && left > 0; i++) {
        var ln = lay.lines[i];
        X(14, ln.y, left >= ln.t.length ? ln.t : ln.t.slice(0, left), "fg", 12, "left");
        left -= ln.t.length;
      }
      if (s.rev >= lay.n) {
        var e = kit.ease.out(s.ch), off = (1 - e) * 8;
        for (i = 0; i < lay.btn.length; i++) {
          var b = lay.btn[i], on = i === s.pick;
          R(b.x, b.y + off, b.w, b.h, on ? "a1" : "card2", 7);
          if (on) P("ink", [b.x + 9, b.y + off + b.h / 2 - 4.5, b.x + 15, b.y + off + b.h / 2, b.x + 9, b.y + off + b.h / 2 + 4.5]);
          else C(b.x + 11.5, b.y + off + b.h / 2, 1.8, "muted");
          for (var r = 0; r < b.lines.length; r++) X(b.x + 22, b.y + off + 6 + 15 * (r + 0.5), b.lines[r], on ? "ink" : "fg", 12, "left");
        }
      } else if (s.t % 40 < 26) P("muted", [W - 22, H - 16, W - 12, H - 16, W - 17, H - 10]);
      var out = fx.draw(s, o);
      o = [];
      return out;
    },
  };
}
