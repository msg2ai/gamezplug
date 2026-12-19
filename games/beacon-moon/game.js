// Beacon Moon: Lumi, a little robot, walks round a tiny moon and lights its beacons while meteors fall.
// The whole scene is real 3D (ctx.kit.three): a low-poly moon built once, a sun that casts shadows, lamps that light
// the ground at night, and a camera that goes round the moon with Lumi. Lumi's lander and the pine trees were modelled
// in Blender (artwork/beacon-moon/) and are read from data.txt. Everything in the world is kept as a direction from
// the moon's middle (three numbers, one unit long), so walking round a ball stays simple.
function game(ctx) {
  var kit = ctx.kit;
  var T = kit.three;
  var W = 240;
  var H = 320;
  var R = 6;
  var SEA = -0.07;
  var FOV = 48;
  var FL = H / 2 / Math.tan((FOV * Math.PI) / 360);
  var light = ctx.mode === "light";
  // Where the game begins (a flat meadow), which way Lumi looks there, and where its lander stands, just behind.
  var BEGIN = [0.8254, -0.4768, -0.3024];
  var AHEAD = [-0.4325, -0.1898, -0.8814];
  var HOME = [0.8996, -0.4242, -0.104];

  // Three nights, each with its own light: dusk, deep night, the hour before dawn. `from` is where the sun (or the
  // big moon in the sky) stands as the night begins: how far overhead, ahead of Lumi and to its right.
  var NIGHTS = [
    { name: "Dusk", beacons: 6, every: 250, sky0: light ? "#3b3a78" : "#17143c", sky1: light ? "#c56a7a" : "#7a3a5e", halo: "#ff9a6a", sun: "#ffb27a", from: [0.85, -0.45, 0.3], power: 0.95, amb: ["#74749f", "#463652"], fog: "#5a3a5e" },
    { name: "Deep night", beacons: 8, every: 190, sky0: light ? "#141a44" : "#04051a", sky1: light ? "#2c3f7a" : "#131c44", halo: "#5f8cff", sun: "#8fb0ff", from: [0.4, 0.65, -0.6], power: 0.42, amb: ["#30396c", "#141730"], fog: "#131c44" },
    { name: "Before dawn", beacons: 10, every: 140, sky0: light ? "#3a2a6a" : "#1c1038", sky1: light ? "#ff9aa0" : "#b0506a", halo: "#ff7aa8", sun: "#ff9ab8", from: [0.3, 0.65, 0.65], power: 0.8, amb: ["#62528a", "#30223e"], fog: "#6a3a5a" },
  ];

  // ---- a little arithmetic on directions ----
  function unit(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function plus(a, b, k) {
    return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  }
  // How far apart two directions are, walked on the ground.
  function apart(a, b) {
    return Math.acos(kit.clamp(dot(a, b), -1, 1)) * R;
  }
  // A number from 0 to 1 that is always the same for the same n: the moon looks the same in every game.
  function fixed(n) {
    var v = Math.sin(n * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  }

  // ---- the moon: how high the ground is in a direction, and a place on it ----
  function high(d) {
    return 0.36 * Math.sin(d[0] * 2.3 + 1.1) * Math.sin(d[1] * 2.9 + 0.5) + 0.22 * Math.sin(d[2] * 3.7 + d[0] * 1.9) + 0.1 * Math.sin(d[1] * 6.1 + d[2] * 5.3 + 0.7);
  }
  function land(d) {
    return high(d) > SEA + 0.05;
  }
  function at(d, up) {
    var r = R + Math.max(high(d), SEA) + (up || 0);
    return [d[0] * r, d[1] * r, d[2] * r];
  }

  // A ball of triangles: twenty faces, each cut into four, three times over. Its corners are pushed out and in by
  // high(), and every face is coloured by how high it lies: sand by the water, moss, rock, and pale caps. Corners
  // under the water stop at its surface, and the faces that lie wholly there are the sea: land and sea are one skin
  // with no face cutting through another, so the moon also looks right where there is no WebGL.
  function moonGeometry(wet) {
    var g = (1 + Math.sqrt(5)) / 2;
    var pts = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
    var faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (var n = 0; n < 3; n++) {
      var seen = {};
      var next = [];
      var mid = function (a, b) {
        var key = a < b ? a + "_" + b : b + "_" + a;
        if (seen[key] === undefined) {
          seen[key] = pts.length;
          pts.push(unit([pts[a][0] + pts[b][0], pts[a][1] + pts[b][1], pts[a][2] + pts[b][2]]));
        }
        return seen[key];
      };
      for (var f = 0; f < faces.length; f++) {
        var a = faces[f][0], b = faces[f][1], c = faces[f][2];
        var ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      }
      faces = next;
    }
    var tall = pts.map(function (d) {
      return Math.max(high(d), SEA);
    });
    var colours = [];
    faces = faces.filter(function (f, i) {
      var sea = tall[f[0]] === SEA && tall[f[1]] === SEA && tall[f[2]] === SEA;
      if (sea !== wet) return false;
      var h = (tall[f[0]] + tall[f[1]] + tall[f[2]]) / 3;
      var base = sea ? "#2a74c0" : h < SEA + 0.07 ? "#d9c48c" : h < 0.2 ? (fixed(i) < 0.5 ? "#4fb07a" : "#45a071") : h < 0.38 ? "#8474a8" : "#eceaff";
      colours.push(T.tint(base, (fixed(i + 0.37) - 0.5) * (sea ? 0.07 : 0.16)));
      return true;
    });
    var world = pts.map(function (d, i) {
      var r = R + tall[i];
      return [d[0] * r, d[1] * r, d[2] * r];
    });
    return T.geometry(world, faces, { convex: true, colours: colours, smooth: wet });
  }

  // A model from Blender, out of data.txt. Where a host has no data for the game, a plain spike stands in for it.
  function model(name, w, h, colour) {
    var spike = T.geometry([[0, h, 0], [w, 0, w], [w, 0, -w], [-w, 0, -w], [-w, 0, w]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 4, 3, 2]], { convex: true, colours: [colour, colour, colour, colour, colour] });
    return T.obj(kit.part(ctx.data, name), { mtl: kit.part(ctx.data, name + "-mtl"), or: spike });
  }

  // ---- what the world is made of: geometries and materials, made once ----
  var G = {
    lander: model("lander", 0.6, 2, "#e4e8f2"),
    tree: model("pine", 0.4, 1.5, "#3fa37a"),
    moon: moonGeometry(false),
    sea: moonGeometry(true),
    ball: T.sphere(1, 3),
    orb: T.sphere(1, 2),
    dot: T.sphere(1, 1),
    chunk: T.facet(T.sphere(1, 1)),
    shard: T.facet(T.cone(1, 1, 5)),
    post: T.cylinder(1, 1, { sides: 10 }),
    disc: T.cylinder(1, 0.04, { sides: 28 }),
    gem: T.geometry([[0, 1, 0], [0.7, 0, 0], [0, 0, 0.7], [-0.7, 0, 0], [0, 0, -0.7], [0, -1, 0]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]], { convex: true }),
  };
  var M = {
    moon: T.material({ colour: "#ffffff" }),
    sea: T.material({ colour: "#ffffff", shine: 0.95 }),
    lumi: T.material({ colour: "#ffffff", map: "lumi", shine: 0.7, glow: "#2a2e42" }),
    bulb: T.material({ colour: "#fff2b0", glow: "#ffd060" }),
    metal: T.material({ colour: "#aab4cc", shine: 0.8 }),
    trunk: T.material({ colour: "#7a5a48" }),
    leaf: [T.material({ colour: "#3fa37a" }), T.material({ colour: "#57b86a" }), T.material({ colour: "#2f8f86" })],
    pine: [T.material({ colour: "#ffffff" }), T.material({ colour: "#e2ffc8" }), T.material({ colour: "#c8f4ff" })],
    lander: T.material({ colour: "#ffffff", shine: 0.6, glow: "#1c2030" }),
    rock: T.material({ colour: "#8a84a6" }),
    shard: [T.material({ colour: "#7ff4ff", glow: "#0c5a70", shine: 1 }), T.material({ colour: "#ff9af0", glow: "#6a1460", shine: 1 })],
    post: T.material({ colour: "#ffffff", map: "stripes", repeat: [1, 3] }),
    dark: T.material({ colour: "#4a5270", shine: 0.5 }),
    lit: T.material({ colour: "#fff0c0", glow: "#ffb030" }),
    dust: T.material({ colour: "#fff6a0", glow: "#c89a10", shine: 1 }),
    meteor: T.material({ colour: "#ff8a40", glow: "#c03800" }),
    ember: T.material({ colour: "#ffd070", glow: "#ff7a10", alpha: 0.7 }),
    warn: T.material({ colour: "#ff4a3a", unlit: true, alpha: 0.4 }),
    ring: T.material({ colour: "#ffe0a0", unlit: true, alpha: 0.5 }),
  };

  // Trees, crystals and rocks, spread evenly round the moon (never in the water), the same in every game.
  var THINGS = [];
  for (var q = 0; q < 110; q++) {
    var qy = 1 - (2 * (q + 0.5)) / 110;
    var qr = Math.sqrt(1 - qy * qy);
    var qd = unit([Math.cos(q * 2.39996) * qr + (fixed(q) - 0.5) * 0.12, qy, Math.sin(q * 2.39996) * qr + (fixed(q + 0.2) - 0.5) * 0.12]);
    if (!land(qd) || apart(qd, HOME) < 1.5) continue;
    var roll = fixed(q + 0.6);
    THINGS.push({ d: qd, kind: high(qd) > 0.3 ? (roll < 0.5 ? "shard" : "rock") : roll < 0.3 ? "pine" : roll < 0.56 ? "tree" : roll < 0.78 ? "shard" : "rock", s: 0.75 + fixed(q + 0.8) * 0.6, n: q });
  }

  var TUNE = [
    "E4:2 B4:2 G4:2 B4:2 D4:2 A4:2 F#4:2 A4:2 C4:2 G4:2 E4:2 G4:2 D4:2 A4:2 F#4:2 D5:2",
    "~sine E2:8 D2:8 C2:8 D2:8",
    "kick:2 hat hat - hat hat hat kick:2 hat hat - hat hat hat kick:2 hat hat - hat hat hat kick:2 hat hat snare:2 hat hat",
  ];

  // ---- the game ----
  function spread(s, rand, count, gap, keep) {
    var out = [];
    for (var tries = 0; out.length < count && tries < 4000; tries++) {
      var d = unit([rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1]);
      if (!land(d) || apart(d, s.p) < 2.6 || apart(d, HOME) < 1.7) continue;
      var ok = true;
      for (var i = 0; i < out.length && ok; i++) ok = apart(d, out[i].d) > gap;
      for (i = 0; i < keep.length && ok; i++) ok = apart(d, keep[i].d) > 1.2;
      if (ok) out.push({ d: d, on: false, t: 0 });
    }
    return out;
  }
  function night(s, rand) {
    var N = NIGHTS[s.night];
    var sd = cross(s.p, s.h);
    s.sun = unit(plus(plus(plus([0, 0, 0], s.p, N.from[0]), s.h, N.from[1]), sd, N.from[2]));
    s.beacons = spread(s, rand, N.beacons, 3.2, []);
    s.dust = spread(s, rand, 8, 1.6, s.beacons);
    s.meteors = [];
    s.next = 200;
    s.intro = 150;
    s.wait = 0;
    return s;
  }
  function start(rand) {
    var s = { score: 0, lives: 3, night: 0, t: 0, p: BEGIN.slice(), h: AHEAD.slice(), c: AHEAD.slice(), hurt: 0, goal: null, over: false, won: false };
    return night(s, rand);
  }

  // The camera rides behind and above Lumi; `up` keeps the moon's horizon level wherever Lumi is on it.
  function eye(s) {
    var back = unit(plus(s.c, s.p, -dot(s.c, s.p)));
    var from = plus(plus([0, 0, 0], s.p, R + 7), back, -4.9);
    var look = plus(plus([0, 0, 0], s.p, R + 0.5), back, 1.5);
    return T.camera({ x: from[0], y: from[1], z: from[2], look: look, up: s.p, fov: FOV, near: 0.5, far: 60 });
  }
  // Which way to turn (-1 to 1) to head for a direction on the moon.
  function toward(s, d) {
    var side = cross(s.p, s.h);
    var to = plus(d, s.p, -dot(d, s.p));
    var across = dot(side, to), ahead = dot(s.h, to);
    if (ahead < 0) return across < 0 ? -1 : 1;
    return kit.clamp(across * 6, -1, 1);
  }

  function step(s, input, rand) {
    if (s.over) return s;
    kit.fx.step(s);
    kit.music(s, TUNE, { tempo: 96 + s.night * 10, wave: "triangle", volume: 0.28 });
    s.t++;
    if (s.intro > 0) s.intro--;
    if (s.hurt > 0) s.hurt--;
    var N = NIGHTS[s.night];

    // A night that is all lit: a breath, then the next one, or the end.
    if (s.wait > 0) {
      s.wait--;
      if (s.wait === 0) {
        if (s.night === NIGHTS.length - 1) {
          s.score += s.lives * 100;
          s.over = true;
          s.won = true;
          kit.sfx(s, "win");
          return s;
        }
        s.night++;
        night(s, rand);
      }
    }

    // Steering: the arrows, or a finger. A tap on the moon is a place to walk to; a tap on the sky turns that way.
    var turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var pt = input.pointer;
    if (pt && pt.down) {
      var ray = T.ray(T.view(0, 0, W, H, eye(s), []), pt.x, pt.y);
      var b = ray ? ray[0] * ray[3] + ray[1] * ray[4] + ray[2] * ray[5] : 0;
      var disc = ray ? b * b - (ray[0] * ray[0] + ray[1] * ray[1] + ray[2] * ray[2] - R * R) : -1;
      if (disc > 0) s.goal = unit(plus([ray[0], ray[1], ray[2]], [ray[3], ray[4], ray[5]], -b - Math.sqrt(disc)));
      else {
        s.goal = null;
        turn = pt.x < W / 2 ? -1 : 1;
      }
    }
    if (turn) s.goal = null;
    else if (s.goal) {
      if (apart(s.goal, s.p) < 0.5) s.goal = null;
      else turn = toward(s, s.goal);
    }
    var side = cross(s.p, s.h);
    s.h = unit(plus(plus([0, 0, 0], s.h, Math.cos(turn * 0.05)), side, Math.sin(turn * 0.05)));
    var speed = input.up ? 0.075 : input.down ? 0.022 : 0.05;
    s.p = unit(plus(s.p, s.h, speed / R));
    // The lander is in the way: Lumi slides round it.
    var gap = apart(s.p, HOME);
    if (gap < 0.95) {
      s.p = unit(plus(s.p, unit(plus(s.p, HOME, -1)), (0.95 - gap) / R));
      s.h = unit(plus(s.h, side, 0.05));
    }
    s.h = unit(plus(s.h, s.p, -dot(s.h, s.p)));
    s.c = unit(plus(plus([0, 0, 0], s.c, 0.88), s.h, 0.12));
    var cam = T.view(0, 0, W, H, eye(s), []);

    // Beacons light when Lumi comes by; stardust is picked up.
    var lit = 0;
    for (var i = 0; i < s.beacons.length; i++) {
      var bc = s.beacons[i];
      if (bc.on) {
        lit++;
        bc.t++;
      } else if (apart(bc.d, s.p) < 0.95) {
        bc.on = true;
        lit++;
        s.score += 50;
        kit.sfx(s, "power");
        var bp = at(bc.d, 1.3);
        var bs = T.project(cam, bp[0], bp[1], bp[2]);
        if (bs) {
          kit.fx.pop(s, bs[0], bs[1] - 10, "+50", { colour: "#ffe08a", size: 12 });
          kit.fx.burst(s, bs[0], bs[1], { colours: ["#ffe08a", "#ffb030", "#ffffff"], count: 18, speed: 1.6, seconds: 0.7 });
        }
      }
    }
    for (i = s.dust.length - 1; i >= 0; i--) {
      if (apart(s.dust[i].d, s.p) < 0.6) {
        s.dust.splice(i, 1);
        s.score += 5;
        kit.sfx(s, "coin");
      }
    }
    if (lit === s.beacons.length && s.wait === 0) {
      s.wait = 170;
      s.meteors = [];
      kit.sfx(s, "win");
      kit.fx.flash(s, "#ffe08a", 0.5);
    }

    // Meteors: a red ring shows where one will land, a little ahead of Lumi, and then it does.
    if (s.wait === 0 && --s.next <= 0) {
      var aim = unit(plus(plus(plus([0, 0, 0], s.p, 1), s.h, 0.35 + rand() * 0.4), cross(s.p, s.h), (rand() - 0.5) * 0.7));
      s.meteors.push({ d: aim, t: 160, from: unit(plus(plus(aim, s.h, 0.5), cross(s.p, s.h), rand() - 0.5)) });
      s.next = N.every * (0.7 + rand() * 0.6);
    }
    for (i = s.meteors.length - 1; i >= 0; i--) {
      var m = s.meteors[i];
      m.t--;
      if (m.t === 0) {
        kit.sfx(s, "boom");
        kit.fx.shake(s, 7, 0.4);
        var mp = at(m.d, 0.2);
        var ms = T.project(cam, mp[0], mp[1], mp[2]);
        if (ms && dot(m.d, s.p) > 0.2) kit.fx.burst(s, ms[0], ms[1], { colours: ["#ff8a40", "#ffd070", "#ffffff"], count: 26, speed: 2.4, seconds: 0.8, gravity: 0.04 });
        if (apart(m.d, s.p) < 1.05 && s.hurt === 0) {
          s.lives--;
          s.hurt = 130;
          kit.sfx(s, "hit");
          kit.fx.flash(s, "#ff4a3a", 0.5);
          if (s.lives <= 0) {
            s.over = true;
            kit.sfx(s, "lose");
          }
        }
      }
      if (m.t < -30) s.meteors.splice(i, 1);
    }
    s.status = N.name + " · beacons " + lit + "/" + s.beacons.length;
    return s;
  }

  // ---- the picture ----
  function draw(s) {
    var N = NIGHTS[s.night];
    var cam = eye(s);
    var meshes = [T.mesh(G.moon, M.moon), T.mesh(G.sea, M.sea)];
    var lamps = [];
    var glows = [];
    var i, k;
    // Only what is on Lumi's side of the moon is drawn.
    for (i = 0; i < THINGS.length; i++) {
      var th = THINGS[i];
      if (dot(th.d, s.p) < 0.12) continue;
      var sc = th.s;
      var p0 = at(th.d, 0);
      if (th.kind === "tree" || th.kind === "pine") {
        var sway = Math.sin(s.t * 0.03 + th.n) * 0.03;
        var lean = unit(plus(th.d, cross(th.d, [0.3, 0.9, 0.2]), sway));
        if (th.kind === "pine") {
          // The pine from Blender: trunk, needles and their colours in one model.
          meshes.push(T.mesh(G.tree, M.pine[th.n % 3], { x: p0[0], y: p0[1], z: p0[2], up: lean, spin: th.n, scale: 0.92 * sc }));
          continue;
        }
        var tr = plus(p0, th.d, 0.22 * sc);
        meshes.push(T.mesh(G.post, M.trunk, { x: tr[0], y: tr[1], z: tr[2], up: th.d, scale: [0.07 * sc, 0.5 * sc, 0.07 * sc] }));
        var cr = plus(p0, th.d, 0.72 * sc);
        meshes.push(T.mesh(G.chunk, M.leaf[th.n % 3], { x: cr[0], y: cr[1], z: cr[2], up: lean, spin: th.n, scale: [0.42 * sc, 0.38 * sc, 0.42 * sc] }));
      } else if (th.kind === "shard") {
        for (k = 0; k < 3; k++) {
          var tilt = unit(plus(th.d, cross(th.d, [fixed(th.n + k) - 0.5, fixed(th.n + k + 0.3) - 0.5, fixed(th.n + k + 0.6) - 0.5]), 0.9));
          var sp = plus(p0, tilt, (0.3 - k * 0.06) * sc);
          meshes.push(T.mesh(G.shard, M.shard[th.n % 2], { x: sp[0], y: sp[1], z: sp[2], up: tilt, spin: k * 2.1, scale: [0.13 * sc, (0.8 - k * 0.18) * sc, 0.13 * sc] }));
        }
      } else {
        var rk = plus(p0, th.d, 0.1 * sc);
        meshes.push(T.mesh(G.chunk, M.rock, { x: rk[0], y: rk[1], z: rk[2], up: th.d, spin: th.n, scale: [0.34 * sc, 0.24 * sc, 0.3 * sc] }));
      }
    }
    // The lander Lumi came in, its window turned to where the game began, and the light on its roof.
    if (dot(HOME, s.p) > 0.05) {
      var l0 = at(HOME, -0.03);
      meshes.push(T.mesh(G.lander, M.lander, { x: l0[0], y: l0[1], z: l0[2], up: HOME, face: plus(BEGIN, HOME, -1), scale: 0.8 }));
      glows.push([at(HOME, 1.5), "#6fd0ff", 14, 0.35 + 0.2 * Math.sin(s.t * 0.05)]);
    }
    // Beacons: a striped post and a ball that shines, and lights the ground, once it is lit.
    for (i = 0; i < s.beacons.length; i++) {
      var bc = s.beacons[i];
      if (dot(bc.d, s.p) < 0.05) continue;
      var b0 = at(bc.d, 0.55);
      var b1 = at(bc.d, 1.3);
      var grow = bc.on ? 1 + Math.max(0, 1 - bc.t / 20) * 0.8 + Math.sin(s.t * 0.1 + i) * 0.06 : 1;
      meshes.push(T.mesh(G.post, M.post, { x: b0[0], y: b0[1], z: b0[2], up: bc.d, scale: [0.07, 1.1, 0.07] }));
      meshes.push(T.mesh(G.orb, bc.on ? M.lit : M.dark, { x: b1[0], y: b1[1], z: b1[2], scale: 0.22 * grow }));
      if (bc.on) {
        lamps.push(T.lamp(b1[0], b1[1], b1[2], "#ffb850", 5, 1.3));
        glows.push([b1, "#ffc060", 20, 0.55]);
      }
    }
    for (i = 0; i < s.dust.length; i++) {
      var du = s.dust[i];
      if (dot(du.d, s.p) < 0.1) continue;
      var dp = at(du.d, 0.5 + Math.sin(s.t * 0.07 + i) * 0.1);
      meshes.push(T.mesh(G.gem, M.dust, { x: dp[0], y: dp[1], z: dp[2], up: du.d, spin: s.t * 0.05 + i, scale: 0.16 }));
    }
    // Meteors: the ring that warns, the rock that falls with its light, the ring that spreads where it struck.
    for (i = 0; i < s.meteors.length; i++) {
      var m = s.meteors[i];
      var g0 = at(m.d, 0.06);
      if (m.t > 0) {
        var beat = 0.75 + 0.25 * Math.sin(s.t * 0.3);
        meshes.push(T.mesh(G.disc, M.warn, { x: g0[0], y: g0[1], z: g0[2], up: m.d, scale: [1.05 * beat, 1, 1.05 * beat] }));
        if (m.t < 70) {
          var fall = plus(at(m.d, 0.3), m.from, (m.t / 70) * 16);
          meshes.push(T.mesh(G.chunk, M.meteor, { x: fall[0], y: fall[1], z: fall[2], spin: s.t * 0.2, pitch: s.t * 0.13, scale: 0.42 }));
          for (k = 1; k <= 3; k++) {
            var tail = plus(fall, m.from, k * 0.5);
            meshes.push(T.mesh(G.dot, M.ember, { x: tail[0], y: tail[1], z: tail[2], scale: 0.3 - k * 0.07 }));
          }
          lamps.push(T.lamp(fall[0], fall[1], fall[2], "#ff7a30", 7, 1.6));
          glows.push([fall, "#ff9a50", 26, 0.7]);
        }
      } else {
        var wide = 1 + -m.t * 0.09;
        meshes.push(T.mesh(G.disc, M.ring, { x: g0[0], y: g0[1], z: g0[2], up: m.d, scale: [wide, 1, wide] }));
        if (m.t > -12) lamps.push(T.lamp(g0[0], g0[1], g0[2], "#ffb060", 6, 2.2 * (1 + m.t / 12)));
      }
    }
    // Lumi: a round body with a face, an antenna and a light, bobbing as it goes. It blinks when it has been hit.
    var bob = 0.42 + Math.sin(s.t * 0.16) * 0.06;
    var body = at(s.p, bob);
    var tip = at(s.p, bob + 0.52);
    if (s.hurt % 12 < 7) {
      meshes.push(T.mesh(G.ball, M.lumi, { x: body[0], y: body[1], z: body[2], up: s.p, face: s.h, scale: 0.34 }));
      meshes.push(T.mesh(G.post, M.metal, { x: (body[0] + tip[0]) / 2, y: (body[1] + tip[1]) / 2, z: (body[2] + tip[2]) / 2, up: s.p, scale: [0.02, 0.4, 0.02] }));
      meshes.push(T.mesh(G.dot, M.bulb, { x: tip[0], y: tip[1], z: tip[2], scale: 0.075 }));
    }
    lamps.push(T.lamp(tip[0], tip[1], tip[2], "#ffe2a0", 3.6, 0.9));
    glows.push([tip, "#ffe2a0", 9, 0.6]);

    var view = T.view(0, 0, W, H, cam, meshes, {
      fog: N.fog,
      fogStart: 13,
      fogEnd: 30,
      ambient: N.amb,
      sun: { from: s.sun, colour: N.sun, power: N.power, shadow: { x: body[0], y: body[1], z: body[2], size: 6.5 } },
      lamps: lamps,
    });

    // Behind the moon: the sky, the stars (they drift as Lumi goes round) and the moon's own glow.
    var list = [["grad", 0, 0, W, H, N.sky0, N.sky1]];
    var stars = kit.scene.stars(W * 2, H, 70, s.t, "#ffffff", 11);
    var drift = ((Math.atan2(s.c[0], s.c[2]) / (Math.PI * 2)) * W * 2 + W * 4) % (W * 2);
    for (i = 0; i < stars.length; i++) {
      stars[i][1] = (stars[i][1] + drift) % (W * 2);
      if (stars[i][1] < W) list.push(stars[i]);
    }
    var mid = T.project(view, 0, 0, 0);
    if (mid) list.push(["glow", mid[0], mid[1], ((R * FL) / mid[2]) * 1.5, N.halo, 0.5]);
    list.push(view);
    // In front of it: a soft halo round every light.
    for (i = 0; i < glows.length; i++) {
      var gp = T.project(view, glows[i][0][0], glows[i][0][1], glows[i][0][2]);
      if (gp) list.push(["glow", gp[0], gp[1], (glows[i][2] * 9) / gp[2], glows[i][1], glows[i][3]]);
    }
    // The lives, and what the night is called when it begins and when it is all lit.
    for (i = 0; i < 3; i++) list.push(["circle", 12 + i * 12, 12, 4, i < s.lives ? "#ff6a7a" : "#ffffff30"]);
    if (s.intro > 0) list.push(["text", W / 2, 64, "Night " + (s.night + 1) + " · " + N.name, "#ffffff", 15, "center"]);
    if (s.wait > 0) list.push(["text", W / 2, 64, s.night === NIGHTS.length - 1 ? "The moon is alight!" : "All lit!", "#ffe08a", 16, "center"]);
    return kit.fx.draw(s, list);
  }

  // The game's own player, for "Watch a demo": it heads for the nearest dark beacon and goes round the red rings.
  function bot(s) {
    var best = null;
    for (var i = 0; i < s.beacons.length; i++) {
      var b = s.beacons[i];
      if (!b.on && (!best || apart(b.d, s.p) < apart(best.d, s.p))) best = b;
    }
    var turn = best ? toward(s, best.d) : 0;
    var fast = Boolean(best) && Math.abs(turn) < 0.4;
    for (i = 0; i < s.meteors.length; i++) {
      var m = s.meteors[i];
      if (m.t <= 0 || m.t > 120) continue;
      var far = apart(m.d, s.p);
      var ahead = dot(s.h, plus(m.d, s.p, -dot(m.d, s.p)));
      if (far < 1.3) fast = true;
      else if (far < 2.6 && ahead > 0) turn = dot(cross(s.p, s.h), m.d) > 0 ? -1 : 1;
    }
    return { left: turn < -0.15, right: turn > 0.15, up: fast };
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right", "up", "down"],
    pointer: true,
    help: "Lumi never stops walking. Steer left and right (or tap where to go) to light every beacon. Keep out of the red rings: a meteor lands there.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
