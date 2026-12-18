// インタラクティブ・ミュージック（ローファイ／ジャズ）と効果音。音源ファイルは使わず Web Audio で合成する。

let ctx = null, master, musicBus, musicLP, sfxBus, noiseBuf, crackleGain, timer = null;
const vol = { bgm: 0.55, sfx: 0.8 };
const M = { style: 'lofi', intensity: 0, extraBpm: 0, bpm: 76, step: 0, nextTime: 0, duckUntil: 0 };

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

// ii - V - I - VI（Dm9 / G13 / Cmaj9 / A7b9）
const PROG = [
  { root: 38, chord: [53, 57, 60, 64] },
  { root: 43, chord: [53, 59, 64, 69] },
  { root: 36, chord: [52, 55, 59, 62] },
  { root: 45, chord: [55, 58, 61, 64] },
];

export function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC(); } catch (e) { ctx = null; return; }
  master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3;
  master.connect(comp); comp.connect(ctx.destination);

  musicBus = ctx.createGain();
  musicLP = ctx.createBiquadFilter();
  musicLP.type = 'lowpass'; musicLP.frequency.value = 4200;
  musicBus.connect(musicLP); musicLP.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.connect(master);
  applyVolumes();

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startCrackle();

  M.nextTime = ctx.currentTime + 0.15;
  timer = setInterval(schedule, 25);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
}

function applyVolumes() {
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(vol.bgm * 0.55, ctx.currentTime, 0.1);
  sfxBus.gain.setTargetAtTime(vol.sfx, ctx.currentTime, 0.05);
}

export function setVolumes(bgm, sfx) { vol.bgm = bgm; vol.sfx = sfx; applyVolumes(); }

export function setStyle(style) {
  M.style = style === 'jazz' ? 'jazz' : 'lofi';
  if (crackleGain) crackleGain.gain.setTargetAtTime(M.style === 'lofi' ? 0.05 : 0.018, ctx.currentTime, 0.3);
}

// mode: 'explore' | 'battle'。
// progress = 勝負の進み具合（0〜1）、heat = 勝利数 ÷ ターン数（0〜1）。終盤ほど、勝つほどテンポと緊張感が上がる
export function setMood(mode, progress = 0, heat = 0) {
  if (mode === 'battle') {
    M.intensity = Math.min(1, 0.28 + progress * 0.5 + heat * 0.3);
    M.extraBpm = Math.round(progress * 16 + heat * 18);
  } else {
    M.intensity = 0;
    M.extraBpm = 0;
  }
  if (ctx) musicLP.frequency.setTargetAtTime(3600 + M.intensity * 6500, ctx.currentTime, 0.6);
}

// クラッシュ時などに音楽を一瞬止める
export function duck(sec = 2) {
  if (!ctx) return;
  M.duckUntil = ctx.currentTime + sec;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(vol.bgm * 0.55, ctx.currentTime + sec, 0.8);
}

function baseBpm() { return M.style === 'jazz' ? 96 : 76; }

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const target = baseBpm() + M.extraBpm;
  M.bpm += (target - M.bpm) * 0.04;
  if (M.nextTime < ctx.currentTime - 0.25) M.nextTime = ctx.currentTime + 0.05;
  while (M.nextTime < ctx.currentTime + 0.13) {
    const six = 60 / M.bpm / 4;
    if (M.nextTime > M.duckUntil) playStep(M.step, M.nextTime, six);
    M.nextTime += six;
    M.step = (M.step + 1) % 64;
  }
}

