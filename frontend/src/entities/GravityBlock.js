import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";
import { stepSpring } from "../engine/Physics.js";

// 3D-beveled emerald and gold gravity counterweight block.
// Slides physically along rail channels whenever gravity rotates 90 degrees clockwise.

export class GravityBlock {
  constructor(config, layout) {
    this.id = config.id;
    this.col = config.col;
    this.row = config.row;
    this.conductive = config.conductive !== false;
    this.ports = config.ports || [0, 1, 2, 3];
    this.pinned = Boolean(config.pinned);
    this.powered = false;
    this.justSlid = false;

    this.layout = layout;
    this.xSpring = { value: this._targetX(), velocity: 0 };
    this.ySpring = { value: this._targetY(), velocity: 0 };
  }

  _targetX() {
    return this.layout.x + (this.col + 0.5) * this.layout.cellSize;
  }

  _targetY() {
    return this.layout.y + (this.row + 0.5) * this.layout.cellSize;
  }

  update(dt) {
    stepSpring(this.xSpring, this._targetX(), 240, 20, dt);
    stepSpring(this.ySpring, this._targetY(), 240, 20, dt);
    this.justSlid = false;
  }

  render(ctx, cellSize) {
    const x = this.xSpring.value;
    const y = this.ySpring.value;
    const size = cellSize * 0.68;

    ctx.save();
    ctx.translate(x, y);

    // 3D drop shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.45)";
    ctx.beginPath();
    ctx.roundRect(-size / 2 + 3.5, -size / 2 + 5.5, size, size, 10);
    ctx.fill();

    // 3D chamfered emerald-slate body
    const bodyGrad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
    if (this.powered) {
      bodyGrad.addColorStop(0, "#34D399");
      bodyGrad.addColorStop(0.5, "#24785D");
      bodyGrad.addColorStop(1, "#0E3E30");
    } else {
      bodyGrad.addColorStop(0, "#64748B");
      bodyGrad.addColorStop(0.55, "#3E4756");
      bodyGrad.addColorStop(1, "#1E2430");
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = this.powered ? "#55DDE0" : "#E3B857";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, 10);
    ctx.fill();
    ctx.stroke();

    // Specular inner rim highlight & corner brass brackets
    ctx.strokeStyle = "rgba(255, 244, 214, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8);

    ctx.fillStyle = "#E3B857";
    const cOff = size / 2 - 5;
    for (const [bx, by] of [[-cOff, -cOff], [cOff, -cOff], [-cOff, cOff], [cOff, cOff]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Conductive copper / plasma cross-bars
    if (this.conductive) {
      for (const port of this.ports) {
        const { dc, dr } = PORT_OFFSETS[port];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dc * (size * 0.48), dr * (size * 0.48));
        ctx.strokeStyle = this.powered ? "#FFF4D6" : "#C69A45";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }

    // Faceted center plumb crystal
    const gemGrad = ctx.createLinearGradient(-7, -7, 7, 7);
    gemGrad.addColorStop(0, "#FFF4D6");
    gemGrad.addColorStop(1, this.powered ? "#55DDE0" : "#D97706");
    ctx.fillStyle = gemGrad;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(8.5, 0);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(-8.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#211A20";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}
