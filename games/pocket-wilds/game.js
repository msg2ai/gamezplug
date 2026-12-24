// Pocket Wilds, the small edition. An original game by Shrayash Pradhan (https://shrayash.com.np/), MIT licensed.
// Pick a partner, keep moving while it attacks by itself, choose upgrades, evolve twice and beat Boulderback.
function game(ctx) {
  var kit = ctx.kit;
  var shape = kit.shape;
  var W = 320;
  var H = 360;
  var WORLD = 640;
  var BOSS_AT = 100; // seconds until Boulderback arrives
  var MAX_WILD = 34;
  var light = ctx.mode === "light";
  var GRASS = light ? "#9bd07a" : "#2c5540";
  var TUFT = light ? "#7fb95f" : "#3a6b4f";
  var EDGE = light ? "#4f8a4a" : "#17332a";

  // ---- Sprites: the left half of each, as text; the right half is its mirror ----
  function mirror(half, palette) {
    var w = 0;
    half.forEach(function (r) { w = Math.max(w, r.length); });
    return kit.pixel.sprite(half.map(function (r) {
      while (r.length < w) r += ".";
      return r + r.split("").reverse().join("");
    }), palette);
  }
  /** A base sprite with something behind it (a mane, fins, leaves): how a partner's evolved forms are made. */
  function behind(base, back, dx, dy) {
    var out = [];
    for (var y = 0; y < Math.max(back.length, base.length + dy); y++) {
      var row = "";
      for (var x = 0; x < dx + 8; x++) {
        var b = y >= dy && x >= dx ? (base[y - dy] || "").charAt(x - dx) : "";
        row += b && b !== "." ? b : (back[y] || "").charAt(x) || ".";
      }
      out.push(row);
    }
    return out;
  }
  function forms(base, back2, back3, palette) {
    return [mirror(base, palette), mirror(behind(base, back2, 2, 4), palette), mirror(behind(base, back3, 4, 6), palette)];
  }
  var PET = {
    fire: forms(
      ["..oo....", ".oaao...", ".oaboooo", ".obbbbbl", "obbbbbll", "obbwebbl", "obbeebbb", "obcbbbbe", ".obblllm", "..oblllm", "..obblll", "..obbooo", "..ooo..."],
      [".........f", "........fy", ".......ffy", ".......fyy", "......ffyy", "......fyyy", "......fyyy", "", "", ".f", ".ff", "fff", "fyff", "fyyff", ".ffff", "..ff"],
      ["...........f", "..........ff", "....f....ffy", "....ff...fyy", "....fyf.ffyy", ".....ff.fyyy", "........fyyy", "f.......fyyy", "ff......fyyy", "fyf", ".fyf", ".fyyf", "ffyyff", "fyyyff", "fyyyyff", ".fyyyff", "..ffff"],
      { o: "#4a1d1a", b: "#f0703a", a: "#ffb27a", l: "#ffd9a8", c: "#ff9d8a", w: "#ffffff", e: "#2a1216", m: "#7a2e24", f: "#ff4d2e", y: "#ffd34d" }
    ),
    water: forms(
      ["..oo....", ".obbo.oo", ".obboobb", ".obbbbbb", "obbbbbbb", "obbwebbb", "obbeebll", "obbbblle", "oblbllll", ".oblllmm", "..obllll", "..obblll", "..obbooo", "..ooo..."],
      [".........f", "........ff", ".......ffy", ".......fyy", "........fy", "", "", "", "ff", "fyf", "fyyf", "fyf", "ff", ".ff", "..ff"],
      ["...........f", "..........ff", ".........ffy", "....y....fyy", "....yy..ffyy", ".....yy.fyyy", "......y..fyy", "", "ff", "fyff", "fyyff", ".fyyf", "ffyyf", "fyyff", ".fyyf", "..fyyf", "...fff"],
      { o: "#15305a", b: "#3f8fe0", l: "#d8f1ff", w: "#ffffff", e: "#101c36", m: "#2a5a9a", f: "#27c4c9", y: "#b6fff4" }
    ),
    grass: forms(
      ["...nn...", "..nnnn.n", "....nnnn", "...ooooo", "..obbbbb", ".oobbbbb", "owwobbbb", "oweobbbl", ".oobbbll", ".obbbmmm", "..obblll", ".oobblll", ".obobbll", "..oobooo", "....ooo."],
      ["", "", ".........p", "....nn..pp", "...nnnn.pp", "..nn.nnnnn", "", "", "", "n", "nn", "npn", "nnnn", ".nnnn", "npnnn", "nn"],
      ["", "..........pp", ".........ppy", "....nn..ppyy", "...nnnn.pppy", "..nnnnnn.ppp", "..nn...nnnnn", "", "nn", "npn", "nppnn", ".npnnn", "nnnnnn", "npnnn", "nppnnn", ".npnnn", "nnnnnn", ".nn"],
      { o: "#17402a", b: "#5cc46a", l: "#e6f7b0", w: "#ffffff", e: "#13251b", m: "#2f7d46", n: "#2fa35a", p: "#ff8fc0", y: "#ffe27a" }
    ),
  };
  var PETS = [
    { el: "fire", names: ["Embkit", "Pyrovix", "Infernyx"], colour: "#ff7a3a", text: "Strong. Fireballs that burst.", hp: 110, main: "Cinder Spit", side: "Flame Spiral", sideText: "Flames circle you and scorch" },
    { el: "water", names: ["Ripplet", "Torrotter", "Tidalisk"], colour: "#4db4ff", text: "Tough. Jets that go through.", hp: 120, main: "Splash Jet", side: "Tidal Ring", sideText: "A wave that throws monsters back" },
    { el: "grass", names: ["Sproutle", "Thicketail", "Verdrake"], colour: "#6fdc7a", text: "Heals. Leaves that seek.", hp: 100, main: "Seeker Leaves", side: "Thirsty Seeds", sideText: "Drains monsters near you to heal" },
  ];
  var WILD = {
    kindlit: { el: "fire", hp: 13, v: 0.82, dmg: 7, r: 8, xp: 1, from: 0, art: mirror([".......f", "....f.ff", "....ffff", "...ffffy", "..offfyy", ".offyyyy", ".ofyeyyy", ".ofyeyyy", ".offyyee", "..offyyy", "...ooooo"], { o: "#5a1c14", f: "#ff6a3a", y: "#ffc94d", e: "#3a120e" }) },
    puplash: { el: "water", hp: 13, v: 0.82, dmg: 7, r: 8, xp: 1, from: 0, art: mirror([".......o", "......ob", ".oo..obl", "obbooobb", "obbobbbb", "obbobbbb", ".oobebbb", "..obebll", "..obblle", "...obbll", "...ooooo"], { o: "#1b3b66", b: "#56a8ea", l: "#d3efff", e: "#10233f" }) },
    sprigcub: { el: "grass", hp: 13, v: 0.82, dmg: 7, r: 8, xp: 1, from: 0, art: mirror([".gg.....", "gggg...g", ".ggg..gg", "..oooooo", ".obbbbbb", ".obbbbbb", ".obebbbb", ".obebbll", ".obbblle", "..obbbll", "..oooooo"], { o: "#3b2a18", b: "#b98a54", l: "#ecd2a0", g: "#4fbf5a", e: "#20140a" }) },
    cinderpaw: { el: "fire", hp: 20, v: 1.35, dmg: 8, r: 8, xp: 2, from: 25, art: mirror([".o......", ".oo.....", ".obo....", ".obbooff", ".obbbbff", "obbbbbbf", "obyybbbb", "obbyybbb", ".obbbbbe", ".obbffff", "..obbbbb", "..of.off"], { o: "#1e1420", b: "#5b4257", f: "#ff6a3a", y: "#ffe04d", e: "#ff9d8a" }) },
    slingtusk: { el: "rock", hp: 26, v: 0.65, dmg: 9, r: 9, xp: 3, from: 45, art: mirror(["..oo....", ".obbo...", ".obboooo", "..obbbbb", ".obbbbbb", ".obebbbb", ".obebbbb", ".obbbppp", "wobbbpee", "wwobbppp", ".wwobbbb", "..oboooo", "..ooo..."], { o: "#33241c", b: "#97705a", p: "#d9a98c", w: "#fff4dc", e: "#1c120d" }) },
    pebblion: { el: "rock", hp: 64, v: 0.55, dmg: 13, r: 11, xp: 5, from: 60, art: mirror(["...oo.oo", ".oorroor", "orrrorrr", "orroobbb", ".orobbbb", "orrobbbb", "orobebbb", "ororebbb", ".orobbbe", "orrobbbb", "orrroobb", ".ooorroo", "..obboo.", "..oooo.."], { o: "#2b2d38", r: "#8d93a8", b: "#cfc6b0", e: "#23202a" }) },
  };
  var KINDS = ["kindlit", "puplash", "sprigcub", "cinderpaw", "slingtusk", "pebblion"];
  var BOSS = { el: "rock", hp: 1000, v: 0.7, dmg: 20, r: 26, xp: 0, art: mirror([
    ".........ooo", ".....ooooggr", "....orrrrggg", "...orrgrrrgg", "..orrgggrrrr", "..orrrgrrrrr", ".orrrrrrrrdd", ".orrdrrrrddo", "orrrddooooob", "orrrdobbbbbb", "orrdobbbbbbb", "orrdobyybbbb", ".ordobbyybbb", ".orrobbbbbbo", "..oorobbbooo", ".obbooobwobb", "obbbbooowooo", "obbbbdoobbbb", "obdbdo.ooooo", ".oooooobbboo", "......ooooo.",
  ], { o: "#23252e", r: "#7f8699", d: "#5a6072", g: "#5fae5a", b: "#b99a76", y: "#ffd34d", w: "#ffffff" }) };
  var BEATS = { fire: "grass", water: "fire", grass: "water" };
  var CARDS = {
    main: { icon: "a1", max: 6 },
    side: { icon: "a2", max: 5 },
    power: { icon: "#ff7a5a", max: 5, name: "Power Up", text: "+20% damage" },
    focus: { icon: "#c08cff", max: 5, name: "Focus", text: "Attack 12% faster" },
    hide: { icon: "#ff8fb0", max: 5, name: "Thick Skin", text: "+25 max HP, heal 40" },
    paws: { icon: "#5fd4ff", max: 3, name: "Fleet Paws", text: "Move 12% faster" },
    pull: { icon: "#ffe27a", max: 3, name: "Treasure Pull", text: "Collect from further away" },
  };
  var CARD_IDS = ["main", "side", "power", "focus", "hide", "paws", "pull"];
  var BOXES = [0, 1, 2].map(function (i) { return { x: 14, y: 72 + i * 92, w: W - 28, h: 82 }; });

  // ---- Rules ----
  function start() {
    var s = { score: 0, over: false, won: false, level: 1, progress: 0, mode: "partner", cur: 0, wait: 0, opts: [0, 1, 2], t: 0 };
    s.time = BOSS_AT;
    s.status = "Choose your partner";
    s.p = { x: WORLD / 2, y: WORLD / 2, hp: 100, max: 100, inv: 0, dash: 0, rest: 0, dx: 1, dy: 0, moving: false };
    s.pet = 0;
    s.form = 0;
    s.have = { main: 1, side: 0, power: 0, focus: 0, hide: 0, paws: 0, pull: 0 };
    s.xp = 0;
    s.wild = [];
    s.shots = [];
    s.rocks = [];
    s.gems = [];
    s.cool = { main: 20, side: 60, spawn: 30 };
    s.ring = null;
    s.links = [];
    s.boss = null;
    kit.music(s, ["E4 G4 A4 B4:2 A4 G4 E4 D4 E4 G4 A4:2 E4:2 - D4 E4 G4 B4:2 A4 G4 A4 E4 D4 E4:3 -:2", "~triangle A2:2 E3:2 G2:2 D3:2 A2:2 E3:2 G2:2 A2:2"], { tempo: 132, wave: "square", volume: 0.18 });
    return s;
  }
  function need(level) { return 4 + level * 4; }
  function power(s) { return (1 + 0.2 * s.have.power) * (1 + 0.25 * s.form); }
  function pace(s) { return Math.pow(0.88, s.have.focus); }
  function petName(s) { return PETS[s.pet].names[s.form]; }
  function kindOf(e) { return e.k === "boss" ? BOSS : WILD[e.k]; }
  function cardName(s, id) { return id === "main" ? PETS[s.pet].main : id === "side" ? PETS[s.pet].side : CARDS[id].name; }
  function cardText(s, id) {
    if (id === "main") return "More " + (s.pet === 1 ? "jets" : s.pet === 2 ? "leaves" : "fireballs") + " and more damage";
    if (id === "side") return s.have.side ? "Stronger, and more often" : PETS[s.pet].sideText;
    return CARDS[id].text;
  }

  /** Moves the choice with the keys or a tap; returns the box that was chosen, or -1. */
  function choose(s, input) {
    s.wait++;
    if (input.hit.up || input.hit.left) s.cur = (s.cur + s.opts.length - 1) % s.opts.length;
    if (input.hit.down || input.hit.right) s.cur = (s.cur + 1) % s.opts.length;
    if (s.wait < 24) return -1; // so that a dash pressed as the cards appear picks nothing
    for (var i = 0; i < s.opts.length; i++) if (input.pointer.hit && kit.pointer.inside(input.pointer, BOXES[i])) return (s.cur = i);
    return input.hit.a ? s.cur : -1;
  }
  function begin(s, i) {
    s.pet = i;
    s.p.hp = s.p.max = PETS[i].hp;
    s.mode = "play";
    s.status = "Boulderback is coming. Get stronger!";
    kit.sfx(s, "power");
  }
  function take(s, id) {
    s.have[id]++;
    if (id === "hide") {
      s.p.max += 25;
      s.p.hp = Math.min(s.p.max, s.p.hp + 40);
    }
    s.mode = "play";
    s.p.inv = Math.max(s.p.inv, 40);
    kit.sfx(s, "blip");
  }
  function levelUp(s, rand) {
    s.xp -= need(s.level);
    s.level++;
    kit.sfx(s, "power");
    if ((s.level === 4 || s.level === 8) && s.form < 2) {
      var was = petName(s);
      s.form++;
      s.p.max += 20;
      s.p.hp = s.p.max;
      s.status = was + " evolved into " + petName(s) + "!";
      kit.fx.burst(s, s.p.x, s.p.y, { colours: [PETS[s.pet].colour, "#ffffff"], count: 36, speed: 3, seconds: 1 });
    }
    var left = CARD_IDS.filter(function (id) { return s.have[id] < CARDS[id].max; });
    if (!left.length) return;
    s.opts = kit.shuffle(rand, left).slice(0, 3);
    s.cur = 0;
    s.wait = 0;
    s.mode = "level";
  }

  function nearest(s, x, y, reach, skip) {
    var best = null, bd = reach;
    s.wild.forEach(function (e) {
      if (e.hp <= 0 || (skip && skip.indexOf(e) >= 0)) return;
      var d = kit.dist(x, y, e.x, e.y) - kindOf(e).r;
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  }
  function hurt(s, e, dmg, push) {
    var el = PETS[s.pet].el, k = kindOf(e);
    var good = BEATS[el] === k.el;
    dmg *= power(s) * (good ? 1.5 : BEATS[k.el] === el ? 0.75 : 1) * (e.act === "stun" ? 2 : 1);
    e.hp -= dmg;
    kit.fx.pop(s, e.x, e.y - k.r - 4, Math.max(1, Math.round(dmg)), { colour: good || e.act === "stun" ? (light ? "#8a2500" : "#ffe066") : light ? "#1c2b16" : "#ffffff", size: good ? 11 : 9, seconds: 0.45, rise: 12 });
    if (push && e.k !== "boss") {
      var d = kit.dist(e.x, e.y, s.p.x, s.p.y) || 1;
      e.x += ((e.x - s.p.x) / d) * push;
      e.y += ((e.y - s.p.y) / d) * push;
    }
  }
  function hit(s, dmg) {
    var p = s.p;
    if (p.inv > 0 || p.dash > 0) return;
    p.hp -= dmg;
    p.inv = 40;
    kit.fx.shake(s, 4);
    kit.fx.burst(s, p.x, p.y, { colour: "#ff5a5a", count: 8 });
    kit.sfx(s, "hit");
  }

  function movePlayer(s, input) {
    var p = s.p;
    var dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (!dx && !dy && input.pointer.down) { // hold a finger on the board: walk towards it
      var c = camera(s);
      dx = input.pointer.x + c.x - p.x;
      dy = input.pointer.y + c.y - p.y;
      if (Math.abs(dx) + Math.abs(dy) < 10) dx = dy = 0;
    }
    var d = Math.sqrt(dx * dx + dy * dy);
    p.moving = d > 0;
    if (d) { p.dx = dx / d; p.dy = dy / d; }
    if (p.rest > 0) p.rest--;
    if (p.inv > 0) p.inv--;
    if (input.hit.a && !p.rest) {
      p.dash = 11;
      p.rest = 110;
      kit.sfx(s, "jump");
      kit.fx.burst(s, p.x, p.y + 8, { colour: PETS[s.pet].colour, count: 10, speed: 1.5 });
    }
    var v = 1.75 * (1 + 0.12 * s.have.paws);
    if (p.dash > 0) { p.dash--; v *= 3.2; } else if (!d) v = 0;
    p.x = kit.clamp(p.x + p.dx * v, 12, WORLD - 12);
    p.y = kit.clamp(p.y + p.dy * v, 12, WORLD - 12);
    if (s.pet === 2) p.hp = Math.min(p.max, p.hp + 0.012);
  }

  function attack(s) {
    var p = s.p, n = s.have.main, el = PETS[s.pet].el, i, e;
    if (--s.cool.main <= 0 && (e = nearest(s, p.x, p.y, 190))) {
      var a = Math.atan2(e.y - p.y, e.x - p.x);
      var count = 1 + Math.floor(n / 2);
      for (i = 0; i < count; i++) {
        var b = a + (i - (count - 1) / 2) * (el === "grass" ? 0.7 : 0.24);
        var v = el === "fire" ? 3.6 : el === "water" ? 4.4 : 3;
        s.shots.push({ x: p.x, y: p.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: el === "grass" ? 110 : 60, dmg: (el === "fire" ? 11 : el === "water" ? 6.5 : 7) + n * 1.6, through: el === "water" ? 2 : 0, seen: [] });
      }
      s.cool.main = (el === "fire" ? 40 : el === "water" ? 38 : 40) * pace(s);
      kit.sfx(s, "shoot", { pitch: 1.3 });
    }
    s.shots = s.shots.filter(function (q) {
      if (el === "grass") {
        var to = nearest(s, q.x, q.y, 130);
        if (to) {
          var d = kit.dist(q.x, q.y, to.x, to.y) || 1;
          q.vx = kit.lerp(q.vx, ((to.x - q.x) / d) * 3.6, 0.14);
          q.vy = kit.lerp(q.vy, ((to.y - q.y) / d) * 3.6, 0.14);
        }
      }
      q.x += q.vx;
      q.y += q.vy;
      var e = nearest(s, q.x, q.y, 5, q.seen);
      if (e) {
        hurt(s, e, q.dmg, 3);
        if (el === "fire") {
          kit.fx.burst(s, q.x, q.y, { colours: ["#ff6a3a", "#ffd34d"], count: 8, seconds: 0.35 });
          s.wild.forEach(function (o) { if (o !== e && kit.dist(o.x, o.y, q.x, q.y) < 36 + kindOf(o).r) hurt(s, o, q.dmg * 0.6, 5); });
        }
        q.seen.push(e);
        if (q.through-- <= 0) return false;
      }
      return --q.life > 0;
    });
    s.links = s.links.filter(function (l) { return --l.life > 0; });
    if (s.ring && ++s.ring.t > 24) s.ring = null;
    n = s.have.side;
    if (!n) return;
    if (el === "fire") { // flames that circle: a monster is scorched at most every 24 steps
      flames(s).forEach(function (f) {
        s.wild.forEach(function (e) {
          if (!(e.burn > s.t) && kit.dist(e.x, e.y, f.x, f.y) < 7 + kindOf(e).r) { e.burn = s.t + 24; hurt(s, e, 5 + n * 2, 4); }
        });
      });
    } else if (--s.cool.side <= 0) {
      if (el === "water") {
        var r = 56 + n * 9;
        s.ring = { x: p.x, y: p.y, r: r, t: 0 };
        s.wild.forEach(function (e) { if (kit.dist(e.x, e.y, p.x, p.y) < r + kindOf(e).r) hurt(s, e, 8 + n * 4, 26); });
        s.cool.side = 170 * pace(s);
        kit.sfx(s, "power", { pitch: 0.7 });
      } else {
        var used = [];
        for (i = 0; i < 1 + n && (e = nearest(s, p.x, p.y, 95, used)); i++) {
          used.push(e);
          hurt(s, e, 6 + n * 2, 0);
          s.links.push({ x: e.x, y: e.y, life: 14 });
          p.hp = Math.min(p.max, p.hp + 0.7);
        }
        s.cool.side = 62 * pace(s);
      }
    }
  }
  function flames(s) {
    var n = 1 + s.have.side, out = [];
    for (var i = 0; i < n; i++) {
      var a = s.t * 0.055 + (i / n) * Math.PI * 2;
      out.push({ x: s.p.x + Math.cos(a) * 40, y: s.p.y + Math.sin(a) * 40 });
    }
    return out;
  }

  function place(s, rand) {
    var x = 0, y = 0;
    for (var i = 0; i < 16; i++) {
      var a = rand() * Math.PI * 2;
      x = s.p.x + Math.cos(a) * 215;
      y = s.p.y + Math.sin(a) * 215;
      if (x > 10 && y > 10 && x < WORLD - 10 && y < WORLD - 10) break;
    }
    return { x: kit.clamp(x, 10, WORLD - 10), y: kit.clamp(y, 10, WORLD - 10) };
  }
  function spawn(s, rand) {
    var sec = s.t / 60, at;
    if (!s.boss && sec >= BOSS_AT) {
      at = place(s, rand);
      s.boss = { k: "boss", x: at.x, y: at.y, hp: BOSS.hp, max: BOSS.hp, act: "walk", n: 130, turns: 0 };
      s.wild.push(s.boss);
      s.status = "Boulderback! Dodge its roll";
      kit.fx.shake(s, 8, 0.8);
      kit.sfx(s, "boom");
    }
    if (--s.cool.spawn > 0 || s.wild.length >= MAX_WILD) return;
    s.cool.spawn = s.boss ? 95 : Math.max(20, 62 - sec * 0.45);
    var ready = KINDS.filter(function (k) { return WILD[k].from <= sec; });
    var k = kit.pick(rand, ready);
    if (k === "pebblion" && rand() < 0.5) k = kit.pick(rand, ready);
    at = place(s, rand);
    var hp = WILD[k].hp * (1 + sec / 75);
    s.wild.push({ k: k, x: at.x, y: at.y, hp: hp, max: hp, n: 90 });
  }

  function bossTurn(s, e, dx, dy, d) {
    e.n--;
    if (e.act === "walk") {
      e.x += (dx / d) * BOSS.v;
      e.y += (dy / d) * BOSS.v;
      if (e.n <= 0) {
        if (++e.turns % 2 === 0) { // every other turn it throws stones first
          for (var i = 0; i < 10; i++) s.rocks.push({ x: e.x, y: e.y, vx: Math.cos(i * 0.628) * 1.7, vy: Math.sin(i * 0.628) * 1.7, life: 150, dmg: 11 });
          kit.sfx(s, "boom", { pitch: 1.4 });
        }
        e.act = "aim";
        e.ax = dx / d;
        e.ay = dy / d;
        e.n = 55;
      }
    } else if (e.act === "aim") {
      if (e.n > 18) { e.ax = dx / d; e.ay = dy / d; } // the last moments are fixed: step aside
      if (e.n <= 0) { e.act = "roll"; e.n = 170; kit.sfx(s, "jump", { pitch: 0.5 }); }
    } else if (e.act === "roll") {
      e.x += e.ax * 4.4;
      e.y += e.ay * 4.4;
      if (e.x < 28 || e.y < 28 || e.x > WORLD - 28 || e.y > WORLD - 28 || e.n <= 0) {
        e.act = "stun";
        e.n = 130;
        s.status = "It is dazed: double damage!";
        kit.fx.shake(s, 9);
        kit.sfx(s, "boom");
      }
    } else if (e.n <= 0) {
      e.act = "walk";
      e.n = 110;
      s.status = "Boulderback! Dodge its roll";
    }
    e.x = kit.clamp(e.x, 26, WORLD - 26);
    e.y = kit.clamp(e.y, 26, WORLD - 26);
  }
  function moveWild(s) {
    var p = s.p;
    s.wild.forEach(function (e, i) {
      var k = kindOf(e);
      var dx = p.x - e.x, dy = p.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (e.k === "boss") bossTurn(s, e, dx, dy, d);
      else {
        var v = k.v;
        if (e.k === "slingtusk") { // keeps its distance and throws
          if (d < 120) v = d < 90 ? -0.5 : 0;
          if (d < 170 && --e.n <= 0) {
            e.n = 130;
            s.rocks.push({ x: e.x, y: e.y, vx: (dx / d) * 2, vy: (dy / d) * 2, life: 120, dmg: k.dmg });
          }
        }
        e.x += (dx / d) * v;
        e.y += (dy / d) * v;
        for (var j = 0; j < i; j++) { // monsters keep apart
          var o = s.wild[j], gap = k.r + kindOf(o).r, ox = e.x - o.x, oy = e.y - o.y;
          if (Math.abs(ox) >= gap || Math.abs(oy) >= gap) continue;
          var od = Math.sqrt(ox * ox + oy * oy) || 1;
          if (od < gap) { e.x += (ox / od) * 0.8; e.y += (oy / od) * 0.8; }
        }
        e.x = kit.clamp(e.x, 8, WORLD - 8);
        e.y = kit.clamp(e.y, 8, WORLD - 8);
      }
      if (e.act !== "stun" && d < k.r + 7) hit(s, k.dmg);
    });
    s.rocks = s.rocks.filter(function (q) {
      q.x += q.vx;
      q.y += q.vy;
      if (kit.dist(q.x, q.y, p.x, p.y) < 11) { hit(s, q.dmg); return false; }
      return --q.life > 0;
    });
  }
  function collect(s) {
    var p = s.p, reach = 34 * (1 + 0.5 * s.have.pull);
    s.wild = s.wild.filter(function (e) {
      if (e.hp > 0) return true;
      var k = kindOf(e);
      kit.fx.burst(s, e.x, e.y, { colours: ["#ffffff", k.el === "fire" ? "#ff7a3a" : k.el === "water" ? "#4db4ff" : k.el === "grass" ? "#6fdc7a" : "#b8b2a4"], count: e.k === "boss" ? 40 : 7, seconds: 0.4 });
      if (e.k === "boss") return false;
      s.score += k.xp * 10;
      s.gems.push({ x: e.x, y: e.y, xp: k.xp });
      if (s.gems.length > 70) s.gems[1].xp += s.gems.shift().xp;
      return false;
    });
    s.gems = s.gems.filter(function (g) {
      var d = kit.dist(g.x, g.y, p.x, p.y);
      if (d < 12) {
        s.xp += g.xp;
        kit.sfx(s, "tick", { pitch: 1.5 });
        return false;
      }
      if (d < reach) { g.x += ((p.x - g.x) / d) * 3.6; g.y += ((p.y - g.y) / d) * 3.6; }
      return true;
    });
  }

  function step(s, input, rand) {
    kit.fx.step(s);
    var got;
    if (s.mode !== "play") {
      got = choose(s, input);
      if (got >= 0) {
        if (s.mode === "partner") begin(s, got);
        else take(s, s.opts[got]);
      }
      return s;
    }
    s.t++;
    movePlayer(s, input);
    spawn(s, rand);
    moveWild(s);
    attack(s);
    collect(s);
    s.time = s.boss ? undefined : Math.max(0, BOSS_AT - Math.floor(s.t / 60));
    if (s.boss && s.boss.hp <= 0) {
      s.over = s.won = true;
      s.score += 1000 + Math.max(0, Math.round(s.p.hp)) * 5;
      s.status = petName(s) + " beat Boulderback!";
      kit.sfx(s, "win");
    } else if (s.p.hp <= 0) {
      s.p.hp = 0;
      s.over = true;
      s.status = petName(s) + " fainted";
      kit.sfx(s, "lose");
    } else if (s.xp >= need(s.level)) levelUp(s, rand);
    s.progress = Math.min(1, s.xp / need(s.level));
    return s;
  }

  // ---- Drawing ----
  function camera(s) {
    return { x: kit.clamp(s.p.x - W / 2, -18, WORLD + 18 - W), y: kit.clamp(s.p.y - H / 2, -18, WORLD + 18 - H) };
  }
  function centred(sp, x, y, scale) {
    var out = kit.pixel.draw(sp, x - (sp.w * scale) / 2, y - (sp.h * scale) / 2, { scale: scale });
    out.forEach(function (q) { q[4] += 0.4; }); // rows overlap a little, so no seams show when the board is scaled
    return out;
  }
  function noise(a, b) {
    var f = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return f - Math.floor(f);
  }
  function meadow(out, c) {
    out.push(shape.rect(0, 0, W, H, EDGE), shape.rect(-c.x, -c.y, WORLD, WORLD, GRASS, 10));
    for (var gx = Math.max(0, Math.floor(c.x / 40)); gx < 16 && gx * 40 < c.x + W; gx++) {
      for (var gy = Math.max(0, Math.floor(c.y / 40)); gy < 16 && gy * 40 < c.y + H; gy++) {
        var n = noise(gx, gy), x = Math.round(gx * 40 + 6 + n * 26 - c.x), y = Math.round(gy * 40 + 6 + noise(gy, gx + 9) * 26 - c.y);
        if (n < 0.6) out.push(shape.rect(x, y, 2, 5, TUFT), shape.rect(x + 3, y - 2, 2, 7, TUFT), shape.rect(x + 6, y + 1, 2, 4, TUFT));
        else if (n > 0.86) {
          var petal = n > 0.93 ? "#ffd9e8" : "#ffe89a";
          out.push(shape.rect(x - 2, y, 6, 2, petal), shape.rect(x, y - 2, 2, 6, petal), shape.rect(x, y, 2, 2, "#e08a3a"));
        }
      }
    }
  }
  function drawPanel(s, out) {
    var first = s.mode === "partner";
    out.push(shape.rect(0, 0, W, H, first ? "bg" : light ? "#ffffffb0" : "#000000a0"));
    out.push(shape.rect(14, 12, W - 28, 50, "card", 8));
    out.push(shape.text(W / 2, 29, first ? "Choose your partner" : "Level " + s.level, "fg", 16), shape.text(W / 2, 49, first ? "It attacks by itself. You do the dodging." : "Choose one upgrade", "muted", 11));
    s.opts.forEach(function (id, i) {
      var b = BOXES[i], on = s.cur === i, mid = b.y + b.h / 2;
      out.push(shape.rect(b.x, b.y, b.w, b.h, on ? "a1" : "line", 10), shape.rect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, "card", 8));
      var name, text, more;
      if (first) {
        var pet = PETS[id];
        out.push.apply(out, centred(PET[pet.el][0], b.x + 42, mid, 3));
        name = pet.names[0];
        text = pet.text;
        more = "Beats " + BEATS[pet.el] + " types";
      } else {
        out.push(shape.circle(b.x + 42, mid, 21, CARDS[id].icon), shape.text(b.x + 42, mid, s.have[id] + 1, id === "main" || id === "side" ? "ink" : "#1a1420", 18));
        name = cardName(s, id);
        text = cardText(s, id);
        more = s.have[id] ? "Level " + (s.have[id] + 1) + " of " + CARDS[id].max : "New";
      }
      out.push(shape.text(b.x + 78, mid - 20, name, "fg", 15, "left"), shape.text(b.x + 78, mid + 1, text, "fg", 11, "left"), shape.text(b.x + 78, mid + 20, more, "muted", 11, "left"));
    });
    return out;
  }
  function draw(s) {
    var out = [];
    if (s.mode === "partner" && !s.wait) { // behind the Play button: the partners and the boss, no words
      meadow(out, { x: 160, y: 140 });
      out.push.apply(out, centred(BOSS.art, W / 2, 300, 4));
      PETS.forEach(function (q, i) { out.push.apply(out, centred(PET[q.el][0], 64 + i * 96, 70, 3.4)); });
      return out;
    }
    if (s.mode === "partner") return kit.fx.draw(s, drawPanel(s, out));
    var c = camera(s), p = s.p, colour = PETS[s.pet].colour, el = PETS[s.pet].el;
    meadow(out, c);
    var world = [];
    s.gems.forEach(function (g) {
      var r = g.xp > 2 ? 5 : 3.5;
      world.push(shape.poly("#143a5a", [g.x, g.y - r - 1.5, g.x + r + 1, g.y, g.x, g.y + r + 1.5, g.x - r - 1, g.y]), shape.poly(g.xp > 2 ? "#ffd34d" : "#7df0ff", [g.x, g.y - r, g.x + r - 0.5, g.y, g.x, g.y + r, g.x - r + 0.5, g.y]));
    });
    if (s.boss && s.boss.act === "aim") world.push(shape.line(s.boss.x, s.boss.y, s.boss.x + s.boss.ax * 420, s.boss.y + s.boss.ay * 420, "#ff4d4d55", 46));
    if (s.ring) world.push(shape.circle(s.ring.x, s.ring.y, s.ring.r * kit.ease.out(s.ring.t / 24), "#7fd8ff50"));
    s.links.forEach(function (l) { world.push(shape.line(p.x, p.y, l.x, l.y, "#d6ff8a", 2)); });
    // Everyone, from the back of the meadow to the front.
    s.wild.concat([p]).filter(function (e) {
      return e.x > c.x - 34 && e.x < c.x + W + 34 && e.y > c.y - 40 && e.y < c.y + H + 40;
    }).sort(function (a, b) { return a.y - b.y; }).forEach(function (e) {
      var me = e === p, sp = me ? PET[el][s.form] : kindOf(e).art;
      var scale = me ? [1.5, 1.45, 1.45][s.form] : e.k === "boss" ? 2.6 : e.k === "pebblion" ? 1.6 : 1.3;
      var bob = me && !p.moving ? 0 : Math.abs(Math.sin(s.t * 0.17 + (me ? 0 : e.max * 7))) * 2;
      if (e.act === "stun") bob = 0;
      if (e.act === "roll") bob = Math.abs(Math.sin(s.t * 0.5)) * 7;
      world.push(shape.circle(e.x, e.y + (sp.h * scale) / 2 - 1, sp.w * scale * 0.3, "#00000038"));
      if (me && p.dash > 0) world.push(shape.glow(p.x, p.y, 26, colour, 0.8));
      if (!me || !(p.inv > 0 && p.inv % 20 > 13)) world.push.apply(world, centred(sp, e.x, e.y - bob, scale));
      if (e.act === "stun") for (var i = 0; i < 3; i++) world.push(shape.circle(e.x + Math.cos(s.t * 0.08 + i * 2.1) * 22, e.y - 34 + Math.sin(s.t * 0.08 + i * 2.1) * 6, 3, "#ffe066"));
      if (me) world.push(shape.rect(p.x - 16, p.y + 19, 32, 8.5, "#10141c", 2), shape.rect(p.x - 15, p.y + 20, 30 * (p.hp / p.max), 3, p.hp < p.max * 0.35 ? "#ff5a5a" : "#6fe07a"), shape.rect(p.x - 15, p.y + 25, 30 * (1 - p.rest / 110), 1.5, "#ffffff"));
    });
    s.shots.forEach(function (q) {
      if (el === "fire") world.push(shape.circle(q.x, q.y, 5.5, "#d8321e"), shape.circle(q.x, q.y, 3.5, "#ffd34d"));
      else if (el === "water") world.push(shape.line(q.x - q.vx * 2.4, q.y - q.vy * 2.4, q.x, q.y, "#1f6fd0", 6), shape.circle(q.x, q.y, 3.5, "#d8f6ff"));
      else world.push(shape.poly("#155c30", [q.x + q.vx * 2.2, q.y + q.vy * 2.2, q.x - q.vy * 1.3, q.y + q.vx * 1.3, q.x - q.vx * 2, q.y - q.vy * 2, q.x + q.vy * 1.3, q.y - q.vx * 1.3]), shape.line(q.x - q.vx, q.y - q.vy, q.x + q.vx, q.y + q.vy, "#c8ff9a", 1.5));
    });
    if (el === "fire" && s.have.side) flames(s).forEach(function (f) { world.push(shape.circle(f.x, f.y, 7, "#e2432a"), shape.circle(f.x, f.y + 1, 4, "#ffd34d")); });
    s.rocks.forEach(function (q) { world.push(shape.circle(q.x, q.y, 5.5, "#2b2d38"), shape.circle(q.x, q.y, 4, "#d8d2c2")); });
    shift(kit.fx.draw(s, world), -c.x, -c.y, out);
    // The panel at the top: health, and the boss's.
    out.push(shape.rect(8, 8, 118, 28, "card", 6), shape.text(15, 17, petName(s), "fg", 11, "left"), shape.text(119, 17, Math.ceil(p.hp) + "/" + p.max, "fg", 10, "right"));
    out.push.apply(out, shape.bar(15, 26, 104, 5, p.hp / p.max, p.hp < p.max * 0.35 ? "#ff5a5a" : "#4fc46a"));
    if (s.boss) {
      out.push(shape.rect(40, H - 36, W - 80, 28, "card", 6), shape.text(W / 2, H - 27, "Boulderback", "fg", 11));
      out.push.apply(out, shape.bar(48, H - 18, W - 96, 5, s.boss.hp / s.boss.max, "#ff7a3a"));
      if (s.boss.x < c.x || s.boss.x > c.x + W || s.boss.y < c.y || s.boss.y > c.y + H) {
        out.push(shape.circle(kit.clamp(s.boss.x - c.x, 14, W - 14), kit.clamp(s.boss.y - c.y, 48, H - 50), 9, "#ff4d4d"), shape.text(kit.clamp(s.boss.x - c.x, 14, W - 14), kit.clamp(s.boss.y - c.y, 48, H - 50), "!", "#ffffff", 13));
      }
    }
    return s.mode === "level" ? drawPanel(s, out) : out;
  }
  /** World shapes moved to where the camera sees them, added to out. */
  function shift(list, dx, dy, out) {
    list.forEach(function (q) {
      var k = q[0], i;
      if (k === "poly") for (i = 2; i < q.length; i += 2) { q[i] += dx; q[i + 1] += dy; }
      else { q[1] += dx; q[2] += dy; }
      if (k === "line") { q[3] += dx; q[4] += dy; }
      out.push(q);
    });
  }

  // ---- The bot: keeps away from monsters, collects gems and steps out of the boss's roll ----
  function bot(s) {
    if (s.mode !== "play") {
      var order = ["main", "side", "power", "focus", "hide", "paws", "pull"], want = 0;
      if (s.mode === "level") s.opts.forEach(function (id, i) { if (order.indexOf(id) < order.indexOf(s.opts[want])) want = i; });
      if (s.wait < 26) return {};
      return kit.bot.pulse(s, s.cur === want ? { a: true } : { down: true });
    }
    var p = s.p, x = 0, y = 0, near = 0;
    s.wild.concat(s.rocks).forEach(function (e) {
      var r = e.k ? kindOf(e).r : 6, d = Math.max(4, kit.dist(e.x, e.y, p.x, p.y) - r);
      if (d > 85) return;
      if (d < 16) near++;
      x += ((p.x - e.x) / d) * (60 / d);
      y += ((p.y - e.y) / d) * (60 / d);
    });
    x += 900 / (p.x * p.x / 40 + 20) - 900 / ((WORLD - p.x) * (WORLD - p.x) / 40 + 20);
    y += 900 / (p.y * p.y / 40 + 20) - 900 / ((WORLD - p.y) * (WORLD - p.y) / 40 + 20);
    var gem = null, gd = 260;
    s.gems.forEach(function (g) { var d = kit.dist(g.x, g.y, p.x, p.y); if (d < gd) { gd = d; gem = g; } });
    if (gem) { x += ((gem.x - p.x) / gd) * 2.2; y += ((gem.y - p.y) / gd) * 2.2; }
    var b = s.boss, bd = b ? kit.dist(b.x, b.y, p.x, p.y) : 0;
    if (bd > 150) { x += ((b.x - p.x) / bd) * 4; y += ((b.y - p.y) / bd) * 4; }
    if (b && (b.act === "aim" || b.act === "roll")) { // sideways, out of its path
      var side = (p.x - b.x) * -b.ay + (p.y - b.y) * b.ax >= 0 ? 1 : -1;
      x += -b.ay * side * 9;
      y += b.ax * side * 9;
      if (b.act === "roll" && kit.dist(b.x, b.y, p.x, p.y) < 90) near = 3;
    }
    return { left: x < -0.5, right: x > 0.5, up: y < -0.5, down: y > 0.5, a: near > 1 && !p.rest && s.t % 2 === 0 };
  }

  return {
    width: W,
    height: H,
    controls: ["left", "up", "down", "right", "a"],
    action: "Dash",
    pointer: true,
    help: "Move with the arrows or by holding a finger on the board. Attacks are automatic; Dash dodges.",
    start: start,
    step: step,
    draw: draw,
    bot: bot,
  };
}
