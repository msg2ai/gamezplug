function game(ctx) {
  // Lanyard Rush 2.0 is a page game (framework/README.md): the card runs the page in data.txt. This is what plays
  // where a browser cannot start it: a flat coaster with three lanes that still says why.
  var kit = ctx.kit, sh = kit.shape, W = 360, H = 240, FAR = 90, EVERY = 420;
  // Gate n: the lane that pays most, and the lane that is shut.
  function gate(n) {
    var gold = Math.floor(Math.abs(Math.sin(n * 12.9898) * 43758.5453)) % 3;
    return { gold: gold, shut: (gold + 1 + (n % 2)) % 3 };
  }
  function bend(z) {
    return Math.sin(z / 700) * 60 + Math.sin(z / 260 + 1) * 22;
  }
  // A point `ahead` along the track, `x` lanes from its middle: near the bottom when close, near the horizon when far.
  function at(s, ahead, x) {
    var k = FAR / (FAR + ahead);
    return { x: W / 2 + (bend(s.z + ahead) - bend(s.z)) * (1 - k) * 1.6 + (x - s.x * 0.6) * 92 * k, y: 84 + 128 * k, k: k };
  }
  return {
    width: W,
    height: H,
    controls: ["left", "right", "a"],
    action: "Hands up",
    help: "Left and right lean into a lane: gold pays most, a red lane is shut. Hands up scores but slows your lean. The full 3D ride needs a browser with WebGL 2.",
    start: function () {
      return { score: 0, over: false, x: 0, z: 0, v: 5, t: 0, hands: 0, n: 1, chain: 0 };
    },
    step: function (s, input) {
      var g, lane;
      s.t += 1;
      s.hands += ((input.a ? 1 : 0) - s.hands) * 0.2;
      s.x = Math.max(-1, Math.min(1, s.x + ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * (0.075 - 0.04 * s.hands)));
      s.v += (6.5 + Math.sin(s.z / 500) * 1.5 - s.v) * 0.03;
      s.z += s.v;
      if (input.a && s.t % 6 === 0) s.score += 5;
      if (s.z >= s.n * EVERY) {
        g = gate(s.n);
        lane = s.x < -0.4 ? 0 : s.x > 0.4 ? 2 : 1;
        if (lane === g.shut) {
          s.chain = 0;
          s.v = 2.5;
        } else {
          s.chain += 1;
          s.score += (lane === g.gold ? 300 : 100) * Math.min(5, s.chain);
        }
        s.n += 1;
      }
      if (s.t >= 3600) s.over = true;
      return s;
    },
    draw: function (s) {
      var out = [sh.rect(0, 0, W, H, "bg"), sh.rect(0, 96, W, H - 96, "a2")], i, a, b, p, g, lane, d;
      for (i = 16; i >= 0; i--) {
        d = i * 60 - (s.z % 60);
        a = at(s, Math.max(0, d), -1.4);
        b = at(s, Math.max(0, d), 1.4);
        out.push(sh.line(a.x, a.y, b.x, b.y, "bg", 1 + 5 * a.k));
      }
      for (i = -3; i <= 3; i += 2) {
        for (d = 0; d < 6; d++) {
          a = at(s, d * d * 26, i / 2);
          b = at(s, (d + 1) * (d + 1) * 26, i / 2);
          out.push(sh.line(a.x, a.y, b.x, b.y, "fg", 1 + 3 * a.k));
        }
      }
      d = s.n * EVERY - s.z;
      g = gate(s.n);
      for (lane = 0; lane < 3; lane++) {
        p = at(s, d, lane - 1);
        a = 42 * p.k;
        out.push(sh.rect(p.x - a, p.y - 104 * p.k, a * 2, 5 * p.k + 1, lane === g.shut ? "bad" : lane === g.gold ? "warn" : "good"));
        out.push(sh.text(p.x, p.y - 62 * p.k, lane === g.shut ? "X" : lane === g.gold ? "300" : "100", lane === g.shut ? "bad" : lane === g.gold ? "warn" : "good", 8 + 18 * p.k, "center"));
      }
      p = { x: W / 2 + s.x * 36, y: 214 };
      out.push(sh.poly("a1", [p.x - 30, 240, p.x - 24, p.y, p.x + 24, p.y, p.x + 30, 240]));
      out.push(sh.line(p.x - 20, 236, p.x - 26 - 6 * s.hands, 232 - 50 * s.hands, "fg", 6));
      out.push(sh.line(p.x + 20, 236, p.x + 26 + 6 * s.hands, 232 - 50 * s.hands, "fg", 6));
      if (s.t < 300) {
        out.push(sh.rect(20, 14, W - 40, 44, "bg"));
        out.push(sh.text(W / 2, 32, "The 3D ride needs a browser with WebGL 2.", "fg", 12, "center"));
        out.push(sh.text(W / 2, 48, "Here is a simple coaster instead.", "fg", 12, "center"));
      }
      return out;
    },
  };
}
