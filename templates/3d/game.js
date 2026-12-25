// A 3D starter: dodge the blocks rolling down three lanes. draw(state) builds a scene with ctx.kit.d3 (boxes, a
// camera, a sky, light, fog, shadows, a glow and a label) and kit.d3.render turns it into the shapes the runtime paints. Change
// anything.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var C = dark
    ? { sky: "#0b1024", fog: "#34406e", ground: "#141a2e", floor: "#2b3556", lane: "#33406a", player: "#5fd4ff", block: "#ff8a5c", gem: "#ffd84a" }
    : { sky: "#8fc4f8", fog: "#e6f0ff", ground: "#c4d4ee", floor: "#b8c8e8", lane: "#a8badf", player: "#1478c8", block: "#e0552a", gem: "#e8a400" };
  var LANES = [-2, 0, 2];

  function start(rand) {
    return { score: 0, lives: 3, lane: 1, x: 0, things: [], gap: 30, run: 0, hurt: 0, over: false };
  }

  function step(s, input, rand) {
    if (s.over) return s;
    if (input.hit.left) s.lane = Math.max(0, s.lane - 1);
    if (input.hit.right) s.lane = Math.min(2, s.lane + 1);
    s.x = kit.lerp(s.x, LANES[s.lane], 0.25);
    s.run++;
    var speed = 0.25 + s.run / 6000;
    if (s.hurt > 0) s.hurt--;
    s.gap -= speed;
    if (s.gap <= 0) {
      s.things.push({ gem: rand() < 0.3, lane: kit.int(rand, 0, 2), z: 60 });
      s.gap = kit.lerp(6, 10, rand());
    }
    var keep = [];
    for (var i = 0; i < s.things.length; i++) {
      var t = s.things[i];
      var was = t.z;
      t.z -= speed;
      if (was > 0 && t.z <= 0 && Math.abs(LANES[t.lane] - s.x) < 0.9) {
        if (t.gem) {
          s.score += 5;
          continue;
        }
        if (s.hurt === 0) {
          s.lives--;
          s.hurt = 60;
          if (s.lives <= 0) s.over = true;
        }
      }
      if (t.z > -5) keep.push(t);
    }
    s.things = keep;
    if (s.run % 60 === 0) s.score++;
    return s;
  }

  function draw(s) {
    var cam = d3.camera({ x: 0, y: 3, z: -6, pitch: -0.3, fov: 65, far: 60, width: W, height: H });
    // The floor is on a layer below 0, so it is painted before everything that stands on it. Its rows fade into the fog.
    var scene = [d3.plane(0, 0, 25, 7, 70, C.floor, { layer: -2, rows: 14 })];
    for (var l = 0; l < 2; l++) scene.push(d3.plane(LANES[l] + 1, 0.01, 25, 0.08, 70, C.lane, { layer: -1, rows: 14 }));
    var lamps = [];
    // A thing that stands on the floor, with its shadow under it.
    function stand(m) {
      scene.push(d3.shadow(m), m);
    }
    for (var i = 0; i < s.things.length; i++) {
      var t = s.things[i];
      if (t.gem) {
        // The gem shines: it is painted at full brightness, and its lamp lights what is near it.
        stand(d3.sphere(LANES[t.lane], 0.6, t.z, 0.4, C.gem, { detail: 1, emissive: true }));
        lamps.push(d3.lamp(LANES[t.lane], 0.8, t.z, C.gem, 5));
        // A sprite always faces the camera: a glow is a soft light, a text is a label.
        scene.push(d3.sprite(LANES[t.lane], 0.6, t.z + 0.5, { glow: 1.4, colour: C.gem, strength: 0.7 }));
        scene.push(d3.sprite(LANES[t.lane], 1.7, t.z, { text: "+5", size: 0.7, colour: C.gem }));
      } else stand(d3.box(LANES[t.lane], 0.5, t.z, 1.2, 1, 1, C.block, { yaw: t.z * 0.05 }));
    }
    if (s.hurt % 10 < 6) stand(d3.box(s.x, 0.4, 0, 0.9, 0.8, 0.9, C.player));
    // The sky meets the ground in the colour of the fog, so the floor's far end melts into it.
    var list = d3.sky(cam, { sky: C.sky, horizon: C.fog, ground: C.ground });
    var faces = d3.render(cam, scene, { fog: C.fog, fogStart: 20, fogEnd: 58, lamps: lamps });
    for (i = 0; i < faces.length; i++) list.push(faces[i]);
    return list;
  }

  return { width: W, height: H, controls: ["left", "right"], help: "Left and right change lanes. Dodge the blocks, grab the gold.", start: start, step: step, draw: draw };
}
