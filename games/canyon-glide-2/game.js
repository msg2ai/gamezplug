function game(ctx) {
  // Canyon Glide 2.0 is a page game (framework/README.md): the card runs the page in data.txt. This is what plays
  // where a browser cannot start it: a flat canyon that still says why.
  var kit = ctx.kit, sh = kit.shape, W = 360, H = 240, GAP = 84;
  function middle(z) {
    return W / 2 + Math.sin(z / 260) * 74 + Math.sin(z / 97 + 1) * 28;
  }
  return {
    width: W,
    height: H,
    controls: ["left", "right", "a"],
    action: "Boost",
    help: "Left and right steer. Hold Boost to go faster. The full 3D race needs a browser with WebGL 2.",
    start: function () {
      return { score: 0, over: false, x: middle(0), v: 0, z: 0, t: 0, boost: 0 };
    },
    step: function (s, input) {
      s.t += 1;
      s.boost += ((input.a ? 1 : 0) - s.boost) * 0.08;
      s.v = (s.v + (input.right ? 0.42 : 0) - (input.left ? 0.42 : 0)) * 0.9;
      s.x += s.v;
      s.z += 2.2 + Math.min(1.4, s.t / 2400) + s.boost * 1.6;
      s.score = Math.floor(s.z / 10);
      if (Math.abs(s.x - middle(s.z)) > GAP / 2 - 7 || s.t >= 3600) s.over = true;
      return s;
    },
    draw: function (s) {
      var out = [sh.rect(0, 0, W, H, "bg")], y0 = H - 46, i, y, m;
      for (i = 0; i <= 30; i++) {
        y = i * 8;
        m = middle(s.z + (y0 - y));
        out.push(sh.rect(0, y, Math.max(0, m - GAP / 2), 8.5, "a2"));
        out.push(sh.rect(m + GAP / 2, y, Math.max(0, W - m - GAP / 2), 8.5, "a2"));
      }
      out.push(sh.poly("a1", [s.x, y0 - 9, s.x + 10, y0 + 7, s.x, y0 + 3, s.x - 10, y0 + 7]));
      if (s.boost > 0.1) out.push(sh.line(s.x, y0 + 5, s.x, y0 + 5 + 16 * s.boost, "a1", 3));
      if (s.t < 300) {
        out.push(sh.rect(20, 20, W - 40, 44, "bg"));
        out.push(sh.text(W / 2, 38, "The 3D race needs a browser with WebGL 2.", "fg", 12, "center"));
        out.push(sh.text(W / 2, 54, "Here is a simple canyon flight instead.", "fg", 12, "center"));
      }
      return out;
    },
  };
}
