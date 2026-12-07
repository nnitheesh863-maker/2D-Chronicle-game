import test from "node:test";
import assert from "node:assert/strict";
import { BOARD_LAYOUT } from "../src/levels/LevelConfig.js";
import { LevelManager } from "../src/levels/LevelManager.js";
import { CollisionSystem } from "../src/engine/CollisionSystem.js";
import { GravitySystem } from "../src/engine/GravitySystem.js";
import { ElectricalSystem } from "../src/engine/ElectricalSystem.js";
import { CommutatorSystem } from "../src/engine/CommutatorSystem.js";
import { findGridPathAStar, prioritySteer } from "../src/engine/InkSystem.js";
import { TutorialGuide } from "../src/ui/TutorialGuide.js";

function findContact(board, id) {
  const c = board.contacts.find((item) => item.id === id);
  assert.ok(c, `Expected contact ${id} to exist`);
  return c;
}

function performFlip(board, commutator, gravity, collision, contactId) {
  const contact = findContact(board, contactId);
  const res = commutator.flipContact(contact, board.contacts, board.rotors);
  assert.equal(res.flipped, true, `Expected ${contactId} to flip`);
  if (gravity.recordSuccessfulAction()) {
    gravity.settleBlocks(board.gravityBlocks, collision, board.railSet);
  }
}

test("GravitySystem rotates clockwise DOWN -> LEFT -> UP -> RIGHT -> DOWN every 5th action", () => {
  const gravity = new GravitySystem(5);
  assert.equal(gravity.currentDirection, "DOWN");
  for (let i = 0; i < 4; i += 1) {
    assert.equal(gravity.recordSuccessfulAction(), false);
    assert.equal(gravity.currentDirection, "DOWN");
  }
  assert.equal(gravity.recordSuccessfulAction(), true);
  assert.equal(gravity.currentDirection, "LEFT");

  for (let i = 0; i < 5; i += 1) gravity.recordSuccessfulAction();
  assert.equal(gravity.currentDirection, "UP");

  for (let i = 0; i < 5; i += 1) gravity.recordSuccessfulAction();
  assert.equal(gravity.currentDirection, "RIGHT");

  for (let i = 0; i < 5; i += 1) gravity.recordSuccessfulAction();
  assert.equal(gravity.currentDirection, "DOWN");
});

test("A* pathfinding matches Dijkstra (h=0) optimal path cost on 50 random grids without corner cutting", () => {
  for (let trial = 0; trial < 50; trial += 1) {
    const cols = 6;
    const rows = 8;
    const walls = new Set();
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if ((c === 0 && r === 0) || (c === 5 && r === 7)) continue;
        if (((trial * 17 + c * 31 + r * 13) % 10) < 2) {
          walls.add(`${c},${r}`);
        }
      }
    }
    const isBlocked = (c, r) => walls.has(`${c},${r}`);
    const aStarPath = findGridPathAStar(cols, rows, { col: 0, row: 0 }, { col: 5, row: 7 }, isBlocked);

    // Reference BFS (Dijkstra with unit edge weights)
    const queue = [{ col: 0, row: 0, dist: 0 }];
    const visited = new Set(["0,0"]);
    let dijkstraDist = -1;
    while (queue.length > 0) {
      const curr = queue.shift();
      if (curr.col === 5 && curr.row === 7) {
        dijkstraDist = curr.dist;
        break;
      }
      for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const nc = curr.col + dc;
        const nr = curr.row + dr;
        const k = `${nc},${nr}`;
        if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && !isBlocked(nc, nr) && !visited.has(k)) {
          visited.add(k);
          queue.push({ col: nc, row: nr, dist: curr.dist + 1 });
        }
      }
    }

    if (dijkstraDist === -1) {
      assert.equal(aStarPath.length, 0);
    } else {
      assert.equal(aStarPath.length, dijkstraDist);
    }
  }
});

test("Priority steering respects max force budget without cancelling high-priority avoidance", () => {
  const out = prioritySteer(
    [
      { x: 100, y: 0 },
      { x: -100, y: 0 },
    ],
    100,
  );
  assert.equal(Math.round(out.x), 100);
  assert.equal(Math.round(out.y), 0);
});

