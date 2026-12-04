/* 星烬骑士 - 音频：WebAudio 合成音效 + 程序化芯片音乐 */
(function () {
  'use strict';
  const K = window.K;
  const A = K.audio = { ctx: null, ready: false, sfxVol: 0.8, musVol: 0.6, track: null, pending: null };
  let noiseBuf = null, sfxGain, musGain, leadBus, bassBus, drumBus;
  const last = {};

  A.init = function () {
    if (A.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try { ctx = new AC(); } catch (e) { return; }
    A.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.18;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 8500;
    const master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = A.sfxVol; sfxGain.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = A.musVol * 0.55; musGain.connect(master);
    leadBus = ctx.createBiquadFilter(); leadBus.type = 'lowpass'; leadBus.frequency.value = 2600; leadBus.connect(musGain);
    bassBus = ctx.createBiquadFilter(); bassBus.type = 'lowpass'; bassBus.frequency.value = 900; bassBus.connect(musGain);
    drumBus = ctx.createGain(); drumBus.gain.value = 0.9; drumBus.connect(musGain);
    const len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.ready = true;
    if (A.pending) { const p = A.pending; A.pending = null; A.music(p); }
  };
  A.resume = function () { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };
  A.setVol = function (m, s) {
    A.musVol = m; A.sfxVol = s;
    if (!A.ready) return;
    musGain.gain.value = m * 0.55; sfxGain.gain.value = s;
  };

  function tone(o) {
    const ctx = A.ctx, t0 = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.vol, t0 + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(o.dest || sfxGain);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
  }
  function noise(o) {
    const ctx = A.ctx, t0 = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.f0 || 2000, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + o.dur);
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(o.dest || sfxGain);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + o.dur + 0.03);
  }
  const seq = (notes, type, dur, vol, gap) => notes.forEach((f, i) => tone({ type, f0: f, dur, vol, delay: i * gap }));

  // 音效：主音色 + 低频冲击 + 噪声瞬态 三层叠加
  const S = {
    pistol() { tone({ f0: 720, f1: 180, dur: 0.09, vol: 0.2 }); noise({ dur: 0.06, vol: 0.24, f0: 5000, f1: 1200 }); tone({ type: 'sine', f0: 160, f1: 60, dur: 0.08, vol: 0.3 }); },
    smg() { tone({ f0: 980, f1: 260, dur: 0.06, vol: 0.14 }); noise({ dur: 0.045, vol: 0.18, f0: 6000, f1: 1500 }); tone({ type: 'sine', f0: 190, f1: 70, dur: 0.05, vol: 0.22 }); },
    shotgun() { noise({ dur: 0.22, vol: 0.45, f0: 3500, f1: 300 }); tone({ f0: 300, f1: 60, dur: 0.18, vol: 0.24 }); tone({ type: 'sine', f0: 120, f1: 40, dur: 0.2, vol: 0.5 }); },
    sniper() { noise({ dur: 0.3, vol: 0.36, f0: 8000, f1: 500 }); tone({ type: 'sawtooth', f0: 1400, f1: 90, dur: 0.25, vol: 0.2 }); tone({ type: 'sine', f0: 110, f1: 35, dur: 0.3, vol: 0.5 }); },
    laser() { tone({ type: 'sawtooth', f0: 500, f1: 1800, dur: 0.09, vol: 0.13 }); tone({ type: 'sine', f0: 1500, f1: 900, dur: 0.08, vol: 0.1 }); },
    rocket() { noise({ dur: 0.4, vol: 0.3, f0: 900, f1: 200, type: 'bandpass', q: 0.6 }); tone({ type: 'sawtooth', f0: 140, f1: 60, dur: 0.35, vol: 0.22 }); },
    flame() { noise({ dur: 0.12, vol: 0.13, f0: 1800, f1: 700, type: 'bandpass', q: 0.5 }); },
    magic() { tone({ type: 'triangle', f0: 700, f1: 1400, dur: 0.14, vol: 0.2 }); tone({ type: 'sine', f0: 1050, f1: 2100, dur: 0.14, vol: 0.1, delay: 0.03 }); },
    zap() { tone({ type: 'sawtooth', f0: 1800, f1: 200, dur: 0.12, vol: 0.15 }); noise({ dur: 0.1, vol: 0.18, f0: 7000, type: 'highpass' }); },
    throw() { noise({ dur: 0.09, vol: 0.18, f0: 2500, f1: 5000, type: 'bandpass', q: 2 }); },
    swing() { noise({ dur: 0.14, vol: 0.28, f0: 600, f1: 3000, type: 'bandpass', q: 1.2 }); },
    swing2() { noise({ dur: 0.22, vol: 0.34, f0: 300, f1: 2600, type: 'bandpass', q: 1 }); tone({ type: 'sine', f0: 90, f1: 60, dur: 0.18, vol: 0.3 }); },
    saw() { noise({ dur: 0.11, vol: 0.16, f0: 4200, f1: 2600, type: 'bandpass', q: 3 }); tone({ type: 'sawtooth', f0: 240, f1: 200, dur: 0.1, vol: 0.1 }); },
    quake() { noise({ dur: 0.35, vol: 0.42, f0: 500, f1: 60 }); tone({ type: 'sine', f0: 90, f1: 28, dur: 0.34, vol: 0.55 }); },
    hit() { noise({ dur: 0.05, vol: 0.2, f0: 3000, f1: 800 }); tone({ type: 'sine', f0: 220, f1: 90, dur: 0.06, vol: 0.24 }); },
    kill() { tone({ f0: 420, f1: 90, dur: 0.16, vol: 0.16 }); noise({ dur: 0.14, vol: 0.22, f0: 2400, f1: 300 }); },
    coin() { tone({ f0: 988, dur: 0.06, vol: 0.1 }); tone({ f0: 1319, dur: 0.14, vol: 0.1, delay: 0.06 }); },
    orb() { tone({ type: 'sine', f0: 660, f1: 1320, dur: 0.12, vol: 0.13 }); },
    heal() { seq([523, 659, 784, 1047], 'triangle', 0.14, 0.18, 0.06); },
    hurt() { tone({ type: 'sawtooth', f0: 300, f1: 80, dur: 0.22, vol: 0.28 }); noise({ dur: 0.15, vol: 0.28, f0: 1500, f1: 300 }); },
    shield() { tone({ type: 'triangle', f0: 1200, f1: 400, dur: 0.15, vol: 0.2 }); noise({ dur: 0.12, vol: 0.18, f0: 6000, type: 'highpass' }); },
    chest() { seq([392, 523, 659, 784, 1047], 'square', 0.12, 0.11, 0.07); },
    door() { tone({ type: 'sine', f0: 110, f1: 50, dur: 0.25, vol: 0.5 }); noise({ dur: 0.2, vol: 0.18, f0: 600, f1: 150 }); },
    levelup() { seq([523, 659, 784, 1047, 1319, 1568], 'square', 0.16, 0.13, 0.08); },
    roar() { tone({ type: 'sawtooth', f0: 120, f1: 55, dur: 0.7, vol: 0.32 }); tone({ type: 'sawtooth', f0: 127, f1: 60, dur: 0.7, vol: 0.22 }); noise({ dur: 0.6, vol: 0.22, f0: 800, f1: 200 }); },
    boom() { noise({ dur: 0.5, vol: 0.55, f0: 1800, f1: 80 }); tone({ type: 'sine', f0: 140, f1: 30, dur: 0.45, vol: 0.6 }); },
    click() { tone({ f0: 660, dur: 0.05, vol: 0.11 }); },
    pickup() { tone({ type: 'triangle', f0: 520, f1: 880, dur: 0.1, vol: 0.18 }); },
    swap() { tone({ f0: 440, f1: 660, dur: 0.07, vol: 0.11 }); },
    skill() { tone({ type: 'triangle', f0: 330, f1: 990, dur: 0.25, vol: 0.2 }); noise({ dur: 0.25, vol: 0.14, f0: 800, f1: 4000, type: 'bandpass' }); },
    freeze() { seq([1568, 1319, 1047, 784], 'sine', 0.2, 0.14, 0.05); noise({ dur: 0.3, vol: 0.14, f0: 7000, type: 'highpass' }); },
    dash() { noise({ dur: 0.18, vol: 0.24, f0: 500, f1: 4000, type: 'bandpass', q: 1.5 }); },
    warn() { tone({ f0: 880, dur: 0.08, vol: 0.09 }); },
    noenergy() { tone({ f0: 160, dur: 0.08, vol: 0.12 }); },
    spawn() { tone({ type: 'sine', f0: 200, f1: 600, dur: 0.2, vol: 0.11 }); },
    portal() { tone({ type: 'sine', f0: 300, f1: 900, dur: 0.5, vol: 0.17 }); tone({ type: 'sine', f0: 450, f1: 1350, dur: 0.5, vol: 0.1, delay: 0.08 }); },
    dead() { seq([392, 330, 262, 196, 131], 'square', 0.25, 0.15, 0.16); },
    win() { seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 'square', 0.22, 0.14, 0.13); }
  };
  A.sfx = function (name) {
    if (!A.ready || A.sfxVol <= 0) return;
    const f = S[name];
    if (!f) return;
    const now = A.ctx.currentTime;
    if (last[name] && now - last[name] < 0.035) return;
    last[name] = now;
    try { f(); } catch (e) { /* 忽略音频异常 */ }
  };

  // ---------- 音乐 ----------
  const SC = {
    minor: [0, 2, 3, 5, 7, 8, 10], phryg: [0, 1, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11]
  };
  const SONGS = {
    title: { bpm: 104, root: 57, scale: SC.minor, prog: [0, 5, 2, 6], seed: 11, drums: 1, bass: [0, 6, 8, 14] },
    forest: { bpm: 128, root: 50, scale: SC.dorian, prog: [0, 3, 6, 4], seed: 23, drums: 2, bass: [0, 3, 6, 8, 11, 14] },
    crypt: { bpm: 116, root: 52, scale: SC.phryg, prog: [0, 1, 5, 0], seed: 37, drums: 1, bass: [0, 8, 10, 14] },
    magma: { bpm: 140, root: 48, scale: SC.harm, prog: [0, 5, 3, 4], seed: 51, drums: 2, bass: [0, 3, 6, 8, 11, 14] },
    boss: { bpm: 158, root: 54, scale: SC.minor, prog: [0, 0, 5, 4], seed: 67, drums: 3, bass: [0, 2, 4, 6, 8, 10, 12, 14] },
    star: { bpm: 134, root: 55, scale: SC.harm, prog: [0, 4, 2, 6], seed: 83, drums: 2, bass: [0, 3, 6, 8, 11, 14] }
  };
  const RHY = [
    [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    [1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0],
    [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0]
  ];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function degToMidi(song, deg, oct) {
    const sc = song.scale, n = sc.length;
    const o = Math.floor(deg / n);
    return song.root + sc[((deg % n) + n) % n] + 12 * (o + (oct || 0));
  }
  function genMelody(song) {
    const rng = K.mulberry(song.seed * 977 + 13);
    const bars = [];
    let cur = 7;
    for (let b = 0; b < 8; b++) {
      const chord = song.prog[b % 4];
      const tones = [chord, chord + 2, chord + 4, chord + 7];
      const rh = RHY[(rng() * RHY.length) | 0];
      const bar = [];
      for (let s = 0; s < 16; s++) {
        if (!rh[s]) { bar.push(null); continue; }
        let d = cur + [-2, -1, -1, 0, 1, 1, 2][(rng() * 7) | 0];
        if (s % 4 === 0) {
          let best = tones[0], bd = 99;
          for (const t of tones) { const dd = Math.abs(t - d); if (dd < bd) { bd = dd; best = t; } }
          d = best;
        }
        d = K.clamp(d, 2, 15);
        bar.push(d); cur = d;
      }
      bars.push(bar);
    }
    return [bars[0], bars[1], bars[2], bars[3], bars[0], bars[1], bars[2], bars[3], bars[4], bars[5], bars[6], bars[7], bars[0], bars[1], bars[2], bars[3]];
  }
  const melCache = {};
  let song = null, melody = null, step = 0, nextT = 0;

  function mNote(type, midi, t, dur, vol, dest, det) {
    const ctx = A.ctx;
    const osc = ctx.createOscillator();
    osc.type = type; osc.frequency.value = mtof(midi);
    if (det) osc.detune.value = det;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  function mDrum(kind, t) {
    const ctx = A.ctx;
    if (kind === 'k') {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(drumBus); o.start(t); o.stop(t + 0.2);
      return;
    }
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    if (kind === 's') {
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7;
      g.gain.setValueAtTime(0.26, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    } else {
      f.type = 'highpass'; f.frequency.value = 7000;
      g.gain.setValueAtTime(kind === 'o' ? 0.1 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'o' ? 0.12 : 0.04));
    }
    src.connect(f); f.connect(g); g.connect(drumBus);
    src.start(t, Math.random() * 0.5); src.stop(t + 0.2);
  }
  function playStep(n, t) {
    const bar = Math.floor(n / 16) % 16, s = n % 16;
    const chord = song.prog[bar % 4];
    const sd = 60 / song.bpm / 4;
    // 主旋律
    const d = melody[bar][s];
    if (d !== null) {
      let len = 1;
      while (s + len < 16 && melody[bar][s + len] === null && len < 4) len++;
      const m = degToMidi(song, d, 1);
      mNote('square', m, t, sd * len * 0.95, 0.085, leadBus, -6);
      mNote('square', m, t, sd * len * 0.95, 0.085, leadBus, 6);
    }
    // 琶音
    if (s % 2 === 0) {
      const pat = [0, 2, 4, 7, 4, 2, 4, 7];
      const m = degToMidi(song, chord + pat[(s / 2) % 8], 1);
      mNote('triangle', m, t, sd * 1.6, 0.06, leadBus, 0);
    }
    // 贝斯
    const bi = song.bass.indexOf(s);
    if (bi >= 0) {
      const oct = (bi % 3 === 2) ? 0 : -1;
      const m = degToMidi(song, chord, oct) - 12;
      mNote('triangle', m, t, sd * 1.8, 0.2, bassBus, 0);
      mNote('sine', m - 12, t, sd * 1.8, 0.14, bassBus, 0);
    }
    // 鼓
    const D = song.drums;
    if (D === 1) {
      if (s === 0 || s === 8) mDrum('k', t);
      if (s === 4 || s === 12) mDrum('s', t);
      if (s % 4 === 2) mDrum('h', t);
    } else if (D === 2) {
      if (s === 0 || s === 6 || s === 8 || (s === 14 && bar % 2)) mDrum('k', t);
      if (s === 4 || s === 12) mDrum('s', t);
      if (s % 2 === 0) mDrum(s === 14 ? 'o' : 'h', t);
    } else {
      if (s % 4 === 0 || s === 3 || s === 11 || s === 14) mDrum('k', t);
      if (s === 4 || s === 12 || s === 15) mDrum('s', t);
      mDrum(s % 4 === 2 ? 'o' : 'h', t);
    }
  }
  function sched() {
    if (!A.ready || !song) return;
    const ctx = A.ctx;
    if (ctx.state !== 'running') return;
    if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.22) {
      playStep(step, nextT);
      nextT += 60 / song.bpm / 4;
      step++;
    }
  }
  setInterval(sched, 60);

  A.music = function (name) {
    if (!A.ready) { A.pending = name; return; }
    if (A.track === name) return;
    A.track = name;
    song = SONGS[name] || null;
    if (!song) return;
    melody = melCache[name] || (melCache[name] = genMelody(song));
    step = 0;
    nextT = A.ctx.currentTime + 0.06;
  };
  A.stopMusic = function () { A.track = null; song = null; };
})();
