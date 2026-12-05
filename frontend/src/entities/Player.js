import { stepSpring } from "../engine/Physics.js";

// The Chronicle Tinkerer — an expressive, sharply silhouetted illuminated-manuscript
// automaton apprentice with bevelled brass pauldrons, emerald/indigo cloak, and tuning key.
// Moves smoothly to the selected commutator contact and strikes sparks on flips.

export class Player {
  constructor(x = 270, y = 700) {
    this.xSpring = { value: x, velocity: 0 };
    this.ySpring = { value: y, velocity: 0 };
    this.targetX = x;
    this.targetY = y;
    this.facing = 1;
    this.actionAnim = 0; // 0..1 key strike animation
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

    // Ground shadow
    ctx.fillStyle = "rgba(33, 26, 32, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted indigo-and-emerald cloak silhouette
    ctx.fillStyle = "#292B58";
    ctx.strokeStyle = "#C69A45";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(14, -8, 16, 10, 12, 18);
    ctx.lineTo(-12, 18);
    ctx.bezierCurveTo(-16, 10, -14, -8, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emerald mantle trim
    ctx.fillStyle = "#24785D";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(0, 4, 10, -4);
    ctx.lineTo(12, 4);
    ctx.quadraticCurveTo(0, 10, -12, 4);
    ctx.closePath();
    ctx.fill();

    // Beveled brass hood / automaton helm
    ctx.fillStyle = "#A9633C";
    ctx.strokeStyle = "#FFF4D6";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -14, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor lens
    ctx.fillStyle = "#55DDE0";
    ctx.beginPath();
    ctx.arc(this.facing * 3.2, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Brass tuning key staff in hand
    ctx.save();
    ctx.translate(this.facing * 12, -2);
    ctx.rotate(strikeRot);
    ctx.strokeStyle = "#C69A45";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -14);
    ctx.stroke();

    ctx.strokeStyle = "#55DDE0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -16, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