function playStep(step, t, six) {
  const bar = (step >> 4) & 3, s = step & 15;
  const ch = PROG[bar], next = PROG[(bar + 1) & 3];
  const I = M.intensity;
  const swing = M.style === 'jazz' ? 0.33 : 0.2;
  const tt = (s % 4 === 2) ? t + six * swing * 2 : t;
  const barLen = six * 16;

  if (M.style === 'lofi') {
    if (s === 0 || s === 10 || (s === 7 && I > 0.5)) kick(t, s === 0 ? 1 : 0.75);
    if (s === 4 || s === 12) snare(t, 0.9);
    if (s % 2 === 0) hat(tt, s % 4 === 0 ? 0.55 : 0.4);
    else if (I > 0.55) hat(tt, 0.22);
    if (s === 14 && I > 0.75) hat(tt, 0.5, true);
    if (s === 0) ch.chord.forEach((n, i) => epiano(n, t + i * 0.012, barLen * 0.9, 0.85));
    if (s === 10 && bar % 2 === 1) ch.chord.forEach((n) => epiano(n, tt, barLen * 0.35, 0.45));
    if (s === 0) bass(ch.root, t, six * 6, 1);
    if (s === 7) bass(ch.root + 12, tt, six * 2, 0.45);
    if (s === 10) bass(ch.root + 7, t, six * 4, 0.8);
    if ((s === 2 || s === 6 || s === 14) && Math.random() < 0.18 + I * 0.25) {
      bell(ch.chord[Math.floor(Math.random() * 4)] + 12, tt, 0.7);
    }
  } else {
    if (s % 4 === 0 || s === 6 || s === 14) ride(tt, s % 4 === 0 ? 0.8 : 0.55);
    if (s === 4 || s === 12) { hat(t, 0.35); brush(t, 0.8); }
    if (s === 0 || s === 8) kick(t, 0.35);
    if (s % 4 === 0) {
      const beat = s / 4;
      const third = ch.chord[0] - 12 - ch.root === 3 ? 3 : 4;
      const walk = [ch.root, ch.root + third, ch.root + 7, next.root + (Math.random() < 0.5 ? -1 : 1)];
      bass(walk[beat], t, six * 3.6, 0.9);
    }
    if ((s === 6 && bar % 2 === 0) || (s === 14 && bar % 2 === 1) || (s === 10 && Math.random() < 0.3)) {
      ch.chord.forEach((n) => epiano(n, tt, six * 3, 0.7));
    }
    if (I > 0.5 && s % 2 === 1) hat(tt, 0.15);
  }
  if (I > 0.35 && s === 0) pad(ch.chord, t, barLen, I);
  if (I > 0.8 && s % 4 === 0 && s > 0) pulse(ch.root + 24, t, six * 1.5);
}

// ---------- 楽器 ----------
function out(node, dest = musicBus) { node.connect(dest); return node; }

function noiseSrc(t, dur) {
  const n = ctx.createBufferSource();
  n.buffer = noiseBuf;
  n.start(t, Math.random() * 1.5);
  n.stop(t + dur + 0.05);
  return n;
}

function envGain(t, a, peak, d) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return g;
}

function kick(t, v) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.1);
  const g = envGain(t, 0.004, 0.75 * v, 0.3);
  o.connect(g); out(g);
  o.start(t); o.stop(t + 0.4);
}

function snare(t, v) {
  const n = noiseSrc(t, 0.2);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.7;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
  const g = envGain(t, 0.003, 0.2 * v, 0.17);
  n.connect(bp); bp.connect(lp); lp.connect(g); out(g);
  const o = ctx.createOscillator(); o.frequency.value = 185;
  const g2 = envGain(t, 0.002, 0.12 * v, 0.08);
  o.connect(g2); out(g2); o.start(t); o.stop(t + 0.12);
}

function hat(t, v, open = false) {
  const n = noiseSrc(t, open ? 0.25 : 0.06);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
  const g = envGain(t, 0.002, 0.07 * v, open ? 0.2 : 0.035);
  n.connect(hp); hp.connect(g); out(g);
}

function ride(t, v) {
  const n = noiseSrc(t, 0.4);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5600; bp.Q.value = 1.4;
  const g = envGain(t, 0.002, 0.07 * v, 0.34);
  n.connect(bp); bp.connect(g); out(g);
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 3150;
  const g2 = envGain(t, 0.002, 0.006 * v, 0.25);
  o.connect(g2); out(g2); o.start(t); o.stop(t + 0.3);
}

function brush(t, v) {
  const n = noiseSrc(t, 0.2);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.5;
  const g = envGain(t, 0.02, 0.06 * v, 0.14);
  n.connect(bp); bp.connect(g); out(g);
}

function epiano(m, t, dur, v) {
  const f = mtof(m);
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2.003;
  const g2 = ctx.createGain(); g2.gain.value = 0.16;
  const g = ctx.createGain();
  const peak = 0.075 * v;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.5, dur));
  o1.connect(g); o2.connect(g2); g2.connect(g); out(g);
  o1.start(t); o2.start(t);
  o1.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
}

function bell(m, t, v) {
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m);
  const g = envGain(t, 0.005, 0.045 * v, 0.9);
  o.connect(g); out(g); o.start(t); o.stop(t + 1);
}

function bass(m, t, dur, v) {
  const f = mtof(m);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f;
  const g2 = ctx.createGain(); g2.gain.value = 0.35;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
  const g = envGain(t, 0.01, 0.34 * v, dur);
  o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); out(g);
  o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
}

