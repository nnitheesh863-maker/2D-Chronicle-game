// Marginalia Ink Wraith hazard entity controlled by InkSystem (FSM + A* + Priority Steering).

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

    // AI state & blackboard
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
      // Subtle ghostly ink puddle waiting to reform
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

    // Outer crimson danger rim when targeting or contaminating
    if (this.state === "TARGETING" || this.state === "CONTAMINATING") {
      ctx.strokeStyle = this.state === "CONTAMINATING" ? "#B93242" : "#D87943";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + Math.sin(this.wobblePhase * 2) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp sculpted ink-cloak silhouette (curved gothic drop + horn tips)
    const bob = Math.sin(this.wobblePhase) * 2.2;
    ctx.fillStyle = "#211A20";
    ctx.strokeStyle = "#B93242";
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(0, -17 + bob);
    ctx.bezierCurveTo(13, -15 + bob, 16, 2, 12, 13);
    ctx.quadraticCurveTo(6, 9, 0, 15);
    ctx.quadraticCurveTo(-6, 9, -12, 13);
    ctx.bezierCurveTo(-16, 2, -13, -15 + bob, 0, -17 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing crimson eyes
    ctx.fillStyle = "#FB7185";
    ctx.beginPath();
    ctx.arc(-4.5, -4 + bob, 2.3, 0, Math.PI * 2);
    ctx.arc(4.5, -4 + bob, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
