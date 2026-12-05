import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

export class Rotor {
  constructor(config, layout) {
    this.id = config.id;
    this.type = "rotor";
    this.col = config.col;
    this.row = config.row;
    this.ports = config.ports || [0, 1, 2, 3];
    this.targetRpm = config.targetRpm || 3.2;
    this.chargeRate = config.chargeRate || 0.75; // charge per second when powered
    this.decayRate = config.decayRate || 0.25;
    this.pulseOnFlip = Boolean(config.pulseOnFlip);

    this.powered = false;
    this.contaminated = false;
    this.charge = 0; // 0 .. 1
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

    ctx.save();
    ctx.translate(x, y);

    // Conductive leads
    for (const port of this.ports) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * half, dr * half);
      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = this.powered ? "#55DDE0" : "#A9633C";
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Outer rotor ring + charge progress arc
    ctx.fillStyle = "#1E223B";
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(198, 154, 69, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    if (this.charge > 0.01) {
      ctx.strokeStyle = this.isSynchronized ? "#55DDE0" : "#FBBF24";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        cellSize * 0.38,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * this.charge,
      );
      ctx.stroke();
    }

    // Rotating 4-vane copper armature
    ctx.save();
    ctx.rotate(this.angle);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = this.powered ? "#C69A45" : "#A9633C";
      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4, -cellSize * 0.28, 8, cellSize * 0.24, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Glowing center jewel
    ctx.fillStyle = this.isSynchronized ? "#55DDE0" : this.powered ? "#4B91FF" : "#59171B";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }
}
