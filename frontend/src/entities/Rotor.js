import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

// 3D-shaded turbine Rotor with bevelled brass vanes, sapphire crystal core,
// and radial charge progress ring.

export class Rotor {
  constructor(config, layout) {
    this.id = config.id;
    this.type = "rotor";
    this.col = config.col;
    this.row = config.row;
    this.ports = config.ports || [0, 1, 2, 3];
    this.targetRpm = config.targetRpm || 3.2;
    this.chargeRate = config.chargeRate || 0.75;
    this.decayRate = config.decayRate || 0.25;
    this.pulseOnFlip = Boolean(config.pulseOnFlip);

    this.powered = false;
    this.contaminated = false;
    this.charge = 0;
    this.angle = 0;
    this.angularVelocity = 0;

    this.centerX = layout.x + (this.col + 0.5) * layout.cellSize;
    this.centerY = layout.y + (this.row + 0.5) * layout.cellSize;
  }

  getActivePorts() {
    return this.ports;
  }

  get isSynchronized() {
    return this.charge >= 0.99;
  }

  kick(amount = 0.2) {
    this.angularVelocity += amount;
  }

  update(dt) {
    if (this.powered) {
      this.angularVelocity += (this.targetRpm - this.angularVelocity) * Math.min(1, dt * 4.5);
      this.charge = Math.min(1, this.charge + this.chargeRate * dt);
    } else {
      this.angularVelocity += (0 - this.angularVelocity) * Math.min(1, dt * 2.5);
      this.charge = Math.max(0, this.charge - this.decayRate * dt);
    }
    this.angle += this.angularVelocity * dt;
  }

  render(ctx, cellSize) {
    const x = this.centerX;
    const y = this.centerY;
    const half = cellSize * 0.5;
    const r = cellSize * 0.36;

    ctx.save();
    ctx.translate(x, y);

    // 3D drop shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.38)";
    ctx.beginPath();
    ctx.arc(3, 5, r + 2, 0, Math.PI * 2);
    ctx.fill();

    // Synchronized radial turquoise-gold energy bloom
    if (this.isSynchronized) {
      const bloom = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r + 14);
      bloom.addColorStop(0, "rgba(85, 221, 224, 0.35)");
      bloom.addColorStop(1, "rgba(85, 221, 224, 0)");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Conductive leads
    for (const port of this.ports) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * half, dr * half);
      ctx.strokeStyle = "#1A1520";
      ctx.lineWidth = 11.5;
      ctx.stroke();
      ctx.strokeStyle = this.powered ? "#55DDE0" : "#A9633C";
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Outer recessed metallic housing
    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r);
    bodyGrad.addColorStop(0, "#333969");
    bodyGrad.addColorStop(1, "#14162F");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Machined stator spokes inside the turbine cavity
    ctx.strokeStyle = "rgba(212, 166, 74, 0.28)";
    ctx.lineWidth = 1.5;
    for (let s = 0; s < 8; s += 1) {
      const sa = (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * 9, Math.sin(sa) * 9);
      ctx.lineTo(Math.cos(sa) * (r - 4), Math.sin(sa) * (r - 4));
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(198, 154, 69, 0.38)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.39, 0, Math.PI * 2);
    ctx.stroke();

    if (this.charge > 0.01) {
      ctx.strokeStyle = this.isSynchronized ? "#55DDE0" : "#FBBF24";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        cellSize * 0.39,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * this.charge,
      );
      ctx.stroke();
    }

    // Rotating 3D bevelled 4-vane brass armature
    ctx.save();
    ctx.rotate(this.angle);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      const bladeGrad = ctx.createLinearGradient(-4, -cellSize * 0.28, 4, 0);
      bladeGrad.addColorStop(0, this.powered ? "#FFF4D6" : "#E3B857");
      bladeGrad.addColorStop(1, "#8A4D2B");
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4.5, -cellSize * 0.28, 9, cellSize * 0.24, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Faceted 3D jewel hub
    const gemGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 9);
    if (this.isSynchronized) {
      gemGrad.addColorStop(0, "#FFFFFF");
      gemGrad.addColorStop(0.5, "#55DDE0");
      gemGrad.addColorStop(1, "#1D4ED8");
    } else if (this.powered) {
      gemGrad.addColorStop(0, "#BFDBFE");
      gemGrad.addColorStop(1, "#2563EB");
    } else {
      gemGrad.addColorStop(0, "#FB7185");
      gemGrad.addColorStop(1, "#59171B");
    }
    ctx.fillStyle = gemGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }
}
