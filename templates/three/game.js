// A starter in real 3D: roll the ball round the slab and pick up the gems before the clock runs out. draw(state)
// describes a scene with ctx.kit.three (geometries, materials, meshes, a camera, a sun that casts shadows and a lamp)
// and the runtime paints it with WebGL, or as flat faces where a device has none. Change anything.
function game(ctx) {
  var kit = ctx.kit;
  var T = kit.three;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var C = dark
    ? { high: "#0d1230", low: "#3a2a5c", slab: "#39406b", edge: "#232846", ball: "#5fd4ff", gem: "#ffd84a", post: "#8f6adf", ink: "#ffffff" }
    : { high: "#8ec5ff", low: "#f4e3d0", slab: "#e4dbc4", edge: "#bfb499", ball: "#1478c8", gem: "#e8a400", post: "#7a5ad0", ink: "#1b2340" };
  var HALF = 5;

  // Geometries and materials are made once, here. A mesh puts one of each somewhere, and is made anew in every draw.
  var SLAB = T.box(HALF * 2 + 1, 1, HALF * 2 + 1);
  var BALL = T.sphere(0.5, 3);
  var POST = T.cylinder(0.35, 1.6, { sides: 12 });
  var GEM = T.geometry([[0, 0.45, 0], [0.3, 0, 0], [0, 0, 0.3], [-0.3, 0, 0], [0, 0, -0.3], [0, -0.45, 0]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]], { convex: true });
  var M = {
    slab: T.material({ colour: C.slab }),
    edge: T.material({ colour: C.edge }),
    ball: T.material({ colour: C.ball, shine: 0.8 }),
    gem: T.material({ colour: C.gem, shine: 1, glow: dark ? "#4a3200" : "#2a1c00" }),
    post: T.material({ colour: C.post, shine: 0.3 }),
  };
  var POSTS = [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]];

  function scatter(s, rand) {
    s.gems = [];
    while (s.gems.length < 5) {
      var g = { x: kit.lerp(-HALF + 1, HALF - 1, rand()), z: kit.lerp(-HALF + 1, HALF - 1, rand()) };
      if (kit.dist(g.x, g.z, s.x, s.z) > 2) s.gems.push(g);
    }
  }

  function start(rand) {
    var s = { score: 0, x: 0, z: 0, vx: 0, vz: 0, spinX: 0, spinZ: 0, gems: [], t: 0, left: 30 * 60, round: 0, goal: null, over: false };
    scatter(s, rand);
    return s;
  }

  // The camera sits above and behind the ball and looks a little ahead of it.
  function eye(s) {
    return T.camera({ x: s.x * 0.5, y: 8.5, z: s.z * 0.5 - 10.5, look: [s.x * 0.6, 0, s.z * 0.6 + 0.5], fov: 50 });
  }

  function step(s, input, rand) {
    if (s.over) return s;
    s.t++;
    // A tap sets a spot on the slab to roll to: kit.three.ground turns the tap into a place in the world.
    if (input.pointer && input.pointer.hit) {
      var spot = T.ground(T.view(0, 0, W, H, eye(s), []), input.pointer.x, input.pointer.y, 0);
      if (spot) s.goal = { x: kit.clamp(spot[0], -HALF, HALF), z: kit.clamp(spot[1], -HALF, HALF) };
    }
    var ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var az = (input.up ? 1 : 0) - (input.down ? 1 : 0);
    if (ax || az) s.goal = null;
    else if (s.goal) {
      var far = kit.dist(s.x, s.z, s.goal.x, s.goal.z);
      if (far < 0.3) s.goal = null;
      else {
        ax = (s.goal.x - s.x) / far;
        az = (s.goal.z - s.z) / far;
      }
    }
    s.vx = (s.vx + ax * 0.012) * 0.94;
    s.vz = (s.vz + az * 0.012) * 0.94;
    s.x = kit.clamp(s.x + s.vx, -HALF, HALF);
    s.z = kit.clamp(s.z + s.vz, -HALF, HALF);
    // The ball turns as far as it has rolled.
    s.spinX += s.vz * 2;
    s.spinZ -= s.vx * 2;
    for (var i = s.gems.length - 1; i >= 0; i--) {
      if (kit.dist(s.x, s.z, s.gems[i].x, s.gems[i].z) < 0.8) {
        s.gems.splice(i, 1);
        s.score += 10;
        kit.sfx(s, "coin");
      }
    }
    if (!s.gems.length) {
      // A cleared slab wins a little more time, less each round, so every game ends.
      scatter(s, rand);
      s.round++;
      s.left += Math.max(0, 5 - s.round) * 60;
      kit.sfx(s, "power");
    }
    s.left--;
    if (s.left <= 0) {
      s.over = true;
      kit.sfx(s, "win");
    }
    s.status = "Time " + Math.ceil(s.left / 60);
    return s;
  }

  function draw(s) {
    var meshes = [T.mesh(SLAB, M.slab, { y: -0.5 }), T.mesh(SLAB, M.edge, { y: -1.3, scale: [0.9, 0.6, 0.9] })];
    for (var p = 0; p < POSTS.length; p++) meshes.push(T.mesh(POST, M.post, { x: POSTS[p][0], y: 0.8, z: POSTS[p][1] }));
    for (var i = 0; i < s.gems.length; i++) {
      var g = s.gems[i];
      meshes.push(T.mesh(GEM, M.gem, { x: g.x, y: 0.75 + Math.sin(s.t * 0.06 + i) * 0.12, z: g.z, yaw: s.t * 0.04 + i }));
    }
    meshes.push(T.mesh(BALL, M.ball, { x: s.x, y: 0.5, z: s.z, pitch: s.spinX, roll: s.spinZ }));
    var view = T.view(0, 0, W, H, eye(s), meshes, {
      sky: [C.high, C.low],
      fog: C.low,
      fogStart: 16,
      fogEnd: 34,
      ambient: dark ? ["#4a4f86", "#241a3a"] : ["#8f9fbe", "#7a6c5c"],
      sun: { from: [-0.5, 0.85, -0.35], colour: dark ? "#ffe2b8" : "#fff4dc", power: dark ? 0.75 : 0.5, shadow: { x: 0, y: 0, z: 0, size: 8 } },
      lamps: [T.lamp(s.x, 1.4, s.z, C.ball, 4, 0.6)],
    });
    return [view, ["text", 8, 14, "Gems " + s.score / 10, C.ink, 11, "left"], ["text", W - 8, 14, String(Math.ceil(s.left / 60)), C.ink, 11, "right"]];
  }

  // The game's own player, for "Watch a demo": it heads for the nearest gem.
  function bot(s) {
    var best = null;
    for (var i = 0; i < s.gems.length; i++) {
      if (!best || kit.dist(s.x, s.z, s.gems[i].x, s.gems[i].z) < kit.dist(s.x, s.z, best.x, best.z)) best = s.gems[i];
    }
    if (!best) return {};
    return { left: best.x < s.x - 0.2, right: best.x > s.x + 0.2, up: best.z > s.z + 0.2, down: best.z < s.z - 0.2 };
  }

  return { width: W, height: H, controls: ["left", "right", "up", "down"], pointer: true, help: "Roll with the arrows, or tap where to go. Pick up the gems before the clock runs out.", start: start, step: step, draw: draw, bot: bot };
}
