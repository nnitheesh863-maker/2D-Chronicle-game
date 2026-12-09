import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

// 3D multi-tiered golden & crimson Chronicle Seal with celestial star bezel.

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
    this.activationAnim = 0;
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

    // 3D drop shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.42)";
    ctx.beginPath();
    ctx.arc(3, 5, cellSize * 0.41, 0, Math.PI * 2);
    ctx.fill();

    // Conductive leads
    for (const port of this.ports) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * half, dr * half);
      ctx.strokeStyle = "#1A1520";
      ctx.lineWidth = 11.5;
      ctx.stroke();
      ctx.strokeStyle = this.activated ? "#FFF4D6" : this.powered ? "#55DDE0" : "#C69A45";
      ctx.lineWidth = 6.5;
      ctx.stroke();
    }

    // Golden illumination bloom & rotating sun-rays when activated
    if (this.activationAnim > 0) {
      const glowR = cellSize * (0.5 + 0.18 * this.activationAnim);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
      grad.addColorStop(0, "rgba(255, 244, 214, 0.96)");
      grad.addColorStop(0.5, "rgba(251, 191, 36, 0.65)");
      grad.addColorStop(1, "rgba(198, 154, 69, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(-this.spinAngle * 0.8);
      ctx.strokeStyle = "rgba(255, 244, 214, 0.55)";
      ctx.lineWidth = 1.6;
      for (let rIdx = 0; rIdx < 12; rIdx += 1) {
        const ra = (rIdx * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * (cellSize * 0.28), Math.sin(ra) * (cellSize * 0.28));
        ctx.lineTo(Math.cos(ra) * glowR, Math.sin(ra) * glowR);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Outer 3D stepped 8-point celestial star bezel
    ctx.save();
    ctx.rotate(this.spinAngle);
    const starGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, cellSize * 0.42);
    if (this.activated) {
      starGrad.addColorStop(0, "#A82E38");
      starGrad.addColorStop(1, "#450E13");
    } else {
      starGrad.addColorStop(0, "#3C4082");
      starGrad.addColorStop(1, "#181A38");
    }
    ctx.fillStyle = starGrad;
    ctx.strokeStyle = this.activated ? "#FFF4D6" : "#E3B857";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? cellSize * 0.43 : cellSize * 0.34;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Inner raised medallion dome
    const medGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, cellSize * 0.22);
    if (this.activated) {
      medGrad.addColorStop(0, "#FFF4D6");
      medGrad.addColorStop(0.6, "#FBBF24");
      medGrad.addColorStop(1, "#92400E");
    } else if (this.powered) {
      medGrad.addColorStop(0, "#93C5FD");
      medGrad.addColorStop(1, "#1D4ED8");
    } else {
      medGrad.addColorStop(0, "#31366B");
      medGrad.addColorStop(1, "#161830");
    }
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Multi-ring celestial corona halo when ignited
    if (this.activated) {
      ctx.strokeStyle = "rgba(85, 221, 224, 0.72)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp numeral glyph
    ctx.fillStyle = this.activated ? "#211A20" : "#FFF4D6";
    ctx.font = "800 13px 'Cinzel', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.label, 0, 1);

    ctx.restore();
  }
}
