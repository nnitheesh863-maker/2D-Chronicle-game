import { PORT_OFFSETS } from "../engine/ElectricalSystem.js";

// 3D-shaded conductive copper tracks, glowing crystal Energy Sources,
// emerald Purifier domes, bridge slots, and bevelled stone pillars.

export class ConductiveTrack {
  constructor(config, layout) {
    this.id = config.id || `${config.type}_${config.col}_${config.row}`;
    this.type = config.type;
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
      const s = cellSize * 0.84;
      // 3D extruded stone block drop shadow
      ctx.fillStyle = "rgba(15, 16, 34, 0.45)";
      ctx.beginPath();
      ctx.roundRect(-s / 2 + 4, -s / 2 + 6, s, s, 9);
      ctx.fill();

      const blockGrad = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
      blockGrad.addColorStop(0, "#434785");
      blockGrad.addColorStop(0.5, "#292B58");
      blockGrad.addColorStop(1, "#161838");
      ctx.fillStyle = blockGrad;
      ctx.strokeStyle = "#D4A64A";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 9);
      ctx.fill();
      ctx.stroke();

      // Inner bevel highlight & carved gold masonry rune
      ctx.strokeStyle = "rgba(255, 244, 214, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-s / 2 + 5, -s / 2 + 5, s - 10, s - 10);

      ctx.strokeStyle = "rgba(212, 166, 74, 0.4)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (this.type === "bridgeSlot") {
      const s = cellSize * 0.72;
      ctx.strokeStyle = "#D4A64A";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.setLineDash([]);
    }

    // 3D copper/plasma circuit traces
    const drawPorts = this.type === "bridgeSlot" ? this.activePorts : this.ports;
    for (const port of drawPorts) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * half, dr * half);
      ctx.lineCap = "round";

      ctx.strokeStyle = "#1A1520";
      ctx.lineWidth = 12;
      ctx.stroke();

      ctx.strokeStyle = this.powered ? "#4B91FF" : "#A9633C";
      ctx.lineWidth = 7;
      ctx.stroke();

      if (this.powered) {
        ctx.strokeStyle = "#55DDE0";
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(255, 244, 214, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    if (this.type === "source") {
      const pulse = 1 + Math.sin(this.pulseTime * 4) * 0.08;
      // 3D shadow
      ctx.fillStyle = "rgba(15, 16, 34, 0.4)";
      ctx.beginPath();
      ctx.arc(2.5, 4.5, cellSize * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Burgundy & gold coil socket
      const coilGrad = ctx.createRadialGradient(-6, -6, 2, 0, 0, cellSize * 0.34);
      coilGrad.addColorStop(0, "#8E282F");
      coilGrad.addColorStop(1, "#3E0D11");
      ctx.fillStyle = coilGrad;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#E3B857";
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Rotating orbital corona ring
      ctx.save();
      ctx.rotate(this.pulseTime * 1.4);
      ctx.strokeStyle = "rgba(85, 221, 224, 0.7)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.29, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Faceted glowing cyan crystal orb & counter-rotating solar flare ring
      const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, cellSize * 0.25 * pulse);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.45, "#55DDE0");
      grad.addColorStop(1, "rgba(75, 145, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.27 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(-this.pulseTime * 2.1);
      ctx.strokeStyle = "rgba(255, 244, 214, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    } else if (this.type === "purifier") {
      const purGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, cellSize * 0.27);
      if (this.powered) {
        purGrad.addColorStop(0, "#6EE7B7");
        purGrad.addColorStop(0.6, "#24785D");
        purGrad.addColorStop(1, "#114233");
      } else {
        purGrad.addColorStop(0, "#475569");
        purGrad.addColorStop(1, "#1E293B");
      }
      ctx.fillStyle = purGrad;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.powered ? "#55DDE0" : "#C69A45";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Emerald diamond sigil
      ctx.fillStyle = this.powered ? "#FFF4D6" : "#94A3B8";
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();

      if (this.powered) {
        const ring = cellSize * (0.46 + 0.1 * Math.sin(this.pulseTime * 4));
        ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ring, 0, Math.PI * 2);
        ctx.stroke();

        // Hexagonal emerald ward ring
        ctx.save();
        ctx.rotate(this.pulseTime * 0.9);
        ctx.strokeStyle = "rgba(85, 221, 224, 0.4)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const ha = (i * Math.PI) / 3;
          const hr = cellSize * 0.34;
          if (i === 0) ctx.moveTo(Math.cos(ha) * hr, Math.sin(ha) * hr);
          else ctx.lineTo(Math.cos(ha) * hr, Math.sin(ha) * hr);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.ports.length > 0) {
      // Metallic copper junction collar at track elbows/intersections
      ctx.fillStyle = "#1A1520";
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.powered ? "#55DDE0" : "#D4A64A";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
