import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

export class Seal {
  constructor(config, layout) {
    this.id = config.id;
    this.type = "seal";
    this.label = config.label || "I";
    this.col = config.col;
    this.row = config.row;
    this.ports = config.ports || [0, 1, 2, 3];
    this.entryPorts = config.entryPorts || this.ports;
    this.requiredRotorIds = config.requiredRotorIds || [];
    this.lockedByRotorId = config.lockedByRotorId || null;

    this.powered = false;
    this.contaminated = false;
    this.activated = false;
    this.activationAnim = 0; // 0 .. 1
    this.spinAngle = 0;

    this.centerX = layout.x + (this.col + 0.5) * layout.cellSize;
    this.centerY = layout.y + (this.row + 0.5) * layout.cellSize;
  }

  getActivePorts() {
    return this.ports;
  }

  update(dt, rotors) {
    const rotorsReady = this.requiredRotorIds.every((id) => {
      const r = rotors.find((item) => item.id === id);
      return r ? r.isSynchronized : true;
    });

    const canActivate = this.powered && rotorsReady && !this.contaminated;
    let newlyActivated = false;

    if (canActivate && !this.activated) {
      this.activated = true;
      newlyActivated = true;
    }

    if (this.activated) {
      this.activationAnim = Math.min(1, this.activationAnim + dt * 1.8);
      this.spinAngle += dt * 1.1;
    } else {
      this.spinAngle += dt * (this.powered ? 0.45 : 0.12);
    }

    return newlyActivated;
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
      ctx.strokeStyle = this.activated ? "#FFF4D6" : this.powered ? "#55DDE0" : "#C69A45";
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Golden illumination aura when activated
    if (this.activationAnim > 0) {
      const glowR = cellSize * (0.48 + 0.16 * this.activationAnim);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
      grad.addColorStop(0, "rgba(255, 244, 214, 0.95)");
      grad.addColorStop(0.55, "rgba(198, 154, 69, 0.65)");
      grad.addColorStop(1, "rgba(198, 154, 69, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer rotating rune ring
    ctx.save();
    ctx.rotate(this.spinAngle);
    ctx.fillStyle = this.activated ? "#59171B" : "#292B58";
    ctx.strokeStyle = this.activated ? "#FFF4D6" : "#C69A45";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? cellSize * 0.42 : cellSize * 0.34;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Inner medallion
    ctx.fillStyle = this.activated ? "#C69A45" : this.powered ? "#4B91FF" : "#1F223A";
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Crisp numeral glyph
    ctx.fillStyle = this.activated ? "#211A20" : "#FFF4D6";
    ctx.font = "700 13px 'Cinzel', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.label, 0, 1);

    ctx.restore();
  }
}
