import { stepSpring } from "../engine/Physics.js";

// The Chronicle Tinkerer — sharply silhouetted 3D-shaded manuscript automaton
// with layered sapphire cloak, emerald mantle, bevelled brass helm, and tuning key.

export class Player {
  constructor(x = 270, y = 700) {
    this.xSpring = { value: x, velocity: 0 };
    this.ySpring = { value: y, velocity: 0 };
    this.targetX = x;
    this.targetY = y;
    this.facing = 1;
    this.actionAnim = 0;
    this.idlePhase = 0;
  }

  moveTo(x, y) {
    if (Math.abs(x - this.xSpring.value) > 2) {
      this.facing = x >= this.xSpring.value ? 1 : -1;
    }
    this.targetX = x;
    this.targetY = y;
  }

  triggerStrike() {
    this.actionAnim = 1;
  }

  update(dt) {
    this.idlePhase += dt * 3.2;
    stepSpring(this.xSpring, this.targetX, 170, 19, dt);
    stepSpring(this.ySpring, this.targetY, 170, 19, dt);
    if (this.actionAnim > 0) {
      this.actionAnim = Math.max(0, this.actionAnim - dt * 3.8);
    }
  }

  render(ctx) {
    const x = this.xSpring.value;
    const y = this.ySpring.value + Math.sin(this.idlePhase) * 2.5;
    const strikeRot = Math.sin(this.actionAnim * Math.PI) * 0.75 * this.facing;

    ctx.save();
    ctx.translate(x, y);

    // 3D ground shadow
    ctx.fillStyle = "rgba(15, 16, 34, 0.4)";
    ctx.beginPath();
    ctx.ellipse(2, 23, 15, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D shaded sapphire-indigo cloak silhouette
    const cloakGrad = ctx.createLinearGradient(-14, -14, 14, 18);
    cloakGrad.addColorStop(0, "#434994");
    cloakGrad.addColorStop(0.55, "#292B58");
    cloakGrad.addColorStop(1, "#141634");
    ctx.fillStyle = cloakGrad;
    ctx.strokeStyle = "#E3B857";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(14, -8, 16, 10, 12, 18);
    ctx.lineTo(-12, 18);
    ctx.bezierCurveTo(-16, 10, -14, -8, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emerald mantle with specular edge & shoulder pauldrons
    const mantleGrad = ctx.createLinearGradient(-12, -4, 12, 10);
    mantleGrad.addColorStop(0, "#34D399");
    mantleGrad.addColorStop(1, "#175943");
    ctx.fillStyle = mantleGrad;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(0, 4, 10, -4);
    ctx.lineTo(12, 4);
    ctx.quadraticCurveTo(0, 10, -12, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#E3B857";
    ctx.beginPath();
    ctx.arc(-10, -3, 3.2, 0, Math.PI * 2);
    ctx.arc(10, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Beveled 3D brass automaton helm
    const helmGrad = ctx.createRadialGradient(-3, -17, 1.5, 0, -14, 10);
    helmGrad.addColorStop(0, "#FFF4D6");
    helmGrad.addColorStop(0.45, "#C87544");
    helmGrad.addColorStop(1, "#5C2F18");
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -14, 9.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan lens eye
    ctx.fillStyle = "#55DDE0";
    ctx.beginPath();
    ctx.arc(this.facing * 3.4, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(this.facing * 3.8 - 0.8, -14.8, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Articulated brass tuning key staff
    ctx.save();
    ctx.translate(this.facing * 12, -2);
    ctx.rotate(strikeRot);
    ctx.strokeStyle = "#E3B857";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -14);
    ctx.stroke();

    // Glowing cyan spark halo at tuning key tip
    const staffGlow = ctx.createRadialGradient(0, -16, 1, 0, -16, 10 + this.actionAnim * 6);
    staffGlow.addColorStop(0, "rgba(255, 244, 214, 0.95)");
    staffGlow.addColorStop(0.5, "rgba(85, 221, 224, 0.55)");
    staffGlow.addColorStop(1, "rgba(85, 221, 224, 0)");
    ctx.fillStyle = staffGlow;
    ctx.beginPath();
    ctx.arc(0, -16, 10 + this.actionAnim * 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#55DDE0";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -16, 4.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
