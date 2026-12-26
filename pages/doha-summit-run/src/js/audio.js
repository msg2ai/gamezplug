// All sound is made here, not downloaded. The tune gains parts as the buzz grows.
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
    while (this.next < ac.currentTime + 0.14) { const i = this.step++, k = i & 15, bar = (i >> 4) & 3, t = this.next, m = this.mus, hz = (n) => 110 * 2 ** (n / 12); this.next += 60 / 116 / 4 * (k % 2 ? 0.92 : 1.08); if (!live || !this.music) continue;
      // A tune in the hijaz mode over a hand-drum beat: low strokes (dum), sharp ones (tak) and claps
      const ch = [[0, 4, 7, 12], [1, 5, 8, 13], [5, 8, 12, 17], [1, 4, 7, 10]][bar], root = [0, 1, -7, 0][bar], hij = [0, 1, 4, 5, 7, 8, 10, 12];
      if (k === 0 || k === 6 || k === 8) this.tone(k ? 105 : 125, 46, 0.2, k === 6 ? 0.55 : 0.85, "sine", t, m); if ([2, 4, 10, 12, 14, 15].includes(k)) { this.hiss(3400, 0.05, k % 4 ? 0.2 : 0.38, t, m); this.tone(420, 300, 0.05, 0.13, "triangle", t, m); } if (k === 4 || k === 12) this.hiss(1500, 0.1, 0.42, t, m);
      if ([0, 3, 6, 8, 11, 14].includes(k)) this.tone(hz(root - 12), hz(root - 12), 0.17, 0.55, "triangle", t, m, 700);
      if (level > 0.2 && [2, 5, 10, 13].includes(k)) for (const n of ch) this.tone(hz(n + 12), hz(n + 12), 0.14, 0.085, "sawtooth", t, m, 1700);
      if (level > 0.5 && [0, 2, 3, 6, 8, 10, 11, 13].includes(k)) { const n = hij[[4, 5, 4, 3, 2, 1, 2, 0, 7, 6, 5, 4, 3, 2, 1, 0][((i >> 1) + bar) & 15] % 8] + 24; this.tone(hz(n), hz(n), 0.22, 0.13, "triangle", t, m); } if (level > 0.8 && k % 2) this.hiss(11000, 0.03, 0.16, t, m); }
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