function verifyLevelSolvable(levelNum, flipSequence) {
  const lm = new LevelManager();
  const board = lm.buildBoard(levelNum, BOARD_LAYOUT);
  const collision = new CollisionSystem(BOARD_LAYOUT.cols, BOARD_LAYOUT.rows);
  collision.setGrid(board.walls);
  const gravity = new GravitySystem(5);
  gravity.reset(board.config.initialGravityIndex || 0);
  gravity.settleBlocks(board.gravityBlocks, collision, board.railSet);
  const electrical = new ElectricalSystem();
  const commutator = new CommutatorSystem();

  for (const id of flipSequence) {
    performFlip(board, commutator, gravity, collision, id);
  }

  // Simulate rotors charging over time and re-evaluating sequential seal locks
  for (let tick = 0; tick < 60; tick += 1) {
    electrical.evaluate(board);
    for (const rotor of board.rotors) {
      rotor.update(0.1);
    }
  }
  electrical.evaluate(board);
  for (const seal of board.seals) {
    seal.update(0.1, board.rotors);
  }

  for (const rotor of board.rotors) {
    assert.equal(rotor.powered, true, `Level ${levelNum}: Rotor ${rotor.id} should be powered`);
    assert.equal(rotor.isSynchronized, true, `Level ${levelNum}: Rotor ${rotor.id} should synchronize`);
  }
  for (const seal of board.seals) {
    assert.equal(seal.powered, true, `Level ${levelNum}: Seal ${seal.id} should be powered`);
    assert.equal(seal.activated, true, `Level ${levelNum}: Seal ${seal.id} should activate`);
  }
}

test("All 5 chapters (Easy, Medium, Hard) are deterministically solvable", () => {
  // Level 1: c1 (1 flip), c2 (2 flips)
  verifyLevelSolvable(1, ["c1", "c2", "c2"]);

  // Level 2: c1 (2 flips), c2 (1 flip), c3 (3 flips -> wait: needs 0 from 1 = 3), c4 (3 flips) -> triggers Action 5 LEFT shift
  verifyLevelSolvable(2, ["c1", "c1", "c2", "c3", "c3", "c3", "c4", "c4", "c4"]);

  // Level 3: c1 (1 flip), c2a (1 flip, also aligns c2b!), c3 (3 flips), c4 (2 flips) -> triggers Action 5 LEFT shift
  verifyLevelSolvable(3, ["c1", "c2a", "c3", "c3", "c3", "c4", "c4"]);

  // Level 4: c1 (1), c2 (1), c3 (1), c4 (1), c5 (1) -> Action 5 LEFT slides gb1; c6 (3), +2 filler flips -> Action 10 UP slides gb2!
  verifyLevelSolvable(4, ["c1", "c2", "c3", "c4", "c5", "c6", "c6", "c6", "c1", "c1", "c1", "c1"]);

  // Level 5: c1 (1 flip, syncs c4!), c2 (3), c3 (1) -> Action 5 LEFT slides gb1 & gb2; c5 (3), c6 (2)
  verifyLevelSolvable(5, ["c1", "c2", "c2", "c2", "c3", "c5", "c5", "c5", "c6", "c6"]);
});

test("TutorialGuide arrow prompts advance cleanly from Contact c1 to c2 to Seal", () => {
  const lm = new LevelManager();
  const board = lm.buildBoard(1, BOARD_LAYOUT);
  const guide = new TutorialGuide();
  guide.enable();

  const step1 = guide.getCurrentPrompt(board, null);
  assert.ok(step1.label.includes("c1"));

  board.contacts.find((c) => c.id === "c1").flip();
  const step2 = guide.getCurrentPrompt(board, "c1");
  assert.ok(step2.label.includes("c2"));

  const c2 = board.contacts.find((c) => c.id === "c2");
  c2.flip();
  c2.flip();
  const step3 = guide.getCurrentPrompt(board, "c2");
  assert.ok(step3.label.includes("Seal"));
});
