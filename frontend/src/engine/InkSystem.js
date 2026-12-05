// Layered Game AI for Marginalia Ink Wraiths & Ink Contamination (game-ai skill):
// 1. Perceive (staggered ~7 Hz Blackboard)
// 2. Decide (FSM with queued transitions, shared exits, hysteresis, and min state time)
// 3. Path (admissible A* on 6x8 manuscript grid + flood-fill reachability check)
// 4. Steer (priority-truncated avoidance + spatial-hash separation + waypoint arrival)
// 5. Animate (handled smoothly by InkHazard entity rendering)

export function computeConnectedRegions(cols, rows, isBlockedFn) {
  const regionMap = new Int32Array(cols * rows).fill(-1);
  let regionId = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      if (regionMap[idx] !== -1 || isBlockedFn(c, r)) continue;

      const queue = [{ c, r }];
      regionMap[idx] = regionId;
      while (queue.length > 0) {
        const curr = queue.shift();
        const dirs = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ];
        for (const [dc, dr] of dirs) {
          const nc = curr.c + dc;
          const nr = curr.r + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const nIdx = nr * cols + nc;
          if (regionMap[nIdx] === -1 && !isBlockedFn(nc, nr)) {
            regionMap[nIdx] = regionId;
            queue.push({ c: nc, r: nr });
          }
        }
      }
      regionId += 1;
    }
  }

  return regionMap;
}

/**
 * Admissible 4-way Manhattan A* (no diagonal corner cutting) with region pre-check.
 */
export function findGridPathAStar(cols, rows, start, goal, isBlockedFn, regionMap = null) {
  if (
    start.col < 0 ||
    start.col >= cols ||
    start.row < 0 ||
    start.row >= rows ||
    goal.col < 0 ||
    goal.col >= cols ||
    goal.row < 0 ||
    goal.row >= rows
  ) {
    return [];
  }

  if (isBlockedFn(goal.col, goal.row)) return [];
  if (regionMap) {
    const startReg = regionMap[start.row * cols + start.col];
    const goalReg = regionMap[goal.row * cols + goal.col];
    if (startReg === -1 || startReg !== goalReg) return [];
  }

  const startKey = `${start.col},${start.row}`;
  const goalKey = `${goal.col},${goal.row}`;
  if (startKey === goalKey) return [{ col: goal.col, row: goal.row }];

  const open = [{ col: start.col, row: start.row, g: 0, f: 0 }];
  const cameFrom = new Map();
  const gScore = new Map([[startKey, 0]]);
  const closed = new Set();

  const h = (c, r) => Math.abs(c - goal.col) + Math.abs(r - goal.row);

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const curr = open.shift();
    const currKey = `${curr.col},${curr.row}`;
    if (currKey === goalKey) {
      const path = [];
      let traceKey = goalKey;
      let traceNode = { col: goal.col, row: goal.row };
      while (traceKey !== startKey) {
        path.unshift(traceNode);
        traceNode = cameFrom.get(traceKey);
        if (!traceNode) break;
        traceKey = `${traceNode.col},${traceNode.row}`;
      }
      return path;
    }

    closed.add(currKey);
    const neighbors = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    for (const [dc, dr] of neighbors) {
      const nc = curr.col + dc;
      const nr = curr.row + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      if (isBlockedFn(nc, nr)) continue;

      const nKey = `${nc},${nr}`;
      if (closed.has(nKey)) continue;

      const tentativeG = curr.g + 1;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, { col: curr.col, row: curr.row });
        gScore.set(nKey, tentativeG);
        const f = tentativeG + h(nc, nr);
        const existing = open.find((n) => n.col === nc && n.row === nr);
        if (existing) {
          existing.g = tentativeG;
          existing.f = f;
        } else {
          open.push({ col: nc, row: nr, g: tentativeG, f });
        }
      }
    }
  }

  return [];
}

function limitVector(vx, vy, maxLen) {
  const len = Math.hypot(vx, vy);
  if (len <= maxLen || len < 1e-6) return { x: vx, y: vy };
  const s = maxLen / len;
  return { x: vx * s, y: vy * s };
}

/**
 * Priority-truncated steering: consumes a force budget strictly in priority order
 * (avoidance -> separation -> arrive) so opposing forces never cancel out.
 */
export function prioritySteer(wants, maxForce) {
  let totalX = 0;
  let totalY = 0;
  let budget = maxForce;

  for (const want of wants) {
    if (budget <= 0.001) break;
    const clamped = limitVector(want.x, want.y, budget);
    totalX += clamped.x;
    totalY += clamped.y;
    budget -= Math.hypot(clamped.x, clamped.y);
  }
  return { x: totalX, y: totalY };
}

