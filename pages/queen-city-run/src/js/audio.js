// All sound is made here, not downloaded. The tune gains parts as the city comes into bloom.
export class Sound {
  on = true; music = true; live = false; level = 0; step = 0;
  start() {
    if (this.ac) { this.wake(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; let ac; try { ac = this.ac = new AC(); } catch { return; } this.wake();
    this.out = ac.createDynamicsCompressor(); this.master = ac.createGain(); this.master.gain.value = this.on ? 0.75 : 0; this.out.connect(this.master).connect(ac.destination); this.mus = ac.createGain(); this.mus.gain.value = this.music ? 0.34 : 0; this.mus.connect(this.out);
    const b = this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; this.next = ac.currentTime + 0.1;
  }
  tone(f0, f1, dur, vol, type = "sine", at = 0, to = this.out, lp = 0) { const ac = this.ac; if (!ac) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); if (lp) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; o.connect(f).connect(g); } else o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02); }
  hiss(f, dur, vol, at = 0, to = this.out, f1 = f) { const ac = this.ac; if (!ac) return; const t = at || ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; b.type = "bandpass"; b.Q.value = 0.9; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02); }
  /** level: 0 to 1, how much of the tune plays. */
  update(live, level) {
    const ac = this.ac; if (!ac) return; this.level = level; if (ac.currentTime - this.next > 0.4) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.14) { const i = this.step++, k = i & 15, bar = (i >> 4) & 3, t = this.next, m = this.mus, hz = (n) => 110 * 2 ** (n / 12); this.next += 60 / 126 / 4 * (k % 2 ? 0.92 : 1.08); if (!live || !this.music) continue;
      // A banjo roll over a stomp and a clap
      const ch = [[0, 4, 7, 12], [5, 9, 12, 17], [0, 4, 7, 12], [7, 11, 14, 19]][bar], root = [0, -7, 0, -5][bar];
      if (k % 8 === 0 || k === 6) this.tone(k === 6 ? 95 : 118, 44, 0.18, k === 6 ? 0.45 : 0.85, "sine", t, m); if (k === 4 || k === 12) { this.hiss(1500, 0.11, 0.5, t, m); this.hiss(2600, 0.06, 0.25, t + 0.012, m); } if (k % 2 === 0) this.hiss(7600, 0.04, 0.18, t, m);
      if ([0, 4, 8, 10, 12].includes(k)) { const n = root - 12 + (k === 4 || k === 12 ? 7 : 0); this.tone(hz(n), hz(n), 0.2, 0.5, "triangle", t, m, 700); }
      if (level > 0.2) { const n = [ch[1], ch[2], ch[3], ch[0] + 24, ch[2], ch[3], ch[1], ch[0] + 24][i & 7] + 12; if (level > 0.5 || k % 2 === 0) { this.tone(hz(n), hz(n), 0.13, 0.12, "sawtooth", t, m, 2600); this.tone(hz(n + 12), hz(n + 12), 0.05, 0.05, "square", t, m, 4200); } }
      if (level > 0.75 && [0, 3, 6, 10, 12, 14].includes(k)) { const n = [12, 14, 16, 19, 21, 19, 16, 14][(i * 5 + bar) & 7] + 12; this.tone(hz(n), hz(n), 0.26, 0.1, "triangle", t, m); } }
  }
  play(n, k = 0) {
    if (!this.ac) return; const at = this.ac.currentTime, up = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][k % 8] / 12);
    if (n === "coin") { const f = [523, 587, 659][k >> 4] * 2 ** ([0, 2, 4, 7, 9, 12][k & 15] / 12); this.tone(f, f, 0.1, 0.14, "triangle"); this.tone(f * 1.5, f * 1.5, 0.2, 0.1, "sine", at + 0.05); }
    else if (n === "set") [0, 4, 7, 12, 16].forEach((s, i) => this.tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.35, 0.17, "triangle", at + i * 0.06)); else if (n === "friend") { this.tone(660 * up, 990 * up, 0.14, 0.18, "square", 0, this.out, 2400); this.tone(990 * up, 1320 * up, 0.18, 0.14, "triangle", at + 0.1); }
    else if (n === "jump") this.tone(260, 560, 0.16, 0.18, "triangle"); else if (n === "slide") this.hiss(1500, 0.35, 0.4, 0, this.out, 500); else if (n === "lane") this.hiss(2600, 0.1, 0.16, 0, this.out, 1400); else if (n === "land") this.tone(140, 60, 0.1, 0.25);
    else if (n === "hit") { this.hiss(700, 0.3, 1.3, 0, this.out, 160); this.tone(150, 45, 0.3, 0.6, "square", 0, this.out, 600); } else if (n === "smash") { this.hiss(2200, 0.25, 0.8, 0, this.out, 300); this.tone(220, 80, 0.18, 0.35, "square", 0, this.out, 900); }
    else if (n === "power") [0, 5, 12].forEach((s, i) => this.tone(392 * 2 ** (s / 12), 420 * 2 ** (s / 12), 0.25, 0.18, "sawtooth", at + i * 0.07, this.out, 2200)); else if (n === "fever") { this.hiss(400, 0.9, 0.6, 0, this.out, 7000); [0, 4, 7, 12, 16, 19].forEach((s, i) => this.tone(440 * 2 ** (s / 12), 440 * 2 ** (s / 12), 0.4, 0.15, "sawtooth", at + i * 0.07, this.out, 2600)); }
    else if (n === "over") [7, 4, 0, -5].forEach((s, i) => this.tone(330 * 2 ** (s / 12), 330 * 2 ** (s / 12), 0.35, 0.2, "triangle", at + i * 0.16)); else if (n === "win") { this.hiss(900, 2.6, 0.4, 0, this.out, 2600); [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => this.tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.5, 0.18, "triangle", at + i * 0.13)); } else if (n === "tap") this.tone(620, 780, 0.06, 0.12, "triangle"); else if (n === "count") this.tone(440, 440, 0.12, 0.2, "triangle"); else if (n === "go") this.tone(880, 880, 0.35, 0.22, "triangle");
  }
  setOn(v) { this.on = v; if (this.ac) this.master.gain.setTargetAtTime(v ? 0.75 : 0, this.ac.currentTime, 0.03); }
  setMusic(v) { this.music = v; if (this.ac) this.mus.gain.setTargetAtTime(v ? 0.34 : 0, this.ac.currentTime, 0.05); }
  wake() { this.ac?.resume()?.catch(() => {}); }
  hush(v) { if (this.ac) v ? this.ac.suspend()?.catch(() => {}) : this.wake(); }
}
