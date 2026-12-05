// Deterministic clockwise gravity cycle: DOWN -> LEFT -> UP -> RIGHT -> DOWN
// Rotates exactly once after every 5th successful player gameplay action.

export const GRAVITY_DIRECTIONS = ["DOWN", "LEFT", "UP", "RIGHT"];

export const GRAVITY_VECTORS = {
  DOWN: { dc: 0, dr: 1, angleRad: Math.PI / 2 },
  LEFT: { dc: -1, dr: 0, angleRad: Math.PI },
  UP: { dc: 0, dr: -1, angleRad: -Math.PI / 2 },
  RIGHT: { dc: 1, dr: 0, angleRad: 0 },
};

export class GravitySystem {
  constructor(actionsPerShift = 5) {
    this.actionsPerShift = actionsPerShift;
    this.reset();
  }

  reset(initialDirIndex = 0) {
    this.dirIndex = initialDirIndex % 4;
    this.successfulActions = 0;
    this.shiftCount = 0;
    this.shiftFlash = 0;
    this.displayAngle = GRAVITY_VECTORS[this.currentDirection].angleRad;
  }

  get currentDirection() {
    return GRAVITY_DIRECTIONS[this.dirIndex];
  }

  get vector() {
    return GRAVITY_VECTORS[this.currentDirection];
  }

  get actionsRemaining() {
    return this.actionsPerShift - (this.successfulActions % this.actionsPerShift);
  }

  /**
   * Records one valid gameplay action.
   * Returns true if this 5th action triggered a 90-degree clockwise gravity rotation.
   */
  recordSuccessfulAction() {
    this.successfulActions += 1;
    if (this.successfulActions % this.actionsPerShift === 0) {
      this.dirIndex = (this.dirIndex + 1) % 4;
      this.shiftCount += 1;
      this.shiftFlash = 1;
      return true;
    }
    return false;
  }

  /**
   * Resolves physical settling of all gravity-sensitive conductive blocks along valid rails.
   * Sort order ensures blocks furthest in the gravity direction settle first without overlap.
   */
  settleBlocks(blocks, collisionSystem, railSet) {
    if (!blocks.length) return false;
    const vec = this.vector;
    let movedAny = false;

    const ordered = [...blocks].sort((a, b) => {
      const projA = a.col * vec.dc + a.row * vec.dr;
      const projB = b.col * vec.dc + b.row * vec.dr;
      return projB - projA;
    });

    for (const block of ordered) {
      if (block.pinned) continue;
      let nextCol = block.col;
      let nextRow = block.row;
      while (
        !collisionSystem.isSlideBlocked(
          nextCol + vec.dc,
          nextRow + vec.dr,
          blocks,
          block.id,
          railSet,
        )
      ) {
        nextCol += vec.dc;
        nextRow += vec.dr;
      }
      if (nextCol !== block.col || nextRow !== block.row) {
        block.col = nextCol;
        block.row = nextRow;
        block.justSlid = true;
        movedAny = true;
      }
    }

    return movedAny;
  }

  update(dt) {
    if (this.shiftFlash > 0) {
      this.shiftFlash = Math.max(0, this.shiftFlash - dt * 2.2);
    }
    const targetAngle = this.vector.angleRad;
    let delta = targetAngle - this.displayAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    this.displayAngle += delta * Math.min(1, dt * 10);
  }
}