export class InkSystem {
  constructor(boardLayout) {
    this.layout = boardLayout;
    this.corruption = 0; // 0 .. 100
    this.maxCorruption = 100;
    this.baseDriftRate = 0.7; // per second
    this.wraiths = [];
    this.sensorInterval = 1 / 7; // ~7 Hz perception tick
  }

  reset(config, wraiths = []) {
    this.corruption = 0;
    this.baseDriftRate = config?.inkDriftRate ?? 0.65;
    this.wraiths = wraiths;
    for (let i = 0; i < this.wraiths.length; i += 1) {
      // Staggered phase offset so wraiths don't all run pathfinding in the same frame
      this.wraiths[i].sensorTimer = (i / Math.max(1, this.wraiths.length)) * this.sensorInterval;
    }
  }

  update(dt, board, particles, audio) {
    // 1. Background marginalia pressure rises faster when circuits are dark, eases slightly when energized
    const energizedRatio =
      board.rotors.length > 0
        ? board.rotors.filter((r) => r.powered).length / board.rotors.length
        : 0;
    const effectiveRate = this.baseDriftRate * (1 - energizedRatio * 0.45);
    this.corruption = Math.min(this.maxCorruption, this.corruption + effectiveRate * dt);

    // Build spatial hash for O(1) neighbor separation
    const cellSize = 64;
    const spatialHash = new Map();
    for (const w of this.wraiths) {
      if (w.state === "DISPERSED") continue;
      const hx = Math.floor(w.x / cellSize);
      const hy = Math.floor(w.y / cellSize);
      const key = `${hx},${hy}`;
      if (!spatialHash.has(key)) spatialHash.set(key, []);
      spatialHash.get(key).push(w);
    }

    const isBlockedForInk = (c, r) => {
      const node = board.nodeAt(c, r);
      if (node?.type === "wall") return true;
      // Powered purifier nodes repel ink wraiths
      if (node?.type === "purifier" && node.powered) return true;
      return false;
    };

    const regionMap = computeConnectedRegions(
      this.layout.cols,
      this.layout.rows,
      isBlockedForInk,
    );

    for (const w of this.wraiths) {
      w.updateTimers(dt);

      // Purify check: if a powered purifier sits within 1.5 cells, disperse the wraith
      const purifierHit = board.nodes.find(
        (n) =>
          n.type === "purifier" &&
          n.powered &&
          Math.hypot(n.centerX - w.x, n.centerY - w.y) < this.layout.cellSize * 1.45,
      );
      if (purifierHit && w.state !== "DISPERSED") {
        w.enterDispersed();
        particles?.emitBurst(w.x, w.y, 12, "#55DDE0", 85, "spark");
        audio?.playPurify();
        continue;
      }

      if (w.state === "DISPERSED") {
        if (w.respawnTimer <= 0) {
          w.respawn();
        }
        continue;
      }

      // Layer 1: Perceive (Blackboard at staggered ~7 Hz)
      w.sensorTimer -= dt;
      if (w.sensorTimer <= 0) {
        w.sensorTimer = this.sensorInterval;
        this._perceive(w, board, isBlockedForInk, regionMap);
      }

      // Layer 2: Decide (FSM with hysteresis + min state time)
      this._decide(w, dt, board, particles, audio);

      // Layer 3 & 4: Path & Priority-Truncated Steer
      this._steerAndMove(w, dt, spatialHash, cellSize);
    }

    // Apply contamination damage from contaminated nodes
    const contaminatedCount = board.contacts.filter((c) => c.contaminated).length;
    if (contaminatedCount > 0) {
      this.corruption = Math.min(
        this.maxCorruption,
        this.corruption + contaminatedCount * 1.35 * dt,
      );
    }
  }

  _perceive(w, board, isBlockedForInk, regionMap) {
    const startCol = Math.max(
      0,
      Math.min(this.layout.cols - 1, Math.floor((w.x - this.layout.x) / this.layout.cellSize)),
    );
    const startRow = Math.max(
      0,
      Math.min(this.layout.rows - 1, Math.floor((w.y - this.layout.y) / this.layout.cellSize)),
    );

    // Choose nearest uncontaminated, unlocked contact or conductive node
    let bestTarget = null;
    let bestDistSq = Infinity;
    for (const contact of board.contacts) {
      if (contact.locked || contact.contaminated) continue;
      const dx = contact.centerX - w.x;
      const dy = contact.centerY - w.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestTarget = contact;
      }
    }

    w.blackboard.target = bestTarget;
    w.blackboard.distToTarget = bestTarget ? Math.sqrt(bestDistSq) : Infinity;

