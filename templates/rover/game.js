// A 3D starter with things to tap: drive a rover round a field and pick up crystals before the clock runs out. It
// shows kit.d3's groups (the rover is one group, its wheels are groups inside it), a camera that follows, taps turned
// into places in the world, and a body that hops and lands. Change anything.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var C = dark
    ? { sky: "#120f2e", fog: "#4a3560", ground: "#2a1f3c", floor: "#3a2c50", line: "#4a3a66", rock: "#6d5a86", gem: "#5ff0d0", rover: "#ff8a5c", cab: "#ffe0c8", wheel: "#1d1830", hub: "#a79bc4", ink: "#ffffff" }
    : { sky: "#7fb8f0", fog: "#fbe6d0", ground: "#ecd2b4", floor: "#e6c49c", line: "#d6b086", rock: "#a98a72", gem: "#0a9a86", rover: "#d8481c", cab: "#fff4e8", wheel: "#3b3040", hub: "#8a7a90", ink: "#1b2340" };
  var HALF = 11;

  // Models are built once, here, round their own middle. draw puts them in groups, and render does the moving.
  var stripes = [];
  for (var i = 0; i < 8; i++) stripes.push(i % 2 ? C.wheel : C.hub);
  var WHEEL = d3.cylinder(0, 0, 0, 0.32, 0.22, C.wheel, { sides: 8, roll: Math.PI / 2, colours: stripes });
  var HULL = [d3.box(0, 0, 0, 0.9, 0.35, 1.5, C.rover), d3.box(0, 0.32, -0.15, 0.6, 0.35, 0.7, C.cab)];
  var DISH = [d3.box(0, 0.15, 0, 0.06, 0.3, 0.06, C.hub), d3.pyramid(0, 0.4, 0, 0.4, 0.2, 0.4, C.hub, { pitch: 2.4 })];
  var ROCK = d3.sphere(0, 0, 0, 0.75, C.rock, { detail: 1 });
  var GEM = d3.sphere(0, 0, 0, 0.4, C.gem, { detail: 1, emissive: true });
  // The floor never moves, so it is made in full, once.
  var FLOOR = [d3.plane(0, 0, 0, HALF * 2 + 3, HALF * 2 + 3, C.floor, { layer: -2 })];
  for (i = -2; i <= 2; i++) FLOOR.push(d3.plane(i * 5, 0.01, 0, 0.1, HALF * 2 + 3, C.line, { layer: -1, rows: 12 }), d3.plane(0, 0.01, i * 5, HALF * 2 + 3, 0.1, C.line, { layer: -1 }));

  // A spot on the field that is clear of the rover and of everything in the list.
  function spot(s, rand, list) {
    for (var n = 0; ; n++) {
      var p = { x: kit.lerp(-HALF + 1, HALF - 1, rand()), z: kit.lerp(-HALF + 1, HALF - 1, rand()) };
      var clear = kit.dist(p.x, p.z, s.rover.x, s.rover.z) > 3;
      for (var i = 0; i < list.length; i++) if (kit.dist(p.x, p.z, list[i].x, list[i].z) < 2) clear = false;
      if (clear || n > 40) return p;
    }
  }
  function scatter(s, rand) {
    while (s.gems.length < 5) s.gems.push(spot(s, rand, s.rocks.concat(s.gems)));
  }

  function start(rand) {
    var s = { score: 0, t: 0, left: 45 * 60, round: 0, gems: [], rocks: [], goal: null, yaw: 0, speed: 0, roll: 0, over: false };
    s.rover = d3.body(0, 0.6, 0, 1.1, 1.1, 1.1, { gravity: 22 });
    while (s.rocks.length < 7) s.rocks.push(spot(s, rand, s.rocks));
    scatter(s, rand);
    s.cam = d3.follow(d3.camera({ fov: 60, far: 45, width: W, height: H, horizon: H * 0.6 }), { x: 0, y: 0.6, z: 0, yaw: 0 }, { distance: 6, height: 3.6 });
    return s;
  }

  function gemAt(s, i) {
    return { x: s.gems[i].x, y: 0.75 + Math.sin(s.t * 0.06 + i) * 0.12, z: s.gems[i].z };
  }

  function step(s, input, rand) {
    if (s.over) return s;
    s.t++;
    var r = s.rover;
    if (input.pointer && input.pointer.hit) {
      // What was tapped? The boxes are bigger than the crystals, so a finger finds them easily.
      var ray = d3.ray(s.cam, input.pointer.x, input.pointer.y);
      var hit = d3.hit(ray, s.gems.map(function (g) { return d3.box(g.x, 0.8, g.z, 1.5, 1.6, 1.5, C.gem); }));
      var place = d3.ground(ray, 0);
      if (hit) s.goal = { x: s.gems[hit.index].x, z: s.gems[hit.index].z, gem: true };
      else if (place) s.goal = { x: kit.clamp(place[0], -HALF, HALF), z: kit.clamp(place[1], -HALF, HALF), gem: false };
      if (s.goal) kit.sfx(s, "blip");
    }
    var turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var go = (input.up ? 1 : 0) - (input.down ? 0.6 : 0);
    var hop = input.hit.a;
    if (turn || go) s.goal = null;
    if (s.goal) {
      // Driving itself: turn towards the goal, slow down for a sharp turn, and hop over a rock that is in the way.
      var far = kit.dist(r.x, r.z, s.goal.x, s.goal.z);
      var off = Math.atan2(s.goal.x - r.x, s.goal.z - r.z) - s.yaw;
      off = Math.atan2(Math.sin(off), Math.cos(off));
      turn = kit.clamp(off * 3, -1, 1);
      go = Math.abs(off) > 1 ? 0.15 : 1;
      if (far < 0.4) s.goal = null;
      for (var i = 0; i < s.rocks.length; i++) {
        var ahead = { x: r.x + Math.sin(s.yaw) * 1.3, y: r.y, z: r.z + Math.cos(s.yaw) * 1.3, w: 1.1, h: 1.1, d: 1.1 };
        if (d3.overlap(ahead, { x: s.rocks[i].x, y: 0.3, z: s.rocks[i].z, r: 0.75 })) hop = true;
      }
    }
    s.yaw += turn * 0.045;
    s.speed = kit.lerp(s.speed, go * 6.5, 0.08);
    s.roll += s.speed / 60 / 0.32;
    if (hop && r.on.down) {
      r.vy = 8.5;
      kit.sfx(s, "jump");
    }
    var wasX = r.x, wasZ = r.z;
    r.vx = Math.sin(s.yaw) * s.speed;
    r.vz = Math.cos(s.yaw) * s.speed;
    d3.step(r, 0); // gravity, movement, and landing on the ground at height 0
    r.x = kit.clamp(r.x, -HALF, HALF);
    r.z = kit.clamp(r.z, -HALF, HALF);
    for (i = 0; i < s.rocks.length; i++) {
      var rock = { x: s.rocks[i].x, y: 0.3, z: s.rocks[i].z, r: 0.75 };
      // Stopped by a rock, unless it is on the way out of it already.
      if (d3.overlap(r, rock) && kit.dist(r.x, r.z, rock.x, rock.z) < kit.dist(wasX, wasZ, rock.x, rock.z)) {
        r.x = wasX;
        r.z = wasZ;
        s.speed *= 0.5;
      }
    }
    for (i = s.gems.length - 1; i >= 0; i--) {
      if (!d3.overlap(r, { x: s.gems[i].x, y: 0.75, z: s.gems[i].z, r: 0.5 })) continue;
      if (s.goal && s.goal.gem && s.goal.x === s.gems[i].x && s.goal.z === s.gems[i].z) s.goal = null;
      s.gems.splice(i, 1);
      s.score += 10;
      kit.sfx(s, "coin");
    }
    if (!s.gems.length) {
      // A cleared field wins a little more time, less each round, so every game ends.
      scatter(s, rand);
      s.round++;
      s.left += Math.max(0, 12 - s.round * 3) * 60;
      kit.sfx(s, "power");
    }
    // The camera is part of the state: each step it goes a little of the way to its place behind the rover.
    s.cam = d3.follow(s.cam, { x: r.x, y: 0.6, z: r.z, yaw: s.yaw }, { distance: 6, height: 3.6, lag: 0.92 });
    s.cam.roll = kit.lerp(s.cam.roll, -turn * Math.abs(s.speed) * 0.012, 0.1);
    s.left--;
    if (s.left <= 0) {
      s.over = true;
      kit.sfx(s, "win");
    }
    s.status = "Time " + Math.ceil(s.left / 60);
    return s;
  }

  // The rover: a hull with a dish that turns and four wheels that roll, each a group inside the rover's own group.
  function rover(s) {
    var parts = [d3.group(HULL, { y: 0.05 }), d3.group(DISH, { y: 0.55, z: -0.3, yaw: s.t * 0.03 })];
    [[-0.55, 0.5], [0.55, 0.5], [-0.55, -0.5], [0.55, -0.5]].forEach(function (w) {
      parts.push(d3.group(WHEEL, { x: w[0], y: -0.23, z: w[1], pitch: s.roll }));
    });
    return d3.group(parts, { x: s.rover.x, y: s.rover.y, z: s.rover.z, yaw: s.yaw });
  }

  function draw(s) {
    var car = rover(s);
    var scene = [FLOOR, d3.shadow(car), car];
    var lamps = [];
    s.rocks.forEach(function (p, i) {
      scene.push(d3.group(ROCK, { x: p.x, y: 0.3, z: p.z, yaw: i, scale: 0.9 + (i % 3) * 0.1 }));
    });
    s.gems.forEach(function (g, i) {
      var at = gemAt(s, i);
      var gem = d3.group(GEM, { x: at.x, y: at.y, z: at.z, yaw: s.t * 0.05 });
      scene.push(d3.shadow(gem), gem, d3.sprite(at.x, at.y, at.z, { glow: 1.1, colour: C.gem, strength: 0.5 }));
      lamps.push(d3.lamp(at.x, 1, at.z, C.gem, 4));
    });
    // A ring on the ground marks where the rover is going.
    if (s.goal) scene.push(d3.ring(s.goal.x, 0.03, s.goal.z, s.goal.gem ? 0.9 : 0.5, 0.08, C.ink, { pitch: Math.PI / 2, emissive: true, layer: -0.7 }));
    var list = d3.sky(s.cam, { sky: C.sky, horizon: C.fog, ground: C.ground });
    d3.render(s.cam, scene, { fog: C.fog, fogStart: 14, fogEnd: 40, lamps: lamps }).forEach(function (shape) { list.push(shape); });
    list.push(["text", 8, 14, "Crystals " + s.score / 10, C.ink, 11, "left"], ["text", W - 8, 14, String(Math.ceil(s.left / 60)), C.ink, 11, "right"]);
    return list;
  }

  // The game's own player, for "Watch a demo": it taps the nearest crystal it can see, or turns until it sees one.
  function bot(s) {
    if (s.goal) return {};
    var best = null, near = Infinity;
    for (var i = 0; i < s.gems.length; i++) {
      var at = gemAt(s, i);
      var p = d3.project(s.cam, at.x, at.y, at.z);
      if (p && p[2] < near && p[0] > 10 && p[0] < W - 10 && p[1] > 0 && p[1] < H) {
        near = p[2];
        best = p;
      }
    }
    return best ? { pointer: { x: best[0], y: best[1], down: true } } : { right: true };
  }

  return { width: W, height: H, controls: ["left", "right", "up", "down", "a"], action: "Hop", pointer: true, help: "Tap a crystal or a spot to drive there, or steer with the arrows. Hop over the rocks.", start: start, step: step, draw: draw, bot: bot };
}
