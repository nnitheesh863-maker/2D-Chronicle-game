// Grid & continuous bounding collision checks for gravity sliders, entities, and pointer hits.

export function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

export function pointInCircle(px, py, cx, cy, r) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const sum = ar + br;
  return dx * dx + dy * dy <= sum * sum;
}

export class CollisionSystem {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.blockedGrid = new Uint8Array(cols * rows);
  }

  setGrid(walls = []) {
    this.blockedGrid.fill(0);
    for (const w of walls) {
      if (this.inBounds(w.col, w.row)) {
        this.blockedGrid[w.row * this.cols + w.col] = 1;
      }
    }
  }

  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  isWall(col, row) {
    if (!this.inBounds(col, row)) return true;
    return this.blockedGrid[row * this.cols + col] === 1;
  }

  isSlideBlocked(col, row, blocks, ignoreBlockId, railSet = null) {
    if (!this.inBounds(col, row) || this.isWall(col, row)) return true;
    if (railSet && !railSet.has(`${col},${row}`)) return true;
    for (const block of blocks) {
      if (block.id !== ignoreBlockId && block.col === col && block.row === row) {
        return true;
      }
    }
    return false;
  }
}
