// audio.js — All sound is synthesized with WebAudio: no audio files,
// no network, nothing to load. Short blips for the swat, a two-note
// chime for a kill, a low thud for a hit, a rising arpeggio for a wave
// clear. The context is created on the first user gesture, so the page
// never autoplay-blocks; if audio is unavailable the game plays silent.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol || 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  swat() {
    this.blip(520, 0.08, 'triangle', 0.06);
  }

  kill() {
    this.blip(660, 0.07, 'sine', 0.08);
    this.blip(990, 0.1, 'sine', 0.06);
  }

  hit() {
    this.blip(140, 0.25, 'sawtooth', 0.1);
  }

  power() {
    this.blip(880, 0.08, 'sine', 0.08);
    this.blip(1174, 0.12, 'sine', 0.07);
  }

  waveClear() {
    this.blip(523, 0.1, 'sine', 0.08);
    this.blip(659, 0.1, 'sine', 0.08);
    this.blip(784, 0.16, 'sine', 0.08);
  }

  over() {
    this.blip(392, 0.2, 'triangle', 0.09);
    this.blip(311, 0.3, 'triangle', 0.09);
    this.blip(233, 0.45, 'triangle', 0.09);
  }
}