    if (bestTarget) {
      const movedFar =
        !w.blackboard.lastGoal ||
        w.blackboard.lastGoal.col !== bestTarget.col ||
        w.blackboard.lastGoal.row !== bestTarget.row;
      if (movedFar || w.path.length === 0 || w.stuckTimer > 1.8) {
        w.path = findGridPathAStar(
          this.layout.cols,
          this.layout.rows,
          { col: startCol, row: startRow },
          { col: bestTarget.col, row: bestTarget.row },
          isBlockedForInk,
          regionMap,
        );
        w.blackboard.lastGoal = { col: bestTarget.col, row: bestTarget.row };
        w.stuckTimer = 0;
      }
    }
  }

  _decide(w, dt, board, particles, audio) {
    const bb = w.blackboard;
    if (w.stateTime < 0.4) return; // anti-flicker minimum time in state

    if (w.state === "CREEPING") {
      // Enter targeting range at 170px
      if (bb.target && bb.distToTarget < 170) {
        w.setState("TARGETING");
      }
    } else if (w.state === "TARGETING") {
      // Hysteresis: leave targeting only if > 235px
      if (!bb.target || bb.distToTarget > 235) {
        w.setState("CREEPING");
      } else if (bb.distToTarget < 28) {
        w.setState("CONTAMINATING");
        w.contaminateCharge = 0;
      }
    } else if (w.state === "CONTAMINATING") {
      if (!bb.target || bb.target.contaminated || bb.distToTarget > 48) {
        w.setState("CREEPING");
        return;
      }
      // Fair warning telegraph: takes ~2.2 seconds to contaminate a contact
      w.contaminateCharge += dt;
      bb.target.inkWarning = Math.min(1, w.contaminateCharge / 2.2);
      if (w.contaminateCharge >= 2.2) {
        bb.target.contaminated = true;
        bb.target.inkWarning = 1;
        this.corruption = Math.min(this.maxCorruption, this.corruption + 6);
        particles?.emitBurst(bb.target.centerX, bb.target.centerY, 14, "#211A20", 75, "ink");
        audio?.playInkCorrupt();
        w.enterDispersed(2.8);
      }
    }
  }

  _steerAndMove(w, dt, spatialHash, cellSize) {
    if (w.state === "CONTAMINATING") {
      w.vx *= 0.8;
      w.vy *= 0.8;
      return;
    }

    // Determine next waypoint
    let targetX = w.homeX;
    let targetY = w.homeY;
    if (w.path.length > 0) {
      const wp = w.path[0];
      targetX = this.layout.x + (wp.col + 0.5) * this.layout.cellSize;
      targetY = this.layout.y + (wp.row + 0.5) * this.layout.cellSize;
      const advanceDist = Math.max(14, w.speed * dt * 1.5);
      if (Math.hypot(targetX - w.x, targetY - w.y) <= advanceDist) {
        w.path.shift();
      }
    } else if (w.blackboard.target) {
      targetX = w.blackboard.target.centerX;
      targetY = w.blackboard.target.centerY;
    }

    // Priority 1: Separation from nearby wraiths (spatial hash)
    let sepX = 0;
    let sepY = 0;
    const hx = Math.floor(w.x / cellSize);
    const hy = Math.floor(w.y / cellSize);
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const bucket = spatialHash.get(`${hx + ox},${hy + oy}`);
        if (!bucket) continue;
        for (const other of bucket) {
          if (other.id === w.id) continue;
          const dx = w.x - other.x;
          const dy = w.y - other.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.01 && d < 42) {
            const strength = ((42 - d) / 42) * 140;
            sepX += (dx / d) * strength;
            sepY += (dy / d) * strength;
          }
        }
      }
    }

    // Priority 2: Arrive at waypoint
    const toX = targetX - w.x;
    const toY = targetY - w.y;
    const dist = Math.hypot(toX, toY);
    let arriveX = 0;
    let arriveY = 0;
    if (dist > 1) {
      const desiredSpeed = w.speed * Math.min(1, dist / 24);
      arriveX = (toX / dist) * desiredSpeed - w.vx;
      arriveY = (toY / dist) * desiredSpeed - w.vy;
    }

    const force = prioritySteer(
      [
        { x: sepX, y: sepY },
        { x: arriveX * 4, y: arriveY * 4 },
      ],
      190,
    );

    w.vx += force.x * dt;
    w.vy += force.y * dt;
    const spd = Math.hypot(w.vx, w.vy);
    if (spd > w.speed) {
      w.vx = (w.vx / spd) * w.speed;
      w.vy = (w.vy / spd) * w.speed;
    }

    const prevX = w.x;
    const prevY = w.y;
    w.x += w.vx * dt;
    w.y += w.vy * dt;

    // Stuck guard: track progress
    if (Math.hypot(w.x - prevX, w.y - prevY) < 4 * dt) {
      w.stuckTimer += dt;
    } else {
      w.stuckTimer = 0;
    }
  }
}
