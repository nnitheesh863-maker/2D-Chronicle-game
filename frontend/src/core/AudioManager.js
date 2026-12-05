// Web Audio API procedural sound & harmonic music engine for G1665: Chronicle Commutator.
// Respects browser autoplay rules and separate Master / Music / SFX volumes.

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.unlocked = false;
    this.muted = false;
    this.volumes = { master: 0.8, music: 0.45, sfx: 0.75 };
    this._ambientTimer = null;
    this._musicStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._applyVolumes();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.startAmbient();
  }

  setVolumes({ master, music, sfx }) {
    if (master != null) this.volumes.master = master;
    if (music != null) this.volumes.music = music;
    if (sfx != null) this.volumes.sfx = sfx;
    this._applyVolumes();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyVolumes();
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const m = this.muted ? 0 : this.volumes.master;
    this.masterGain.gain.setTargetAtTime(m, this.ctx.currentTime, 0.03);
    this.musicGain.gain.setTargetAtTime(this.volumes.music, this.ctx.currentTime, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, this.ctx.currentTime, 0.03);
  }

  startAmbient() {
    if (!this.ctx || this._ambientTimer) return;
    const scale = [220, 261.63, 293.66, 329.63, 392.0, 440]; // Warm D-dorian / A-minor manuscript feel
    this._ambientTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
      const now = this.ctx.currentTime;
      const freq = scale[this._musicStep % scale.length];
      this._musicStep = (this._musicStep + 1 + (this._musicStep % 3 === 0 ? 1 : 0)) % scale.length;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 0.5, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.5);
    }, 2200);
  }

  _playTone(freq, duration, { type = "triangle", gainPeak = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSelect() {
    this._playTone(540, 0.08, { type: "sine", gainPeak: 0.12, slideTo: 660 });
  }

  playFlip() {
    // Crisp brass ratchet click + subtle chime
    this._playTone(220, 0.07, { type: "square", gainPeak: 0.12, slideTo: 140 });
    this._playTone(720, 0.12, { type: "triangle", gainPeak: 0.11, slideTo: 880, delay: 0.02 });
  }

  playInvalid() {
    this._playTone(150, 0.14, { type: "sawtooth", gainPeak: 0.09, slideTo: 110 });
  }

  playCircuitHum() {
    this._playTone(440, 0.25, { type: "sine", gainPeak: 0.12, slideTo: 660 });
    this._playTone(880, 0.28, { type: "triangle", gainPeak: 0.08, delay: 0.04 });
  }

  playGravityShift() {
    this._playTone(180, 0.35, { type: "triangle", gainPeak: 0.2, slideTo: 110 });
    this._playTone(360, 0.28, { type: "sine", gainPeak: 0.14, slideTo: 540, delay: 0.08 });
  }

  playPurify() {
    this._playTone(620, 0.18, { type: "sine", gainPeak: 0.16, slideTo: 980 });
  }

  playInkCorrupt() {
    this._playTone(140, 0.24, { type: "sawtooth", gainPeak: 0.14, slideTo: 75 });
  }

  playSealActivate() {
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((f, idx) => {
      this._playTone(f, 0.55, { type: "triangle", gainPeak: 0.14, delay: idx * 0.06 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._playTone(f, 0.55, { type: "triangle", gainPeak: 0.16, delay: idx * 0.1 });
    });
  }

  playGameOver() {
    const notes = [293.66, 261.63, 220, 164.81];
    notes.forEach((f, idx) => {
      this._playTone(f, 0.4, { type: "sawtooth", gainPeak: 0.11, delay: idx * 0.12 });
    });
  }

  destroy() {
    if (this._ambientTimer) {
      clearInterval(this._ambientTimer);
      this._ambientTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
