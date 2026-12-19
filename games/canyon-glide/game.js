// Canyon Glide | GamezPlug
function game(ctx) {
  const kit = ctx.kit,
    T = kit.three;
  const { sin, cos, abs, floor, min, max, hypot, PI } = Math;
  const clamp = (x, a, b) => min(b, max(a, x));
  const mix = kit.d3.mix;
  const W = 400,
    H = 440;
  const light = ctx.mode === "light";
  const names = ["Amber Bend", "Violet Narrows", "Starfall Pass"];
  const spacing = 24,
    count = 45,
    goal = 30;
  // A finger steers like a stick that stands where it touched down: the glider turns by how far the finger has
  // slid from there, and only at the arrows' full rate once it has slid WHEEL across the board. A touch that begins
  // on the Focus bar also slows time for as long as it is held.
  const WHEEL = 64;
  const BAR = { x: 96, y: 384, w: 208, h: 56 };

  // The sky and its light in each sector: sunset, dusk, starlight. [high sky, low sky, haze, sunlight, light from
  // above, light from below, how strong the sun is, the light on the cliffs]
  const AIR = light
    ? [
        ["#5a7ad6", "#ffb49a", "#ffe2b4", "#ffd9a6", "#b9a9c9", "#8d6c72", 1.2, "#ffffff"],
        ["#6a5ec2", "#e68cc2", "#ffbcc4", "#ffb4bc", "#a995c9", "#77628c", 1.05, "#ffe0ff"],
        ["#2c4092", "#6e80d2", "#b4ccf4", "#cfe0ff", "#7c8ec6", "#4c5682", 0.85, "#c4dbff"],
      ]
    : [
        ["#262558", "#e96072", "#ffac68", "#ffb878", "#8a709e", "#6c4452", 1.15, "#ffc4d6"],
        ["#241747", "#934a9d", "#ff7391", "#ff8fa2", "#7a62a8", "#553a62", 0.95, "#db96e6"],
        ["#061233", "#253775", "#6299ce", "#9fc0ff", "#4a5c9c", "#2a3058", 0.7, "#7591e3"],
      ];
  const INK = light
    ? { card: "#fffaf2ee", fg: "#2a2140", gold: "#a35a00", cyan: "#087b8c", dim: "#d9cfe0", life: "#e8452f", lost: "#d6ccd8", track: "#cfd4e6" }
    : { card: "#0e112be6", fg: "#ffffff", gold: "#ffda63", cyan: "#8effff", dim: "#5b5073", life: "#ff8069", lost: "#514961", track: "#455273" };

  // A tune of its own for a flight into the sunset: a lead, a low voice and soft drums.
  const TUNE = [
    "A4:1.5 C5:0.5 E5:2 D5 C5 A4:2 F4:1.5 A4:0.5 C5:2 B4 A4 G4:2 E4:1.5 G4:0.5 C5:2 D5 E5 G5:2 D5:1.5 B4:0.5 G4:2 A4 B4 D5:2 E5:1.5 D5:0.5 C5:2 A4 C5 E5:2 F5:1.5 E5:0.5 C5:2 A4 G4 F4:2 G4:1.5 C5:0.5 E5:2 D5 C5 G4:2 B4:1.5 D5:0.5 G5:2 E5 D5 B4:2",
    "~sine A2:4 A2:2 E2:2 F2:4 F2:2 C3:2 C3:4 C3:2 G2:2 G2:4 G2:2 D3:2 A2:4 A2:2 E2:2 F2:4 F2:2 C3:2 C3:4 C3:2 G2:2 G2:4 G2:2 B2:2",
    "kick hat hat hat snare hat hat hat kick hat hat hat snare hat hat hat kick hat hat hat snare hat hat hat kick hat hat hat snare hat snare hat",
  ];

  const noise = (i) => {
    const f = sin(i * 127.1 + 33) * 43758.545;
    return f - floor(f);
  };

  // ---- The world, built once ----

  // The canyon is one skin: plateau, cliffs with a ledge, the floor and the river in it, row after row. Its shape
  // repeats every LAP rows, so draw only slides it towards the camera and starts again. It carries its shading in
  // its own colours (SUN is where the light comes from) and is painted unlit, tinted by the hour: that costs a
  // phone, or a computer with no graphics card, a fraction of what light worked out for every pixel does.
  const SUN = [0.18, 0.4, 0.9];
  const ROW = 4,
    LAP = 24,
    BACK = 12,
    ROWS = LAP + 31;
  function canyon() {
    const P = [],
      F = [],
      C = [];
    const sl = hypot(SUN[0], SUN[1], SUN[2]);
    const paint = ["#d48a5e", "#c97758", "#a9574f", "#dc9a6c", "#8c4550", "#b56a52", "#ecba82", "#2c84b0"];
    for (let r = 0; r <= ROWS; r++) {
      const k = r % LAP,
        u = (k / LAP) * PI * 2,
        c = 1.4 * sin(u) + 0.6 * sin(u * 2 + 1);
      for (const b of [-1, 1]) {
        const f = 8.7 + noise(k + 70 * b) * 1.5,
          h = 7.5 + noise(k + 19 * b) * 6.5;
        const half = [
          [c + b * 2.3, -0.16],
          [c + b * 2.75, 0],
          [b * f, 0],
          [b * (f + 0.55), h * 0.28],
          [b * (f + 1.3), h * 0.36],
          [b * (f + 2.1), h * 0.84],
          [b * (f + 3), h],
          [b * 34, h + 1 + noise(k + 5 * b) * 4],
        ];
        if (b < 0) half.reverse();
        for (const q of half) P.push([q[0], q[1], r * ROW]);
      }
    }
    // Every face looks up or into the canyon: the corners are put in the order that makes it so.
    const face = (a, b, c, tint) => {
      const p = P[a],
        q = P[b],
        v = P[c];
      const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        f = [v[0] - p[0], v[1] - p[1], v[2] - p[2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const up = n[1] > 0,
        l = hypot(n[0], n[1], n[2]) * (up ? 1 : -1) || 1;
      n = [n[0] / l, n[1] / l, n[2] / l];
      F.push(up ? [a, b, c] : [a, c, b]);
      // A face is as bright as the sky above it and the sun make it.
      const lit = (0.33 + 0.1 * (n[1] + 1) + 0.92 * max(0, (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / sl)) / 0.9;
      C.push(mix("#000000", tint, min(1, lit)));
    };
    for (let r = 0; r < ROWS; r++)
      for (let j = 0; j < 15; j++) {
        const a = r * 16 + j,
          band = j <= 7 ? j : 14 - j,
          n = noise((r % LAP) * 16 + j),
          tint = mix(paint[band], band === 7 ? "#5fb4d0" : "#ffe0b0", n * 0.22);
        face(a, a + 1, a + 17, tint);
        face(a, a + 17, a + 16, mix(tint, "#3a1a34", 0.1));
      }
    return T.geometry(P, F, { colours: C });
  }
  // A spire of rock, one unit wide and one tall (a mesh stretches it): a broad foot, a red band that warns, a cap.
  function spire() {
    const P = [],
      F = [],
      C = [];
    [
      [0, 1.3],
      [0.22, 1.03],
      [0.8, 0.95],
      [0.87, 1.08],
      [0.95, 0.98],
    ].forEach((q, i) => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2,
          r = q[1] * (0.92 + 0.16 * noise(i * 6 + k));
        P.push([cos(a) * r, q[0], sin(a) * r]);
      }
    });
    P.push([0.1, 1, -0.1]);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 6; k++) {
        const a = i * 6 + k,
          b = i * 6 + ((k + 1) % 6);
        F.push([a, b, b + 6, a + 6]);
        C.push(i === 2 ? "#ff4a3c" : i === 3 ? "#f0a070" : k % 2 ? "#74394e" : "#874456");
      }
    for (let k = 0; k < 6; k++) {
      F.push([24 + k, 24 + ((k + 1) % 6), 30]);
      C.push("#ffb480");
    }
    return T.geometry(P, F, { convex: true, colours: C });
  }
  // The glider is modelled in Blender (artwork/canyon-glide) and packed into data.txt. Without it, a paper dart.
  function dart() {
    return T.geometry(
      [
        [0, 0, 1.05],
        [-1.15, 0.06, -0.72],
        [1.15, 0.06, -0.72],
        [0, 0.03, -0.5],
        [0, 0.24, -0.3],
        [0, -0.1, -0.1],
      ],
      [
        [0, 4, 1],
        [0, 2, 4],
        [4, 3, 1],
        [4, 2, 3],
        [0, 1, 5],
        [0, 5, 2],
        [5, 1, 3],
        [5, 3, 2],
      ],
      { convex: true, colours: ["#f6f1e6", "#dbe6f4", "#ff5a36", "#ff5a36", "#27324f", "#27324f", "#3a4868", "#3a4868"] },
    );
  }
  const G = {
    canyon: canyon(),
    spire: spire(),
    gold: [T.torus(1.7, 0.15, { around: 28, sides: 6 }), T.torus(1.7, 0.15, { around: 16, sides: 4 })],
    cyan: [T.torus(1.24, 0.12, { around: 24, sides: 6 }), T.torus(1.24, 0.12, { around: 14, sides: 4 })],
    glider: T.obj(kit.part(ctx.data, "glider"), { mtl: kit.part(ctx.data, "glider-mtl"), or: dart() }),
  };
  const M = {
    rock: T.material({ colour: "#ffffff" }),
    gold: T.material({ colour: "#ffcf35", glow: "#d99a1c", shine: 0.7 }),
    cyan: T.material({ colour: "#43fff5", glow: "#1fb9c4", shine: 0.7 }),
    glider: T.material({ colour: "#ffffff", shine: 0.5 }),
  };

  // Each gate is reachable from the previous one. Forks offer a smaller bonus gate.
  function start(rand) {
    const gates = [];
    let x = 0,
      y = 3;
    for (let i = 0; i < count; i++) {
      let stage = floor(i / 15),
        fork = i % 5 === 4;
      if (i) {
        x = clamp(x + (rand() < 0.5 ? -1 : 1) * (1.7 + rand() * (1.3 + stage * 0.6)), -4.2, 4.2);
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
        if (stage && abs(x) < 3.2) rocks.push([x - side * 3.5, stage === 1 ? 3 : 6.8, 1]);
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
      touch: 0,
      sx: 0,
      sy: 0,
      fx0: 0,
      fy0: 0,
    };
  }

  // The camera rides behind and above the glider and looks a little down the canyon.
  function eye(s) {
    const x = 0.62 * s.px,
      y = 4.3 + 0.8 * s.py;
    return T.camera({ x, y, z: -9, look: [x, y - 4, 12], fov: 62, near: 0.5, far: 112 });
  }

  function step(s, input) {
    if (s.over) return s;
    kit.fx.step(s);
    kit.music(s, TUNE, { tempo: 104, wave: "triangle", volume: 0.26 });
    s.run++;
    s.hurt = max(0, s.hurt - 1);
    s.flash = max(0, s.flash - 1);
    // A finger on the board: 1 steers, 2 (it came down on the Focus bar) steers and slows time.
    const pt = input.pointer;
    let tx = 0,
      ty = 0;
    if (pt && pt.down) {
      if (pt.hit || !s.touch) {
        s.touch = kit.pointer.inside({ x: pt.fromX, y: pt.fromY }, BAR) ? 2 : 1;
        s.fx0 = +pt.fromX || 0;
        s.fy0 = +pt.fromY || 0;
      }
      tx = clamp((pt.x - s.fx0) / WHEEL || 0, -1, 1);
      ty = clamp((s.fy0 - pt.y) / WHEEL || 0, -1, 1);
    } else s.touch = 0;
    s.sx = (s.sx || 0) + (tx - (s.sx || 0)) * 0.3;
    s.sy = (s.sy || 0) + (ty - (s.sy || 0)) * 0.3;
    if (!tx && abs(s.sx) < 0.002) s.sx = 0;
    if (!ty && abs(s.sy) < 0.002) s.sy = 0;
    const was = s.slow;
    s.slow = (!!input.a || s.touch === 2) && s.focus > 0;
    if (s.slow && !was) kit.sfx(s, "tick", { pitch: 0.7 });
    if (s.slow) s.focus = max(0, s.focus - 0.6);
    s.vx += (clamp(+!!input.right - !!input.left + s.sx, -1, 1) * 0.139 - s.vx) * 0.24;
    s.vy += (clamp(+!!input.up - !!input.down + s.sy, -1, 1) * 0.106 - s.vy) * 0.26;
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
      const blue = g.bonus !== null && hypot(s.px - g.bonus, s.py - (6.4 - g.y)) < 1.12;
      let crash = g.rocks.some((r) => abs(s.px - r[0]) < r[2] + 0.45 && s.py < r[1] + 0.12);
      // Where the glider is on the board, for the sparks.
      const at = T.project(T.view(0, 0, W, H, eye(s), []), s.px, s.py, 0) || [W / 2, 280];
      s.flash = 43;
      if (crash && !s.hurt) {
        s.lives--;
        s.combo = 0;
        s.hurt = 54;
        s.note = "Hull hit";
        s.tint = "#ff9684";
        kit.sfx(s, "hit");
        kit.fx.shake(s, 8, 0.35);
        kit.fx.flash(s, "#ff452d", 0.4);
        kit.fx.burst(s, at[0], at[1], { colours: ["#ff9684", "#ffd9a8", "#7a3c50"], count: 24, speed: 2.8, seconds: 0.6, gravity: 0.06 });
      } else if (gold < 1.55 || blue) {
        let precise = blue ? hypot(s.px - g.bonus, s.py - (6.4 - g.y)) < 0.52 : gold < 0.68;
        s.hits++;
        s.combo = min(5, s.combo + 1);
        if (precise) s.perfect++;
        let points = (blue ? 300 : 100) * s.combo + (precise ? 75 : 0);
        s.score += points;
        s.focus = min(100, s.focus + (precise ? 24 : 10));
        s.note = (blue ? "Split" : precise ? "Perfect" : "Ring") + "  +" + points;
        s.tint = blue ? "#71fff7" : "#ffdf72";
        kit.sfx(s, blue ? "power" : "coin", { pitch: 0.85 + s.combo * 0.08 + (precise ? 0.15 : 0) });
        kit.fx.burst(s, at[0], at[1], { colours: blue ? ["#71fff7", "#ffffff", "#1fb9c4"] : ["#ffdf72", "#ffffff", "#ff9a3c"], count: precise ? 30 : 18, speed: precise ? 3 : 2.3, seconds: 0.55 });
        kit.fx.pop(s, at[0], at[1] - 30, "+" + points, { colour: s.tint, size: precise ? 17 : 14 });
      } else {
        s.combo = 0;
        s.note = "Miss";
        s.tint = "#f5d6de";
        kit.sfx(s, "blip", { pitch: 0.6 });
      }
      s.index++;
      s.z += spacing;
      const level = min(3, 1 + floor(s.index / 15));
      if (level > s.level && s.lives && s.index < count) {
        kit.sfx(s, "jump", { pitch: 0.8 });
        kit.fx.pop(s, W / 2, 132, names[level - 1], { colour: "#ffffff", size: 19, seconds: 1.8, rise: 14 });
      }
      s.level = level;
      s.status = s.note + " • " + s.hits + " of " + goal + " rings";
      if (!s.lives || s.index === count) {
        s.over = true;
        s.won = s.lives > 0 && s.hits >= goal;
        if (s.won) s.score += 500 * s.lives;
        kit.sfx(s, s.won ? "win" : "lose");
        if (s.won) kit.fx.flash(s, "#ffdf72", 0.6);
        s.status = (s.won ? "Finish!" : s.lives ? "Need 30 rings" : "Glider down") + " • " + s.hits + " rings • " + s.perfect + " perfect";
      }
    }
    return s;
  }

  function draw(s) {
    const dusk = clamp((s.d - 290) / 110, 0, 1),
      night = clamp((s.d - 650) / 110, 0, 1);
    const tone = (k) => mix(mix(AIR[0][k], AIR[1][k], dusk), AIR[2][k], night);
    const sky = tone(0),
      low = tone(1),
      haze = tone(2);
    const power = AIR[0][6] + (AIR[1][6] - AIR[0][6]) * dusk + (AIR[2][6] - AIR[1][6]) * night;
    const cam = eye(s);
    const things = [],
      rings = [],
      shades = [];
    for (let j = s.index; j < min(count, s.index + 4); j++) {
      const g = s.gates[j],
        z = s.z + spacing * (j - s.index),
        far = j > s.index + 1 ? 1 : 0;
      for (const r of g.rocks) {
        things.push(T.mesh(G.spire, M.rock, { x: r[0], z, yaw: j * 1.7, scale: [r[2], r[1], r[2]] }));
        shades.push([
          [r[0] - r[2], 0, z],
          [r[0] + r[2], 0, z],
          [r[0] + r[2] * 0.9, r[1], z],
          [r[0] - r[2] * 0.9, r[1], z],
        ]);
      }
      const hoop = (x, y, big, colour) => {
        things.push(T.mesh(G[big ? "gold" : "cyan"][far], M[big ? "gold" : "cyan"], { x, y, z }));
        rings.push([x, y, z, big ? 1.7 : 1.24, colour]);
        const rim = [];
        for (let k = 0; k <= 32; k++) {
          const t = ((k < 17 ? k : 49 - k) / 16) * PI * 2,
            r = (big ? 1.7 : 1.24) + (k < 17 ? 0.17 : -0.17);
          rim.push([x + cos(t) * r, y + sin(t) * r, z]);
        }
        shades.push(rim);
      };
      hoop(g.x, g.y, true, "#ffcf35");
      if (g.bonus !== null) hoop(g.bonus, 6.4 - g.y, false, "#43fff5");
    }
    // The glider banks into a turn and lifts its nose in a climb. It blinks after a hit.
    if (s.hurt % 10 < 6) things.push(T.mesh(G.glider, M.glider, { x: s.px, y: s.py, z: 0, roll: -s.roll, pitch: -s.vy * 3.2, yaw: s.vx * 1.3, scale: 0.9 }));
    // Two views with one camera: the canyon, and over it the things in it. Nothing of the canyon ever stands in
    // front of a gate or the glider, so the shadows can be painted between the two.
    const mist = { fog: haze, fogStart: 30, fogEnd: 104 };
    const land = T.view(0, 0, W, H, cam, [T.mesh(G.canyon, T.material({ colour: tone(7), unlit: true }), { z: -BACK - (s.d % (LAP * ROW)) })], { ...mist, sun: false });
    const view = T.view(0, 0, W, H, cam, things, { ...mist, ambient: [tone(4), tone(5)], sun: { from: SUN, colour: tone(3), power } });
    const at = (x, y, z) => T.project(view, x, y, z);

    // Behind the canyon: the sky down to the haze, the stars that come out, far mesas, and the sun low ahead.
    const far = at(cam.x, cam.y, 9000),
      hy = far ? far[1] : 150;
    const a = [
      ["grad", 0, 0, W, hy * 0.62, sky, low],
      ["grad", 0, hy * 0.62 - 1, W, hy * 0.38 + 2, low, haze],
      ["rect", 0, hy, W, H - hy, haze],
    ];
    const shine = (light ? 0.05 : 0.3) + 0.7 * night;
    for (const star of kit.scene.stars(W, hy - 24, 60, s.run, mix(sky, "#fffbe0", shine), 7)) a.push(star);
    const sun = at(cam.x * 0.2 + 300, cam.y + 260 - dusk * 110 + night * 160, 2600) || [258, 100];
    a.push(["glow", sun[0], sun[1], 120, mix(tone(3), "#ffffff", 0.2), 0.55]);
    a.push(["glow", sun[0], sun[1], 46, "#ffffff", 0.8]);
    a.push(["circle", sun[0], sun[1], 21 - night * 6, mix("#fff7bb", "#e2ffff", night)]);
    a.push(kit.scene.ridge(W, hy - 30, hy + 2, mix(haze, low, 0.4), cam.x * 3 + 40, { height: 26, length: 70, seed: 3 }));
    a.push(kit.scene.ridge(W, hy - 13, hy + 2, mix(haze, low, 0.15), cam.x * 5, { height: 16, length: 46, seed: 8 }));
    a.push(land);
    // The low sun throws every spire and ring across the canyon floor, towards the camera.
    for (const shade of shades) {
      const flat = ["poly", ""];
      for (const q of shade) {
        const k = q[1] / SUN[1],
          p = at(clamp(q[0] - SUN[0] * k, -8.5, 8.5), 0.02, max(-8, q[2] - SUN[2] * k));
        if (p) flat.push(p[0], p[1]);
      }
      const dim = floor(84 * clamp(1.3 - (shade[0][2] + 9) / 80, 0, 1));
      flat[1] = (light ? "#3a2440" : "#14082a") + (dim < 16 ? "0" : "") + dim.toString(16);
      if (flat.length > 7) a.push(flat);
    }
    a.push(view);

    // In front of it: a halo on every ring, fainter the farther it is.
    for (const r of rings) {
      const p = at(r[0], r[1], r[2]),
        q = at(r[0] + r[3], r[1], r[2]);
      if (p && q) a.push(["glow", p[0], p[1], (q[0] - p[0]) * 1.7, r[4], 0.3 * clamp(1.15 - p[2] / 104, 0, 1)]);
    }
    // Vapour from the wing tips follows the path flown, and the engine shines.
    const bank = [cos(s.roll) * 1.03, sin(s.roll) * 1.03];
    for (const b of [-1, 1]) {
      let prev = at(s.px + b * bank[0], s.py + 0.08 - b * bank[1], -0.55);
      s.trail.forEach((t, i) => {
        const q = at(t[0] + b * 1.03 * cos(t[2]), t[1] + 0.08 - b * 1.03 * sin(t[2]), t[3] - s.d - 0.55);
        if (prev && q) {
          a.push(["line", prev[0], prev[1], q[0], q[1], (s.slow ? "#66ffff" : "#ffffff") + ["c0", "90", "60", "38"][i >> 2], 2.6 - i * 0.12]);
          if (i % 5 === 2) a.push(["glow", q[0], q[1], 13 - i * 0.5, s.slow ? "#66ffff" : "#ffe6c0", 0.3]);
        }
        prev = q;
      });
    }
    const jet = at(s.px, s.py + 0.04, -1);
    if (jet && s.hurt % 10 < 6) a.push(["glow", jet[0], jet[1], s.slow ? 26 : 18, "#8ff6ff", 0.75]);
    // The white dot: where the glider will cross the next gate if it holds its place.
    const aim = s.over ? null : at(s.px, s.py, s.z);
    if (aim) a.push(["circle", aim[0], aim[1], 4.6, "#121935"], ["circle", aim[0], aim[1], 2.9, "#ffffff"]);
    // The finger's stick: where it came down, and how far it has slid.
    if (s.touch) {
      a.push(["circle", s.fx0, s.fy0, 23, "#ffffff22"], ["circle", s.fx0 + s.sx * 20, s.fy0 - s.sy * 20, 9, "#ffffff88"]);
    }
    if (s.flash) {
      a.push(["rect", 150, 66, 100, 24, INK.card, 12]);
      a.push(["text", 200, 79, s.note.split("  ")[0], light ? INK.fg : s.tint, 13]);
    }
    // The board over it all: sector, rings, streak, lives and how far along each sector is.
    a.push(["rect", 12, 12, 376, 40, INK.card, 11]);
    a.push(["text", 90, 30, "0" + s.level + "   " + names[s.level - 1], INK.fg, 14]);
    a.push(["text", 223, 30, s.hits + (s.hits >= goal ? " rings ✓" : " / 30 rings"), INK.gold, 14]);
    a.push(["text", 309, 30, "×" + max(1, s.combo), INK.cyan, 17]);
    for (let i = 0; i < 3; i++) {
      const x = 337 + i * 15;
      a.push(["poly", i < s.lives ? INK.life : INK.lost, x, 23, x + 5, 30, x, 37, x - 5, 30]);
      a.push(["rect", 23 + i * 119, 45, 115, 2, INK.dim]);
      a.push(["rect", 23 + i * 119, 45, 115 * clamp(s.progress * 3 - i, 0, 1), 2, light ? "#d98a00" : "#ffcf58"]);
    }
    // Focus: a meter, and a bar a finger can hold.
    if (s.slow) a.push(["glow", 200, 412, 130, "#55f6ff", 0.35]);
    a.push(["rect", 108, 395, 184, 34, INK.card, 17]);
    a.push(["text", 147, 412, s.slow ? "SLOW" : "FOCUS", INK.cyan, 11]);
    a.push(["rect", 178, 408, 100, 8, INK.track, 4]);
    a.push(["rect", 178, 408, s.focus, 8, light ? "#0aa7bb" : "#55f6ff", 4]);
    return kit.fx.draw(s, a);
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
    width: W,
    height: H,
    controls: ["left", "up", "down", "right", "a"],
    action: "Focus",
    help: "Steer with arrows or WASD, or slide a finger on the board: the glider turns by how far you slide. Aim the white dot through 30 of 45 rings. Hold Space or Focus to slow time. Cyan rings pay triple.",
    pointer: true,
    start,
    step,
    draw,
    bot,
  };
}
