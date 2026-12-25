// Canyon Glide | GamezPlug
function game(ctx) {
  const { sin, cos, abs, floor, min, max, hypot, PI } = Math;
  const clamp = (x, a, b) => min(b, max(a, x));
  const d3 = ctx.kit.d3;
  const mix = d3.mix;
  const names = ["Amber Bend", "Violet Narrows", "Starfall Pass"];
  const spacing = 24,
    count = 45,
    goal = 30;
  // Each gate is reachable from the previous one. Forks offer a smaller bonus gate.
  function start(rand) {
    const gates = [];
    let x = 0,
      y = 3;
    for (let i = 0; i < count; i++) {
      let stage = floor(i / 15),
        fork = i % 5 === 4;
      if (i) {
        x = clamp(
          x + (rand() < 0.5 ? -1 : 1) * (1.7 + rand() * (1.3 + stage * 0.6)),
          -4.2,
          4.2,
        );
        if (abs(x - gates[i - 1].x) < 1.2) x -= Math.sign(x) * 3;
        y = clamp(y + (rand() - 0.5) * (4 + stage), 1.6, 5);
      }
      let side = x > 0 ? -1 : 1;
      if (fork) x = -side * 2.6;
      // Keep the next gold gate within reach of both exits.
      if (i % 5 === 0 && i) x = clamp(x, -1.5, 1.5);
      let rocks = [];
      if (fork) rocks.push([0, 7, 0.83]);
      else if (i >= 2) {
        rocks.push([x + side * (3.3 + rand()), i % 3 === 0 ? 2.8 : 7.6, 1.12]);
        if (stage && abs(x) < 3.2)
          rocks.push([x - side * 3.5, stage === 1 ? 3 : 6.8, 1]);
      }
      gates.push({ x, y, rocks, bonus: fork ? side * 2.6 : null });
    }
    return {
      gates,
      score: 0,
      lives: 3,
      level: 1,
      status: "Catch 30 rings • Hold Focus to slow time",
      px: 0,
      py: 3,
      vx: 0,
      vy: 0,
      roll: 0,
      run: 0,
      d: 0,
      z: 20,
      index: 0,
      combo: 0,
      hits: 0,
      perfect: 0,
      hurt: 0,
      flash: 0,
      focus: 100,
      slow: false,
      over: false,
      won: false,
      trail: [],
      progress: 0,
    };
  }
  function step(s, input) {
    if (s.over) return s;
    s.run++;
    s.hurt = max(0, s.hurt - 1);
    s.flash = max(0, s.flash - 1);
    s.slow = !!input.a && s.focus > 0;
    if (s.slow) s.focus = max(0, s.focus - 0.6);
    s.vx += ((+!!input.right - !!input.left) * 0.139 - s.vx) * 0.24;
    s.vy += ((+!!input.up - !!input.down) * 0.106 - s.vy) * 0.26;
    s.roll += (s.vx * 4 - s.roll) * 0.18;
    s.trail.unshift([s.px, s.py, s.roll, s.d]);
    if (s.trail.length > 16) s.trail.pop();
    s.px = clamp(s.px + s.vx, -5.25, 5.25);
    s.py = clamp(s.py + s.vy, 1, 5.6);
    let speed = (0.255 + s.index * 0.0039) * (s.slow ? 0.46 : 1);
    s.d += speed;
    s.z -= speed;
    s.progress = min(1, s.d / (20 + spacing * (count - 1)));
    if (s.z <= 0) {
      const g = s.gates[s.index];
      const gold = hypot(s.px - g.x, s.py - g.y);
      const blue =
        g.bonus !== null && hypot(s.px - g.bonus, s.py - (6.4 - g.y)) < 1.12;
      let crash = g.rocks.some(
        (r) => abs(s.px - r[0]) < r[2] + 0.45 && s.py < r[1] + 0.12,
      );
      s.flash = 43;
      if (crash && !s.hurt) {
        s.lives--;
        s.combo = 0;
        s.hurt = 54;
        s.note = "Hull hit";
        s.tint = "#ff9684";
      } else if (gold < 1.55 || blue) {
        let precise = blue
          ? hypot(s.px - g.bonus, s.py - (6.4 - g.y)) < 0.52
          : gold < 0.68;
        s.hits++;
        s.combo = min(5, s.combo + 1);
        if (precise) s.perfect++;
        let points = (blue ? 300 : 100) * s.combo + (precise ? 75 : 0);
        s.score += points;
        s.focus = min(100, s.focus + (precise ? 24 : 10));
        s.note =
          (blue ? "Split" : precise ? "Perfect" : "Ring") + "  +" + points;
        s.tint = blue ? "#71fff7" : "#ffdf72";
      } else {
        s.combo = 0;
        s.note = "Miss";
        s.tint = "#f5d6de";
      }
      s.index++;
      s.z += spacing;
      s.level = min(3, 1 + floor(s.index / 15));
      s.status = s.note + " • " + s.hits + " of " + goal + " rings";
      if (!s.lives || s.index === count) {
        s.over = true;
        s.won = s.lives > 0 && s.hits >= goal;
        if (s.won) s.score += 500 * s.lives;
        s.status =
          (s.won ? "Finish!" : s.lives ? "Need 30 rings" : "Glider down") +
          " • " +
          s.hits +
          " rings • " +
          s.perfect +
          " perfect";
      }
    }
    return s;
  }
  // A camera 8 behind the glider tracks it. Its scale is 248 / depth, with the horizon 150 down the board.
  const FOV = (2 * Math.atan(220 / 248) * 180) / PI;
  // What the scene is painted in, from first to last, whatever the distances are.
  const GROUND = -6,
    GATES = 1,
    TRAIL = 2,
    GLIDER = 3,
    AIM = 4;
  function draw(s) {
    let a = [];
    function poly(c, ...p) {
      a.push(["poly", c, ...p.flat()]);
    }
    function rect(x, y, w, h, c, r = 0) {
      a.push(["rect", x, y, w, h, c, r]);
    }
    function dot(x, y, r, c) {
      a.push(["circle", x, y, r, c]);
    }
    function line(x, y, u, v, c, w) {
      a.push(["line", x, y, u, v, c, w]);
    }
    function label(x, y, t, c, n) {
      a.push(["text", x, y, t, c, n]);
    }
    let cx = 0.62 * s.px,
      cy = s.py + 4.65,
      horizon = 150;
    const cam = d3.camera({
      x: cx,
      y: cy,
      z: -8,
      fov: FOV,
      near: 1,
      far: 120,
      width: 400,
      height: 440,
      horizon,
    });
    function P(x, y, z) {
      return d3.project(cam, x, y, z);
    }
    const scene = [];
    // A flat piece of the world: its points in order, seen from both sides.
    function face(c, layer, ...points) {
      scene.push(
        d3.mesh(points, [points.map((_, i) => i)], c, { twoSided: true, layer }),
      );
    }
    function thread(p, q, c, w, layer) {
      scene.push(d3.line(...p, ...q, c, w, { px: true, layer }));
    }
    const noise = (i) => {
      let f = sin(i * 127.1 + 33) * 43758.545;
      return f - floor(f);
    };
    const dusk = clamp((s.d - 290) / 110, 0, 1),
      night = clamp((s.d - 650) / 110, 0, 1);
    const tone = (b, c, d) => mix(mix(b, c, dusk), d, night);
    let sky = tone("#262558", "#241747", "#061233"),
      fog = tone("#ffac68", "#ff7391", "#6299ce"),
      mid = tone("#e96072", "#934a9d", "#253775");
    for (let i = 0; i < 80; i++)
      rect(
        0,
        i * 2,
        400,
        3.1,
        i < 45 ? mix(sky, mid, i / 45) : mix(mid, fog, (i - 45) / 35),
      );
    for (let i = 0; i < 65; i++)
      dot(
        noise(i) * 400,
        noise(i + 200) * 110,
        0.4 + noise(i + 99) * 0.68,
        "#fffcdfaa",
      );
    let sun = 258 - cx * 4,
      sy = 103 + dusk * 18 - night * 49;
    for (let i = 7; i > 0; i--) dot(sun, sy, 31 + i * 8, "#ffce8c13");
    dot(sun, sy, 32, mix("#fff7bb", "#e2ffff", night));
    for (let i = 0; i < 5; i++)
      rect(
        sun - 34,
        sy + 5 + i * 5,
        68,
        1 + i * 0.35,
        mix("#ff997a", "#4863a5", night),
      );
    for (let i = 0; i < 13; i++) {
      let x = noise(i + 30) * 450 - 40 - cx * 3,
        y = 53 + noise(i + 77) * 70;
      poly(
        "#ffdec94d",
        [x - 31, y],
        [x + 12, y - 3],
        [x + 51, y],
        [x + 6, y + 1],
      );
    }
    rect(0, 150, 400, 290, fog);
    for (let j = 0; j < 3; j++) {
      let c = mix(fog, sky, 0.21 + j * 0.18);
      for (let i = -2; i < 13; i++) {
        let x = i * 40 - cx * (j + 1) * 4,
          y = 106 + j * 18 - noise(i + 17 * j) * 36;
        poly(
          c,
          [x - 27, 165],
          [x + 2, y + 14],
          [x + 6, y],
          [x + 24, y - 2],
          [x + 28, y + 19],
          [x + 62, 165],
        );
      }
    }
    // Folded sandstone walls and a ribbon of reflected sky.
    let water = tone("#185278", "#493f7a", "#0a2857"),
      stone = tone("#702e48", "#512752", "#1a2048"),
      edge = tone("#ff9858", "#fb6b82", "#7d8ede");
    function bank(u) {
      return 1.5 * sin(u * 0.057) + 0.65 * sin(u * 0.121);
    }
    function wall(i, b) {
      let z = i * 6 - s.d,
        n = noise(i + 70 * b),
        x = b * (7.2 + n * 2),
        y = 7 + noise(i + 19 * b) * 7;
      return [
        [x, 0, z],
        [x + b * 0.5, y * 0.27, z],
        [x + b * 0.4, y * 0.34, z],
        [x + b * 1.2, y * 0.86, z],
        [x + b * 1.7, y, z],
      ];
    }
    for (let i = floor(s.d / 6) + 15; i >= floor(s.d / 6) - 1; i--) {
      let u = i * 6,
        z = u - s.d,
        v = z + 6;
      function strip(l, r, c, over) {
        face(
          c,
          GROUND + over,
          [bank(u) + l, 0, z],
          [bank(u) + r, 0, z],
          [bank(u + 6) + r, 0, v],
          [bank(u + 6) + l, 0, v],
        );
      }
      strip(-20, 20, mix(stone, edge, 0.26 + noise(i) * 0.17), 0);
      strip(-2.45, 2.45, edge, 1);
      strip(-2.23, 2.23, water, 2);
      strip(-1.9, -1.74, "#70c9ce", 3);
      strip(0.97, 1.05, "#8798cd", 3);
      for (let j = 0; j < 4; j++) {
        let q = u + j * 1.5,
          x = bank(q) + noise(i * 4 + j) * 3 - 1.6;
        thread(
          [x, 0.02, q - s.d],
          [x + 0.53, 0.02, q - s.d],
          j % 2 ? "#ffce9666" : "#96ffff77",
          1.1,
          GROUND + 4,
        );
      }
      for (let b of [-1, 1]) {
        let l = wall(i, b),
          r = wall(i + 1, b),
          k = noise(i + b * 80) * 0.33;
        for (let j = 0; j < 4; j++) {
          let t = [0.05, 0.45, 0.13, 0.74][j] + k;
          face(mix(stone, edge, t), 0, l[j], r[j + 1], l[j + 1]);
          face(mix(stone, edge, t * 0.54), 0, l[j], r[j], r[j + 1]);
        }
      }
    }
    // The colours are painted as they are (no light); only the land fades into the fog.
    a = a.concat(
      d3.render(cam, scene, { ambient: 1, fog, fogStart: 11, fogEnd: 105 }),
    );
    scene.length = 0;
    function pillar(x, height, w, z) {
      let p = (dx, y) => [x + w * dx, y, z];
      let slab = (c, ...points) => face(c, GATES, ...points);
      let c = mix(stone, "#161330", 0.6);
      slab(
        c,
        p(-1.18, 0),
        p(-1, height - 0.36),
        p(-0.7, height),
        p(0.8, height),
        p(1, height - 0.3),
        p(1.2, 0),
      );
      slab(
        mix(stone, edge, 0.37),
        p(-1.18, 0),
        p(-1, height - 0.36),
        p(-0.7, height),
        p(-0.26, height - 0.4),
        p(-0.58, 0),
      );
      slab(
        edge,
        p(-1, height - 0.36),
        p(-0.7, height),
        p(0.8, height),
        p(1, height - 0.3),
        p(-0.24, height - 0.4),
      );
      for (let y of [0.59, 0.73])
        slab(
          "#ff534c",
          p(-1, height - y),
          p(0, height - y - 0.25),
          p(1, height - y),
          p(1, height - y - 0.08),
          p(0, height - y - 0.34),
          p(-1, height - y - 0.08),
        );
    }
    function ring(x, y, z, blue) {
      let size = blue ? 1.12 : 1.55,
        r = (248 * size) / (8 + z);
      let c = blue ? "#43fff5" : "#ffcf35";
      function point(i, k) {
        return [
          x + cos((i * PI) / 16) * size * k,
          y - sin((i * PI) / 16) * size * k,
          z,
        ];
      }
      for (let j = 0; j < 32; j++) {
        thread(point(j, 1.08), point(j + 1, 1.08), c + "45", r * 0.42, GATES);
        face(
          j % 8 === 0 ? "#fffef2" : j % 8 === 1 ? "#603a50" : c,
          GATES,
          point(j, 1),
          point(j, 1.17),
          point(j + 1, 1.17),
          point(j + 1, 1),
        );
        thread(
          point(j, 1),
          point(j + 1, 1),
          "#fffbd7",
          max(0.65, r * 0.045),
          GATES,
        );
      }
      for (let j = 0; j < 32; j += 8)
        face(
          "#ffffff",
          GATES,
          point(j - 0.65, 1.32),
          point(j, 0.99),
          point(j + 0.65, 1.32),
        );
    }
    for (let j = min(count - 1, s.index + 2); j >= s.index; j--) {
      let g = s.gates[j],
        z = s.z + spacing * (j - s.index);
      for (let r of g.rocks) pillar(...r, z);
      ring(g.x, g.y, z, false);
      if (g.bonus !== null) ring(g.bonus, 6.4 - g.y, z, true);
    }
    // Wingtip vapour follows the actual path through the turn.
    // The glider is 8 from the camera, where one unit of the world is 31 on the board.
    let [X, Y] = P(s.px, s.py, 0);
    function wing(x, y) {
      return [
        s.px + (x * cos(s.roll) - y * sin(s.roll)) / 31,
        s.py - (y * cos(s.roll) + x * sin(s.roll)) / 31,
        0,
      ];
    }
    let part = (c, ...points) => face(c, GLIDER, ...points);
    for (let b of [-1, 1]) {
      let prev = wing(b * 46, 11);
      for (let t of s.trail) {
        let q = [
          t[0] + b * 1.48 * cos(t[2]),
          t[1] - 0.35 - b * 1.48 * sin(t[2]),
          t[3] - s.d,
        ];
        thread(prev, q, s.slow ? "#66ffffcc" : "#ffffff65", 2.4, TRAIL);
        prev = q;
      }
    }
    let shadow = (x, y) => [s.px + x / 31, -y / 31, 0];
    part(
      "#1b143968",
      shadow(0, -9),
      shadow(-45, 7),
      shadow(0, 3),
      shadow(45, 7),
    );
    let nose = wing(0, -32 - s.vy * 69);
    for (let b of [-1, 1]) {
      let w = (x, y) => wing(x * b, y);
      part("#142242", nose, w(49, 11), w(47, 16), w(9, 10), w(0, 19));
      part(b === 1 ? "#c0dbf3" : "#fffaf0", nose, w(48, 11), w(8, 6), w(0, 15));
      part("#459bc9", nose, w(8, 6), w(0, 15));
      part("#ff5132", w(27, -7), w(35, 0), w(24, 8), w(16, 7));
      part("#fc702d", w(41, 10), w(52, -1), w(48, 14));
      part("#273757", w(0, -17), w(6, -3), w(4, 7), w(0, 9));
      part("#65eafa", w(0, -15), w(4, -5), w(0, -2));
    }
    function light(at, r, c, layer) {
      scene.push(
        d3.sprite(...at, { circle: r, colour: c }, { px: true, layer }),
      );
    }
    light(wing(0, 14), 7, "#37eaff55", GLIDER);
    light(wing(0, 14), 3.7, "#aaffff", GLIDER);
    if (!s.over) {
      light([s.px, s.py, s.z], 4.5, "#121935", AIM);
      light([s.px, s.py, s.z], 2.8, "#ffffff", AIM);
    }
    a = a.concat(d3.render(cam, scene, { ambient: 1 }));
    if (s.hurt > 39) rect(0, 0, 400, 440, "#ff452d39");
    if (s.flash) {
      rect(136, 67, 128, 25, "#10162ad9", 12);
      label(200, 80, s.note, s.tint, 13);
      if (s.note.includes("+"))
        for (let i = 0; i < 22; i++) {
          let k = (44 - s.flash) * 3;
          dot(
            X + cos(i * 3) * k,
            Y + sin(i * 3) * k,
            (2 * s.flash) / 43,
            s.tint,
          );
        }
    }
    rect(12, 12, 376, 40, "#0e112be6", 11);
    label(90, 30, "0" + s.level + "   " + names[s.level - 1], "#ffffff", 14);
    label(
      223,
      30,
      s.hits + (s.hits >= 30 ? " rings ✓" : " / 30 rings"),
      "#ffda63",
      14,
    );
    label(309, 30, "×" + max(1, s.combo), "#8effff", 17);
    for (let i = 0; i < 3; i++) {
      let x = 337 + i * 15;
      poly(
        i < s.lives ? "#ff8069" : "#514961",
        [x, 23],
        [x + 5, 30],
        [x, 37],
        [x - 5, 30],
      );
      rect(23 + i * 119, 45, 115, 2, "#5b5073");
      rect(
        23 + i * 119,
        45,
        115 * clamp(s.progress * 3 - i, 0, 1),
        2,
        "#ffcf58",
      );
    }
    rect(117, 396, 166, 31, "#10152bd9", 15);
    label(153, 412, s.slow ? "SLOW" : "FOCUS", "#aeffff", 11);
    rect(183, 408, 86, 7, "#455273", 3);
    rect(183, 408, s.focus * 0.86, 7, "#55f6ff", 3);
    return a;
  }
  // The demo pilot: it flies for the middle of each ring (the cyan one at a fork), lets go of the stick in time to
  // glide onto it, and slows time only when a ring is too far to reach at full speed.
  function bot(s) {
    const g = s.gates[s.index];
    if (!g) return {};
    const blue = g.bonus !== null,
      tx = blue ? g.bonus : g.x,
      ty = blue ? 6.4 - g.y : g.y;
    const ex = tx - s.px - s.vx * 3.17,
      ey = ty - s.py - s.vy * 2.85;
    const left = s.z / (0.255 + s.index * 0.0039),
      need = max(abs(tx - s.px) / 0.139, abs(ty - s.py) / 0.106) + 8;
    return {
      left: ex < -0.08,
      right: ex > 0.08,
      up: ey > 0.08,
      down: ey < -0.08,
      a: need > left,
    };
  }
  return {
    width: 400,
    height: 440,
    controls: ["left", "up", "down", "right", "a"],
    action: "Focus",
    help: "Steer with arrows or WASD. Aim the white dot through 30 of 45 rings. Hold Space or Focus to slow time. Cyan rings pay triple.",
    start,
    step,
    draw,
    bot,
  };
}
