// Moss Hopper: a platformer in five hand-drawn valleys. The frog is a kit.physics body, each valley a kit.tiles map
// written as rows of text (below), and every creature a kit.pixel sprite. Fireflies chain into combos, three moss
// stars hide in each valley, and the valley reached and the stars found are kept in state.save.
// Behind the tiles are painted pictures (art/, from artwork/moss-hopper/*.svg) in two layers, lit with kit.scene and
// glows; the bot at the end plays a whole run for the demo.
//
// The rows: # ground, - plank, ^ thorns, S the start, D the door, o firefly, * moss star, b beetle, u spiky urchin,
// z and x dragonflies (bobbing up and down, gliding side to side), m bounce mushroom, h H lily pads that drift
// right and back (4 and 6 tiles), v a lily pad that rises and sinks (4 tiles).
function game(ctx) {
  var kit = ctx.kit, K = kit.scene, B = kit.physics, M = kit.tiles, P = kit.pixel, S = kit.shape, mix = kit.d3.mix, clamp = kit.clamp, lerp = kit.lerp;
  var W = 240, H = 208, T = 16, RUN = 115, JUMP = 440, GRAVITY = 1400, BOING = 600, NL = 5, PI = Math.PI;
  var dark = ctx.mode === "dark";
  var C = dark
    ? { soil: "#3a2f4a", soil2: "#2f2640", grass: "#5fd38a", grass2: "#37996a", plank: "#b98a5a", plank2: "#7d5a3c", water: "#16264f", wave: "#3a5aa0", thorn: "#d9c9ee", thorn2: "#8f79b0", orb: "#f4ecc8", base: "#17363a", pad: "#58c7a0", pad2: "#2f8f78" }
    : { soil: "#8a6a4f", soil2: "#775a43", grass: "#4fbf6a", grass2: "#2f8f4c", plank: "#b9864a", plank2: "#8f6233", water: "#5aa9d6", wave: "#bfe6f5", thorn: "#6b3a66", thorn2: "#a8749e", orb: "#fff7d0", base: "#3f8f6a", pad: "#2fae86", pad2: "#1f7d62" };
  var GOLD = "#ffd84a", GOLD2 = "#a86a12", GLOW = "#ffe976", POP = dark ? GLOW : "#8a5200", POP2 = dark ? "#ffffff" : "#3a2440", MIST = dark ? "#9fb8ff" : "#ffffff";
  // Each valley's sky: [night sky, night horizon, day sky, day horizon].
  var SKY = [["#141a33", "#232c52", "#bfe6f5", "#e3f4f0"], ["#1a1636", "#35264f", "#f6dcb8", "#fbeed8"], ["#0e2030", "#17384a", "#b9e6e0", "#dff5ee"], ["#221430", "#48233f", "#f3c9c0", "#fbe4d6"], ["#0d1528", "#1c2f4c", "#a9d4f5", "#d8ecfb"]];

  var LEVELS = [
    { n: "Firefly Meadow", hi: [[10,6,"Jump!"],[19,5,"Hold to jump higher"],[32,6,"Land on beetles"]], r: [
      "",
      "",
      "",
      "",
      "",
      "                                                         *",
      "                         *                                            *",
      "                        --                                         o",
      "                                            o           o            o",
      "            oo         o  o     o   o  o   o o       o ####      o   ---",
      "           o  o       ######          o o         o #######     ---",
      "  S  ooo         oo   ######  o   b         ^    ########## oo              ooo b  oo  D",
      "############  ########################   ######################           ################",
      "############  ########################   ######################           ################",
    ] },
    { n: "Mushroom Hollow", hi: [[4,7,"Bounce!"]], r: [
      "",
      "",
      "",
      "                                            *                   *",
      "       o                                   o o",
      "                                      ooo  ---                     ooo      *",
      "       o   oooo                    o  ---                       o #####",
      "          ######                                     ooo          #####   o",
      "       o  ######                   o                            o #####  ---",
      "          ######        ooo   oo                  oo       b      #####        o",
      "          ######  o b o                          ####   ######    #####       ---",
      "  S    m  ##############      ^^   m     b    b  ####   ######  m #####              ooo b   D",
      "######### ##############   ##########################   ###############^^^^^^^^^^^^#############",
      "######### ##############   ##########################   ########################################",
    ] },
    { n: "Lily Marsh", hi: [[8,6,"Ride the lily pads"],[17,3,"Land on it to bounce"]], r: [
      "",
      "",
      "",
      "",
      "                                                                         *",
      "                   *                                                   o   o",
      "                                                                   o",
      "                                 o   o bo                      o  --- h       oo",
      "                                    ######        z      *                   #####",
      "                   z             o  ######     o o  o          o             #####",
      "          o o o         o o o       ###### o                                 ########",
      "  S oo           o   o              #########H         o ^ ob                ########  o b oo   D",
      "######## h      ###### h      -- v  #########         ######## v             #######################",
      "########        ######              #########         ########               #######################",
    ] },
    { n: "Bramble Pass", hi: [[31,6,"Spiky: jump over"]], r: [
      "",
      "",
      "",
      "",
      "",
      "                                                     oo",
      "                     *                     *     o  ####   o       o",
      "                                                    ####  ---  o   --         o o o o o",
      "         o     o                                 o  ####       --        b   -----------  o",
      "        o o             o                z   z      ####              ######      *      o o",
      "                       ###             o   o   o    ####              ######",
      "  S  oo          ###   ###    oo u o             m  ####              ######   ^  ^  ^    u  D",
      "########^^^###^^^###^^^###   ########H        ##########  ^^^^^^^^^^^^##########################",
      "##########################   ########         ##########  ######################################",
    ] },
    { n: "Old Oak Canopy", hi: [], r: [
      "",
      "",
      "                                                                                       *",
      "",
      "                                                                                       o    oo b o  D",
      "                                                                                          #############",
      "                                                                               z       o  #############",
      "                                                                             o   o",
      "                                                                    o   o",
      "                                                 *           o         -- H            m",
      "                                                            o o     o               #####",
      "                                                 o   oo                             #####",
      "                                                    ----     ^  u",
      "                                                 o        ######### v",
      "                                            x             #########",
      "",
      "                                                 m",
      "                                      o   --  #####",
      "                                  o  ---      #####",
      "                              *",
      "                                  o",
      "                         z",
      "                       o   o   u",
      "                  o         ##### v",
      "        o   oo   --- h      #####",
      "           ####",
      "        o  ####",
      "",
      "",
      "  S oob m                               b   m",
      "##########    ^^^     ^^^^ m        ##########",
      "##############################################",
    ] },
  ];

  var FP = { g: "#4fc46f", d: "#2f8f4c", w: "#ffffff", k: "#16202a", l: "#d8f5a8", o: "#f2a03d" };
  var HEAD = ["..ggg..ggg..", ".gwwkggwwkg.", ".gwkkggwkkg.", ".gggggggggg.", "ggggggggddgg", "gdlllllllldg", "gdlllllllldg", ".gllllllllg."];
  var frog = function (legs, head) { return P.sprite((head || HEAD).concat(legs), FP); };
  var HERO = [
    frog([".gg.gggg.gg.", ".gg......gg.", "ooo......ooo"]),
    frog(["..gg.gg.gg..", "..gg....gg..", ".ooo....ooo."]),
    frog([".gg..gg..gg.", "gg........gg", "oo........oo"]),
    frog(["..gggggggg..", "..gg....gg..", "..gg....gg..", "..oo....oo.."]),
    frog([".gggggggggg.", "gg........gg", "o..........o"]),
    frog([".gg.gggg.gg.", ".gg......gg.", "ooo......ooo"], ["..ggg..ggg..", ".gggggggggg.", ".gkkkggkkkg."].concat(HEAD.slice(3))),
  ];
  var BP = { r: "#e0524f", m: "#a8323a", k: "#16202a", w: "#ffffff", p: "#9a6bd6", q: "#6a44a8", c: "#4fc3e8", e: "#2a86b8", s: "#ffffffb0" };
  var BUG = [
    [P.sprite(["...rrrrrr...", "..rrmrrmrr..", ".rrwrrrrrrr.", "wkrrmrrrmrrr", "kkrrrrrrrrrr", ".k.k..k..k.."], BP), P.sprite(["...rrrrrr...", "..rrmrrmrr..", ".rrwrrrrrrr.", "wkrrmrrrmrrr", "kkrrrrrrrrrr", "k.k..k..k..."], BP)],
    [P.sprite(["..w..w..w...", ".wwwwwwwww..", ".pwpqpwpqpp.", "wkppppppppqp", "kkpppppppppp", ".k.k..k..k.."], BP), P.sprite(["..w..w..w...", ".wwwwwwwww..", ".pwpqpwpqpp.", "wkppppppppqp", "kkpppppppppp", "k.k..k..k..."], BP)],
    [P.sprite(["....ss..ss....", "...sss.sss....", "wkccccccceeeee", ".cccccce......"], BP), P.sprite(["..............", "..............", "wkccccccceeeee", ".ccccssess....", "....sss.sss..."], BP)],
  ];

  // The rows become a map of what stands still, and lists of everything else.
  var LV = LEVELS.map(function (L, n) {
    var o = { n: L.n, hi: L.hi, fly: [], star: [], bug: [], plat: [], mush: [], sx: 24, sy: 0, door: { x: 0, y: 0, w: T, h: T * 2 } };
    var rows = L.r.map(function (row, cy) {
      var line = "";
      for (var cx = 0; cx < row.length; cx++) {
        var ch = row[cx], x = cx * T, y = cy * T, k = "buzx".indexOf(ch), q = "hHv".indexOf(ch);
        if (ch === "o") o.fly.push([x + 8, y + 8]);
        else if (ch === "*") o.star.push([x + 8, y + 8]);
        else if (k >= 0) o.bug.push(k < 2 ? [k, x + 2, y + 7] : [k, x + 1, y + 4]);
        else if (ch === "m") o.mush.push([x + 1, y + 6]);
        else if (q >= 0) o.plat.push([x, y, q === 0 ? 64 : q === 1 ? 96 : 0, q === 2 ? 64 : 0]);
        else if (ch === "S") { o.sx = x + 3; o.sy = y + 4; }
        else if (ch === "D") o.door = { x: x, y: y - T, w: T, h: T * 2 };
        line += "#-^".indexOf(ch) >= 0 ? ch : " ";
      }
      return line;
    });
    o.map = M.map(rows, T, "#-");
    var c = SKY[n], sky = c[dark ? 0 : 2], glow = c[dark ? 1 : 3];
    o.sky = sky; o.glow = glow; o.far = mix(glow, C.base, 0.36); o.near = mix(glow, C.base, 0.64); o.tree = mix(glow, C.base, 0.88);
    return o;
  });

  var TUNES = [
    [["C5:2 E5:2 G5:2 E5:2 A4:2 C5:2 D5:4 C5:2 E5:2 A5:2 G5:2 F5:2 D5:2 C5:4", "C3:4 E3:4 F3:4 G3:4 A2:4 C3:4 F3:4 G3:2 C3:2"], 92, 0.26],
    [["E5:0.5 G5:0.5 A5 G5:0.5 E5:0.5 D5 C5:0.5 D5:0.5 E5 D5:2 E5:0.5 G5:0.5 A5 C6:0.5 A5:0.5 G5 E5:0.5 D5:0.5 C5:3 A4 C5 E5:2 G4 B4 D5:2 F4 A4 C5 E5 D5:2 G4:2", "C3:2 G3:2 A3:2 E3:2 F3:2 C3:2 G3:4 A2:4 G2:4 F2:4 G2:4"], 132, 0.3],
    [["A4:0.5 C5:0.5 E5 D5:0.5 C5:0.5 B4 A4:0.5 B4:0.5 C5 E5:2 D5:0.5 F5:0.5 A5 G5:0.5 F5:0.5 E5 D5:0.5 C5:0.5 B4 A4:2 C5 E5 G5:2 B4 D5 G5:2 A4 C5 F5 E5 D5:2 E5:2", "A2:2 E3:2 A2:2 E3:2 D3:2 A2:2 E3:2 A2:2 C3:4 G2:4 F2:4 E3:4"], 138, 0.3],
    [["C5:0.5 E5:0.5 G5:0.5 C6:1.5 - A5:0.5 C6:0.5 E6:2", "C3 G3 C4:2 - F3 C4:2"], 150, 0.3],
    [["C5 E5 G5 C6:2 B5 G5 A5:2 F5 A5 G5:2 E5 C5 D5:2 E5 G5 C6 E6:2 D6 B5 C6:4", "C3:2 G3:2 E3:2 G3:2 F3:2 C3:2 G3:2 G2:2 C3:2 G3:2 A3:2 E3:2 F3:2 G3:2 C3:4"], 126, 0.3],
  ];
  function tune(s, k, once) {
    var t = TUNES[k];
    kit.music(s, t[0], { tempo: t[1], volume: t[2], loop: !once });
  }
  function rnd(n) {
    var v = Math.sin(n * 127.1 + 31.7) * 43758.5;
    return v - Math.floor(v);
  }
  function solid(map, cx, cy) {
    return "#-".indexOf(M.at(map, cx, cy)) >= 0;
  }
  function puff(s, x, y, n, col, up) {
    for (var i = 0; i < n && s.parts.length < 40; i++) {
      var a = rnd(s.t * 7 + i * 13);
      s.parts.push({ x: x, y: y, vx: (a - 0.5) * 2.4, vy: -up * (0.3 + rnd(s.t + i * 5)), l: 14 + Math.floor(a * 10), c: col });
    }
  }
  function say(s, text) {
    s.status = text;
    s.note = 150;
  }
  function stars(s) {
    return s.got[0] + s.got[1] + s.got[2];
  }
  function enter(s, n) {
    var L = LV[n - 1];
    s.level = n; s.mode = 1; s.lt = 0; s.lives = 3; s.ct = 0;
    s.hero = B.body(L.sx, L.sy, 10, 12, { gravity: GRAVITY, maxFall: 520 });
    s.safeX = L.sx; s.safeY = L.sy;
    s.fly = L.fly.map(function () { return 0; });
    s.got = [0, 0, 0];
    s.bugs = L.bug.map(function (b) { return { k: b[0], x: b[1], y: b[2], w: b[0] < 2 ? 12 : 14, h: b[0] < 2 ? 9 : 8, d: -1, dead: 0 }; });
    s.plats = L.plat.map(function (p) { return { x: p[0], y: p[1], mx: 0, my: 0 }; });
    s.mush = L.mush.map(function () { return 0; });
    s.ride = -1; s.face = 1; s.coyote = 0; s.buffer = 0; s.safe = 0; s.dead = 0; s.sq = 0; s.air = 0; s.boing = false; s.combo = 0; s.cT = 0; s.chain = 0; s.parts = [];
    s.cam = clamp(L.sx - W * 0.4, 0, L.map.w - W);
    s.cy = clamp(L.sy - H * 0.55, 0, L.map.h - H);
    s.status = L.n; s.note = 0; s.progress = 0;
    tune(s, n < 4 ? 1 : 2);
  }
  function hurt(s, quick) {
    if (s.dead || (s.safe && !quick)) return;
    s.lives--;
    s.dead = quick ? 24 : 44;
    s.hero.vy = -300; s.hero.vx = 0;
    s.ride = -1; s.combo = 0; s.cT = 0;
    kit.fx.shake(s, 5);
    kit.fx.flash(s, "#e0524f");
    kit.sfx(s, s.lives > 0 ? "hit" : "lose");
    say(s, s.lives > 0 ? "Ouch! Back to firm ground" : "Out of hops");
  }
  function keepSave(s) {
    var v = s.save, n = stars(s);
    if (n > v.st[s.level - 1]) v.st[s.level - 1] = n;
    if (s.level < NL) v.lv = Math.max(v.lv, s.level + 1);
    else v.won = true;
  }

  function play(s, input) {
    var L = LV[s.level - 1], map = L.map, h = s.hero, i, p, sx, sy;
    s.lt++;
    if (s.safe > 0) s.safe--;
    if (s.note > 0 && --s.note === 0) s.status = L.n;
    if (s.cT > 0 && --s.cT === 0) s.combo = 0;
    for (i = 0; i < s.mush.length; i++) if (s.mush[i] > 0) s.mush[i]--;
    for (i = s.parts.length - 1; i >= 0; i--) {
      p = s.parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.04;
      if (--p.l <= 0) s.parts.splice(i, 1);
    }
    // Lily pads glide on a slow wave of their own.
    for (i = 0; i < s.plats.length; i++) {
      var q = L.plat[i], span = q[2] + q[3], k = 0.5 - 0.5 * Math.cos((s.lt * 2 * PI) / (span * 3));
      p = s.plats[i];
      var nx = q[0] + q[2] * k, ny = q[1] - q[3] * k;
      p.mx = nx - p.x; p.my = ny - p.y; p.x = nx; p.y = ny;
    }
    // Creatures keep to their patterns.
    for (i = 0; i < s.bugs.length; i++) {
      var b = s.bugs[i], spec = L.bug[i];
      if (b.dead) { if (b.dead > 1) b.dead--; continue; }
      if (b.k < 2) {
        b.x += (b.d * (b.k ? 22 : 30)) / 60;
        var fx = Math.floor((b.x + (b.d > 0 ? b.w : 0)) / T), fy = Math.floor((b.y + b.h - 1) / T);
        if (M.at(map, fx, fy) !== " " || !solid(map, fx, fy + 1)) b.d = -b.d;
      } else if (b.k === 2) b.y = spec[2] + Math.sin(s.lt * 0.05 + i) * 18;
      else { b.d = Math.cos(s.lt * 0.03) > 0 ? 1 : -1; b.x = spec[1] + Math.sin(s.lt * 0.03) * 40; }
    }
    if (s.dead > 0) {
      // A hurt hopper tumbles off, then comes back on the last firm ground.
      h.vy += GRAVITY / 60;
      h.y += h.vy / 60;
      if (--s.dead === 0) {
        if (s.lives <= 0) { s.over = true; return s; }
        h.x = s.safeX; h.y = s.safeY; h.vx = 0; h.vy = 0;
        s.safe = 90; s.air = 0;
        puff(s, h.x + 5, h.y + 8, 8, "#ffffff", 1.4);
      }
      return s;
    }
    if (s.ride >= 0) { p = s.plats[s.ride]; h.x += p.mx; h.y = p.y - h.h; }
    var ground = h.on.down || s.ride >= 0;
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0), hold = input.a || input.up;
    if (dir) s.face = dir;
    h.vx = lerp(h.vx, dir * RUN, ground ? 0.3 : 0.12);
    // Forgiving jumps: a moment of grace after a ledge, and a press just before landing still counts.
    s.coyote = ground ? 6 : Math.max(0, s.coyote - 1);
    s.buffer = input.hit.a || input.hit.up ? 7 : Math.max(0, s.buffer - 1);
    if (s.buffer > 0 && s.coyote > 0) {
      h.vy = -JUMP; s.buffer = 0; s.coyote = 0; s.ride = -1; s.boing = false; s.sq = -0.28; ground = false;
      kit.sfx(s, "jump");
      puff(s, h.x + 5, h.y + 12, 4, "#ffffff", 0.6);
    }
    if (h.vy >= 0) s.boing = false;
    if (!hold && !s.boing && h.vy < -150) h.vy = -150;
    var feet = h.y + h.h;
    B.step(h, map);
    s.ride = -1;
    if (h.vy >= 0) for (i = 0; i < s.plats.length; i++) {
      p = s.plats[i];
      if (h.x + h.w > p.x && h.x < p.x + 32 && feet <= p.y + 4 && h.y + h.h >= p.y) { h.y = p.y - h.h; h.vy = 0; s.ride = i; }
    }
    var now = h.on.down || s.ride >= 0;
    if (now && s.air > 8) { s.sq = 0.3; s.chain = 0; kit.sfx(s, "tick", { pitch: 0.7 }); puff(s, h.x + 5, h.y + 12, 5, "#ffffff", 0.5); }
    s.air = now ? 0 : s.air + 1;
    s.sq *= 0.82;
    if (now && dir && s.lt % 9 === 0) puff(s, h.x + 5 - dir * 4, h.y + 12, 1, "#ffffff", 0.4);
    sx = h.x + 5 - s.cam; sy = h.y - s.cy;

    // Fireflies: each one caught soon after the last is worth more.
    for (i = 0; i < L.fly.length; i++) {
      if (s.fly[i] || kit.dist(L.fly[i][0], L.fly[i][1], h.x + 5, h.y + 6) > 11) continue;
      s.fly[i] = 1;
      s.combo = s.cT > 0 ? Math.min(9, s.combo + 1) : 1;
      s.cT = 80;
      s.score += 10 * s.combo;
      kit.sfx(s, "coin", { pitch: 0.9 + s.combo * 0.1 });
      kit.fx.pop(s, L.fly[i][0] - s.cam, L.fly[i][1] - s.cy - 6, "+" + 10 * s.combo, { colour: POP, size: 9 + Math.min(4, s.combo) });
      puff(s, L.fly[i][0], L.fly[i][1], 4, GLOW, 1);
    }
    for (i = 0; i < L.star.length; i++) {
      if (s.got[i] || kit.dist(L.star[i][0], L.star[i][1], h.x + 5, h.y + 6) > 13) continue;
      s.got[i] = 1;
      s.score += 100;
      say(s, "Moss star " + stars(s) + " of 3");
      kit.sfx(s, "power");
      kit.fx.flash(s, GOLD, 0.3);
      kit.fx.burst(s, L.star[i][0] - s.cam, L.star[i][1] - s.cy, { colours: [GOLD, "#ffffff"], count: 16, speed: 2.4 });
      kit.fx.pop(s, L.star[i][0] - s.cam, L.star[i][1] - s.cy - 10, "Star!", { colour: POP, size: 13 });
    }
    for (i = 0; i < L.mush.length; i++) {
      if (h.vy > 0 && kit.overlap(h, { x: L.mush[i][0], y: L.mush[i][1], w: 14, h: 10 })) {
        h.vy = -BOING; s.boing = true; s.coyote = 0; s.mush[i] = 14; s.sq = -0.4; s.air = 9;
        kit.sfx(s, "jump", { pitch: 0.6 });
        puff(s, h.x + 5, h.y + 12, 6, "#ffd0e0", 1.2);
      }
    }
    for (i = 0; i < s.bugs.length; i++) {
      b = s.bugs[i];
      if (b.dead || !kit.overlap(h, b)) continue;
      if (b.k !== 1 && h.vy > 0 && feet < b.y + 7) {
        b.dead = 26;
        h.vy = hold ? -420 : -290; s.boing = true; s.coyote = 0; s.sq = -0.3; s.air = 9;
        s.chain = Math.min(4, s.chain + 1);
        s.score += 50 * s.chain;
        say(s, s.chain > 1 ? "Chain x" + s.chain : "Squash!");
        kit.sfx(s, "hit", { pitch: 0.9 + s.chain * 0.2 });
        kit.fx.shake(s, 2, 0.12);
        kit.fx.burst(s, b.x + 6 - s.cam, b.y + 4 - s.cy, { colours: [b.k ? "#4fc3e8" : "#e0524f", "#ffffff"], count: 10 });
        kit.fx.pop(s, b.x + 6 - s.cam, b.y - 8 - s.cy, "+" + 50 * s.chain, { colour: POP2 });
      } else hurt(s);
    }
    var near = M.touching({ x: h.x + 2, y: h.y + 5, w: h.w - 4, h: h.h - 5 }, map);
    for (i = 0; i < near.length; i++) if (near[i].ch === "^") hurt(s);
    if (h.y > map.h + 20) hurt(s, true);
    if (s.dead) return s;

    // The last firm ground, clear of thorns and creatures, is where a hurt hopper comes back.
    if (h.on.down && !s.safe && s.lt % 8 === 0) {
      var cx = Math.floor((h.x + 5) / T), cy = Math.floor((h.y + 6) / T);
      var ok = M.at(map, cx + 1, cy) !== "^" && M.at(map, cx - 1, cy) !== "^" && solid(map, cx, cy + 1);
      for (i = 0; ok && i < s.bugs.length; i++) if (!s.bugs[i].dead && Math.abs(s.bugs[i].x - h.x) < 60 && Math.abs(s.bugs[i].y - h.y) < 60) ok = false;
      if (ok) { s.safeX = cx * T + 3; s.safeY = h.y; }
    }
    s.cam = clamp(lerp(s.cam, h.x - W * 0.4 + s.face * 14, 0.1), 0, map.w - W);
    s.cy = clamp(lerp(s.cy, h.y - H * 0.55, 0.1), 0, map.h - H);
    s.progress = clamp((h.x - L.sx) / (L.door.x - L.sx), 0, 1);
    if (kit.overlap(h, L.door)) {
      var n = stars(s), bonus = 100 + n * 100 + s.lives * 50;
      s.score += bonus; s.bonus = bonus;
      s.mode = 2; s.ct = 0; s.progress = 1;
      s.status = L.n + " cleared";
      keepSave(s);
      kit.sfx(s, "win");
      tune(s, 3, true);
    }
    return s;
  }

  // The demo's route: a run through every valley to all three stars without a hurt, found by a search that drives
  // this very game. One figure is what to hold for 8 steps (0 to 2 left, 3 to 5 still, 6 to 8 right; +1 a tap of
  // Jump, +2 Jump held); a letter repeats the figure before it (a once more, b twice more...).
  var ROUTE = ["68a6a8b6a8a6b8a6a8b65a6a76a8a6b8a6b8a6a8b6a8a6a8a6a8b6a86b8b68a76d76767676767676", "68a6f8a6a386c8a638b6a8a76h8a6a86376a8b638768b6a8608a73c6g768a636e767a676b76", "68a6a8408138b6a8a6b8a646a5326368a6a8a6b876a8a676f8a6b8636c8a6a8b368a68a6a8a6b8a6l7676c76a", "68a6a8b6a836586a8b3a8a6a8b6b8a6a8b6a8a6a76n76c76b86f76b126a83a757683a54080876a867656a86a", "68a6a86a5126e8a6a8a6b8a6d8608b68a6a8a6a76a8436d06b8a6a58a6a8a76a8a68a76a803682038b6a8a656c8683c6b376b86a7a6a"].map(function (r) {
    var o = [], i, c;
    for (i = 0; i < r.length; i++) {
      c = r.charCodeAt(i) - 48;
      if (c < 9) o.push(c);
      else for (c -= 48; c > 0; c--) o.push(o[o.length - 1]);
    }
    return o;
  });

  return {
    bot: function (s) {
      if (s.mode !== 1) return { a: s.mode ? s.ct > (s.mode > 2 ? 230 : 150) && s.ct % 2 > 0 : s.ct % 40 > 38 };
      var k = ROUTE[s.level - 1][Math.floor(s.lt / 8)];
      // Off the route (it was hurt): keep going right, hopping.
      if (k === undefined || s.lives < 3) return { right: true, a: s.lt % 36 < 18 };
      return { left: k < 3, right: k > 5, a: k % 3 > 1 || (k % 3 > 0 && s.lt % 8 < 1) };
    },
    width: W,
    height: H,
    controls: ["left", "right", "a"],
    action: "Jump",
    help: "Run and jump to the door. Catch fireflies in a row, land on beetles, find three moss stars.",
    start: function (rand, saved) {
      var v = saved && typeof saved === "object" ? saved : {}, st = [], i;
      for (i = 0; i < NL; i++) st.push(Array.isArray(v.st) && v.st[i] >= 1 && v.st[i] <= 3 ? Math.floor(v.st[i]) : 0);
      var s = { score: 0, level: 1, lives: 3, progress: 0, status: "", over: false, won: false, t: 0, mode: 0, ct: 0, bonus: 0, nope: 0 };
      s.save = { lv: v.lv >= 1 && v.lv <= NL ? Math.floor(v.lv) : 1, st: st, won: v.won === true };
      enter(s, s.save.lv);
      // A first visit goes straight in; a returning hopper chooses a valley.
      if (s.save.lv > 1 || st[0] > 0) { s.mode = 0; s.status = "Choose a valley"; tune(s, 0); }
      return s;
    },
    step: function (s, input, rand) {
      kit.fx.step(s);
      s.t++;
      var go = input.hit.a || input.hit.up;
      if (s.mode === 1) return play(s, input);
      s.ct++;
      if (s.mode === 0) {
        if (s.nope > 0) s.nope--;
        if (input.hit.left && s.level > 1) { s.level--; kit.sfx(s, "blip"); }
        if (input.hit.right && s.level < NL) {
          if (s.level < s.save.lv) { s.level++; kit.sfx(s, "blip", { pitch: 1.2 }); }
          else { s.nope = 14; kit.sfx(s, "tick", { pitch: 0.6 }); }
        }
        if (go) { kit.sfx(s, "power"); enter(s, s.level); }
      } else if (s.mode === 2) {
        // The tally: the stars drop in one by one.
        var n = stars(s);
        for (var i = 0; i < n; i++) if (s.ct === 34 + i * 22) { kit.sfx(s, "coin", { pitch: 1 + i * 0.25 }); kit.fx.burst(s, W / 2 - 30 + i * 30, 96, { colours: [GOLD, "#ffffff"], count: 12 }); }
        if (s.ct > 200 || (s.ct > 100 && go)) {
          if (s.level < NL) enter(s, s.level + 1);
          else { s.mode = 3; s.ct = 0; s.status = "The valley glows again"; tune(s, 4); }
        }
      } else {
        // The last door: fireflies everywhere, then the game is won.
        if (s.ct % 26 === 1) {
          kit.fx.burst(s, 30 + rand() * (W - 60), 20 + rand() * 50, { colours: [GLOW, GOLD, "#8ff0c0", "#ffffff"], count: 18, speed: 2.6, gravity: 0.03, seconds: 0.9 });
          kit.sfx(s, "coin", { pitch: 0.8 + rand() });
        }
        if (s.ct > 420 || (s.ct > 150 && go)) { s.won = true; s.over = true; }
      }
      return s;
    },
    draw: function (s) {
      var out = [], i, x, y, L = LV[s.level - 1], map = L.map, h = s.hero;
      var cam = Math.round(s.cam), cy = Math.round(s.cy), t = s.t;
      var add = function (list) { for (var j = 0; j < list.length; j++) out.push(list[j]); };
      var star = function (px, py, r, col, rot) {
        var pts = [];
        for (var j = 0; j < 10; j++) { var a = (rot || 0) + (j * PI) / 5 - PI / 2, q = j % 2 ? r * 0.46 : r; pts.push(px + Math.cos(a) * q, py + Math.sin(a) * q); }
        out.push(S.poly(col, pts));
      };
      // A star as a sign: filled and gold when found, a hollow outline when not.
      var medal = function (px, py, r, on) {
        star(px, py, r + 2, on ? GOLD2 : dark ? "#00000066" : "#ffffffaa");
        star(px, py, r, on ? GOLD : dark ? "#8892b0" : "#8a94a8");
        if (!on) star(px, py, r - 2.4, dark ? "#1b2140" : "#e9eef5");
      };
      // A sprite standing on px, py, stretched kx wide and ky tall.
      var paint = function (sp, px, py, kx, ky, flip) {
        var x0 = px - (sp.w * kx) / 2, y0 = py - sp.h * ky;
        for (var j = 0; j < sp.runs.length; j++) { var r = sp.runs[j]; out.push(["rect", x0 + (flip ? sp.w - r[0] - r[2] : r[0]) * kx, y0 + r[1] * ky, r[2] * kx + 0.2, ky + 0.2, r[3]]); }
      };
      var hero = function (px, py, k, sq, flip, big) {
        paint(HERO[k], px, py, (big || 1.25) * (1 + sq), (big || 1.25) * (1 - sq), flip);
      };
      var panel = function (px, py, w, hh) {
        out.push(S.rect(px + 2, py + 3, w, hh, "#00000040", 10), S.rect(px, py, w, hh, "card", 10), S.rect(px + 3, py + 3, w - 6, hh - 6, "card2", 8));
      };

      // The sky, and three layers of land that slide slower the further off they are.
      var lift = (map.h - H - cy) * 0.25, my = 40 + lift * 0.2, sfx = dark ? "-dark" : "-light";
      // Each picture is 480 wide and meets itself at the edges, so two copies side by side scroll for ever.
      var layer = function (name, f, py, hh) {
        var px = -Math.round((cam * f) % 480);
        out.push(S.image(name, px, py, 480, hh), S.image(name, px + 480, py, 480, hh));
      };
      out.push(K.sky(W, H, L.sky, L.glow));
      if (dark) add(K.stars(W, 100, 36, t, "#ffffff", s.level * 9));
      else for (i = 0; i < 4; i++) {
        x = (rnd(i) * 300 - cam * 0.05 + 600) % 300 - 20; y = rnd(i + 40) * 60 + 14 + lift * 0.2;
        out.push(S.rect(x, y, 44, 9, "#ffffffcc", 5), S.rect(x + 9, y - 6, 22, 10, "#ffffffcc", 5));
      }
      add(K.light(192, my, dark ? 54 : 44, C.orb, dark ? 0.5 : 0.9));
      out.push(S.circle(192, my, 14, C.orb));
      if (dark) out.push(S.circle(187, my - 4, 3, "#d9cfa5"), S.circle(197, my + 5, 2, "#d9cfa5"));
      layer("far" + sfx, 0.2, 58 + lift * 0.4, 150);
      out.push(S.grad(0, 96 + lift * 0.4, W, 70, MIST + "00", MIST + (dark ? "38" : "99")));
      if (s.level === 4) add(K.rain(W, H, 30, t, { colour: dark ? "#c9b6f050" : "#ffffffb0", speed: 4 }));
      layer("v" + s.level + sfx, 0.55, 28 + lift * 0.9, 180);
      // The great toadstools of the hollow breathe light at night.
      if (dark && s.level === 2) for (i = 0; i < 8; i++) {
        x = [150, 262, 356, 30][i % 4] + (i > 3 ? 480 : 0) - Math.round((cam * 0.55) % 480);
        if (x > -50 && x < W + 50) out.push(S.glow(x, [96, 111, 109, 99][i % 4], 34, "#ff9ae8", 0.3 + 0.12 * Math.sin(t * 0.04 + i)));
      }
      out.push(S.grad(0, 150 + lift * 0.9, W, 60, MIST + "00", MIST + (dark ? "30" : "88")));
      // Water under everything.
      y = map.h - 14 - cy;
      if (y < H) {
        out.push(S.rect(0, y, W, 20, C.water));
        for (x = -(cam % 32); x < W; x += 32) out.push(S.rect(x + Math.sin(t * 0.04 + x) * 3, y + 3, 12, 1.5, C.wave, 1), S.rect(x + 16 - Math.sin(t * 0.04 + x) * 3, y + 9, 9, 1.5, C.wave, 1));
      }

      add(M.view(map, cam, cy, W, H, function (ch, px, py, cx, ty) {
        if (ch === "#") {
          var fill = S.rect(px, py, T, T, (cx + ty) % 2 ? C.soil : C.soil2);
          if (M.at(map, cx, ty - 1) === "#") return rnd(cx * 9 + ty) > 0.8 ? [fill, S.rect(px + 4, py + 6, 4, 3, C.soil, 1)] : [fill];
          var got = [fill, S.rect(px, py, T, 5, C.grass), S.rect(px, py + 5, T, 1.5, C.grass2), S.rect(px + ((cx * 7) % 11), py + 6, 3, 2, C.grass)];
          var f = rnd(cx * 3.7);
          if (f > 0.72 && M.at(map, cx, ty - 1) === " ") got.push(S.rect(px + 7, py - 5, 1, 5, C.grass2), S.circle(px + 7.5, py - 6, 2, f > 0.86 ? "#ffb3d1" : "#ffffff"), S.circle(px + 7.5, py - 6, 0.8, GOLD));
          else if (f < 0.3) got.push(S.poly(C.grass, [px + 3, py, px + 5, py - 4, px + 7, py]), S.poly(C.grass, [px + 9, py, px + 12, py - 3, px + 13, py]));
          return got;
        }
        if (ch === "-") return [S.rect(px, py, T, 6, C.plank), S.rect(px, py + 6, T, 2, C.plank2), S.rect(px + 7, py + 1, 1.5, 4, C.plank2)];
        return [S.rect(px, py + 13, T, 3, C.thorn2), S.poly(C.thorn, [px, py + 14, px + 4, py + 3, px + 8, py + 14]), S.poly(C.thorn, [px + 8, py + 14, px + 12, py + 3, px + 16, py + 14]), S.poly(C.thorn2, [px + 4, py + 14, px + 8, py + 8, px + 12, py + 14])];
      }));

      var d = L.door, open = 0.5 + 0.5 * Math.sin(t * 0.08);
      x = d.x - cam; y = d.y - cy;
      add(K.light(x + 8, y + 12, 44 + open * 6, dark ? GLOW : "#ffc93a", dark ? 0.5 : 0.75));
      out.push(S.rect(x - 5, y - 6, 26, 38, C.plank2, 10), S.rect(x - 3, y - 4, 22, 36, C.plank, 9), S.rect(x, y, 16, 32, "#1b1326", 7), S.grad(x + 2, y + 16, 12, 16, "#ffe97600", "#ffe97670", 5), S.glow(x + 8, y + 9, 9 + open * 2, GLOW, 0.9), S.circle(x + 8, y + 9, 2.5 + open, "#fffbe0"));

      for (i = 0; i < L.hi.length; i++) {
        var hi = L.hi[i], wide = hi[2].length * 4.5 + 12;
        x = hi[0] * T + 8 - cam; y = hi[1] * T - cy + Math.sin(t * 0.06 + i) * 2;
        if (x > -80 && x < W + 80) out.push(S.rect(x - wide / 2, y - 7, wide, 14, "card", 7), S.poly("card", [x - 4, y + 6, x + 4, y + 6, x, y + 11]), S.text(x, y, hi[2], "fg", 8));
      }
      for (i = 0; i < L.mush.length; i++) {
        var sqm = s.mush[i] > 0 ? Math.sin((s.mush[i] / 14) * PI) * 4 : 0;
        x = L.mush[i][0] - cam; y = L.mush[i][1] - cy;
        out.push(S.rect(x + 4, y + 4, 6, 6, "#f3e6d0", 2), S.rect(x - 1, y - 2 + sqm, 16, 8 - sqm * 0.5, "#e86a9a", 4), S.circle(x + 4, y + 1 + sqm, 1.5, "#ffffff"), S.circle(x + 10, y + 2 + sqm, 1.2, "#ffffff"), S.poly("#ffffff", [x + 4, y - 9, x + 10, y - 9, x + 7, y - 13 - Math.sin(t * 0.15) * 1.5]));
      }
      for (i = 0; i < s.plats.length; i++) {
        x = Math.round(s.plats[i].x) - cam; y = Math.round(s.plats[i].y) - cy;
        out.push(S.rect(x, y + 2, 32, 6, C.pad2, 3), S.rect(x, y, 32, 5, C.pad, 3), S.rect(x + 4, y + 1, 10, 1.5, "#ffffff66", 1), S.poly(C.pad2, [x + 20, y, x + 24, y, x + 22, y + 4]));
      }
      for (i = 0; i < L.fly.length; i++) {
        x = L.fly[i][0] - cam;
        if (s.fly[i] || x < -10 || x > W + 10) continue;
        y = L.fly[i][1] - cy + Math.sin((t + i * 9) * 0.1) * 2;
        var wing = Math.floor(t / 4 + i) % 2 ? 2 : 0;
        out.push(S.glow(x, y, dark ? 12 : 9, dark ? GLOW : "#ffa800", 0.55 + 0.25 * Math.sin((t + i * 23) * 0.07)), S.circle(x, y, 3.8, dark ? "#ffe97600" : "#a86a12"), S.rect(x - 5, y - 4 + wing, 4, 2, "#ffffffb0", 1), S.rect(x + 1, y - 4 + wing, 4, 2, "#ffffffb0", 1), S.circle(x, y, 2.8, GLOW), S.circle(x - 0.8, y - 0.8, 1, "#ffffff"));
      }
      for (i = 0; i < L.star.length; i++) {
        if (s.got[i]) continue;
        x = L.star[i][0] - cam; y = L.star[i][1] - cy + Math.sin(t * 0.07 + i * 2) * 2.5;
        out.push(S.glow(x, y, 20 + Math.sin(t * 0.1) * 3, dark ? GOLD : "#ffb000", 0.6));
        star(x, y, 9, GOLD2, Math.sin(t * 0.05) * 0.25);
        star(x, y, 7, GOLD, Math.sin(t * 0.05) * 0.25);
        out.push(S.circle(x - 2, y - 2, 1.2, "#ffffff"));
      }
      for (i = 0; i < s.bugs.length; i++) {
        var b = s.bugs[i];
        x = b.x - cam; y = b.y - cy;
        if (b.dead === 1 || x < -20 || x > W + 20) continue;
        if (b.dead) out.push(S.rect(x - 1, y + b.h - 3 + (26 - b.dead) * (b.k > 1 ? 3 : 0), 14, 3, b.k > 1 ? "#2a86b8" : "#a8323a", 1));
        else if (b.k < 2) paint(BUG[b.k][Math.floor(t / 8) % 2], x + 6, y + 9, 1.25, 1.25, b.d > 0);
        else paint(BUG[2][Math.floor(t / 3) % 2], x + 7, y + 7, 1.25, 1.25, b.k === 3 && b.d > 0);
      }
      for (i = 0; i < s.parts.length; i++) {
        var p = s.parts[i];
        out.push(S.circle(p.x - cam, p.y - cy, 1 + p.l * 0.09, p.c + (p.l > 8 ? "aa" : "55")));
      }
      if (s.mode === 1 && !(s.safe && Math.floor(t / 4) % 2)) {
        var k = s.dead ? 4 : s.ride < 0 && !h.on.down ? (h.vy < 0 ? 3 : 4) : Math.abs(h.vx) > 20 ? 1 + (Math.floor(t / 6) % 2) : t % 200 > 190 ? 5 : 0;
        hero(h.x + 5 - cam, h.y + 12 - cy + (k === 2 ? -1 : 0), k, s.dead ? 0 : s.sq, s.face < 0);
      }

      if (s.mode === 0) {
        // Choosing a valley.
        out.push(S.rect(0, 0, W, H, dark ? "#0b0f2099" : "#ffffff88"));
        panel(10, 14, 220, 176);
        out.push(S.text(W / 2, 34, "Moss Hopper", "fg", 17), S.text(W / 2, 51, "Choose a valley", "muted", 9));
        for (i = 0; i < NL; i++) {
          x = 40 + i * 40; y = 98;
          var on = i + 1 === s.level, locked = i >= s.save.lv, shake = on && s.nope ? Math.sin(s.nope * 2) * 3 : 0;
          if (on) out.push(S.circle(x, y, 18, "a1"));
          out.push(S.circle(x, y, 15, locked ? "line" : "card"), S.text(x + (locked && i === s.level ? shake : 0), y + 1, locked ? "?" : String(i + 1), locked ? "muted" : "fg", 13));
          for (var j = 0; j < 3; j++) medal(x - 10 + j * 10, y + 28, 4, s.save.st[i] > j);
          if (on) hero(x, y - 17 - Math.abs(Math.sin(t * 0.09)) * 7, Math.cos(t * 0.09) * Math.sin(t * 0.09) > 0 ? 3 : 4, 0, false);
        }
        if (s.nope) out.push(S.text(W / 2, 146, "Clear valley " + s.save.lv + " first", "a2", 9));
        else out.push(S.text(W / 2, 146, s.level + ". " + L.n, "fg", 11));
        var all = 0;
        for (i = 0; i < NL; i++) all += s.save.st[i];
        out.push(S.text(W / 2, 161, "Moss stars " + all + " of " + NL * 3 + (s.save.won ? "  -  valley saved!" : ""), "muted", 9));
        out.push(S.rect(W / 2 - 62, 169, 124, 15, "a1", 7), S.text(W / 2, 177, "Left / Right, then Jump", "ink", 8));
        return kit.fx.draw(s, out);
      }

      // On the board: the three moss stars, the hops left and the firefly combo.
      for (i = 0; i < 3; i++) medal(13 + i * 16, 13, 5.5, s.got[i] === 1);
      if (s.mode === 1 && s.cT > 0 && s.combo > 1) {
        out.push(S.rect(W - 62, 6, 56, 15, "#1b1326cc", 7), S.text(W - 34, 13.5, "Combo x" + s.combo, GLOW, 9));
        add(S.bar(W - 56, 23, 44, 2.5, s.cT / 80, dark ? GLOW : "#a86a12", "#1b132655"));
      }
      if (s.mode === 1 && s.lt < 110) {
        var slide = kit.ease.out(Math.min(1, s.lt / 18)) * kit.ease.out(Math.min(1, (110 - s.lt) / 14));
        panel(W / 2 - 84, -40 + slide * 72, 168, 38);
        out.push(S.text(W / 2, -27 + slide * 72, "Valley " + s.level + " of " + NL, "muted", 8), S.text(W / 2, -13 + slide * 72, L.n, "fg", 13));
      }
      if (s.mode === 2) {
        var drop = kit.ease.back(Math.min(1, s.ct / 22));
        y = -120 + drop * 156;
        panel(W / 2 - 86, y, 172, 104);
        out.push(S.text(W / 2, y + 18, "Valley cleared!", "fg", 14), S.text(W / 2, y + 34, L.n, "muted", 9));
        for (i = 0; i < 3; i++) {
          var age = s.ct - 34 - i * 22, big = s.got[0] + s.got[1] + s.got[2] > i && age >= 0;
          medal(W / 2 - 30 + i * 30, y + 60, big ? 10 + Math.max(0, 8 - age) : 9, big);
        }
        out.push(S.text(W / 2, y + 84, "Bonus +" + s.bonus, "a1", 10));
        if (s.ct > 100 && Math.floor(t / 24) % 2) out.push(S.text(W / 2, y + 97, "Jump to go on", "muted", 8));
        hero(h.x + 5 - cam, h.y + 12 - cy - Math.abs(Math.sin(s.ct * 0.12)) * 14, Math.sin(s.ct * 0.24) > 0 ? 3 : 4, 0, false);
      }
      if (s.mode === 3) {
        out.push(S.rect(0, 0, W, H, dark ? "#0b0f2066" : "#ffffff55"));
        var rise = kit.ease.back(Math.min(1, s.ct / 30)), sum = 0;
        for (i = 0; i < NL; i++) sum += s.save.st[i];
        for (i = 0; i < 26; i++) {
          x = (rnd(i + 70) * W + Math.sin(s.ct * 0.03 + i) * 14) % W; y = H + 10 - ((s.ct * (0.5 + rnd(i) * 0.7) + rnd(i + 5) * 260) % 260);
          out.push(S.glow(x, y, 10, dark ? GLOW : "#ffa800", 0.7), S.circle(x, y, 2, GLOW));
        }
        y = 232 - rise * 150;
        panel(W / 2 - 96, y, 192, 112);
        out.push(S.text(W / 2, y + 20, "The valley glows again!", "fg", 13), S.text(W / 2, y + 38, "Every door is open.", "muted", 9));
        for (i = 0; i < 5; i++) medal(W / 2 - 48 + i * 24, y + 60, 7 + Math.sin(t * 0.1 + i) * 1.2, true);
        out.push(S.text(W / 2, y + 82, "Moss stars " + sum + " of " + NL * 3, "a1", 11), S.text(W / 2, y + 98, sum < NL * 3 ? "Come back for the rest!" : "You found every one!", "muted", 8));
        hero(W / 2, y - 2 - Math.abs(Math.sin(s.ct * 0.1)) * 18, Math.sin(s.ct * 0.2) > 0 ? 3 : 4, 0, Math.floor(s.ct / 63) % 2 === 1, 3);
      }
      return kit.fx.draw(s, out);
    },
  };
}
