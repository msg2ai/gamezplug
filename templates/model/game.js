// A starter with models from data.txt: fly a ship through the rings and past the rocks, over land that is text too
// (kit.d3.terrain). Put your own model in with npm run model -- <file> --game <id> --name ship. Change anything.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var C = dark
    ? { sky: "#0a0e24", fog: "#3a3466", ground: "#1c1a38", land: ["#2c2a54", "#353464", "#3f4176", "#4d5288", "#6470a4", "#8090c4"], ring: "#ffd84a", flame: "#7df0ff" }
    : { sky: "#86bff5", fog: "#f3e8dc", ground: "#d8c4a4", land: ["#d8bc8c", "#cfae78", "#bfa06a", "#a8905e", "#94805a", "#e8e4dc"], ring: "#d88a00", flame: "#0a84c8" };
  var WIDE = 3.2;
  var LOW = 0.7;
  var TOP = 4.6;
  var FAR = 60;

  // A game must start without its data too, so every model names a shape to use instead ("or"). Built once, here.
  var SHIP = d3.model(kit.part(ctx.data, "ship"), { or: d3.pyramid(0, 0, 0, 1.6, 2, 0.5, "#dfe6f5", { pitch: Math.PI / 2 }) });
  var ROCK = d3.model(kit.part(ctx.data, "rock"), { or: d3.sphere(0, 0, 0, 0.9, "#8a90a8", { detail: 1 }) });
  var RING = d3.ring(0, 0, 0, 1.1, 0.16, C.ring, { sides: 12, emissive: true });
  // The land: a digit is a height. Its first and last rows are the same, so one piece follows on another.
  var MAP = [
    "553210001235",
    "542100012345",
    "431100001344",
    "532110001235",
    "654210012346",
    "543100011235",
    "432100001124",
    "553210001235",
  ];
  var DEEP = (MAP.length - 1) * 3;
  var LAND = d3.terrain(MAP, { size: 3, high: 0.8, colours: C.land, layer: -1 });

  function start(rand) {
    return { score: 0, lives: 3, x: 0, y: 2.4, vx: 0, vy: 0, run: 0, gap: 24, things: [], hurt: 0, streak: 0, over: false };
  }

  function step(s, input, rand) {
    if (s.over) return s;
    var speed = 0.28 + Math.min(0.3, s.run / 9000);
    s.vx = kit.lerp(s.vx, (input.right - input.left) * 0.09, 0.15);
    s.vy = kit.lerp(s.vy, (input.up - input.down) * 0.075, 0.15);
    s.x = kit.clamp(s.x + s.vx, -WIDE, WIDE);
    s.y = kit.clamp(s.y + s.vy, LOW, TOP);
    s.run += speed;
    if (s.hurt) s.hurt--;
    s.gap -= speed;
    if (s.gap <= 0) {
      // Rings and rocks by turns; more rocks the further it goes.
      var rock = rand() < 0.45 + Math.min(0.25, s.run / 4000);
      s.things.push({ rock: rock, x: kit.lerp(-WIDE, WIDE, rand()), y: kit.lerp(LOW + 0.4, TOP - 0.4, rand()), z: FAR, turn: rand() * 6, size: rock ? kit.lerp(0.8, 1.3, rand()) : 1 });
      s.gap = kit.lerp(7, 12, rand());
    }
    s.things = s.things.filter(function (t) {
      var was = t.z;
      t.z -= speed;
      if (was > 0 && t.z <= 0) {
        var off = kit.dist(t.x, t.y, s.x, s.y);
        if (t.rock) {
          if (off < 0.8 * t.size + 0.35 && !s.hurt) {
            s.lives--;
            s.hurt = 70;
            s.streak = 0;
            kit.sfx(s, "boom");
            if (s.lives <= 0) s.over = true;
          }
        } else if (off < 1) {
          // Ring after ring is worth more and more.
          s.streak = Math.min(5, s.streak + 1);
          s.score += 5 * s.streak;
          kit.sfx(s, "coin");
        } else s.streak = 0;
      }
      return t.z > -4;
    });
    if (s.over) kit.sfx(s, "lose");
    return s;
  }

  function draw(s) {
    var cam = d3.camera({ x: s.x * 0.6, y: s.y * 0.6 + 1.9, z: -4.6, pitch: -0.1, fov: 65, far: 75, width: W, height: H });
    var scene = [];
    for (var z = -(s.run % DEEP); z < FAR + DEEP; z += DEEP) scene.push(d3.group(LAND, { y: -1.6, z: z }));
    s.things.forEach(function (t) {
      if (t.rock) scene.push(d3.group(ROCK, { x: t.x, y: t.y, z: t.z, yaw: t.turn + s.run * 0.05, pitch: t.turn + s.run * 0.03, scale: t.size }));
      else scene.push(d3.group(RING, { x: t.x, y: t.y, z: t.z }));
    });
    if (s.hurt % 10 < 6) {
      // One group: the model, and the flame behind it.
      var burn = 0.3 + 0.08 * Math.sin(s.run * 3);
      scene.push(d3.group([SHIP, d3.sprite(0, 0.05, -1, { glow: burn * 1.3, colour: C.flame, strength: 0.7 }), d3.sprite(0, 0.05, -0.95, { circle: burn * 0.3, colour: "#ffffff" })], { x: s.x, y: s.y, roll: -s.vx * 7, pitch: s.vy * 4, yaw: s.vx * 2 }));
    }
    var list = d3.sky(cam, { sky: C.sky, horizon: C.fog, ground: C.ground });
    d3.render(cam, scene, { fog: C.fog, fogStart: 22, fogEnd: 62 }).forEach(function (shape) { list.push(shape); });
    return list;
  }

  // The game's own player, for "Watch a demo": it lines up with the next ring, and gets out of the way of a rock.
  function bot(s) {
    var next = null;
    s.things.forEach(function (t) { if (t.z > 0 && t.z < 26 && (!next || t.z < next.z)) next = t; });
    if (!next) return {};
    var x = next.x, y = next.y;
    if (next.rock) {
      if (kit.dist(x, y, s.x, s.y) > 2.2) return {};
      x += x > 0 ? -2.4 : 2.4;
      y = s.y;
    }
    return { left: x < s.x - 0.15, right: x > s.x + 0.15, up: y > s.y + 0.15, down: y < s.y - 0.15 };
  }

  return { width: W, height: H, controls: ["left", "up", "down", "right"], help: "Fly with the arrows. Go through the rings and keep clear of the rocks.", start: start, step: step, draw: draw, bot: bot };
}
