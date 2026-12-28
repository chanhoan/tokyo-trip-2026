// An original loop, synthesised on the spot: F, G, Em, Am at 116 bpm, fuller as the recap goes on.
const CHORDS = [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]];
const LEAD = [12, null, 7, null, 12, 16, null, 14, null, 12, null, 7, 9, null, 7, null];
const STEP = 60 / 116 / 4;
export class Band {
  constructor(ctx) {
    this.ctx = ctx; this.level = 0; this.step = 0;
    this.out = ctx.createGain(); this.out.gain.value = 0.5;
    const squash = ctx.createDynamicsCompressor(); this.out.connect(squash); squash.connect(ctx.destination);
    this.hiss = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    this.hiss.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  }
  note(midi, t, len, gain, type, cut) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(f); f.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  noise(t, len, gain, cut) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    s.buffer = this.hiss; f.type = 'highpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len);
  }
  kick(t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.28);
  }
  bar(step, t) {
    const chord = CHORDS[Math.floor(step / 16) % 4], s = step % 16;
    if ([0, 3, 6, 10, 13].includes(s)) chord.forEach((n) => this.note(n + 12, t, 0.34, 0.075, 'sawtooth', 1700));
    if (this.level > 0) {
      if (s % 4 === 0) this.kick(t);
      if (s % 8 === 4) this.noise(t, 0.16, 0.3, 1500);
      if (s % 2 === 0) this.noise(t, 0.04, s % 4 === 2 ? 0.14 : 0.06, 7500);
      if (s % 4 !== 0 && s % 2 === 0) this.note(chord[0] - 12, t, 0.2, 0.34, 'triangle', 700);
    }
    if (this.level > 1 && LEAD[s] !== null) this.note(chord[0] + 12 + LEAD[s], t, 0.22, 0.075, 'square', 2600);
  }
  play() {
    this.at = this.ctx.currentTime + 0.06;
    const fill = () => { while (this.at < this.ctx.currentTime + 0.3) { this.bar(this.step, this.at); this.step += 1; this.at += STEP; } };
    fill(); this.loop = setInterval(fill, 80);
  }
  fade(to) { this.out.gain.setTargetAtTime(to, this.ctx.currentTime, 0.15); }
  sound(kind) {
    const t = this.ctx.currentTime;
    if (kind === 'tick') this.note(88, t, 0.05, 0.12, 'square', 5000);
    if (kind === 'pop') [76, 83].forEach((n, i) => this.note(n, t + i * 0.05, 0.12, 0.25, 'triangle', 6000));
    if (kind === 'win') [72, 76, 79, 84].forEach((n, i) => this.note(n, t + i * 0.08, 0.35, 0.22, 'square', 4000));
    if (kind === 'no') [50, 45].forEach((n, i) => this.note(n, t + i * 0.14, 0.25, 0.4, 'sawtooth', 900));
    if (kind === 'drum') for (let i = 0; i < 14; i += 1) this.noise(t + i * 0.07, 0.06, 0.1 + i * 0.02, 900);
  }
}
