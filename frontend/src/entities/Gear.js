// 3D-shaded bevelled mechanical gear with radial metallic sheen and cast shadow.

export class Gear {
  constructor({ x, y, radius = 32, teeth = 10, color = "#A9633C", rimColor = "#C69A45", speed = 0.8 }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.teeth = teeth;
    this.color = color;
    this.rimColor = rimColor;
    this.baseSpeed = speed;
    this.angle = Math.random() * Math.PI * 2;
    this.activeSpeed = speed * 0.25;
  }

  update(dt, powered = true) {
    const target = powered ? this.baseSpeed : this.baseSpeed * 0.12;
    this.activeSpeed += (target - this.activeSpeed) * Math.min(1, dt * 4);
    this.angle += this.activeSpeed * dt;
  }

  render(ctx) {
    const rOuter = this.radius;
    const rInner = this.radius * 0.78;
    const step = (Math.PI * 2) / this.teeth;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle 3D cast shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.25)";
    ctx.beginPath();
    ctx.arc(3, 4, rInner + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    ctx.beginPath();
    for (let i = 0; i < this.teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.2;
      const a2 = a0 + step * 0.55;
      const a3 = a0 + step * 0.75;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      } else {
        ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      }
      ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
      ctx.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      ctx.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
    }
    ctx.closePath();

    const metalGrad = ctx.createRadialGradient(-rOuter * 0.3, -rOuter * 0.3, 4, 0, 0, rOuter);
    metalGrad.addColorStop(0, "#FFF4D6");
    metalGrad.addColorStop(0.35, this.color);
    metalGrad.addColorStop(1, "#3B2219");
    ctx.fillStyle = metalGrad;
    ctx.fill();
    ctx.strokeStyle = "#211A20";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner recessed gear plate & radial clockwork spokes
    ctx.fillStyle = "#22254C";
    ctx.beginPath();
    ctx.arc(0, 0, rInner * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.rimColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = this.rimColor;
    ctx.lineWidth = 2.4;
    for (let s = 0; s < 4; s += 1) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * rInner * 0.2, Math.sin(sa) * rInner * 0.2);
      ctx.lineTo(Math.cos(sa) * rInner * 0.55, Math.sin(sa) * rInner * 0.55);
      ctx.stroke();
    }

    ctx.fillStyle = this.rimColor;
    ctx.beginPath();
    ctx.arc(0, 0, rInner * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
