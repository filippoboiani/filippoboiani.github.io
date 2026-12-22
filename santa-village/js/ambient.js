// "Cozy sounds": a synthesised fireplace and music-box carols. Everything is generated, nothing is downloaded.
// The melodies are traditional and in the public domain.
const TUNES = [
  { title: 'Silent Night', beat: 0.62, notes: 'G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1 G4 1 E4 1 G4 1.5 F4 .5 D4 1 C4 6' },
  { title: 'Deck the Halls', beat: 0.46, notes: 'G4 1.5 F4 .5 E4 1 D4 1 C4 1 D4 1 E4 1 C4 1 D4 .5 E4 .5 F4 .5 D4 .5 E4 1.5 D4 .5 C4 1 B3 1 C4 2 G4 1.5 F4 .5 E4 1 D4 1 C4 1 D4 1 E4 1 C4 1 D4 .5 E4 .5 F4 .5 D4 .5 E4 1.5 D4 .5 C4 1 B3 1 C4 2 D4 1.5 E4 .5 F4 1 D4 1 E4 1.5 F4 .5 G4 1 D4 1 E4 .5 F#4 .5 G4 1 A4 .5 B4 .5 C5 1 B4 1 A4 1 G4 2 G4 1.5 F4 .5 E4 1 D4 1 C4 1 D4 1 E4 1 C4 1 A4 .5 A4 .5 A4 .5 A4 .5 G4 1.5 F4 .5 E4 1 D4 1 C4 4' },
  { title: 'Jingle Bells', beat: 0.44, notes: 'E4 1 E4 1 E4 2 E4 1 E4 1 E4 2 E4 1 G4 1 C4 1.5 D4 .5 E4 4 F4 1 F4 1 F4 1.5 F4 .5 F4 1 E4 1 E4 1 E4 .5 E4 .5 E4 1 D4 1 D4 1 E4 1 D4 2 G4 2 E4 1 E4 1 E4 2 E4 1 E4 1 E4 2 E4 1 G4 1 C4 1.5 D4 .5 E4 4 F4 1 F4 1 F4 1.5 F4 .5 F4 1 E4 1 E4 1 E4 .5 E4 .5 G4 1 G4 1 F4 1 D4 1 C4 4' },
].map((t) => ({ ...t, notes: parse(t.notes) }));

function parse(text) {
  const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, w = text.split(' '), out = [];
  for (let i = 0; i < w.length; i += 2) {
    const [, n, sharp, oct] = w[i].match(/^([A-G])(#?)(\d)$/);
    out.push([440 * 2 ** ((semis[n] + (sharp ? 1 : 0) + (Number(oct) + 1) * 12 - 69) / 12), Number(w[i + 1])]);
  }
  return out;
}

export class Ambient {
  playing = false; index = 0; volume = 0.6;
  constructor(onChange) { this.onChange = onChange; }
  get state() { return { title: TUNES[this.index].title, artist: 'Cozy sounds by the fire', playing: this.playing }; }

  build() {
    const x = (this.ctx = new AudioContext()), sr = x.sampleRate;
    this.master = x.createGain(); this.master.gain.value = 0; this.master.connect(x.destination);
    const buf = (sec, ch, fill) => { const b = x.createBuffer(ch, sec * sr, sr); for (let c = 0; c < ch; c++) fill(b.getChannelData(c)); return b; };
    // Room: a short generated reverb tail
    this.room = x.createConvolver();
    this.room.buffer = buf(2.8, 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; });
    const wet = x.createGain(); wet.gain.value = 0.35; this.room.connect(wet).connect(this.master);
    // Fire bed: brown noise through a low-pass filter that flickers
    this.noise = buf(1, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const bed = x.createBufferSource(); bed.loop = true;
    bed.buffer = buf(6, 2, (d) => {
      let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; }
      const n = sr >> 2; for (let i = 0; i < n; i++) d[d.length - n + i] = d[d.length - n + i] * (1 - i / n) + d[i] * (i / n) * (i / n); // ease the loop seam
    });
    const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    const g = x.createGain(); g.gain.value = 0.42;
    const lfo = x.createOscillator(), depth = x.createGain(); lfo.frequency.value = 0.23; depth.gain.value = 0.12; lfo.connect(depth).connect(g.gain); lfo.start();
    bed.connect(lp).connect(g).connect(this.master); bed.start();
  }

  bell(f, at, len) {
    const x = this.ctx, out = x.createGain(); out.connect(this.bus);
    for (const [ratio, gain, decay] of [[1, 0.2, 1], [2, 0.07, 0.7], [3.01, 0.035, 0.4], [5.4, 0.018, 0.16], [0.5, 0.06, 1.2]]) {
      const o = x.createOscillator(), g = x.createGain(), end = at + Math.max(0.5, (1.1 + len) * decay);
      o.frequency.value = f * ratio; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(g).connect(out); o.start(at); o.stop(end + 0.05);
    }
  }
  pop(at) {
    const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), d = 0.004 + Math.random() ** 3 * 0.05;
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 4200; f.Q.value = 1.4;
    g.gain.setValueAtTime(0.05 + Math.random() ** 3 * 0.5, at); g.gain.exponentialRampToValueAtTime(0.0008, at + d);
    s.connect(f).connect(g).connect(this.master); s.start(at, Math.random() * 0.8, d + 0.02);
  }

  /** Starts a tune on its own bus, so a skipped tune can fade out under the next one. */
  cue(delay) {
    const x = this.ctx;
    if (this.bus) { const old = this.bus; old.gain.setTargetAtTime(0, x.currentTime, 0.12); setTimeout(() => old.disconnect(), 1500); }
    this.bus = x.createGain(); this.bus.connect(this.master); this.bus.connect(this.room);
    this.step = 0; this.next = x.currentTime + delay;
  }
  tick = () => {
    const x = this.ctx, until = x.currentTime + 1.4, tune = TUNES[this.index];
    while (this.popAt < until) { this.pop(Math.max(x.currentTime, this.popAt)); this.popAt += Math.random() ** 2 * 0.55 + 0.015; }
    while (this.next < until) {
      if (this.step >= tune.notes.length) { this.index = (this.index + 1) % TUNES.length; this.cue(5); this.onChange(); return; }
      const [f, beats] = tune.notes[this.step++], len = beats * tune.beat;
      this.bell(f, Math.max(x.currentTime, this.next + Math.random() * 0.018), len); this.next += len;
    }
  };

  async play() {
    if (this.playing) return;
    if (!this.ctx) this.build();
    this.playing = true; this.onChange();
    await this.ctx.resume();
    if (!this.playing) return;
    this.popAt = this.ctx.currentTime; this.cue(1.2); this.setVolume(this.volume);
    clearInterval(this.timer); this.timer = setInterval(this.tick, 250); this.tick();
  }
  stop() {
    if (!this.playing) return;
    this.playing = false; clearInterval(this.timer);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    setTimeout(() => { if (!this.playing) this.ctx.suspend(); }, 900);
    this.onChange();
  }
  toggle() { return this.playing ? this.stop() : this.play(); }
  skip(d) {
    this.index = (this.index + d + TUNES.length) % TUNES.length;
    if (this.playing && this.bus) this.cue(0.4);
    this.onChange();
  }
  setVolume(v) { this.volume = v; if (this.playing) this.master.gain.setTargetAtTime(v * v * 1.5, this.ctx.currentTime, 0.08); }
}
