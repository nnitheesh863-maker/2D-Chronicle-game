import { rotatePorts, PORT_OFFSETS } from "../engine/ElectricalSystem.js";
import { stepSpring } from "../engine/Physics.js";

export class BrushContact {
  constructor(config, layout) {
    this.id = config.id;
    this.type = "contact";
    this.col = config.col;
    this.row = config.row;
    this.basePorts = config.basePorts || [0, 2]; // e.g. [0,2] straight, [0,1] elbow, [0,1,2] tee
    this.orientation = config.orientation ?? 0;
    this.locked = Boolean(config.locked);
    this.linkedContactId = config.linkedContactId || null;
    this.ringGroup = config.ringGroup || null;

    this.powered = false;
    this.contaminated = false;
    this.inkWarning = 0;
    this.selected = false;

    this.centerX = layout.x + (this.col + 0.5) * layout.cellSize;
    this.centerY = layout.y + (this.row + 0.5) * layout.cellSize;
    this.radius = layout.cellSize * 0.42;

    this.angleSpring = {
      value: (this.orientation * Math.PI) / 2,
      velocity: 0,
    };
    this.targetAngle = (this.orientation * Math.PI) / 2;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  getActivePorts() {
    if (this.contaminated) return [];
    return rotatePorts(this.basePorts, this.orientation);
  }

  flip() {
    this.orientation = (this.orientation + 1) % 4;
    this.targetAngle += Math.PI / 2;
  }

  purify() {
    this.contaminated = false;
    this.inkWarning = 0;
  }

  update(dt) {
    this.pulsePhase += dt * 3.5;
    stepSpring(this.angleSpring, this.targetAngle, 290, 21, dt);
    if (!this.contaminated && this.inkWarning > 0) {
      this.inkWarning = Math.max(0, this.inkWarning - dt * 0.8);
    }
  }

  render(ctx, cellSize) {
    const x = this.centerX;
    const y = this.centerY;
    const armLen = cellSize * 0.48;

    ctx.save();
    ctx.translate(x, y);

    // Selection halo
    if (this.selected) {
      const haloR = cellSize * 0.46 + Math.sin(this.pulsePhase * 2) * 2;
      ctx.strokeStyle = "#FFF4D6";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Porcelain / brass commutator housing with crisp bevel edge
    ctx.fillStyle = this.locked ? "#3B3238" : "#292B58";
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.powered ? "#55DDE0" : "#C69A45";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner bevel ring
    ctx.strokeStyle = "rgba(255, 244, 214, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.31, 0, Math.PI * 2);
    ctx.stroke();

    // Rotate brush arms smoothly via spring angle
    ctx.save();
    ctx.rotate(this.angleSpring.value);

    for (const port of this.basePorts) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * armLen, dr * armLen);
      ctx.lineCap = "round";

      // Copper trace outer edge
      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 13;
      ctx.stroke();

      // Brushed copper / energized core
      ctx.strokeStyle = this.contaminated
        ? "#47353D"
        : this.powered
          ? "#55DDE0"
          : "#C69A45";
      ctx.lineWidth = 8.5;
      ctx.stroke();

      if (this.powered && !this.contaminated) {
        ctx.strokeStyle = "#FFF4D6";
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center pivot pin
    ctx.fillStyle = this.locked ? "#94A3B8" : "#A9633C";
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Linked commutator badge
    if (this.linkedContactId || this.ringGroup) {
      ctx.fillStyle = "#C69A45";
      ctx.beginPath();
      ctx.arc(cellSize * 0.27, -cellSize * 0.27, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Ink warning ring / contamination blot
    if (this.inkWarning > 0 || this.contaminated) {
      ctx.strokeStyle = "#B93242";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        cellSize * 0.4,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (this.contaminated ? 1 : this.inkWarning),
      );
      ctx.stroke();

      if (this.contaminated) {
        ctx.fillStyle = "rgba(33, 26, 32, 0.85)";
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#B93242";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
