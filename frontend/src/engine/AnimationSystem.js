import { easeOutCubic, clamp } from "./Physics.js";

// Manages delta-time tweens, energy pulses, controlled camera shake, and reduced-motion flags.

export class AnimationSystem {
  constructor() {
    this.time = 0;
    this.shakeMagnitude = 0;
    this.hitStopTimer = 0;
    this.reducedMotion = false;
    this.pulses = [];
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  reset() {
    this.shakeMagnitude = 0;
    this.hitStopTimer = 0;
    this.pulses = [];
  }

  triggerShake(amount = 4) {
    if (this.reducedMotion) return;
    this.shakeMagnitude = Math.max(this.shakeMagnitude, amount);
  }

  triggerHitStop(seconds = 0.045) {
    if (this.reducedMotion) return;
    this.hitStopTimer = Math.max(this.hitStopTimer, seconds);
  }

  addPulse(x, y, maxRadius = 56, color = "#55DDE0", duration = 0.45) {
    this.pulses.push({
      x,
      y,
      maxRadius,
      color,
      elapsed: 0,
      duration,
    });
  }

  update(dt) {
    this.time += dt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
    }
    if (this.shakeMagnitude > 0) {
      this.shakeMagnitude = Math.max(0, this.shakeMagnitude - dt * 18);
    }
    for (let i = this.pulses.length - 1; i >= 0; i -= 1) {
      const pulse = this.pulses[i];
      pulse.elapsed += dt;
      if (pulse.elapsed >= pulse.duration) {
        this.pulses.splice(i, 1);
      }
    }
  }

  getShakeOffset() {
    if (this.reducedMotion || this.shakeMagnitude <= 0.05) {
      return { x: 0, y: 0 };
    }
    return {
      x: (Math.random() - 0.5) * 2 * this.shakeMagnitude,
      y: (Math.random() - 0.5) * 2 * this.shakeMagnitude,
    };
  }

  renderPulses(ctx) {
    for (const pulse of this.pulses) {
      const t = easeOutCubic(clamp(pulse.elapsed / pulse.duration, 0, 1));
      const radius = 8 + (pulse.maxRadius - 8) * t;
      const alpha = (1 - t) * 0.85;
      ctx.save();
      ctx.strokeStyle = pulse.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner echo shockwave ring
      if (radius > 14) {
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, radius * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
