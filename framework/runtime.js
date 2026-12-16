// The game runtime: runs a game.js in a page. A game is `function game(ctx)` that returns its size, its controls and
// three pure functions, start(rand), step(state, input, rand) and draw(state) (framework/README.md). The runtime owns
// everything else: the frame loop (60 steps a second), the keyboard and the touch pad, the painting, and the reusable
// components around the board: score, best score, level, lives, timer, progress bar, status line, pause, restart and
// the way back to the directory, and the sounds, the music and the screen shake a game asks for with kit.sfx,
// kit.music and kit.fx. A game never touches the page, a timer, the clock or the network.
//
// Adapted from the BizPlug activities runtime (github.com/msg2ai/bizplug-plugins, activities/runtime.js, MIT), so a
// BizPlug game runs here unchanged.
//
//   GamesRuntime.instance(factory, mode)   the game's object, checked, or null
//   GamesRuntime.svg(shapes)               what draw returned, as SVG markup (pure: also runs in Node)
//   GamesRuntime.player(el, options)       a playable game in an element; returns { destroy, restart }
//                                         options.root: an element around the parts, when a layout moves them
(function (root) {
  "use strict";

  var kit = root.GamesKit;
  var TOKENS = { fg: 1, muted: 1, a1: 1, a2: 1, bg: 1, ink: 1, card: 1, card2: 1, line: 1 };
  var PAD = ["left", "up", "down", "right", "a"];
  var HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  var MAX_SHAPES = 4000;

  function h(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }
  function colour(c) {
    c = String(c || "");
    if (TOKENS[c]) return "var(--" + c + ")";
    return HEX.test(c) ? c : "";
  }
  /** A colour at `k` times its own opacity, for the end of a glow: hex colours; anything else fades to clear. */
  function faded(c, k) {
    var m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (!m || m[1].length === 5 || m[1].length === 7) return "rgba(0,0,0,0)";
    var x = m[1];
    if (x.length < 6) x = x.replace(/./g, "$&$&");
    var a = (x.length === 8 ? parseInt(x.slice(6), 16) / 255 : 1) * k;
    return "rgba(" + parseInt(x.slice(0, 2), 16) + "," + parseInt(x.slice(2, 4), 16) + "," + parseInt(x.slice(4, 6), 16) + "," + Math.round(a * 1000) / 1000 + ")";
  }
  /** A seeded random number generator (mulberry32): the game's only randomness, so a run can be replayed. */
  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** The game's object for this mode, with its size and controls cleaned, or null when it does not start. */
  function instance(factory, mode) {
    if (typeof factory !== "function") return null;
    try {
      var g = factory({ mode: mode === "light" ? "light" : "dark", kit: kit });
      if (!g || typeof g.start !== "function" || typeof g.step !== "function" || typeof g.draw !== "function") return null;
      g.width = Math.min(480, Math.max(64, Number(g.width) || 240));
      g.height = Math.min(640, Math.max(64, Number(g.height) || 320));
      g.controls = (Array.isArray(g.controls) ? g.controls : PAD).filter(function (k) {
        return PAD.indexOf(k) >= 0;
      });
      g.action = String(g.action || "Action").slice(0, 12);
      g.help = String(g.help || "").slice(0, 300);
      return g;
    } catch (e) {
      return null;
    }
  }

  /** What draw(state) returned, as SVG markup: the first frame, the pictures and the checker. */
  function svg(list) {
    var out = "";
    (Array.isArray(list) ? list : []).slice(0, MAX_SHAPES).forEach(function (c) {
      if (!Array.isArray(c)) return;
      var f;
      if (c[0] === "rect" && (f = colour(c[5]))) {
        out += '<rect x="' + num(c[1]) + '" y="' + num(c[2]) + '" width="' + Math.max(0, num(c[3])) + '" height="' + Math.max(0, num(c[4])) + '"' + (c[6] ? ' rx="' + num(c[6]) + '"' : "") + ' style="fill:' + f + '"/>';
      } else if (c[0] === "circle" && (f = colour(c[4]))) {
        out += '<circle cx="' + num(c[1]) + '" cy="' + num(c[2]) + '" r="' + Math.max(0, num(c[3])) + '" style="fill:' + f + '"/>';
      } else if (c[0] === "poly" && (f = colour(c[1]))) {
        var pts = c.slice(2).map(num);
        if (pts.length < 6) return;
        var ps = [];
        for (var i = 0; i + 1 < pts.length; i += 2) ps.push(pts[i] + "," + pts[i + 1]);
        out += '<polygon points="' + ps.join(" ") + '" style="fill:' + f + '"/>';
      } else if (c[0] === "line" && (f = colour(c[5]))) {
        out += '<line x1="' + num(c[1]) + '" y1="' + num(c[2]) + '" x2="' + num(c[3]) + '" y2="' + num(c[4]) + '" style="stroke:' + f + ";stroke-width:" + Math.max(0.5, num(c[6]) || 1) + ';stroke-linecap:round"/>';
      } else if (c[0] === "ring" && (f = colour(c[4]))) {
        out += '<circle cx="' + num(c[1]) + '" cy="' + num(c[2]) + '" r="' + Math.max(0, num(c[3])) + '" style="fill:none;stroke:' + f + ";stroke-width:" + Math.max(0.3, num(c[5]) || 1) + '"/>';
      } else if (c[0] === "glow" && (f = colour(c[4]))) {
        // A still picture has no gradients of its own: a glow is a few faint circles, one inside the other.
        var gr = Math.max(0, num(c[3]));
        var edge = colour(c[5]);
        for (var gi = 0; gi < 5; gi++) {
          if (edge) out += '<circle cx="' + num(c[1]) + '" cy="' + num(c[2]) + '" r="' + num(gr * (0.9 - gi * 0.16)) + '" style="fill:none;stroke:' + edge + ";stroke-width:" + num(gr * 0.2) + '" opacity="' + num(0.85 - gi * 0.2) + '"/>';
          else out += '<circle cx="' + num(c[1]) + '" cy="' + num(c[2]) + '" r="' + num(gr * (1 - gi * 0.19)) + '" style="fill:' + f + '" opacity="0.2"/>';
        }
      } else if (c[0] === "grad" && (f = colour(c[5]))) {
        var to = colour(c[6]) || f;
        var gx = num(c[1]), gy = num(c[2]), gw = Math.max(0, num(c[3])), gh = Math.max(0, num(c[4]));
        var across = c[7] === "right";
        out += '<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '"' + (c[8] ? ' rx="' + num(c[8]) + '"' : "") + ' style="fill:' + f + '"/>';
        for (var bi = 1; bi <= 10; bi++) {
          var b0 = (bi - 0.5) / 10.5;
          out += across
            ? '<rect x="' + num(gx + gw * b0) + '" y="' + gy + '" width="' + num(gw * (1 - b0)) + '" height="' + gh + '" style="fill:' + to + '" opacity="0.2"/>'
            : '<rect x="' + gx + '" y="' + num(gy + gh * b0) + '" width="' + gw + '" height="' + num(gh * (1 - b0)) + '" style="fill:' + to + '" opacity="0.2"/>';
        }
      } else if (c[0] === "text" && (f = colour(c[4]))) {
        var al = { left: "start", right: "end" }[c[6]] || "middle";
        out += '<text x="' + num(c[1]) + '" y="' + num(c[2]) + '" text-anchor="' + al + '" dominant-baseline="middle" style="fill:' + f + ";font:700 " + Math.max(4, num(c[5]) || 10) + 'px var(--game-font)">' + h(String(c[3]).slice(0, 60)) + "</text>";
      }
    });
    return out;
  }

  // ---- The reusable components around the board ----

  var ICON = {
    left: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 4v12L5 10z"/></svg>',
    right: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12l8-6z"/></svg>',
    up: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 13h12L10 5z"/></svg>',
    down: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 7h12l-6 8z"/></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12l10-6z"/></svg>',
    pause: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/></svg>',
    restart: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M4 3v4h4"/></svg>',
    sound: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3V5L6 8z"/><path d="M13 7.5a4 4 0 0 1 0 5M15.5 5a7.5 7.5 0 0 1 0 10"/></svg>',
    mute: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3V5L6 8z"/><path d="M13.5 8l4 4M17.5 8l-4 4"/></svg>',
    back: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-6 6 6 6"/></svg>',
  };
  var PAD_NAME = { left: "Left", right: "Right", up: "Up", down: "Down" };

  /** The heads-up display: score, best and whichever of level, lives, timer and status the state has. */
  function hud(s, best) {
    s = s || {};
    var out = '<div class="g-stat"><span>Score</span><b>' + h(num(s.score)) + "</b></div>";
    if (s.level !== undefined) out += '<div class="g-stat"><span>Level</span><b>' + h(num(s.level)) + "</b></div>";
    if (s.lives !== undefined) {
      var n = Math.max(0, Math.min(9, Math.floor(num(s.lives))));
      out += '<div class="g-stat g-lives" aria-label="' + n + ' lives"><span>Lives</span><b>' + (n ? new Array(n + 1).join('<i class="g-life"></i>') : "0") + "</b></div>";
    }
    if (s.time !== undefined) {
      var t = Math.max(0, Math.floor(num(s.time)));
      out += '<div class="g-stat g-timer' + (t <= 5 ? " low" : "") + '"><span>Time</span><b>' + Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2) + "</b></div>";
    }
    out += '<div class="g-stat g-best"><span>Best</span><b>' + (best ? h(best) : "–") + "</b></div>";
    return out;
  }
  function progress(s) {
    var p = s && s.progress !== undefined ? Math.max(0, Math.min(1, num(s.progress))) : null;
    return p === null ? "" : '<div class="g-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(p * 100) + '"><i style="width:' + (p * 100).toFixed(1) + '%"></i></div>';
  }

  var KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down", " ": "a", Enter: "a", x: "a", X: "a", z: "a", Z: "a" };

  // ---- Sound: made in the browser from a few notes, so there are no files to load or check ----
  //
  // A note is [wave, from Hz, to Hz, starts at (s), lasts (s), loudness]. "noise" is filtered noise at that pitch.
  var NOTES = {
    blip: [["square", 520, 620, 0, 0.06, 0.25]],
    tick: [["square", 900, 900, 0, 0.025, 0.15]],
    coin: [["square", 988, 988, 0, 0.07, 0.22], ["square", 1319, 1319, 0.07, 0.16, 0.22]],
    jump: [["triangle", 260, 620, 0, 0.16, 0.5]],
    shoot: [["sawtooth", 880, 180, 0, 0.12, 0.2]],
    hit: [["noise", 900, 300, 0, 0.14, 0.5], ["square", 180, 70, 0, 0.16, 0.3]],
    boom: [["noise", 500, 60, 0, 0.45, 0.7], ["sine", 120, 40, 0, 0.4, 0.6]],
    power: [["square", 392, 392, 0, 0.08, 0.2], ["square", 523, 523, 0.07, 0.08, 0.2], ["square", 659, 659, 0.14, 0.08, 0.2], ["square", 784, 784, 0.21, 0.18, 0.2]],
    win: [["triangle", 523, 523, 0, 0.13, 0.45], ["triangle", 659, 659, 0.12, 0.13, 0.45], ["triangle", 784, 784, 0.24, 0.13, 0.45], ["triangle", 1047, 1047, 0.36, 0.4, 0.45]],
    lose: [["triangle", 392, 370, 0, 0.18, 0.45], ["triangle", 330, 311, 0.17, 0.18, 0.45], ["triangle", 262, 196, 0.34, 0.45, 0.45]],
    laser: [["sawtooth", 1500, 240, 0, 0.16, 0.16], ["square", 2200, 500, 0, 0.07, 0.1]],
    zap: [["sawtooth", 220, 1400, 0, 0.09, 0.18], ["noise", 6000, 1500, 0, 0.08, 0.2]],
    pop: [["sine", 420, 900, 0, 0.07, 0.5]],
    thud: [["sine", 130, 42, 0, 0.16, 0.7], ["noise", 500, 90, 0, 0.09, 0.35]],
    chime: [["sine", 1319, 1319, 0, 0.3, 0.3], ["sine", 1976, 1976, 0.05, 0.35, 0.18], ["triangle", 2637, 2637, 0.1, 0.3, 0.1]],
    sweep: [["noise", 300, 5000, 0, 0.32, 0.3], ["sine", 200, 900, 0, 0.3, 0.2]],
    clear: [["square", 659, 659, 0, 0.07, 0.18], ["square", 880, 880, 0.06, 0.07, 0.18], ["square", 1319, 1319, 0.12, 0.2, 0.18], ["noise", 7000, 2000, 0, 0.25, 0.14]],
    warp: [["sine", 90, 720, 0, 0.5, 0.4], ["triangle", 180, 1440, 0.05, 0.45, 0.15]],
  };
  var WAVE = { square: 1, triangle: 1, sawtooth: 1, sine: 1, noise: 1 };
  var SOUND_KEY = "gamezplug-sound";
  var audio = null; // { ctx, out, noise }: one for the page, made after the player's first press

  function soundPref() {
    try {
      return root.localStorage.getItem(SOUND_KEY) !== "off";
    } catch (e) {
      return true;
    }
  }
  function saveSoundPref(on) {
    try {
      root.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    } catch (e) {
      /* not kept in this frame */
    }
  }
  /** Starts the audio, from a press (browsers keep a page silent until one). */
  function wakeAudio() {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audio) {
        var ctx = new AC();
        // Everything goes through one bus: a limiter, so many sounds at once do not crackle, and a faint echo.
        var out = ctx.createGain();
        out.gain.value = 0.35;
        var last = ctx.destination;
        if (ctx.createDynamicsCompressor) {
          var lim = ctx.createDynamicsCompressor();
          lim.threshold.value = -14;
          lim.ratio.value = 8;
          lim.connect(ctx.destination);
          last = lim;
        }
        out.connect(last);
        if (ctx.createDelay) {
          var echo = ctx.createDelay(0.5);
          echo.delayTime.value = 0.19;
          var back = ctx.createGain();
          back.gain.value = 0.28;
          var wet = ctx.createGain();
          wet.gain.value = 0.16;
          out.connect(echo);
          echo.connect(back);
          back.connect(echo);
          echo.connect(wet);
          wet.connect(last);
        }
        var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
        var d = buf.getChannelData(0);
        var r = seeded(5);
        for (var i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
        audio = { ctx: ctx, out: out, noise: buf };
      }
      if (audio.ctx.state === "suspended") {
        var p = audio.ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {
      audio = null;
    }
  }
  /** A note a game asked for with kit.tone or kit.music, [id, "tone", wave, from Hz, to Hz, seconds, volume], cleaned. */
  function toneOf(x) {
    var lim = function (v, lo, hi, d) {
      v = Number(v);
      return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
    };
    var f = lim(x[3], 20, 12000, 440);
    return [[WAVE[x[2]] === 1 ? String(x[2]) : "square", f, lim(x[4], 20, 12000, f), 0, lim(x[5], 0.02, 2, 0.15), Math.max(0.0002, lim(x[6], 0, 1, 0.3))]];
  }
  function playSound(name, pitch, notes) {
    notes = notes || (Object.prototype.hasOwnProperty.call(NOTES, name) ? NOTES[name] : null);
    if (!audio || !notes || audio.ctx.state !== "running") return;
    pitch = Math.min(2, Math.max(0.5, Number(pitch) || 1));
    try {
      var ctx = audio.ctx;
      notes.forEach(function (n) {
        var t = ctx.currentTime + n[3];
        var src;
        var last;
        if (n[0] === "noise") {
          src = ctx.createBufferSource();
          src.buffer = audio.noise;
          last = ctx.createBiquadFilter();
          last.type = "lowpass";
          last.frequency.setValueAtTime(n[1] * pitch, t);
          last.frequency.exponentialRampToValueAtTime(Math.max(20, n[2] * pitch), t + n[4]);
          src.connect(last);
        } else {
          src = last = ctx.createOscillator();
          src.type = n[0];
          src.frequency.setValueAtTime(n[1] * pitch, t);
          src.frequency.exponentialRampToValueAtTime(Math.max(20, n[2] * pitch), t + n[4]);
        }
        var env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(n[5], t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + n[4]);
        last.connect(env);
        env.connect(audio.out);
        src.start(t);
        src.stop(t + n[4] + 0.02);
      });
    } catch (e) {
      /* a sound that cannot play is skipped */
    }
  }

  /**
   * A playable game in `el`. Options: factory (the game function), name, mode ("dark" or "light"), best (a starting
   * best score), onBest(score), onExit() (shows a Back button), onEnd({ score, best, won }), autoplay.
   */
  function player(el, o) {
    o = o || {};
    var mode = o.mode === "light" ? "light" : "dark";
    var g = instance(o.factory, mode);
    if (!g) {
      el.innerHTML = '<p class="g-note">This game could not start.</p>';
      return { destroy: function () {}, restart: function () {} };
    }
    var best = Number(o.best) || 0;
    var first;
    try {
      first = g.start(seeded(1));
    } catch (e) {
      first = { score: 0 };
    }
    var aspect = g.width + "/" + g.height;
    el.innerHTML =
      '<div class="g-player" data-mode="' + mode + '">' +
      '<div class="g-bar">' +
      (o.onExit ? '<button class="g-icon" data-g="exit" aria-label="Back to the games">' + ICON.back + "</button>" : "") +
      '<div class="g-hud" aria-live="off">' + hud(first, best) + "</div>" +
      '<button class="g-icon" data-g="pause" aria-label="Pause" hidden>' + ICON.pause + "</button>" +
      '<button class="g-icon" data-g="sound" aria-pressed="' + soundPref() + '" aria-label="Sound">' + (soundPref() ? ICON.sound : ICON.mute) + "</button>" +
      '<button class="g-icon" data-g="restart" aria-label="Restart">' + ICON.restart + "</button>" +
      "</div>" +
      '<div class="g-status" aria-live="polite">' + h(first && first.status ? String(first.status).slice(0, 48) : "") + "</div>" +
      '<div class="g-progress-slot">' + progress(first) + "</div>" +
      '<div class="g-stage" tabindex="0" style="aspect-ratio:' + aspect + ";width:min(100%, calc(var(--g-max-h, 560px) * " + g.width + " / " + g.height + '))" aria-label="' + h(o.name || "Game") + ': arrow keys or WASD to move' + (g.controls.indexOf("a") >= 0 ? ", space for " + h(g.action) : "") + ', P to pause">' +
      '<svg class="g-frame" viewBox="0 0 ' + g.width + " " + g.height + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + safeFrame(g, first) + "</svg>" +
      '<div class="g-over" data-g="over"><p class="g-final"></p><button class="g-btn g-primary" data-g="play">' + ICON.play + "<span>Play</span></button>" + (g.help ? '<p class="g-help">' + h(g.help) + "</p>" : "") + "</div>" +
      "</div>" +
      (g.controls.length
        ? '<div class="g-pad" aria-label="Controls">' +
          g.controls
            .map(function (k) {
              return '<button class="g-key g-key-' + k + '" data-pad="' + k + '" aria-label="' + h(k === "a" ? g.action : PAD_NAME[k]) + '">' + (k === "a" ? h(g.action) : ICON[k]) + "</button>";
            })
            .join("") +
          "</div>"
        : "") +
      "</div>";

    var box = el.querySelector(".g-player");
    var stage = box.querySelector(".g-stage");
    var over = box.querySelector("[data-g=over]");
    var hudEl = box.querySelector(".g-hud");
    var statusEl = box.querySelector(".g-status");
    var progEl = box.querySelector(".g-progress-slot");
    var pauseBtn = box.querySelector("[data-g=pause]");
    var held = { left: false, right: false, up: false, down: false, a: false };
    var hit = { left: false, right: false, up: false, down: false, a: false };
    var run = null;
    var dead = false;
    var sound = soundPref();
    var calm = false;
    try {
      calm = Boolean(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      /* motion stays on */
    }

    function setSound(on) {
      sound = on;
      saveSoundPref(on);
      if (on) wakeAudio();
      var b = (o.root || box).querySelector("[data-g=sound]");
      if (!b) return;
      b.innerHTML = on ? ICON.sound : ICON.mute;
      b.setAttribute("aria-pressed", String(on));
    }
    /** Plays what kit.sfx asked for since the last step, each once. */
    function playNew(s, me) {
      var list = s && s.effects && Array.isArray(s.effects.sounds) ? s.effects.sounds : [];
      list.slice(-12).forEach(function (x) {
        if (!Array.isArray(x) || !(x[0] > me.heard)) return;
        me.heard = x[0];
        if (!sound) return;
        if (x[1] === "tone") playSound("", 1, toneOf(x));
        else playSound(String(x[1]), x[2]);
      });
    }
    function press(k, on) {
      if (!(k in held)) return;
      if (on && !held[k]) hit[k] = true;
      held[k] = on;
    }
    function release() {
      Object.keys(held).forEach(function (k) {
        held[k] = false;
      });
    }
    function setPaused(p) {
      if (!run) return;
      run.paused = p;
      pauseBtn.innerHTML = p ? ICON.play : ICON.pause;
      pauseBtn.setAttribute("aria-label", p ? "Resume" : "Pause");
      statusEl.textContent = p ? "Paused · press P" : run.status;
      if (p) release();
    }
    function onKeyDown(e) {
      if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (run) setPaused(!run.paused);
        e.preventDefault();
        return;
      }
      var k = KEYS[e.key];
      if (!k) return;
      e.preventDefault();
      if (!run && k === "a" && !e.repeat) return begin();
      press(k, true);
    }
    function onKeyUp(e) {
      var k = KEYS[e.key];
      if (!k) return;
      e.preventDefault();
      press(k, false);
    }
    function onHidden() {
      if (document.hidden && run) setPaused(true);
    }
    stage.addEventListener("keydown", onKeyDown);
    stage.addEventListener("keyup", onKeyUp);
    stage.addEventListener("blur", release);
    document.addEventListener("visibilitychange", onHidden);
    [].forEach.call(box.querySelectorAll("[data-pad]"), function (b) {
      var k = b.getAttribute("data-pad");
      var up = function (e) {
        if (e) e.preventDefault();
        press(k, false);
        b.classList.remove("on");
      };
      b.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        if (b.setPointerCapture) {
          try {
            b.setPointerCapture(e.pointerId);
          } catch (err) {
            /* not captured */
          }
        }
        if (!run && k === "a") return begin();
        press(k, true);
        b.classList.add("on");
      });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("lostpointercapture", up);
      b.addEventListener("contextmenu", function (e) {
        e.preventDefault();
      });
    });
    // o.root: the element that holds every part, when a layout has moved them out of the player (card-ui.js).
    (o.root || box).addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-g]") : null;
      if (!t) return;
      var what = t.getAttribute("data-g");
      if (what === "play" || what === "restart") begin();
      else if (what === "pause") setPaused(!(run && run.paused));
      else if (what === "sound") {
        setSound(!sound);
        if (run && !run.paused) stage.focus({ preventScroll: true });
      }
      else if (what === "exit") {
        stop();
        if (o.onExit) o.onExit();
      }
    });

    function stop() {
      if (!run) return;
      run.on = false;
      if (run.raf) cancelAnimationFrame(run.raf);
      run = null;
      pauseBtn.hidden = true;
    }
    function finish(note) {
      over.hidden = false;
      over.querySelector(".g-final").textContent = note;
      over.querySelector("[data-g=play] span").textContent = "Play again";
    }
    function fail(e) {
      stop();
      if (root.console) console.error("[game] " + (o.name || ""), e);
      finish("This game stopped working.");
    }

    function begin() {
      if (dead) return;
      stop();
      if (sound) wakeAudio();
      var canvas = stage.querySelector("canvas");
      if (!canvas) {
        canvas = document.createElement("canvas");
        stage.insertBefore(canvas, over);
      }
      var frameSvg = stage.querySelector(".g-frame");
      if (frameSvg) frameSvg.remove();
      over.hidden = true;
      var dpr = Math.min(3, root.devicePixelRatio || 1);
      canvas.width = Math.round(g.width * dpr);
      canvas.height = Math.round(g.height * dpr);
      var c2 = canvas.getContext("2d");
      var css = getComputedStyle(stage);
      var tok = {};
      Object.keys(TOKENS).forEach(function (k) {
        tok[k] = css.getPropertyValue("--" + k).trim() || "#888";
      });
      var font = css.getPropertyValue("--game-font").trim() || "ui-sans-serif,system-ui,sans-serif";
      var col = function (v) {
        v = String(v || "");
        return TOKENS[v] ? tok[v] : HEX.test(v) ? v : "";
      };
      var paint = function (list, shift) {
        c2.setTransform(dpr, 0, 0, dpr, 0, 0);
        c2.clearRect(0, 0, g.width, g.height);
        if (shift && (shift[0] || shift[1])) c2.translate(num(shift[0]), num(shift[1]));
        (Array.isArray(list) ? list : []).slice(0, MAX_SHAPES).forEach(function (c) {
          if (!Array.isArray(c)) return;
          var f;
          if (c[0] === "rect" && (f = col(c[5]))) {
            c2.fillStyle = f;
            if (c[6] && c2.roundRect) {
              c2.beginPath();
              c2.roundRect(num(c[1]), num(c[2]), Math.max(0, num(c[3])), Math.max(0, num(c[4])), num(c[6]));
              c2.fill();
            } else c2.fillRect(num(c[1]), num(c[2]), Math.max(0, num(c[3])), Math.max(0, num(c[4])));
          } else if (c[0] === "circle" && (f = col(c[4]))) {
            c2.fillStyle = f;
            c2.beginPath();
            c2.arc(num(c[1]), num(c[2]), Math.max(0, num(c[3])), 0, Math.PI * 2);
            c2.fill();
          } else if (c[0] === "poly" && (f = col(c[1])) && c.length >= 8) {
            c2.fillStyle = f;
            c2.beginPath();
            c2.moveTo(num(c[2]), num(c[3]));
            for (var i = 4; i + 1 < c.length; i += 2) c2.lineTo(num(c[i]), num(c[i + 1]));
            c2.closePath();
            c2.fill();
          } else if (c[0] === "line" && (f = col(c[5]))) {
            c2.strokeStyle = f;
            c2.lineWidth = Math.max(0.5, num(c[6]) || 1);
            c2.lineCap = "round";
            c2.beginPath();
            c2.moveTo(num(c[1]), num(c[2]));
            c2.lineTo(num(c[3]), num(c[4]));
            c2.stroke();
          } else if (c[0] === "ring" && (f = col(c[4]))) {
            c2.strokeStyle = f;
            c2.lineWidth = Math.max(0.3, num(c[5]) || 1);
            c2.beginPath();
            c2.arc(num(c[1]), num(c[2]), Math.max(0, num(c[3])), 0, Math.PI * 2);
            c2.stroke();
          } else if (c[0] === "glow" && (f = col(c[4]))) {
            var gr = Math.max(0.01, num(c[3]));
            var edge = col(c[5]);
            var rg = c2.createRadialGradient(num(c[1]), num(c[2]), 0, num(c[1]), num(c[2]), gr);
            rg.addColorStop(0, f);
            if (!edge) rg.addColorStop(0.45, faded(f, 0.38));
            rg.addColorStop(1, edge || faded(f, 0));
            c2.fillStyle = rg;
            if (edge) c2.fillRect(-20, -20, g.width + 40, g.height + 40);
            else c2.fillRect(num(c[1]) - gr, num(c[2]) - gr, gr * 2, gr * 2);
          } else if (c[0] === "grad" && (f = col(c[5]))) {
            var gx = num(c[1]), gy = num(c[2]), gw = Math.max(0, num(c[3])), gh = Math.max(0, num(c[4]));
            var lg = c[7] === "right" ? c2.createLinearGradient(gx, 0, gx + gw, 0) : c2.createLinearGradient(0, gy, 0, gy + gh);
            lg.addColorStop(0, f);
            lg.addColorStop(1, col(c[6]) || f);
            c2.fillStyle = lg;
            if (c[8] && c2.roundRect) {
              c2.beginPath();
              c2.roundRect(gx, gy, gw, gh, num(c[8]));
              c2.fill();
            } else c2.fillRect(gx, gy, gw, gh);
          } else if (c[0] === "text" && (f = col(c[4]))) {
            c2.fillStyle = f;
            c2.font = "700 " + Math.max(4, num(c[5]) || 10) + "px " + font;
            c2.textAlign = { left: "left", right: "right" }[c[6]] || "center";
            c2.textBaseline = "middle";
            c2.fillText(String(c[3]).slice(0, 60), num(c[1]), num(c[2]));
          }
        });
      };
      var rand = seeded((Date.now() ^ (Math.random() * 4294967296)) >>> 0);
      var gs;
      try {
        gs = g.start(rand);
      } catch (e) {
        return fail(e);
      }
      run = { on: true, paused: false, raf: 0, last: 0, acc: 0, slow: 0, status: "", shown: "", prog: "", heard: 0 };
      var me = run;
      pauseBtn.hidden = false;
      setPaused(false);
      stage.focus({ preventScroll: true });
      var STEP = 1000 / 60;
      var draw = function () {
        var t = hud(gs, best);
        if (t !== me.shown) {
          hudEl.innerHTML = t;
          me.shown = t;
        }
        var st = gs && gs.status ? String(gs.status).slice(0, 48) : "";
        if (st !== me.status && !me.paused) statusEl.textContent = st;
        me.status = st;
        var p = progress(gs);
        if (p !== me.prog) {
          progEl.innerHTML = p;
          me.prog = p;
        }
      };
      var frame = function (t) {
        if (run !== me || !me.on) return;
        if (!box.isConnected) return stop();
        if (!me.last) me.last = t;
        var dt = Math.min(250, t - me.last);
        me.last = t;
        if (me.paused) {
          me.raf = requestAnimationFrame(frame);
          return;
        }
        me.acc += dt;
        var n = 0;
        var t0 = Date.now();
        try {
          while (me.acc >= STEP && n < 5) {
            gs = g.step(gs, { left: held.left, right: held.right, up: held.up, down: held.down, a: held.a, hit: { left: hit.left, right: hit.right, up: hit.up, down: hit.down, a: hit.a } }, rand) || gs;
            hit.left = hit.right = hit.up = hit.down = hit.a = false;
            playNew(gs, me);
            me.acc -= STEP;
            n++;
            if (gs && gs.over) break;
          }
          if (n === 5) me.acc = 0;
          paint(g.draw(gs), calm || !kit || !kit.fx ? null : kit.fx.shift(gs));
        } catch (e) {
          return fail(e);
        }
        // A game whose steps take far too long is stopped, so the page stays usable.
        me.slow = Date.now() - t0 > 100 ? me.slow + 1 : 0;
        if (me.slow > 30) return fail(new Error("too slow"));
        var score = num(gs && gs.score);
        if (gs && gs.over) {
          if (score > best) {
            best = score;
            if (o.onBest) o.onBest(best);
          }
          draw();
          stop();
          finish((gs.won ? "You win · " : "Game over · ") + score);
          if (o.onEnd) o.onEnd({ score: score, best: best, won: Boolean(gs.won) });
          return;
        }
        draw();
        me.raf = requestAnimationFrame(frame);
      };
      me.raf = requestAnimationFrame(frame);
    }

    if (o.autoplay) begin();
    return {
      restart: begin,
      destroy: function () {
        dead = true;
        stop();
        document.removeEventListener("visibilitychange", onHidden);
      },
    };
  }

  function safeFrame(g, s) {
    try {
      return svg(g.draw(s));
    } catch (e) {
      return "";
    }
  }

  root.GamesRuntime = { instance: instance, svg: svg, seeded: seeded, player: player, hud: hud, escape: h, sounds: Object.keys(NOTES), version: 2.2 };
})(typeof globalThis !== "undefined" ? globalThis : this);
