import { rotatePorts, PORT_OFFSETS } from "../engine/ElectricalSystem.js";
import { stepSpring } from "../engine/Physics.js";

// 3D-shaded mechanical brush contact with metallic bevel gradients,
// directional cast shadow, glowing cyan plasma arc, and selection halo.

export class BrushContact {
  constructor(config, layout) {
    this.id = config.id;
    this.type = "contact";
    this.col = config.col;
    this.row = config.row;
    this.basePorts = config.basePorts || [0, 2];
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
    const diskR = cellSize * 0.36;

    ctx.save();
    ctx.translate(x, y);

    // 3D directional cast shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.38)";
    ctx.beginPath();
    ctx.arc(3, 5, diskR + 1, 0, Math.PI * 2);
    ctx.fill();

    // Animated selection beacon
    if (this.selected) {
      const haloR = cellSize * 0.46 + Math.sin(this.pulsePhase * 2) * 2;
      ctx.strokeStyle = "#FFF4D6";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3D cylindrical porcelain & sapphire commutator pedestal
    const baseGrad = ctx.createRadialGradient(-diskR * 0.35, -diskR * 0.35, 3, 0, 0, diskR);
    if (this.locked) {
      baseGrad.addColorStop(0, "#64748B");
      baseGrad.addColorStop(1, "#1E293B");
    } else if (this.powered) {
      baseGrad.addColorStop(0, "#434A94");
      baseGrad.addColorStop(0.65, "#292B58");
      baseGrad.addColorStop(1, "#141634");
    } else {
      baseGrad.addColorStop(0, "#3A3E7A");
      baseGrad.addColorStop(1, "#1B1D3B");
    }
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, diskR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.powered ? "#55DDE0" : "#E3B857";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 4 micro-brass bezel rivets
    ctx.fillStyle = "#E3B857";
    for (let i = 0; i < 4; i += 1) {
      const ra = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(ra) * (diskR - 5), Math.sin(ra) * (diskR - 5), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top-left specular bevel highlight & porcelain crescent sheen
    ctx.strokeStyle = "rgba(255, 244, 214, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, diskR - 3, Math.PI * 0.88, Math.PI * 1.68);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 244, 214, 0.08)";
    ctx.beginPath();
    ctx.ellipse(-diskR * 0.25, -diskR * 0.28, diskR * 0.45, diskR * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Rotating 3D copper/plasma brush arms
    ctx.save();
    ctx.rotate(this.angleSpring.value);

    for (const port of this.basePorts) {
      const { dc, dr } = PORT_OFFSETS[port];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dc * armLen, dr * armLen);
      ctx.lineCap = "round";

      ctx.strokeStyle = "#171219";
      ctx.lineWidth = 14;
      ctx.stroke();

      const armGrad = ctx.createLinearGradient(0, -6, dc * armLen, dr * armLen + 6);
      if (this.contaminated) {
        armGrad.addColorStop(0, "#523D46");
        armGrad.addColorStop(1, "#2A1F24");
      } else if (this.powered) {
        armGrad.addColorStop(0, "#55DDE0");
        armGrad.addColorStop(1, "#4B91FF");
      } else {
        armGrad.addColorStop(0, "#FBBF24");
        armGrad.addColorStop(1, "#A9633C");
      }
      ctx.strokeStyle = armGrad;
      ctx.lineWidth = 8.5;
      ctx.stroke();

      if (this.powered && !this.contaminated) {
        ctx.strokeStyle = "#FFF4D6";
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }

      // Spherical contact terminal bead at arm tip
      ctx.fillStyle = this.contaminated ? "#523D46" : this.powered ? "#55DDE0" : "#E3B857";
      ctx.beginPath();
      ctx.arc(dc * (armLen - 2), dr * (armLen - 2), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#171219";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

    // Sculpted brass lock emblem on locked contacts
    if (this.locked) {
      ctx.strokeStyle = "#E3B857";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -2, 3.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#E3B857";
      ctx.fillRect(-4, -2, 8, 6);
    }
    }

    // Raised 3D brass dome pivot
    const hubGrad = ctx.createRadialGradient(-2.5, -2.5, 1, 0, 0, 9.5);
    hubGrad.addColorStop(0, "#FFF4D6");
    hubGrad.addColorStop(0.45, this.locked ? "#94A3B8" : "#D49B42");
    hubGrad.addColorStop(1, "#6E3D22");
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#211A20";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();

    // Sculpted brass lock emblem on locked contacts
    if (this.locked) {
      ctx.strokeStyle = "#E3B857";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -2, 3.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#E3B857";
      ctx.fillRect(-4, -2, 8, 6);
    }

    // Linked commutator jewel indicator
    if (this.linkedContactId || this.ringGroup) {
      ctx.fillStyle = "#FBBF24";
      ctx.beginPath();
      ctx.arc(cellSize * 0.27, -cellSize * 0.27, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFF4D6";
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // Ink warning arc / contamination blot
    if (this.inkWarning > 0 || this.contaminated) {
      ctx.strokeStyle = "#FB7185";
      ctx.lineWidth = 3.2;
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
        ctx.fillStyle = "rgba(33, 26, 32, 0.88)";
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#B93242";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Sculpted brass lock emblem on locked contacts
    if (this.locked) {
      ctx.strokeStyle = "#E3B857";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -2, 3.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#E3B857";
      ctx.fillRect(-4, -2, 8, 6);
    }
  }
}
