// audio.js — every sound in the game is synthesised with WebAudio: no audio files,
// no network, nothing to load. A tiny helper builds each effect from oscillators
// and filtered noise, and a quiet wave loop runs under the scene.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.waveNodes = null;
  }

  // Created lazily on the first user gesture, so browsers allow it.
  ensure() {
    if (this.ctx) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.startWaves();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.waveNodes) this.waveNodes.gain.gain.value = muted ? 0 : 0.05;
  }

  // A slow filtered-noise swell, looped, like waves on a shingle shore.
  startWaves() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    lfo.start();
    this.waveNodes = { gain };
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, freq, when = 0, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur);
  }

  click() { this.tone(660, 0.07, 'triangle', 0.12); }
  step() { this.noise(0.06, 0.05, 300, 0, 'lowpass'); }
  unlock() {
    this.tone(140, 0.12, 'square', 0.1);
    this.tone(90, 0.18, 'square', 0.12, 0.09);
    this.noise(0.08, 0.1, 1800, 0.02);
  }
  pour() { this.noise(0.7, 0.09, 900, 0); this.tone(320, 0.5, 'sine', 0.03, 0, 210); }
  strike() {
    this.noise(0.12, 0.16, 3200, 0);
    this.tone(180, 0.5, 'sawtooth', 0.05, 0.05, 60);
    this.noise(0.5, 0.05, 500, 0.1, 'lowpass');
  }
  meow() { this.tone(620, 0.28, 'sine', 0.09, 0, 940); this.tone(940, 0.2, 'sine', 0.06, 0.22, 700); }
  chime() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.11, i * 0.09));
  }
  denied() { this.tone(220, 0.16, 'triangle', 0.09); this.tone(180, 0.2, 'triangle', 0.08, 0.12); }
}
