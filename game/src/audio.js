// Synthesised audio only (WebAudio): whistle, kick thump, crowd swell. No files, no network.
export class AudioBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
  }
  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const g = this.ctx.createGain();
        g.gain.value = 0.05;
        g.connect(this.ctx.destination);
        this.crowdGain = g;
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  blip(freq, dur, type = 'sine', vol = 0.2) {
    const c = this.ensure(); if (!c || this.muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  kick() { this.blip(90, 0.12, 'sine', 0.35); }
  whistle(long = false) {
    this.blip(2200, long ? 0.7 : 0.25, 'square', 0.12);
    if (long) setTimeout(() => this.blip(2200, 0.5, 'square', 0.12), 250);
  }
  crowdSwell(level = 1) {
    const c = this.ensure(); if (!c || this.muted || !this.crowdGain) return;
    this.crowdGain.gain.setTargetAtTime(0.05 + 0.12 * level, c.currentTime, 0.1);
    setTimeout(() => this.crowdGain.gain.setTargetAtTime(0.05, c.currentTime, 0.8), 1200);
  }
}