function pad(chord, t, dur, I) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + I * 1600; lp.Q.value = 2;
  const g = ctx.createGain();
  const lvl = 0.018 + I * 0.03;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(lvl, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05);
  lp.connect(g); out(g);
  for (const m of chord) {
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.value = mtof(m - 12); o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur * 1.1);
    }
  }
}

function pulse(m, t, dur) {
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = mtof(m);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  const g = envGain(t, 0.005, 0.02, dur);
  o.connect(lp); lp.connect(g); out(g); o.start(t); o.stop(t + dur + 0.05);
}

function startCrackle() {
  const len = ctx.sampleRate * 3;
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * 0.04;
    if (Math.random() < 0.0006) d[i] = (Math.random() * 2 - 1) * 0.9;
  }
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
  crackleGain = ctx.createGain(); crackleGain.gain.value = 0.05;
  src.connect(lp); lp.connect(crackleGain); crackleGain.connect(musicBus);
  src.start();
}

// ---------- 効果音 ----------
function tone(freq, delay, dur, type = 'sine', v = 0.1, lpf = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = envGain(t, 0.005, v, dur);
  if (lpf) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpf;
    o.connect(lp); lp.connect(g);
  } else o.connect(g);
  g.connect(sfxBus);
  o.start(t); o.stop(t + dur + 0.05);
}

function noiseHit(delay, dur, v, type, freq, q = 1) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const n = noiseSrc(t, dur);
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = envGain(t, 0.003, v, dur);
  n.connect(f); f.connect(g); g.connect(sfxBus);
}

const arp = (notes, gap, dur, type, v, lpf) => notes.forEach((n, i) => tone(mtof(n), i * gap, dur, type, v, lpf));

export const sfx = {
  click() { tone(1500, 0, 0.03, 'square', 0.025, 4000); },
  card() { noiseHit(0, 0.07, 0.22, 'highpass', 2800); noiseHit(0.03, 0.05, 0.1, 'bandpass', 1200); },
  flip() { noiseHit(0, 0.09, 0.18, 'bandpass', 3200, 0.8); tone(660, 0.02, 0.06, 'triangle', 0.03); },
  chip() { tone(2350, 0, 0.09, 'sine', 0.07); tone(3120, 0.035, 0.12, 'sine', 0.05); },
  coins(n = 6) { for (let i = 0; i < n; i++) { tone(rnd(2200, 3400), i * 0.055, 0.1, 'sine', 0.05); } },
  pickup() { arp([79, 84, 91], 0.07, 0.35, 'sine', 0.07); },
  unlock() { arp([67, 71, 74, 79, 83], 0.08, 0.4, 'triangle', 0.06); },
  win() { arp([72, 76, 79, 84], 0.08, 0.35, 'triangle', 0.08); },
  just21() { arp([76, 79, 83, 88, 91, 95], 0.06, 0.5, 'sine', 0.08); noiseHit(0.3, 0.6, 0.05, 'highpass', 8000); },
  push() { arp([67, 67], 0.15, 0.2, 'triangle', 0.05); },
  bust() { arp([62, 58, 55], 0.09, 0.3, 'sawtooth', 0.05, 1200); },
  alert() { tone(988, 0, 0.08, 'square', 0.04, 3000); tone(988, 0.14, 0.08, 'square', 0.04, 3000); },
  ding() { tone(1319, 0, 0.9, 'sine', 0.08); tone(1047, 0.25, 1.1, 'sine', 0.08); },
  trick() { arp([84, 79, 88], 0.05, 0.25, 'sine', 0.06); noiseHit(0, 0.3, 0.04, 'highpass', 6000); },
  crash() {
    if (!ctx) return;
    noiseHit(0, 0.7, 0.35, 'highpass', 1800);
    noiseHit(0, 0.25, 0.25, 'bandpass', 900, 0.6);
    for (let i = 0; i < 16; i++) tone(rnd(2500, 7500), rnd(0, 0.35), rnd(0.15, 0.7), 'sine', 0.035);
    tone(55, 0, 0.9, 'sine', 0.35);
  },
  dream() {
    [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79, 84]].forEach((c, i) =>
      c.forEach((n) => tone(mtof(n), i * 0.28, i === 2 ? 1.6 : 0.3, 'sawtooth', 0.035, 2600)));
    this.coins(10);
  },
};
