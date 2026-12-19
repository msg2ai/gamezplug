// Comet Watch: an observatory on a hill keeps the town below safe from a field of space rocks drifting down. Slide the
// telescope, fire light beams, and break up every rock before the field reaches the hill. Rocks throw embers back; a
// falling star gives two beams at once for a while.
//
// First made for BizPlug's activities kit (msg2ai/bizplug-plugins, activities/comet-watch, MIT) and moved here
// unchanged in play. The HUD shows the lives and the wave (state.lives, state.level). Since 1.1 it uses the kit's
// effects and sounds (kit.fx, kit.sfx): a full example of both.
function game(ctx) {
  var kit = ctx.kit;
  var W = 240;
  var H = 300;
  var GROUND = 272;
  var light = ctx && ctx.mode === "light";
  var SKY = light ? "#dfe8f5" : "#0b1022";
  var STAR = light ? "#9fb0cc" : "#c9d6ff";
  var HILL = light ? "#7fa36a" : "#22402e";
  var TOWN = light ? "#56627a" : "#3a4566";
  var KINDS = [
    { fill: "#a9c7e8", edge: "#6e8fb3", pts: 30 }, // ice
    { fill: "#b08a6e", edge: "#7a5c46", pts: 20 }, // stone
    { fill: "#e0864f", edge: "#a85a2c", pts: 10 }, // ember rock
  ];
  // Each rock's outline: 7 points around its centre, from the rock's own seed so it keeps its shape.
  function outline(seed) {
    var pts = [];
    var a = seed;
    for (var i = 0; i < 7; i++) {
      a = (a * 9301 + 49297) % 233280;
      var r = 0.75 + (a / 233280) * 0.35;
      var ang = (i / 7) * Math.PI * 2;
      pts.push(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    return pts;
  }
  function wave(s, rand) {
    s.rocks = [];
    var rows = Math.min(5, 3 + Math.floor((s.wave - 1) / 2));
    for (var r = 0; r < rows; r++)
      for (var c = 0; c < 7; c++)
        s.rocks.push({ c: c, r: r, kind: r === 0 ? 0 : r < 3 ? 1 : 2, shape: outline(Math.floor(rand() * 10000)), spin: rand() * 6 });
    s.fx = 24;
    s.fy = 34;
    s.vx = 0.25 + s.wave * 0.05;
    s.drop = 0;
    s.ready = 70;
  }
  function start(rand) {
    var s = { score: 0, over: false, lives: 3, wave: 1, x: W / 2, beams: [], embers: [], stars: [], power: 0, cool: 0, hurt: 0, t: 0, sky: [] };
    for (var i = 0; i < 28; i++) s.sky.push([Math.floor(rand() * W), Math.floor(rand() * (GROUND - 40)), rand() < 0.2 ? 1.2 : 0.7]);
    wave(s, rand);
    s.status = status(s);
    return s;
  }
  function status(s) {
    s.level = s.wave;
    return "Wave " + s.wave;
  }
  function pos(s, k) {
    return { x: s.fx + k.c * 28, y: s.fy + k.r * 24 };
  }
  function step(s, input, rand) {
    s.t++;
    if (s.hurt > 0) s.hurt--;
    if (s.power > 0) s.power--;
    if (s.cool > 0) s.cool--;
    kit.fx.step(s);
    if (s.ready > 0) {
      s.ready--;
      s.status = status(s);
      return s;
    }
    // The telescope.
    if (input.left) s.x = Math.max(14, s.x - 2.2);
    if (input.right) s.x = Math.min(W - 14, s.x + 2.2);
    if ((input.a || input.up) && s.cool === 0 && s.beams.length < (s.power ? 4 : 2)) {
      if (s.power) s.beams.push({ x: s.x - 5, y: GROUND - 22 }, { x: s.x + 5, y: GROUND - 22 });
      else s.beams.push({ x: s.x, y: GROUND - 22 });
      s.cool = 14;
      kit.sfx(s, "shoot", { pitch: s.power ? 1.3 : 1 });
    }
    s.beams = s.beams.filter(function (b) {
      b.y -= 5;
      return b.y > -10;
    });
    // The field drifts side to side and comes lower at each wall.
    var alive = s.rocks;
    var minC = 9, maxC = -1, maxR = 0;
    alive.forEach(function (k) {
      minC = Math.min(minC, k.c);
      maxC = Math.max(maxC, k.c);
      maxR = Math.max(maxR, k.r);
    });
    var speed = s.vx * (1 + (35 - alive.length) / 25);
    s.fx += speed;
    var left = s.fx + minC * 28;
    var right = s.fx + maxC * 28;
    if (right > W - 16 || left < 16) {
      s.vx = -s.vx;
      s.fx += s.vx * 2;
      s.fy += 8;
    }
    // Beams against rocks.
    for (var i = s.beams.length - 1; i >= 0; i--) {
      var b = s.beams[i];
      for (var j = 0; j < alive.length; j++) {
        var p = pos(s, alive[j]);
        if (Math.abs(b.x - p.x) < 10 && Math.abs(b.y - p.y) < 10) {
          var k = alive[j];
          s.score += KINDS[k.kind].pts;
          kit.fx.burst(s, p.x, p.y, { colours: [KINDS[k.kind].fill, KINDS[k.kind].edge], count: 10, speed: 1.6, gravity: 0.05, seconds: 0.5 });
          kit.fx.pop(s, p.x, p.y, "+" + KINDS[k.kind].pts, { colour: light ? "#33415c" : "#fff6b0", size: 9, seconds: 0.6, rise: 14 });
          kit.sfx(s, "blip", { pitch: 0.8 + KINDS[k.kind].pts / 60 });
          alive.splice(j, 1);
          s.beams.splice(i, 1);
          if (rand() < 0.06) s.stars.push({ x: p.x, y: p.y });
          break;
        }
      }
    }
    // Embers from the lowest rock of a random column.
    if (alive.length && rand() < 0.005 + s.wave * 0.003) {
      var col = alive[Math.floor(rand() * alive.length)].c;
      var low = null;
      alive.forEach(function (k) {
        if (k.c === col && (!low || k.r > low.r)) low = k;
      });
      var lp = pos(s, low);
      s.embers.push({ x: lp.x, y: lp.y + 8 });
    }
    var hitMe = false;
    s.embers = s.embers.filter(function (e) {
      e.y += 1.8 + s.wave * 0.1;
      if (s.hurt === 0 && e.y > GROUND - 22 && e.y < GROUND - 4 && Math.abs(e.x - s.x) < 11) {
        hitMe = true;
        return false;
      }
      return e.y < GROUND;
    });
    s.stars = s.stars.filter(function (st) {
      st.y += 1.2;
      if (st.y > GROUND - 24 && st.y < GROUND && Math.abs(st.x - s.x) < 12) {
        s.power = 480;
        s.score += 50;
        kit.fx.pop(s, st.x, GROUND - 34, "Two beams!", { colour: light ? "#8a5a00" : "#ffe066", size: 11, seconds: 1.1 });
        kit.fx.burst(s, st.x, GROUND - 18, { colour: "#ffe066", count: 16, speed: 2 });
        kit.sfx(s, "power");
        return false;
      }
      return st.y < GROUND;
    });
    if (hitMe) {
      s.lives--;
      s.hurt = 90;
      s.embers = [];
      kit.fx.burst(s, s.x, GROUND - 14, { colours: ["#ffd27a", "#ff9a4a"], count: 18, speed: 2.4, gravity: 0.08, angle: -Math.PI / 2, spread: Math.PI });
      kit.fx.shake(s, 6, 0.35);
      kit.fx.flash(s, "#ff6b3d", 0.3);
      kit.sfx(s, "hit");
      if (s.lives <= 0) s.over = true;
    }
    // The field reached the hill.
    if (alive.length && s.fy + maxR * 24 + 10 >= GROUND - 26) {
      s.lives = 0;
      s.over = true;
    }
    if (!alive.length && !s.over) {
      s.wave++;
      s.score += 100 * s.wave;
      kit.fx.pop(s, W / 2, 175, "+" + 100 * s.wave, { colour: light ? "#8a5a00" : "#ffe066", size: 13, seconds: 1.1 });
      kit.sfx(s, "coin");
      s.beams = [];
      s.embers = [];
      wave(s, rand);
    }
    if (s.over) kit.sfx(s, "lose");
    s.status = status(s);
    return s;
  }
  function draw(s) {
    var out = [["rect", 0, 0, W, H, SKY]];
    s.sky.forEach(function (st, i) {
      var tw = (s.t + i * 13) % 90 < 6 ? 0.4 : 1;
      out.push(["circle", st[0], st[1], st[2] * tw, STAR]);
    });
    s.rocks.forEach(function (k) {
      var p = pos(s, k);
      var kind = KINDS[k.kind];
      var size = 9;
      var rot = k.spin + s.t * 0.01;
      var pts = ["poly", kind.edge];
      var inner = ["poly", kind.fill];
      for (var i = 0; i < k.shape.length; i += 2) {
        var x = k.shape[i];
        var y = k.shape[i + 1];
        var rx = x * Math.cos(rot) - y * Math.sin(rot);
        var ry = x * Math.sin(rot) + y * Math.cos(rot);
        pts.push(p.x + rx * size, p.y + ry * size);
        inner.push(p.x + rx * (size - 2), p.y + ry * (size - 2));
      }
      if (k.kind === 2) out.push(["poly", "#e0864f44", p.x - 4, p.y - 6, p.x + 4, p.y - 6, p.x, p.y - 20]);
      out.push(pts, inner);
      out.push(["circle", p.x - 2, p.y - 2, 1.6, kind.edge]);
    });
    s.beams.forEach(function (b) {
      out.push(["line", b.x, b.y, b.x, b.y + 10, "#fff6b0", 2.4]);
    });
    s.embers.forEach(function (e) {
      out.push(["circle", e.x, e.y, 2.6, "#ff9a4a"]);
      out.push(["line", e.x, e.y - 3, e.x, e.y - 9, "#ff9a4a66", 2]);
    });
    s.stars.forEach(function (st) {
      out.push(["poly", "#ffe066", st.x, st.y - 6, st.x + 2, st.y - 2, st.x + 6, st.y, st.x + 2, st.y + 2, st.x, st.y + 6, st.x - 2, st.y + 2, st.x - 6, st.y, st.x - 2, st.y - 2]);
    });
    // The hill, the town lights, and the observatory with its telescope.
    out.push(["poly", HILL, 0, GROUND, 60, GROUND - 6, 120, GROUND - 2, 180, GROUND - 7, W, GROUND, W, H, 0, H]);
    for (var t = 0; t < 9; t++) {
      var tx = 10 + t * 27;
      var th = 8 + ((t * 7) % 5) * 2;
      out.push(["rect", tx, H - th - 4, 14, th, TOWN, 1]);
      out.push(["rect", tx + 4, H - th + 1, 3, 3, "#ffd27a"]);
    }
    if (!(s.hurt > 0 && s.t % 10 < 5)) {
      out.push(["rect", s.x - 12, GROUND - 10, 24, 10, light ? "#e8e8ee" : "#cfd6e6", 2]);
      out.push(["circle", s.x, GROUND - 10, 9, light ? "#f4f4f8" : "#e4e9f5"]);
      out.push(["line", s.x, GROUND - 14, s.x, GROUND - 24, s.power ? "#ffe066" : "#8a96b0", 4]);
    }
    if (s.ready > 0) out.push(["text", W / 2, 150, "Wave " + s.wave, "#ffe066", 14]);
    return kit.fx.draw(s, out);
  }
  // The demo player (and the checker's proof): it steps out from under embers, leads its shots at the lowest rock of
  // a column, and goes for a falling star when one is in reach. It reads the state and keeps one note: s.botT.
  function bot(s) {
    var want = {}, x = s.x, es = 1.8 + s.wave * 0.1, low = {}, goal = null, aim = x, best = 1e9, i, k, p, t, a, c, d;
    if (s.ready > 0 || s.over) return want;
    // Would going to cx (and staying) meet an ember? Each ember closes a band of the hill for a short time.
    function safe(cx) {
      for (var j = 0; j < s.embers.length; j++) {
        var e = s.embers[j], t0 = (GROUND - 24 - e.y) / es - 2, t1 = (GROUND - 4 - e.y) / es + 2;
        var near = Math.abs(e.x - x) < 13, end = Math.abs(e.x - cx) < 13, dir = cx > x ? 1 : -1;
        var tin = near ? 0 : ((e.x - x) * dir - 13) / 2.2, tout = end ? 1e9 : ((e.x - x) * dir + 13) / 2.2;
        if (!near && !end && (e.x - x) * dir < 0) continue;
        if (!near && !end && (e.x - cx) * dir > 0) continue;
        if (tin < t1 && tout > t0) return false;
      }
      return true;
    }
    var v = (s.vx > 0 ? 1 : -1) * Math.abs(s.vx) * (1 + (35 - s.rocks.length) / 25);
    s.rocks.forEach(function (r) {
      if (!low[r.c] || r.r > low[r.c].r) low[r.c] = r;
    });
    for (c in low) {
      k = low[c];
      p = pos(s, k);
      t = (GROUND - 31 - p.y) / 5;
      a = p.x + v * t;
      a = p.x + v * (t + Math.abs(a - x) / 2.2);
      a = p.x + v * (t + Math.abs(a - x) / 2.2);
      if (a < 14 || a > W - 14) continue;
      d = Math.abs(a - x) - k.r * 30 - (s.botT === k.c * 8 + k.r ? 30 : 0);
      if (d < best) {
        best = d;
        goal = k;
        aim = a;
      }
    }
    s.botT = goal ? goal.c * 8 + goal.r : -1;
    var shot = goal && Math.abs(aim - x) < 3;
    s.stars.forEach(function (st) {
      if (Math.abs(st.x - x) / 2.2 < (GROUND - 6 - st.y) / 1.2 && st.y > 120) aim = st.x;
    });
    if (s.hurt === 0) {
      best = 1e9;
      d = x;
      for (c = 14; c <= W - 14; c += 2)
        if (Math.abs(c - aim) < best && safe(c)) {
          best = Math.abs(c - aim);
          d = c;
        }
      if (!safe(x) || best < 1e9) aim = d;
    }
    if (aim > x + 1.2) want.right = true;
    else if (aim < x - 1.2) want.left = true;
    if (shot && s.cool === 0) want.a = true;
    return want;
  }
  return {
    width: W,
    height: H,
    controls: ["left", "right", "a"],
    action: "Fire",
    help: "Left and right move the telescope, space or Fire sends a beam. Catch a falling star for two beams at once.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
