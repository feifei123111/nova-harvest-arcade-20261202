// Nova Harvest — all sound is synthesized with WebAudio. No audio files, no
// network, nothing to load: every effect is a few oscillators shaped in code.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Called on the first real user gesture; browsers forbid audio before one.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // Headless screenshot runs and muted browsers: silence is fine.
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ freq = 440, to = null, dur = 0.12, type = 'sine', vol = 0.5, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Never let a sound effect break the game.
    }
  }

  // Catch pitch climbs with the combo: the streak is audible.
  catch(comboStep) {
    const base = 520 + comboStep * 60;
    this.tone({ freq: base, to: base * 1.5, dur: 0.09, type: 'triangle', vol: 0.5 });
    this.tone({ freq: base * 2, dur: 0.06, type: 'sine', vol: 0.22, delay: 0.02 });
  }

  cyanCatch(comboStep) {
    const base = 660 + comboStep * 60;
    this.tone({ freq: base, to: base * 1.6, dur: 0.1, type: 'sine', vol: 0.5 });
    this.tone({ freq: base * 1.5, to: base * 2, dur: 0.12, type: 'triangle', vol: 0.3, delay: 0.03 });
  }

  novaCatch() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.4, delay: i * 0.05 }));
    this.tone({ freq: 180, to: 40, dur: 0.3, type: 'sine', vol: 0.5 });
  }

  hit() {
    this.tone({ freq: 220, to: 48, dur: 0.28, type: 'sawtooth', vol: 0.6 });
    this.tone({ freq: 90, to: 30, dur: 0.3, type: 'square', vol: 0.4 });
  }

  shieldBreak() {
    this.tone({ freq: 900, to: 300, dur: 0.18, type: 'square', vol: 0.35 });
  }

  powerup() {
    [440, 587, 880].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.12, type: 'sine', vol: 0.4, delay: i * 0.06 }));
  }

  wave() {
    [392, 523, 659].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.16, type: 'triangle', vol: 0.45, delay: i * 0.09 }));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.3, type: 'triangle', vol: 0.45, delay: i * 0.16 }));
  }

  start() {
    [262, 392, 523].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.12, type: 'triangle', vol: 0.4, delay: i * 0.07 }));
  }
}
