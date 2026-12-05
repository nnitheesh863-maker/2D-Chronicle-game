// Smooth camera transform with tilt feedback on gravity shifts and controlled shake.

export class Camera {
  constructor() {
    this.shakeX = 0;
    this.shakeY = 0;
    this.tiltAngle = 0;
    this.targetTilt = 0;
  }

  triggerGravityTilt() {
    this.tiltAngle = 0.025;
  }

  update(dt, animSystem) {
    const offset = animSystem.getShakeOffset();
    this.shakeX = offset.x;
    this.shakeY = offset.y;
    this.tiltAngle += (this.targetTilt - this.tiltAngle) * Math.min(1, dt * 8);
  }

  apply(ctx, width, height) {
    ctx.save();
    ctx.translate(width * 0.5 + this.shakeX, height * 0.5 + this.shakeY);
    ctx.rotate(this.tiltAngle);
    ctx.translate(-width * 0.5, -height * 0.5);
  }

  restore(ctx) {
    ctx.restore();
  }
}
