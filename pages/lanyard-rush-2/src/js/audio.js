// All sound is synthesised: wheels on rail, wind, the riders' screams, music and effects. Nothing starts before a tap or key.
export class Sound {
  on = true; music = true;
  start() {
    if (this.ac) { this.wake(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let ac; try { ac = this.ac = new AC(); } catch { return; }
    this.wake(); this.out = ac.createDynamicsCompressor(); this.master = ac.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.out.connect(this.master).connect(ac.destination);
    const len = ac.sampleRate * 2, b = (this.noise = ac.createBuffer(1, len, ac.sampleRate)), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = l * 0.86 + w * 0.14; d[i] = l * 2.2 + w * 0.14; }
    const g = (v, to = this.out) => { const x = ac.createGain(); x.gain.value = v; x.connect(to); return x; }, loop = (type, f, q, to) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(to); s.start(0, Math.random()); return fl; };
    this.roar = g(0); this.roarF = loop("lowpass", 220, 1.2, this.roar); this.wind = g(0); this.windF = loop("bandpass", 900, 0.6, this.wind); this.sing = g(0); this.hum = ["triangle", "sawtooth"].map((t, i) => { const o = ac.createOscillator(); o.type = t; o.connect(g(i ? 0.12 : 0.5, this.sing)); o.start(); return o; });
    // a crowd's scream: a few voices through the two loudest formants of an open "ah"
    this.cry = g(0); const f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(); f1.type = f2.type = "bandpass"; f1.frequency.value = 1050; f2.frequency.value = 2700; f1.Q.value = 2.2; f2.Q.value = 3; f1.connect(this.cry); f2.connect(g(0.7, this.cry)); this.voices = [1, 1.13, 1.27, 0.84, 1.41].map((r, i) => { const o = ac.createOscillator(), v = ac.createOscillator(), a = ac.createGain(), k = g(0.3, f1); k.connect(f2); o.type = "sawtooth"; o.frequency.value = 520 * r; v.frequency.value = 5 + i * 0.9; a.gain.value = 26 * r; v.connect(a).connect(o.frequency); o.connect(k); o.start(); v.start(); return { o, r }; });
    this.mus = g(this.music ? 0.2 : 0); this.step = 0; this.nextNote = ac.currentTime + 0.1; this.live = false; this.clack = 0;
  }
  /** speed 0 to 1.3, boost 0 to 1, scream 0 to 1, tunnel 0 to 1, slow: time scale, moved: metres since the last call. */
  update({ speed, boost, scream, tunnel, slow, live, moved }) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime, set = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k), a = live ? 1 : 0.3;
    set(this.roar.gain, (0.16 + speed * 0.5 + tunnel * 0.4) * Math.min(1, speed * 3) * a); set(this.roarF.frequency, (110 + speed * 260 + tunnel * 240) * slow); set(this.wind.gain, 0.3 * speed * speed * a); set(this.windF.frequency, (420 + speed * 1100) * slow);
    set(this.sing.gain, (0.02 + boost * 0.1) * Math.min(1, speed * 2) * a); this.hum.forEach((o, i) => set(o.frequency, (90 + speed * 210 + boost * 130) * (i ? 2.01 : 1) * slow)); set(this.cry.gain, scream * 0.2 * a, 0.12); for (const { o, r } of this.voices) set(o.frequency, (480 + scream * 230) * r * (0.6 + 0.4 * slow), 0.2);
    this.clack += moved; if (this.clack > 9) { this.clack %= 9; if (live && speed > 0.05) for (const k of [0, 0.045 / Math.max(0.3, speed)]) this.hiss(260 + speed * 160, 0.05, 0.5, t + k); }
    this.live = live; this.tune(boost, scream);
  }
  /** A bright loop: walking bass, off-beat chords and drums; a lead joins in when the hands are up. */
  tune(boost, scream) {
    const ac = this.ac; if (ac.currentTime - this.nextNote > 0.5) this.nextNote = ac.currentTime + 0.05;
    while (this.nextNote < ac.currentTime + 0.12) {
      const i = this.step++, bar = (i >> 4) & 7, root = [0, 0, 5, 5, -3, -3, 7, 7][bar], minor = bar === 4 || bar === 5, k = i & 15, t = this.nextNote, hz = (n) => 65.4 * Math.pow(2, n / 12); this.nextNote += 60 / 126 / 4;
      if (!this.music || !this.live) continue;
      if (k % 4 === 0) this.tone(140, 42, 0.13, 0.9, "sine", t, this.mus); if (k % 4 === 2) this.hiss(8200, 0.045, 0.45, t, this.mus); if (k === 4 || k === 12) this.hiss(1700, 0.13, 0.7, t, this.mus);
      const walk = [0, null, 0, 12, null, 7, null, 0, 0, null, 12, null, 7, null, 9, 10][k]; if (walk !== null) this.tone(hz(root + walk), hz(root + walk), 0.13, 0.5, "sawtooth", t, this.mus, 520);
      if (k === 2 || k === 6 || k === 9 || k === 14) for (const c of [0, minor ? 3 : 4, 7]) this.tone(hz(root + 24 + c), hz(root + 24 + c), 0.1, 0.13, "square", t, this.mus, 2200);
      if (scream > 0.4 || boost > 0.5) { const n = [0, 4, 7, 12, 16, 12, 7, 4][i & 7] - (minor && ((i & 7) === 1 || (i & 7) === 7) ? 1 : 0); this.tone(hz(root + 36 + n), hz(root + 36 + n), 0.09, 0.12, "triangle", t, this.mus); }
    }
  }
  tone(f0, f1, dur, vol, type = "sine", at = 0, to = this.out, lp = 0) {
    const ac = this.ac; if (!ac) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    if (lp) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; o.connect(f).connect(g); } else o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(f, dur, vol, at = 0, to = this.out, f1 = f) { const ac = this.ac; if (!ac) return; const t = at || ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; b.type = "bandpass"; b.Q.value = 0.8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  play(name, n = 0) {
    if (!this.ac) return; const p = Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, n)] / 12), at = this.ac.currentTime, note = (f, d, v, type, w = 0, lp = 0) => this.tone(f, f, d, v, type, at + w, this.out, lp);
    if (name === "badge") { note(880 * p, 0.07, 0.1, "triangle"); note(1318 * p, 0.12, 0.07, "sine", 0.03); }
    else if (name === "gate") { note(523 * p, 0.16, 0.22, "triangle"); note(784 * p, 0.32, 0.18, "sine", 0.06); }
    else if (name === "gold") for (let i = 0; i < 4; i++) note(659 * Math.pow(1.26, i) * p ** 0.4, 0.24, 0.16, "triangle", i * 0.05);
    else if (name === "miss") this.tone(210, 130, 0.22, 0.16, "square", 0, this.out, 700);
    else if (name === "launch") { this.hiss(180, 1.6, 1.4, 0, this.out, 3600); this.tone(60, 420, 1.7, 0.4, "sawtooth", 0, this.out, 1200); }
    else if (name === "boost") { this.hiss(300, 0.8, 0.9, 0, this.out, 3200); this.tone(90, 260, 0.5, 0.3, "sawtooth", 0, this.out, 900); }
    else if (name === "near") this.hiss(3400, 0.5, 1.1, 0, this.out, 240);
    else if (name === "hit") { this.hiss(500, 0.35, 1.6, 0, this.out, 120); this.tone(120, 34, 0.35, 0.7, "square", 0, this.out, 600); }
    else if (name === "splash") this.hiss(1400, 1.1, 1.3, 0, this.out, 500);
    else if (name === "burst") { this.tone(140, 40, 0.5, 0.35, "sine"); this.hiss(1200, 0.9, 0.5, at + 0.02, this.out, 5200); }
    else if (name === "count") note(440, 0.18, 0.3, "square", 0, 1800); else if (name === "go") note(880, 0.5, 0.32, "square", 0, 2600);
    else if (name === "win") [0, 4, 7, 12, 16].forEach((k, i) => note(523 * Math.pow(2, k / 12), 0.45, 0.2, "triangle", i * 0.11)); else if (name === "tap") this.tone(620, 760, 0.06, 0.1, "triangle");
    else if (name === "warn") { note(920, 0.09, 0.16, "square", 0, 2400); note(920, 0.09, 0.16, "square", 0.14, 2400); }
  }
  setOn(v) { this.on = v; if (this.ac) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ac.currentTime, 0.03); }
  setMusic(v) { this.music = v; if (this.ac) this.mus.gain.setTargetAtTime(v ? 0.2 : 0, this.ac.currentTime, 0.05); }
  wake() { this.ac.resume()?.catch(() => {}); } // refused until a tap, or because the game was left meanwhile
  hush(v) { if (this.ac) v ? this.ac.suspend()?.catch(() => {}) : this.wake(); }
}
