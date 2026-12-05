import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";
import { stepSpring } from "../engine/Physics.js";

// Gravity-sensitive copper-and-emerald conductive counterweight block.
// Slides along rail cells whenever gravity rotates 90 degrees clockwise.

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
    const size = cellSize * 0.66;

    ctx.save();
    ctx.translate(x, y);

    // Beveled emerald-and-brass block silhouette
    ctx.fillStyle = this.powered ? "#24785D" : "#3E4756";
    ctx.strokeStyle = this.powered ? "#55DDE0" : "#C69A45";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, 9);
    ctx.fill();
    ctx.stroke();

    // Inner chamfer edge
    ctx.strokeStyle = "rgba(255, 244, 214, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8);

    // Conductive copper cross-bars
    if (this.conductive) {
      for (const port of this.ports) {
        const { dc, dr } = PORT_OFFSETS[port];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dc * (size * 0.48), dr * (size * 0.48));
        ctx.strokeStyle = this.powered ? "#FFF4D6" : "#A9633C";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }

    // Center gravity plumb diamond
    ctx.fillStyle = this.powered ? "#55DDE0" : "#C69A45";
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
