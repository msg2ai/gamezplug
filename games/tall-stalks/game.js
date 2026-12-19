// Tall Stalks: a push-your-luck card game for one. Flip a card and grow one of three stalks with it: a card must be
// higher than the one under it. Before every flip you may harvest a stalk; three cards or more score and raise the
// streak (the multiplier). A card that fits nowhere snaps a stalk: its cards and the streak are lost. Reach the
// plot's target by the end of the deck.
// Shows kit.cards (the deck and the faces), kit.shuffle, kit.tween (the flip, the slide, the drop), kit.ui (the plot
// menu), kit.fx, kit.sfx, kit.music (three moods) and state.save (plots unlocked, stars, best streak: numbers only).
function game(ctx) {
  var kit = ctx.kit, T = kit.tween, S = kit.shape, U = kit.ui, K = kit.cards, E = kit.ease;
  var W = 280, H = 310, CW = 56, CH = 76, OFF = 20, BASE = 272, CAP = 6, MAXS = 5, PLOTS = 5;
  var DX = 16, HX = 112, TY = 14;
  var dark = ctx.mode === "dark";
  var C = dark
    ? { sky: "#2b1c11", sky2: "#17332c", soil2: "#3a2c1d", stake: "#5b4630", note: "#d9c9ae", lamp: "#ffc861", orb: "#dff3cf", fly: "#eaff9a", vine: "#3f9a56", leaf: "#58b96c", leaf2: "#7fd18b", bloom: "#f2c95c", bloom2: "#fff0b8", face: "#f4f1ea", shade: "#00000040", back: "#2f7d4f", red: "#c8322d", blk: "#1c1f26", bad: "#ff7a66", glow: "#d9f99d", fit: "#7fd18b" }
    : { sky: "#e3c79a", sky2: "#b8dfc0", soil2: "#8f6d45", stake: "#a0794a", note: "#5a4326", lamp: "#fff3b0", orb: "#fff6c2", fly: "#ffffff", vine: "#3f8f4d", leaf: "#4da35c", leaf2: "#2f8a42", bloom: "#e0a51f", bloom2: "#fff3c4", face: "#fbf9f3", shade: "#00000026", back: "#2f8a55", red: "#c8322d", blk: "#1c1f26", bad: "#c93b28", glow: "#ffffff", fit: "#2f8a42" };
  var NAMES = ["Window box", "Back garden", "Allotment", "Hillside", "Giant's field"];
  var TARGET = [1200, 2200, 3200, 4300, 5500];
  var PIP = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
  var MENU = U.column({ x: 36, y: 58, w: 208, h: 178 }, PLOTS, 30, 7);
  var CALM = ["G4 B4 D5:2 B4 A4 G4:2 E4 G4 A4:2 G4 E4 D4:2 G4 B4 D5:2 E5 D5 B4:2 A4 G4 E4:2 G4:4", "G2:4 D3:4 C3:4 G2:4 G2:4 E3:4 C3:2 D3:2 G2:4"];
  var BRIGHT = ["D5 B4 G4 B4 D5 E5 D5:2 E5 D5 B4 A4 G4 A4 B4:2 D5 B4 G4 B4 D5 G5 E5:2 D5 B4 A4 B4 G4:4", "G2:2 D3:2 G2:2 D3:2 C3:2 G3:2 C3:2 D3:2 G2:2 D3:2 E3:2 B2:2 C3:2 D3:2 G2:4", "kick:2 hat hat kick hat snare:2 kick:2 hat hat kick hat snare:2 kick:2 hat hat kick hat snare:2 kick:2 hat hat kick hat snare:2"];
  var TENSE = ["E4 G4 B4:2 A4 G4 E4:2 D4 E4 G4:2 F#4 E4 D4:2 E4 G4 B4:2 D5 B4 A4:2 G4 F#4 E4:2 E4:4", "E2:4 B2:4 D3:4 A2:4 E2:4 G2:4 A2:2 B2:2 E2:4"];

  function laneX(i) { return 24 + i * 88; }
  function slotY(n) { return BASE - CH - n * OFF; }
  function tip(lane) { return lane.length ? lane[lane.length - 1] : null; }
  function fits(lane, card) { var c = tip(lane); return !c || c.rank < card.rank; }
  function links(lane) {
    var n = 0;
    for (var i = 1; i < lane.length; i++) if (lane[i].suit === lane[i - 1].suit) n++;
    return n;
  }
  // What a stalk is worth before the streak: short ones are only cleared away.
  function worth(lane) {
    var n = lane.length;
    if (n < 3) return n * 5;
    return n * n * 10 + links(lane) * 25 + (n >= CAP ? 140 : 0);
  }
  function pays(s, lane) { return lane.length < 3 ? worth(lane) : worth(lane) * s.streak; }
  // The share of the cards still in the deck that would fit on no stalk.
  function risk(s) {
    var low = 99;
    for (var i = 0; i < 3; i++) low = Math.min(low, s.lanes[i].length ? tip(s.lanes[i]).rank : 0);
    if (!low || !s.deck.length) return 0;
    var n = 0;
    for (var k = 0; k < s.deck.length; k++) if (s.deck[k].rank <= low) n++;
    return n / s.deck.length;
  }
  function anyFit(s) {
    for (var i = 0; i < 3; i++) if (fits(s.lanes[i], s.hold)) return true;
    return false;
  }
  function tune(s) {
    if (!s.met && s.deck.length <= 9) kit.music(s, TENSE, { tempo: 104, volume: 0.28 });
    else if (s.streak >= 3) kit.music(s, BRIGHT, { tempo: 126, volume: 0.28 });
    else kit.music(s, CALM, { tempo: 96, volume: 0.3 });
  }
  function keep(s) { s.save = { lvl: s.sv.lvl, best: s.sv.best, st: s.sv.st.slice(), last: s.sv.last }; }
  function say(s) {
    var p = s.phase;
    if (p === "ready") {
      var big = false, some = false;
      for (var i = 0; i < 3; i++) { if (s.lanes[i].length >= 3) big = true; if (s.lanes[i].length) some = true; }
      s.status = big ? "Harvest a stalk, or flip and let it grow" : some ? "Flip the next card" : "Flip a card to plant a stalk";
    } else if (p === "hold") s.status = anyFit(s) ? "Place it on a lower card" : "It fits nowhere: choose a stalk to snap";
    else if (p === "tally") s.status = "The deck is done: bringing in the harvest";
  }
  function begin(s, plot, rand) {
    s.mode = "play";
    s.plot = plot;
    s.level = plot + 1;
    s.target = TARGET[plot];
    s.score = 0;
    s.progress = 0;
    s.deck = kit.shuffle(rand, K.deck());
    s.lanes = [[], [], []];
    s.hold = null;
    s.cur = 1;
    s.streak = 1;
    s.peak = 1;
    s.ghosts = [];
    s.fly = null;
    s.dl = -1;
    s.grow = [0, 0, 0];
    s.met = false;
    s.wait = 0;
    s.stars = 0;
    s.snaps = 0;
    s.sAt = -99;
    s.phase = "deal";
    s.sv.last = plot;
    T.clear(s);
    T.to(s, "deal", 0, 1, 0.6, "back");
    kit.sfx(s, "tick", { pitch: 1.4 });
    s.status = "Plot " + (plot + 1) + " · " + NAMES[plot] + " · reach " + s.target;
    tune(s);
  }
  function gain(s, v, x, y, big) {
    s.score += v;
    s.progress = Math.min(1, s.score / s.target);
    kit.fx.pop(s, x, y, "+" + v, { colour: big ? C.bloom : dark ? "#e6ede7" : "#14201a", size: big ? 16 : 11, seconds: 1 });
    if (!s.met && s.score >= s.target) {
      s.met = true;
      kit.fx.pop(s, W / 2, 120, "Target reached!", { colour: C.bloom, size: 15, seconds: 1.6, rise: 14 });
      kit.fx.flash(s, C.bloom, 0.4);
      kit.sfx(s, "power", { pitch: 1.3 });
    }
  }
  function harvest(s, i, quiet) {
    var lane = s.lanes[i], n = lane.length;
    if (!n) return false;
    var cx = laneX(i) + CW / 2, y = slotY(n - 1) + 10;
    var v = pays(s, lane);
    s.ghosts.push({ k: 1, cards: lane, lane: i, at: s.t, life: 34 + n * 3 });
    s.lanes[i] = [];
    if (n >= 3) {
      gain(s, v, cx, y, true);
      if (n >= CAP) kit.fx.pop(s, cx, y - 16, "Full stalk!", { colour: C.bloom, size: 11, seconds: 1.2 });
      kit.fx.burst(s, cx, y + 30, { colours: [C.leaf, C.leaf2, C.bloom], count: 10 + n * 3, speed: 2.4, gravity: 0.08, seconds: 0.8 });
      kit.sfx(s, "coin", { pitch: 0.9 + n * 0.08 });
      if (n >= 5) kit.sfx(s, "power");
      if (!quiet && s.streak < MAXS) { s.streak++; s.sAt = s.t; }
      s.peak = Math.max(s.peak, s.streak);
      if (s.streak > s.sv.best) s.sv.best = s.streak;
    } else {
      gain(s, v, cx, y, false);
      kit.sfx(s, "blip", { pitch: 0.7 });
      if (!quiet && s.streak > 1) {
        s.streak = 1;
        s.sAt = s.t;
        kit.fx.pop(s, 226, 60, "Streak lost", { colour: C.bad, size: 10, seconds: 1.1, rise: 10 });
      }
    }
    keep(s);
    tune(s);
    return true;
  }
  function flip(s) {
    if (!s.deck.length) return;
    s.hold = s.deck.pop();
    s.phase = "flip";
    T.to(s, "flip", 0, 1, 0.26, "inOut");
    kit.sfx(s, "blip", { pitch: 1.5 });
  }
  function place(s, i) {
    var lane = s.lanes[i];
    var ok = fits(lane, s.hold);
    if (!ok && anyFit(s)) {
      kit.sfx(s, "tick", { pitch: 0.6 });
      kit.fx.pop(s, laneX(i) + CW / 2, slotY(lane.length - 1) - 8, "Too low here", { colour: C.bad, size: 10, seconds: 0.8, rise: 12 });
      return;
    }
    s.fly = { lane: i, snap: !ok, n: lane.length };
    s.phase = "fly";
    T.to(s, "fly", 0, 1, 0.22, ok ? "back" : "in");
    kit.sfx(s, "jump", { pitch: 1.2 });
  }
  function land(s) {
    var i = s.fly.lane, lane = s.lanes[i], card = s.hold;
    var cx = laneX(i) + CW / 2;
    s.hold = null;
    s.grow[i] = s.t;
    if (s.fly.snap) {
      s.ghosts.push({ k: 2, cards: lane, lane: i, at: s.t, life: 46 });
      T.to(s, "drop", slotY(lane.length) - slotY(0), 0, 0.4, "bounce");
      s.dl = i;
      s.lanes[i] = [card];
      s.snaps++;
      s.streak = 1;
      s.sAt = s.t;
      kit.fx.shake(s, 7, 0.35);
      kit.fx.flash(s, C.bad, 0.3);
      kit.fx.pop(s, cx, slotY(lane.length - 1) + 20, "Snap!", { colour: C.bad, size: 17, seconds: 1.1 });
      kit.fx.burst(s, cx, slotY(lane.length - 1) + 40, { colours: [C.leaf, C.vine, C.soil2], count: 22, speed: 3, gravity: 0.18, seconds: 0.9 });
      kit.sfx(s, "boom");
      kit.sfx(s, "hit", { pitch: 0.7 });
      tune(s);
    } else {
      var under = tip(lane);
      lane.push(card);
      s.dl = -1;
      kit.sfx(s, "blip", { pitch: 0.7 + lane.length * 0.13 });
      kit.fx.burst(s, cx, slotY(lane.length - 1) + CH - 6, { colours: [C.leaf, C.leaf2], count: 5, speed: 1.4, spread: Math.PI, angle: -Math.PI / 2, seconds: 0.4, size: 1.8 });
      if (under && under.suit === card.suit) {
        kit.fx.pop(s, cx, slotY(lane.length - 1) - 6, "Same suit +25", { colour: C.bloom, size: 10, seconds: 0.9, rise: 14 });
        kit.sfx(s, "coin", { pitch: 1.4 });
      }
      if (lane.length >= CAP) harvest(s, i);
    }
    s.fly = null;
    if (!s.deck.length) { s.phase = "tally"; s.wait = 40; }
    else s.phase = "ready";
    say(s);
  }
  function finish(s) {
    var t = s.target;
    s.stars = s.score >= t * 1.8 ? 3 : s.score >= t * 1.4 ? 2 : s.score >= t ? 1 : 0;
    s.phase = "done";
    s.wait = 130;
    if (s.stars) {
      s.sv.st[s.plot] = Math.max(s.sv.st[s.plot], s.stars);
      if (s.plot + 1 < PLOTS) { s.sv.lvl = Math.max(s.sv.lvl, s.plot + 2); s.sv.last = s.plot + 1; }
      s.status = "Harvest home! " + s.stars + (s.stars > 1 ? " stars" : " star");
      kit.sfx(s, "win");
      kit.fx.burst(s, W / 2, 130, { colours: [C.bloom, C.leaf2, C.bloom2], count: 36, speed: 3.4, gravity: 0.1, seconds: 1.3 });
    } else {
      s.status = "Short of the target by " + (t - s.score);
      kit.sfx(s, "lose");
    }
    keep(s);
    kit.music(s, null);
  }

  // ---- drawing ----
  function star(out, cx, cy, r, colour) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
      pts.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    out.push(S.poly(colour, pts));
  }
  function leaf(out, x, y, len, ang, colour) {
    var ca = Math.cos(ang), sa = Math.sin(ang), w = len * 0.3, pts = [x, y];
    [[0.3, 1], [0.65, 0.8], [1, 0], [0.65, -0.8], [0.3, -1]].forEach(function (q) {
      pts.push(x + ca * len * q[0] - sa * w * q[1], y + sa * len * q[0] + ca * w * q[1]);
    });
    out.push(S.poly(colour, pts));
  }
  function face(out, card, x, y, o) {
    out.push(S.rect(x + 1.5, y + 2.5, CW, CH, C.shade, 7));
    var list = K.draw(card, x, y, CW, CH, o);
    for (var i = 0; i < list.length; i++) out.push(list[i]);
  }
  // A card with another on it: only its lower edge shows, so its rank and suit are written there.
  function strip(out, card, x, y, linked) {
    var ink = K.red(card) ? C.red : C.blk;
    out.push(S.rect(x, y, CW, CH, "#f4f1ea", 6.7));
    out.push(S.text(x + 13, y + CH - 9.5, K.name(card), ink, 14));
    out.push(S.text(x + CW - 12, y + CH - 9.5, PIP[card.suit], ink, 14));
    if (linked) {
      leaf(out, x + CW / 2, y + CH - 9.5, 9, -2.5, C.vine);
      leaf(out, x + CW / 2, y + CH - 9.5, 9, -0.64, C.vine);
      out.push(S.circle(x + CW / 2, y + CH - 9.5, 2.2, C.bloom));
    }
  }
  function scene(out, s) {
    var i, t = s.t;
    // The painted garden (art/bg-dark, art/bg-light) over a plain fade, in case the picture is not ready yet.
    out.push(S.grad(0, 0, W, H, C.sky, C.sky2));
    out.push(S.image(dark ? "bg-dark" : "bg-light", 0, 0, W, H));
    // Live light on the painting: the moon or the sun breathes, the shed window flickers, a lamp warms the shelf.
    out.push(S.glow(96, 128, 46 + Math.sin(t / 50) * 5, C.orb, dark ? 0.28 : 0.5));
    out.push(S.glow(184.5, 225, 13 + Math.sin(t / 7) * 1.2 + Math.sin(t / 3.1) * 0.6, C.lamp, dark ? 0.75 : 0.3));
    if (dark) out.push(S.glow(140, -30, 190, "#ffb45e", 0.2 + Math.sin(t / 23) * 0.015));
    // Fireflies at dusk, pollen by day: slow lights at three depths.
    for (i = 0; i < 10; i++) {
      var d = 1 + (i % 3), sp = 0.05 * d;
      var x = (i * 67 + t * sp + Math.sin(t / 90 + i) * 6) % (W + 20) - 10;
      var y = 104 + ((i * 53) % 150) + Math.sin(t / 70 + i * 2) * 5;
      var on = kit.clamp(0.4 + 0.45 * Math.sin(t / 26 + i * 1.7), 0, 1);
      out.push(S.glow(x, y, 3 + d * 2.2, C.fly, on * (dark ? 0.8 : 0.6)));
      if (dark && on > 0.3) out.push(S.circle(x, y, 0.5 + d * 0.25, "#f6ffc4"));
    }
  }
  function stalk(out, s, i, lane, dy) {
    var cx = laneX(i) + CW / 2, x = laneX(i), n = lane.length;
    out.push(S.line(cx, 96, cx, 270, C.stake, 3));
    out.push(S.line(cx - 7, 262, cx + 7, 262, C.stake, 2));
    if (!n) return;
    var age = s.t - s.grow[i];
    out.push(S.line(cx, 270, cx, slotY(n - 1) + dy - 5, C.vine, 4));
    for (var j = 0; j < n; j++) {
      var y = slotY(j) + dy + CH - 12, k = j === n - 1 ? E.back(Math.min(1, age / 16)) : 1;
      var sway = Math.sin(s.t / 40 + j + i * 2) * 0.12;
      leaf(out, x + 4, y, 19 * k, Math.PI + 0.5 + sway, j % 2 ? C.leaf : C.leaf2);
      leaf(out, x + CW - 4, y, 19 * k, -0.5 - sway, j % 2 ? C.leaf2 : C.leaf);
    }
    // A bud on a short stalk, a flower on one that can be harvested: the shape says it, not only the colour.
    var by = slotY(n - 1) + dy - 6;
    if (n >= 3) {
      var r = 3.4 * E.back(Math.min(1, age / 18));
      out.push(S.glow(cx, by, 15 + n * 2 + Math.sin(s.t / 11 + i) * 3, C.bloom, dark ? 0.6 : 0.75));
      for (var p = 0; p < 5; p++) out.push(S.circle(cx + Math.cos(p * 1.2566 + s.t / 60) * r * 1.5, by + Math.sin(p * 1.2566 + s.t / 60) * r * 1.5, r, C.bloom));
      out.push(S.circle(cx, by, r * 0.9, C.bloom2));
    } else out.push(S.circle(cx, by, 3, C.leaf2));
  }
  // An empty place: frosted, so the painting shows through.
  function slot(out, x, y) {
    out.push(S.rect(x, y, CW, CH, dark ? "#ffffff38" : "#ffffffb0", 6.7));
    out.push(S.rect(x + 1.5, y + 1.5, CW - 3, CH - 3, dark ? "#0c1a14b8" : "#f3f8ecb0", 5.5));
  }
  function laneCards(out, s, i, lane, dy, lit) {
    var x = laneX(i), n = lane.length;
    if (!n) {
      slot(out, x, slotY(0));
      out.push(S.text(x + CW / 2, slotY(0) + CH / 2, "any card", dark ? "#cfe0d2" : "#33503a", 8));
      return;
    }
    for (var j = 0; j < n - 1; j++) {
      strip(out, lane[j], x, slotY(j) + dy, lane[j].suit === lane[j + 1].suit);
      out.push(S.rect(x + 2, slotY(j) + dy + CH - OFF, CW - 4, 2, C.shade));
    }
    face(out, lane[n - 1], x, slotY(n - 1) + dy, { lit: lit });
  }
  function ghosts(out, s) {
    s.ghosts.forEach(function (g) {
      var age = s.t - g.at, n = g.cards.length, x = laneX(g.lane), fade = 1 - age / g.life;
      if (g.k === 2) out.push(S.glow(x + CW / 2, 230, 60, C.bad, fade * 0.6));
      else if (n >= 3) {
        out.push(S.glow(x + CW / 2, 250 - age * 3.4, 46 + n * 5, C.bloom, fade * 0.9));
        out.push(S.glow(x + CW / 2, 268, 34 + age * 2.4, C.bloom2, fade * 0.85));
      }
      for (var j = 0; j < n; j++) {
        if (g.k === 1) {
          var t = kit.clamp((age - (n - 1 - j) * 3) / (g.life - n * 3), 0, 1);
          var y = slotY(j) - E.in(t) * (slotY(j) + CH + 12);
          if (y > -CH) face(out, g.cards[j], x + Math.sin(t * 3 + j) * 3 * t, y, {});
        } else {
          var u = kit.clamp((age - j * 2) / (g.life - n * 2), 0, 1);
          var side = (j % 2 ? 1 : -1) * (10 + j * 7);
          var fy = slotY(j) - Math.sin(u * 2.2) * 14 + u * u * 300;
          if (fy < H) face(out, g.cards[j], x + side * u, fy, {});
        }
      }
    });
  }
  function chip(out, s, i) {
    var lane = s.lanes[i], n = lane.length, x = 10 + i * 88, y = 279;
    if (!n) return;
    var ready = s.phase === "ready", sel = s.cur === i && ready;
    if (!ready) {
      out.push(S.rect(x + 8, y + 3, 68, 18, dark ? "#00000055" : "#ffffff55", 9));
      out.push(S.text(x + 42, y + 12.5, n >= 3 ? "worth " + pays(s, lane) : n + (n > 1 ? " cards" : " card"), dark ? "#e6ede7" : "#14201a", 9));
      return;
    }
    if (sel) out.push(S.rect(x - 2, y - 2, 88, 30, C.glow, 9));
    if (n >= 3) {
      out.push(S.rect(x, y, 84, 26, "a1", 7));
      out.push(S.text(x + 42, y + 9, "Harvest " + pays(s, lane), "ink", 10.5));
      out.push(S.text(x + 42, y + 19.5, s.streak < MAXS ? "streak +1" : "streak at x" + MAXS, "ink", 7.5));
    } else {
      out.push(S.rect(x, y, 84, 26, "card2", 7));
      out.push(S.text(x + 42, y + 9, "Clear +" + worth(lane), "fg", 9.5));
      out.push(S.text(x + 42, y + 19.5, s.streak > 1 ? "ends the streak" : n + " of 3 cards", "muted", 7.5));
    }
  }
  function panel(out, s) {
    var cx = 226, pulse = 1 + 0.5 * Math.max(0, 1 - (s.t - s.sAt) / 18);
    out.push(S.rect(182, 16, 88, 74, dark ? "#00000040" : "#ffffff70", 8));
    if (s.streak > 1) out.push(S.glow(cx, 41, 20 + s.streak * 4 + Math.sin(s.t / 13) * 2, C.bloom, 0.12 * s.streak));
    if (pulse > 1) out.push(S.glow(cx, 41, 30 + pulse * 20, s.streak > 1 ? C.bloom2 : C.bad, (pulse - 1) * 1.6));
    out.push(S.text(cx, 25, "STREAK", "muted", 7.5));
    out.push(S.text(cx, 41, "x" + s.streak, s.streak > 1 ? "a2" : "fg", 20 * pulse));
    for (var i = 0; i < MAXS; i++) leaf(out, cx - 28 + i * 12.5, 58, 9, -0.9, i < s.streak ? C.leaf2 : dark ? "#2d4234" : "#b9cfb6");
    var r = risk(s), pct = Math.round(r * 100);
    out.push(S.text(cx, 69, "Snap risk " + pct + "%", r > 0 ? "fg" : "muted", 8));
    var bar = S.bar(190, 77, 72, 6, r, r < 0.2 ? C.fit : r < 0.4 ? C.bloom : C.bad, dark ? "#2d4234" : "#b9cfb6");
    out.push(bar[0]);
    if (r > 0) out.push(bar[1]);
  }
  function deckPile(out, s, x) {
    var n = s.deck.length, layers = Math.min(4, Math.ceil(n / 13));
    if (!n) { slot(out, x, TY); return; }
    for (var i = layers - 1; i > 0; i--) out.push(S.rect(x + i * 1.6, TY + i * 1.6, CW, CH, dark ? "#cfcabd" : "#d8d3c6", 6.7));
    var lit = s.phase === "ready" && Math.floor(s.t / 24) % 2 === 0;
    face(out, { rank: 1, suit: "spades" }, x, TY, { down: true, back: C.back, lit: lit });
    out.push(S.image("back", x, TY, CW, CH));
    out.push(S.text(x + CW / 2, TY + 51.5, n, "#ffffff", 13));
  }
  function menu(out, s) {
    out.push(S.text(W / 2, 22, "Tall Stalks", "fg", 19));
    out.push(S.text(W / 2, 42, "Choose a plot", "muted", 9));
    var labels = NAMES.map(function (nm, i) { return i < s.sv.lvl ? i + 1 + "  " + nm : "Locked: win plot " + i; });
    var b = U.buttons(MENU, [], s.pick, { fill: dark ? "#1a231cdd" : "#ffffffdd" });
    for (var k = 0; k < b.length; k++) out.push(b[k]);
    MENU.forEach(function (m, i) {
      var on = i === s.pick, open = i < s.sv.lvl;
      out.push(S.text(m.x + 12, m.y + (open ? 10.5 : 15), labels[i], on ? "ink" : open ? "fg" : "muted", open ? 11 : 9.5, "left"));
      if (!open) return;
      out.push(S.text(m.x + 12, m.y + 22, "reach " + TARGET[i], on ? "ink" : "muted", 7.5, "left"));
      for (var q = 0; q < 3; q++) star(out, m.x + m.w - 52 + q * 17, m.y + 15, 7, q < s.sv.st[i] ? C.bloom : on ? "#00000030" : dark ? "#2d4234" : "#c8d6c5");
    });
    out.push(S.text(W / 2, 250, s.sv.best > 1 ? "Best streak x" + s.sv.best : "Arrows and Flip, or tap a plot", "muted", 9));
  }
  function endCard(out, s) {
    var t = Math.min(1, (130 - s.wait) / 16), y = 112 - (1 - E.back(t)) * 30;
    if (s.stars) out.push(S.glow(W / 2, y + 40, 150 + Math.sin(s.t / 12) * 8, C.bloom, 0.55 * t));
    out.push(S.rect(34, y - 2, 212, 84, s.stars ? C.bloom : C.bad, 12));
    out.push(S.rect(36, y, 208, 80, "card", 10));
    out.push(S.text(W / 2, y + 17, s.stars ? "Harvest home!" : "Not quite enough", "fg", 14));
    for (var q = 0; q < 3; q++) star(out, W / 2 - 26 + q * 26, y + 41, q < s.stars ? 10 + Math.sin(s.t / 9 + q) : 9, q < s.stars ? C.bloom : dark ? "#2d4234" : "#c8d6c5");
    out.push(S.text(W / 2, y + 65, s.score + " of " + s.target + " · best streak x" + s.peak, "muted", 9));
  }

  // ---- the bot: a careful gardener. It counts the cards left, as a player may, and never looks at their order ----
  function above(s, r) {
    var n = 0;
    for (var k = 0; k < s.deck.length; k++) if (s.deck[k].rank > r) n++;
    return s.deck.length ? n / s.deck.length : 0;
  }
  // What it would do now: { h: stalk to harvest }, { p: stalk to place on } or {} to flip.
  function think(s) {
    var L = s.lanes, i, l, n, best = -1, bv = -1e9, v;
    if (s.phase === "ready") {
      var r = risk(s), lim = [0.3, 0.25, 0.2];
      // Short harvests first, to raise the streak; after that a stalk comes in when the next flip looks dangerous.
      for (i = 0; i < 3; i++) {
        l = L[i]; n = l.length;
        if (n >= 3 && (s.streak < 3 || r > lim[Math.min(n, 5) - 3] || above(s, tip(l).rank) < 0.15) && worth(l) > bv) { bv = worth(l); best = i; }
      }
      if (best >= 0) return { h: best };
      // With no streak to lose, clear a short stalk that hardly anything can grow.
      if (s.streak < 2) for (i = 0; i < 3; i++) { l = L[i]; if (l.length && l.length < 3 && above(s, tip(l).rank) < 0.12) return { h: i }; }
      return {};
    }
    var any = anyFit(s), c = s.hold;
    for (i = 0; i < 3; i++) {
      l = L[i]; n = l.length;
      if (!any) v = -worth(l) - n;
      else if (!fits(l, c)) continue;
      else if (!n) v = -4 - c.rank / 2;
      else v = tip(l).rank - c.rank + (tip(l).suit === c.suit ? 1.5 : 0);
      if (v > bv) { bv = v; best = i; }
    }
    return { p: best };
  }
  function bot(s) {
    if (s.mode === "menu") return kit.bot.pulse(s, { a: true });
    if (s.phase !== "ready" && s.phase !== "hold") { s.botW = 16; return {}; }
    if (s.botW > 0) { s.botW--; return {}; }
    var d = think(s), to = d.h !== undefined ? d.h : d.p !== undefined ? d.p : s.cur;
    if (to !== s.cur) { s.botW = 8; return (to - s.cur + 3) % 3 === 1 ? { right: true } : { left: true }; }
    s.botW = 14;
    return d.h !== undefined ? { up: true } : { a: true };
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right", "up", "a"],
    action: "Flip / Place",
    pointer: true,
    help: "Flip a card and put it on a lower one to grow a stalk. Harvest stalks of 3 or more before a flip: each one raises your streak. A card that fits nowhere snaps a stalk and ends the streak.",
    start: function (rand, saved) {
      var ok = saved && typeof saved === "object" && !Array.isArray(saved);
      var num = function (v, lo, hi, d) { v = Math.floor(Number(v)); return v >= lo && v <= hi ? v : d; };
      var sv = { lvl: num(ok && saved.lvl, 1, PLOTS, 1), best: num(ok && saved.best, 1, MAXS, 1), st: [0, 0, 0, 0, 0], last: 0 };
      if (ok && Array.isArray(saved.st)) for (var i = 0; i < PLOTS; i++) sv.st[i] = num(saved.st[i], 0, 3, 0);
      sv.last = Math.min(sv.lvl - 1, num(ok && saved.last, 0, PLOTS - 1, sv.lvl - 1));
      var s = { score: 0, over: false, won: false, t: 0, sv: sv, pick: sv.last, progress: 0, mode: "menu", lanes: [[], [], []], deck: [], ghosts: [], grow: [0, 0, 0], streak: 1, cur: 1, phase: "menu", status: "Choose a plot to plant" };
      // A first game goes straight to the first plot; the menu comes once there is something to choose.
      if (sv.lvl < 2) begin(s, 0, rand);
      else kit.music(s, CALM, { tempo: 96, volume: 0.3 });
      return s;
    },
    step: function (s, input, rand) {
      kit.fx.step(s);
      T.step(s);
      s.t++;
      if (s.over) return s;
      var p = input.pointer, tap = p && p.hit, i;
      if (s.mode === "menu") {
        var at = U.pick(s, input, MENU);
        if (at >= 0) {
          if (at < s.sv.lvl) begin(s, at, rand);
          else { kit.sfx(s, "tick", { pitch: 0.6 }); kit.fx.shake(s, 2, 0.15); }
        } else if (input.hit.up || input.hit.down || input.hit.left || input.hit.right) kit.sfx(s, "tick");
        return s;
      }
      s.ghosts = s.ghosts.filter(function (g) { return s.t - g.at < g.life; });
      var lane = -1, onChip = false;
      if (tap && p.y >= 92) {
        for (i = 0; i < 3; i++) if (p.x >= 8 + i * 88 && p.x < 96 + i * 88) lane = i;
        onChip = p.y >= 276;
      }
      if (s.phase === "deal") {
        if (T.done(s, "deal")) { s.phase = "ready"; say(s); }
      } else if (s.phase === "ready") {
        if (input.hit.left) { s.cur = (s.cur + 2) % 3; kit.sfx(s, "tick"); }
        if (input.hit.right) { s.cur = (s.cur + 1) % 3; kit.sfx(s, "tick"); }
        if (lane >= 0) s.cur = lane;
        if ((input.hit.up && s.lanes[s.cur].length) || (lane >= 0 && onChip && s.lanes[lane].length)) { harvest(s, s.cur); say(s); }
        else if (input.hit.a || (tap && p.y < 92 && p.x < 176)) flip(s);
      } else if (s.phase === "flip") {
        if (T.done(s, "flip")) {
          // The cursor starts on the tightest fit, or on the smallest stalk when one must snap.
          var best = -1, score = -99;
          for (i = 0; i < 3; i++) {
            var l = s.lanes[i], v = fits(l, s.hold) ? 100 + (l.length ? tip(l).rank : 0) : -l.length;
            if (v > score) { score = v; best = i; }
          }
          s.cur = best;
          s.phase = "hold";
          if (!anyFit(s)) { kit.sfx(s, "hit", { pitch: 1.3 }); kit.fx.shake(s, 2, 0.2); }
          say(s);
        }
      } else if (s.phase === "hold") {
        if (input.hit.left) { s.cur = (s.cur + 2) % 3; kit.sfx(s, "tick"); }
        if (input.hit.right) { s.cur = (s.cur + 1) % 3; kit.sfx(s, "tick"); }
        if (lane >= 0) { s.cur = lane; place(s, lane); }
        else if (input.hit.a) place(s, s.cur);
      } else if (s.phase === "fly") {
        if (T.done(s, "fly")) land(s);
      } else if (s.phase === "tally") {
        if (--s.wait <= 0) {
          var next = -1;
          for (i = 0; i < 3; i++) if (next < 0 && s.lanes[i].length) next = i;
          if (next >= 0) { harvest(s, next, true); s.wait = 34; }
          else finish(s);
        }
      } else if (s.phase === "done") {
        if (s.stars && s.wait % 30 === 0) kit.fx.burst(s, 50 + ((s.wait * 7) % 180), 90 + ((s.wait * 3) % 60), { colours: [C.bloom, C.leaf2, C.bloom2], count: 14, speed: 2.4, gravity: 0.1, seconds: 0.9 });
        if (--s.wait <= 0) { s.over = true; s.won = s.stars > 0; }
      }
      return s;
    },
    bot: bot,
    draw: function (s) {
      var out = [], i;
      scene(out, s);
      if (s.mode === "menu") { menu(out, s); return kit.fx.draw(s, out); }
      var hold = s.phase === "hold", fit = hold && anyFit(s);
      out.push(S.text(12, 7, "Plot " + (s.plot + 1) + " · " + NAMES[s.plot], C.note, 7.5, "left"));
      out.push(S.text(270, 7, s.met ? "Target " + s.target + " reached" : "Target " + s.target, s.met ? C.fit : C.note, 7.5, "right"));
      for (i = 0; i < 3; i++) stalk(out, s, i, s.lanes[i], i === s.dl ? T.at(s, "drop", 0) : 0);
      for (i = 0; i < 3; i++) laneCards(out, s, i, s.lanes[i], i === s.dl ? T.at(s, "drop", 0) : 0, false);
      // Where the card in hand may go: an arrow on a stalk it fits, a cross on one it would snap.
      if (hold) {
        for (i = 0; i < 3; i++) {
          var lane = s.lanes[i], x = laneX(i), n = lane.length, ok = fits(lane, s.hold);
          var y = slotY(n) + (n ? 0 : OFF), sel = s.cur === i, bob = Math.sin(s.t / 9) * 2;
          if (ok) {
            if (n) out.push(S.rect(x, y, CW, OFF - 2, sel ? C.fit + "88" : C.fit + "40", 6));
            else out.push(S.rect(x, slotY(0), CW, CH, sel ? C.fit + "66" : C.fit + "30", 6.7));
            var ay = (n ? y - 7 : slotY(0) - 7) + (sel ? bob - 2 : 0), aw = sel ? 10 : 6;
            out.push(S.poly(sel ? C.fit : C.fit + "99", [x + CW / 2 - aw, ay, x + CW / 2 + aw, ay, x + CW / 2, ay + aw + 1]));
          } else if (!fit) {
            out.push(S.rect(x - 3, slotY(n - 1) - 3, CW + 6, CH + (n - 1) * OFF + 6, sel ? C.bad + "aa" : C.bad + "44", 9));
            laneCards(out, s, i, lane, 0, false);
            out.push(S.rect(x + 6, slotY(n - 1) - 15, CW - 12, 13, C.bad, 6));
            out.push(S.text(x + CW / 2, slotY(n - 1) - 8.5, sel ? "SNAP?" : "snap", "#ffffff", 8.5));
          } else {
            var cy = slotY(n - 1) - 9;
            out.push(S.line(x + CW / 2 - 4, cy - 4, x + CW / 2 + 4, cy + 4, "muted", 2.5));
            out.push(S.line(x + CW / 2 + 4, cy - 4, x + CW / 2 - 4, cy + 4, "muted", 2.5));
          }
        }
      }
      ghosts(out, s);
      for (i = 0; i < 3; i++) chip(out, s, i);
      panel(out, s);
      deckPile(out, s, DX - (1 - T.at(s, "deal", 1)) * 90);
      // The hand: an empty place, the card turning over, the card held, or the card on its way to a stalk.
      if (s.phase === "flip") {
        var f = T.at(s, "flip"), w = Math.max(2, CW * Math.abs(Math.cos(f * Math.PI)));
        var fx = kit.lerp(DX, HX, f) + CW / 2 - w / 2, fy = TY - Math.sin(f * Math.PI) * 9;
        out.push(S.rect(fx + 2, TY + 4, w, CH, C.shade, 7));
        var turned = K.draw(s.hold, fx, fy, w, CH, { down: f < 0.5, back: C.back });
        for (i = 0; i < turned.length; i++) out.push(turned[i]);
        if (f < 0.5) out.push(S.image("back", fx, fy, w, CH));
      } else if (hold) {
        out.push(S.glow(HX + CW / 2, TY + CH / 2, 58 + Math.sin(s.t / 14) * 3, fit ? C.lamp : C.bad, dark ? 0.5 : 0.7));
        face(out, s.hold, HX, TY + Math.sin(s.t / 14) * 1.5, { lit: true });
      } else if (s.phase === "fly" && s.fly) {
        var g = T.at(s, "fly"), to = slotY(s.fly.n);
        face(out, s.hold, kit.lerp(HX, laneX(s.fly.lane), g), kit.lerp(TY, to, g), {});
      } else {
        out.push(S.rect(HX, TY, CW, CH, dark ? "#ffffff12" : "#00000010", 6.7));
        if (s.phase === "ready") {
          var nudge = Math.sin(s.t / 10) * 2.5;
          out.push(S.poly("a1", [HX - 26 + nudge, TY + 38, HX - 14 + nudge, TY + 30, HX - 14 + nudge, TY + 46]));
          out.push(S.text(HX + CW / 2, TY + 32, "Flip", "fg", 12));
          out.push(S.text(HX + CW / 2, TY + 46, "the deck", "muted", 8));
        }
      }
      if (s.phase === "done") endCard(out, s);
      return kit.fx.draw(s, out);
    },
  };
}
