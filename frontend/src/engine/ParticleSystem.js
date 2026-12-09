// Object-pooled 2D particle engine for electrical arcs, golden dust, ink droplets, and seals.

const MAX_PARTICLES = 220;

export class ParticleSystem {
  constructor() {
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: "#55DDE0",
      kind: "spark",
      alpha: 1,
    }));
  }

  reset() {
    for (const p of this.pool) {
      p.active = false;
    }
  }

  spawn(x, y, vx, vy, { life = 0.55, size = 3, color = "#55DDE0", kind = "spark" } = {}) {
    for (const p of this.pool) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = life;
        p.maxLife = life;
        p.size = size;
        p.color = color;
        p.kind = kind;
        p.alpha = 1;
        return p;
      }
    }
    return null;
  }

  emitBurst(x, y, count = 12, color = "#55DDE0", speed = 95, kind = "spark") {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.spawn(x, y, Math.cos(angle) * spd, Math.sin(angle) * spd, {
        life: 0.35 + Math.random() * 0.4,
        size: 1.8 + Math.random() * 2.6,
        color,
        kind,
      });
    }
  }

  emitAmbientDust(bounds, dt) {
    if (Math.random() > dt * 5.5) return;
    const x = bounds.x + Math.random() * bounds.w;
    const y = bounds.y + Math.random() * bounds.h;
    this.spawn(x, y, (Math.random() - 0.5) * 10, -8 - Math.random() * 12, {
      life: 2.2 + Math.random() * 1.4,
      size: 1.2 + Math.random() * 1.6,
      color: "#FFF4D6",
      kind: "dust",
    });
  }

  update(dt, gravityVec = { dc: 0, dr: 1 }) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      if (p.kind === "ink") {
        p.vx += gravityVec.dc * 28 * dt;
        p.vy += gravityVec.dr * 28 * dt;
      } else if (p.kind === "spark") {
        p.vx *= Math.pow(0.25, dt);
        p.vy *= Math.pow(0.25, dt);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
  }

  render(ctx) {
    for (const p of this.pool) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = p.kind === "dust" ? p.alpha * 0.35 : p.alpha * 0.9;
      if (p.kind === "spark" || p.kind === "gold") {
        ctx.globalCompositeOperation = "lighter";
      }
      ctx.fillStyle = p.color;
      if (p.kind === "dust" && p.size > 2) {
        const d = p.size * 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - d);
        ctx.lineTo(p.x + d * 0.7, p.y);
        ctx.lineTo(p.x, p.y + d);
        ctx.lineTo(p.x - d * 0.7, p.y);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "spark" && Math.hypot(p.vx, p.vy) > 15) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, p.size * 0.8);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * p.alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
