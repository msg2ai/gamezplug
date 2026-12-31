// A block-world starter: run over a small island, jump up its hills and gather the gems before the time is up. The
// island is text (kit.voxel): a layer of rows for every block of height, as a map seen from above. Change anything,
// the map first.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var C = dark
    ? { sky: "#0b1230", fog: "#2b4a7c", sea: "#1d3a6b", grass: "#3f9a5a", soil: "#7a5638", stone: "#7a84a0", snow: "#dfe8ff", wood: "#6b4a30", leaf: "#2f7a4a", sand: "#c8a868", water: "#3a86d8b0", hero: "#ff8a5c", face: "#ffe0c8", gem: "#ffd84a" }
    : { sky: "#7cc0f8", fog: "#dff0ff", sea: "#5aa8e0", grass: "#6cc070", soil: "#a87c54", stone: "#a0a8bc", snow: "#ffffff", wood: "#8a6444", leaf: "#4a9a5c", sand: "#ecd49a", water: "#4aa8f0b0", hero: "#e0552a", face: "#ffe0c8", gem: "#e89a00" };

  // The island, from the bottom layer up. The top row of a layer is its far side. "g" grass, "d" soil, "r" stone,
  // "s" sand, "w" water, "t" a trunk, "l" leaves; a dot is air. "P" is where the player starts and "*" where a gem may
  // be: they have no colour, so they are air too, and world.find gives their places.
  var ISLAND = [
    [
      "..ssssssss..",
      ".sddddddddss",
      "sdddddddddds",
      "sddddwwddddd",
      "sdddwwwwdddd",
      "sdddwwwwdddd",
      "sddddwwddddd",
      "sddddddddddd",
      "sdddddddddds",
      "ssddddddddss",
      ".ssddddddss.",
      "..ssssssss..",
    ],
    [
      "............",
      "..rrrrggg.*.",
      ".rrrrrrggg..",
      ".rrrr..ggg.*",
      ".rrr....gg..",
      "*gg......g..",
      ".ggg....ggg.",
      ".gggg..gggg.",
      ".ggggggggg..",
      "..ggggggg.*.",
      ".*..gggg....",
      "............",
    ],
    [
      "............",
      "..rrrr..*...",
      ".rrrrr..t...",
      ".rrr........",
      ".rr.........",
      "............",
      "..*.......*.",
      ".t........t.",
      "....*P.*....",
      "...*........",
      "............",
      "............",
    ],
    [
      "............",
      "..rrr.......",
      "..rrr...t...",
      "..r*........",
      ".*..........",
      "............",
      "............",
      ".l........l.",
      "............",
      "............",
      "............",
      "............",
    ],
    [
      "............",
      "...n*...l...",
      "..*....lll..",
      "........l...",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
    ],
    [
      "............",
      "...*........",
      "........l...",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
    ],
  ];
  // Built once, here. "w" stops nobody: whoever steps on it falls in.
  var WORLD = kit.voxel(ISLAND, { g: { up: C.grass, side: C.soil }, d: C.soil, r: C.stone, n: C.snow, s: C.sand, t: C.wood, l: C.leaf, w: C.water }, { pass: "wl" });
  var SPOTS = WORLD.find("*");
  var HOME = WORLD.find("P")[0];
  var SEA = d3.plane(0, 0.15, 0, 60, 60, C.sea, { layer: -1, rows: 12 });
  var HERO = [d3.box(0, -0.15, 0, 0.5, 0.5, 0.4, C.hero), d3.box(0, 0.28, 0, 0.42, 0.36, 0.38, C.face), d3.box(-0.1, 0.3, 0.2, 0.06, 0.1, 0.02, "#202030"), d3.box(0.1, 0.3, 0.2, 0.06, 0.1, 0.02, "#202030")];
  var GEM = d3.sphere(0, 0, 0, 0.24, C.gem, { detail: 1, emissive: true });

  function newGem(s, rand) {
    // Any spot that is not where the player stands.
    var free = SPOTS.filter(function (p) { return kit.dist(p.x, p.z, s.me.x, s.me.z) > 2; });
    s.gem = kit.pick(rand, free);
  }
  function home(s) {
    s.me = d3.body(HOME.x, HOME.y, HOME.z, 0.5, 0.9, 0.5, { gravity: 24 });
  }
  function start(rand) {
    var s = { score: 0, lives: 3, time: 60, left: 60 * 60, t: 0, yaw: Math.PI, hurt: 0, cam: d3.camera({ x: HOME.x, y: 9, z: HOME.z - 9, fov: 55, far: 60, width: W, height: H }), over: false };
    home(s);
    newGem(s, rand);
    return s;
  }

  function step(s, input, rand) {
    if (s.over) return s;
    var me = s.me, was = { x: me.x, z: me.z };
    s.t++;
    if (s.hurt) s.hurt--;
    var x = input.right - input.left, z = input.up - input.down, slow = x && z ? 0.7 : 1;
    me.vx = x * slow * 4;
    me.vz = z * slow * 4;
    if (x || z) s.yaw = Math.atan2(x, z);
    if (input.hit.a && me.on.down) {
      me.vy = 8.4;
      kit.sfx(s, "jump");
    }
    // The ground is the highest block under any corner of the feet.
    var feet = me.y - me.h / 2 + 0.05, half = me.w / 2 - 0.001;
    d3.step(me, function (x, z) {
      var best = null;
      for (var i = 0; i < 4; i++) {
        var h = WORLD.height(x + (i % 2 ? half : -half), z + (i > 1 ? half : -half), feet);
        if (h !== null && (best === null || h > best)) best = h;
      }
      return best;
    });
    // A block in the way stops the player. One direction at a time, so the other slides on along its side.
    var toZ = me.z;
    me.z = was.z;
    if (WORLD.hits(me)) me.x = was.x;
    me.z = toZ;
    if (WORLD.hits(me)) me.z = was.z;
    if (me.y < 0.4) {
      s.lives--;
      s.hurt = 60;
      kit.sfx(s, "hit");
      if (s.lives <= 0) s.over = true;
      else home(s);
    }

    if (d3.overlap(s.me, { x: s.gem.x, y: s.gem.y, z: s.gem.z, r: 0.35 })) {
      s.score += 10;
      // Every gem gives some time back, a little less each time.
      s.left = Math.min(s.left + Math.max(0, 240 - s.score), 60 * 60);
      kit.sfx(s, "coin");
      newGem(s, rand);
    }
    s.left--;
    s.time = Math.ceil(s.left / 60);
    if (s.left <= 0) s.over = true;
    if (s.over) kit.sfx(s, "lose");
    s.cam = d3.follow(s.cam, { x: s.me.x, y: s.me.y, z: s.me.z, yaw: 0 }, { distance: 7, height: 6.5, lag: 0.9 });
    return s;
  }

  function draw(s) {
    var scene = [SEA, WORLD];
    var y = s.gem.y + Math.sin(s.t * 0.08) * 0.08;
    scene.push(d3.group(GEM, { x: s.gem.x, y: y, z: s.gem.z }), d3.sprite(s.gem.x, y, s.gem.z, { glow: 0.9, colour: C.gem, strength: 0.7 }));
    if (s.hurt % 10 < 6) {
      var ground = WORLD.height(s.me.x, s.me.z, s.me.y);
      if (ground !== null) scene.push(d3.shadow(s.me.x, ground + 0.02, s.me.z, 0.35, { layer: 0 }));
      scene.push(d3.group(HERO, { x: s.me.x, y: s.me.y, z: s.me.z, yaw: s.yaw }));
    }
    var list = d3.sky(s.cam, { sky: C.sky, horizon: C.fog, ground: C.sea });
    return list.concat(d3.render(s.cam, scene, { fog: C.fog, fogStart: 14, fogEnd: 40, ambient: 0.55 }));
  }

  // The game's own player, for "Watch a demo". For every place a gem can be, the way there from each column of the
  // island: one block up at a time, or any number down, and never into the water. Each is worked out once, when needed.
  var WAYS = {};
  function columnOf(p) {
    return Math.floor(p.x + WORLD.size[0] / 2) + "," + Math.floor(p.z + WORLD.size[2] / 2);
  }
  function waysTo(gem) {
    var name = columnOf(gem);
    if (WAYS[name]) return WAYS[name];
    var next = {}, queue = [{ x: gem.x, z: gem.z, h: WORLD.height(gem.x, gem.z) }];
    next[name] = queue[0];
    for (var i = 0; i < queue.length; i++) {
      var c = queue[i];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) {
        var n = { x: c.x + v[0], z: c.z + v[1] }, key = columnOf(n);
        n.h = WORLD.height(n.x, n.z);
        if (next[key] || n.h === null || c.h - n.h > 1.01 || WORLD.at(n.x, 0.5, n.z) === "w") return;
        next[key] = c;
        queue.push(n);
      });
    }
    return (WAYS[name] = next);
  }
  function bot(s) {
    var me = s.me, goal = waysTo(s.gem)[columnOf(me)] || s.gem, dx = goal.x - me.x, dz = goal.z - me.z;
    var climb = goal.h > me.y - me.h / 2 + 0.1;
    return { left: dx < -0.08, right: dx > 0.08, up: dz > 0.08, down: dz < -0.08, a: Boolean(climb && me.on.down) };
  }

  return { width: W, height: H, controls: ["left", "up", "down", "right", "a"], action: "Jump", help: "Run with the arrows and jump up the blocks. Gather the gems and keep out of the water.", start: start, step: step, draw: draw, bot: bot };
}
