import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

export class ConductiveTrack {
  constructor(config, layout) {
    this.id = config.id || `${config.type}_${config.col}_${config.row}`;
    this.type = config.type; // "source" | "track" | "purifier" | "bridgeSlot" | "wall"
    this.col = config.col;
    this.row = config.row;
    this.ports = config.ports || [];
    this.activePorts = config.activePorts || [0, 1, 2, 3];
    this.powered = config.type === "source";
    this.contaminated = false;

    this.centerX = layout.x + (this.col + 0.5) * layout.cellSize;
    this.centerY = layout.y + (this.row + 0.5) * layout.cellSize;
    this.pulseTime = Math.random() * 6;
  }

  getActivePorts() {
    return this.ports;
  }

  update(dt) {
    this.pulseTime += dt;
  }

  render(ctx, cellSize) {
    const x = this.centerX;
    const y = this.centerY;
    const half = cellSize * 0.5;

    ctx.save();
    ctx.translate(x, y);

    if (this.type === "wall") {
      // Sculpted bevelled stone manuscript block
      const s = cellSize * 0.84;
      ctx.fillStyle = "#292B58";
      ctx.strokeStyle = "#C69A45";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 244, 214, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-s / 2 + 5, -s / 2 + 5, s - 10, s - 10);
      ctx.restore();
      return;
    }

    if (this.type === "bridgeSlot") {
      const s = cellSize * 0.72;
      ctx.strokeStyle = "#A9633C";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.setLineDash([]);
    }

    // Draw copper / energized circuit traces
    const drawPorts = this.type === "bridgeSlot" ? this.activePorts : this.ports;
    for (const port of drawPorts) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * half, dr * half);
      ctx.lineCap = "round";

      ctx.strokeStyle = "#211A20";
      ctx.lineWidth = 11;
      ctx.stroke();

      ctx.strokeStyle = this.powered ? "#4B91FF" : "#A9633C";
      ctx.lineWidth = 6.5;
      ctx.stroke();

      if (this.powered) {
        ctx.strokeStyle = "#55DDE0";
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }

    if (this.type === "source") {
      const pulse = 1 + Math.sin(this.pulseTime * 4) * 0.08;
      // Outer gold coil
      ctx.fillStyle = "#59171B";
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#C69A45";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Glowing cyan DC core
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, cellSize * 0.26 * pulse);
      grad.addColorStop(0, "#FFF4D6");
      grad.addColorStop(0.5, "#55DDE0");
      grad.addColorStop(1, "rgba(75, 145, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.28 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === "purifier") {
      ctx.fillStyle = this.powered ? "#24785D" : "#2D3348";
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.powered ? "#55DDE0" : "#C69A45";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (this.powered) {
        const ring = cellSize * (0.45 + 0.1 * Math.sin(this.pulseTime * 4));
        ctx.strokeStyle = "rgba(85, 221, 224, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, ring, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (this.ports.length > 0) {
      ctx.fillStyle = this.powered ? "#55DDE0" : "#A9633C";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
