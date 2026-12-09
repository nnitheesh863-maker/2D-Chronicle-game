// 3D-lit Marginalia Ink Wraith hazard entity driven by InkSystem (FSM + A* + Steering).

export class InkHazard {
  constructor(config, layout) {
    this.id = config.id;
    this.homeX = layout.x + (config.col + 0.5) * layout.cellSize;
    this.homeY = layout.y + (config.row + 0.5) * layout.cellSize;
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.speed = config.speed || 46;
    this.radius = 16;

    this.state = "CREEPING";
    this.stateTime = 0;
    this.sensorTimer = 0;
    this.stuckTimer = 0;
    this.respawnTimer = 0;
    this.contaminateCharge = 0;
    this.path = [];
    this.blackboard = {
      target: null,
      distToTarget: Infinity,
      lastGoal: null,
    };

    this.wobblePhase = Math.random() * Math.PI * 2;
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.stateTime = 0;
  }

  enterDispersed(respawnSeconds = 4.5) {
    this.state = "DISPERSED";
    this.stateTime = 0;
    this.respawnTimer = respawnSeconds;
    this.contaminateCharge = 0;
    this.path = [];
  }

  respawn() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.state = "CREEPING";
    this.stateTime = 0;
    this.path = [];
  }

  updateTimers(dt) {
    this.stateTime += dt;
    this.wobblePhase += dt * 4.2;
    if (this.state === "DISPERSED") {
      this.respawnTimer = Math.max(0, this.respawnTimer - dt);
    }
  }

  render(ctx) {
    if (this.state === "DISPERSED") {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = "#211A20";
      ctx.beginPath();
      ctx.ellipse(this.homeX, this.homeY, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // 3D cast ground shadow & swirling crimson-violet ink wisps
    ctx.fillStyle = "rgba(15, 16, 34, 0.38)";
    ctx.beginPath();
    ctx.ellipse(2, 16, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 3; i += 1) {
      const wa = this.wobblePhase * 1.4 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
      ctx.beginPath();
      ctx.arc(Math.cos(wa) * 14, Math.sin(wa) * 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Danger aura ring & telegraph spikes when locking onto a contact
    if (this.state === "TARGETING" || this.state === "CONTAMINATING") {
      const auraR = 21 + Math.sin(this.wobblePhase * 2) * 2;
      ctx.strokeStyle = this.state === "CONTAMINATING" ? "#FB7185" : "#F97316";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.stroke();

      if (this.state === "CONTAMINATING") {
        ctx.fillStyle = "#FB7185";
        for (let s = 0; s < 4; s += 1) {
          const sa = this.wobblePhase + (s * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * (auraR + 4), Math.sin(sa) * (auraR + 4), 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Sculpted obsidian-violet ink spirit cloak with crimson rim
    const bob = Math.sin(this.wobblePhase) * 2.2;
    const bodyGrad = ctx.createRadialGradient(-3, -6 + bob, 2, 0, 0, 18);
    bodyGrad.addColorStop(0, "#4C1D4B");
    bodyGrad.addColorStop(0.55, "#211A20");
    bodyGrad.addColorStop(1, "#0D0A0E");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#FB7185";
    ctx.lineWidth = 1.9;

    ctx.beginPath();
    ctx.moveTo(0, -17 + bob);
    ctx.bezierCurveTo(13, -15 + bob, 16, 2, 12, 13);
    ctx.quadraticCurveTo(6, 9, 0, 15);
    ctx.quadraticCurveTo(-6, 9, -12, 13);
    ctx.bezierCurveTo(-16, 2, -13, -15 + bob, 0, -17 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing crimson/coral eyes
    ctx.fillStyle = "#FB7185";
    ctx.beginPath();
    ctx.arc(-4.5, -4 + bob, 2.5, 0, Math.PI * 2);
    ctx.arc(4.5, -4 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFF4D6";
    ctx.beginPath();
    ctx.arc(-4.5, -4.5 + bob, 0.9, 0, Math.PI * 2);
    ctx.arc(4.5, -4.5 + bob, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
