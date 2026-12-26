function game(ctx) {
  // Queen City Run is a page game (framework/README.md): the card runs the page in data.txt. This is what plays where
  // a browser cannot start it: a flat street with three lanes that still says why.
  var kit = ctx.kit, sh = kit.shape, W = 360, H = 240, Y = H - 44, COLS = ["a1", "a2", "a3"];
  function laneX(l) {
    return W / 2 + (l - 1) * 64;
  }
  return {
    width: W,
    height: H,
    controls: ["left", "right"],
    help: "Left and right change lane. Dodge the streetcars and collect the dots. The full 3D run needs a browser with WebGL 2.",
    start: function () {
      return { score: 0, over: false, lane: 1, x: laneX(1), held: false, z: 0, t: 0, next: 60, things: [], free: 1 };
    },
    step: function (s, input, rand) {
      var i, o, l, v = 2.4 + Math.min(1.8, s.t / 2000);
      s.t += 1;
      if (!s.held && input.left && s.lane > 0) s.lane -= 1;
      else if (!s.held && input.right && s.lane < 2) s.lane += 1;
      s.held = Boolean(input.left || input.right);
      s.x += (laneX(s.lane) - s.x) * 0.3;
      s.z += v;
      s.next -= v;
      if (s.next <= 0) {
        // One lane is always open, and never more than one lane from the last.
        s.free = Math.max(0, Math.min(2, s.free + Math.floor(rand() * 3) - 1));
        for (l = 0; l < 3; l++) {
          if (l === s.free) s.things.push({ lane: l, y: -30, kind: Math.floor(rand() * 3), dot: true });
          else if (rand() < 0.75) s.things.push({ lane: l, y: -30, kind: 0, dot: false });
        }
        s.next = 128;
      }
      for (i = s.things.length - 1; i >= 0; i--) {
        o = s.things[i];
        o.y += v;
        if (o.dot && Math.abs(o.y - Y) < 14 && Math.abs(laneX(o.lane) - s.x) < 22) {
          s.score += 10;
          s.things.splice(i, 1);
        } else if (!o.dot && Math.abs(o.y - Y) < 27 && Math.abs(laneX(o.lane) - s.x) < 26) s.over = true;
        else if (o.y > H + 40) s.things.splice(i, 1);
      }
      if (s.t >= 5400) s.over = true;
      return s;
    },
    draw: function (s) {
      var out = [sh.rect(0, 0, W, H, "bg")], i, o, x, y;
      for (i = -1; i < 7; i++) {
        y = i * 44 + (s.z % 44);
        out.push(sh.rect(8, y, 60, 38, "a2"));
        out.push(sh.rect(W - 68, y, 60, 38, "a2"));
        out.push(sh.rect(W / 2 - 33, y, 2, 20, "fg"));
        out.push(sh.rect(W / 2 + 31, y, 2, 20, "fg"));
      }
      for (i = 0; i < s.things.length; i++) {
        o = s.things[i];
        x = laneX(o.lane);
        if (o.dot) out.push(sh.circle(x, o.y, 8, COLS[o.kind]));
        else {
          out.push(sh.rect(x - 17, o.y - 22, 34, 44, "a1"));
          out.push(sh.rect(x - 13, o.y + 8, 26, 8, "bg"));
        }
      }
      out.push(sh.circle(s.x, Y - 7, 6, "fg"));
      out.push(sh.rect(s.x - 6, Y, 12, 13, "a3"));
      if (s.t < 300) {
        out.push(sh.rect(20, 20, W - 40, 44, "bg"));
        out.push(sh.text(W / 2, 38, "The 3D run needs a browser with WebGL 2.", "fg", 12, "center"));
        out.push(sh.text(W / 2, 54, "Here is a simple street run instead.", "fg", 12, "center"));
      }
      return out;
    },
  };
}
