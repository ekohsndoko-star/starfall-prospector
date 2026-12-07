// Starfall Prospector — every sound is synthesized with WebAudio: no audio
// files, no network. Nothing here runs until the player first interacts,
// so the browser's autoplay rules are never fought.
export class AudioBank {
  constructor() {
    this.ctx = null;
    this.thrustGain = null;
    this.thrustOsc = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      // A low looped sawtooth under the thrust, silent until the ship burns.
      this.thrustOsc = this.ctx.createOscillator();
      this.thrustOsc.type = 'sawtooth';
      this.thrustOsc.frequency.value = 55;
      this.thrustGain = this.ctx.createGain();
      this.thrustGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      this.thrustOsc.connect(filter);
      filter.connect(this.thrustGain);
      this.thrustGain.connect(this.ctx.destination);
      this.thrustOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  setThrust(on) {
    if (!this.ctx || !this.thrustGain) return;
    this.thrustGain.gain.setTargetAtTime(on ? 0.05 : 0, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (!this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  scanPing() {
    this.tone(880, 0.25, 'sine', 0.1);
    this.tone(1320, 0.3, 'sine', 0.07, 0.08);
  }

  discover() {
    this.tone(523, 0.18, 'triangle', 0.14);
    this.tone(659, 0.18, 'triangle', 0.14, 0.1);
    this.tone(784, 0.34, 'triangle', 0.16, 0.2);
  }

  dock() {
    this.tone(196, 0.16, 'square', 0.08);
    this.tone(294, 0.22, 'square', 0.08, 0.1);
  }

  mineTick() {
    this.tone(140, 0.08, 'square', 0.05);
  }

  alarm() {
    this.tone(220, 0.3, 'sawtooth', 0.09);
    this.tone(220, 0.3, 'sawtooth', 0.09, 0.35);
  }
}
