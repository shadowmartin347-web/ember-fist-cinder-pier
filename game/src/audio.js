// Ember Fist — synthesized sound effects (WebAudio, no audio files).
// Created lazily on first user input; silent in headless/shot captures.

export class AudioFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  _ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch { return false; }
  }
  unlock() { this._ensure(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  _tone(freq, dur, type, gain) {
    if (!this.enabled || !this._ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur);
    } catch { /* audio is decoration, never fatal */ }
  }
  hit() { this._tone(180, 0.12, 'square', 0.16); }
  heavy() { this._tone(110, 0.2, 'sawtooth', 0.2); }
  block() { this._tone(320, 0.08, 'triangle', 0.12); }
  special() { this._tone(520, 0.3, 'sawtooth', 0.18); }
  ko() { this._tone(70, 0.6, 'sawtooth', 0.25); }
  select() { this._tone(660, 0.08, 'sine', 0.12); }
  playEvent(ev) {
    if (ev.type === 'hit') this.hit();
    else if (ev.type === 'block') this.block();
    else if (ev.type === 'ko') this.ko();
    else if (ev.type === 'move' && ev.move && /Special|Rush|Slash|Grab|Kick/.test(ev.move)) this.special();
  }
}
