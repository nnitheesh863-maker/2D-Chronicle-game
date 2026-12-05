// Graph-based deterministic Direct Current (DC) electrical simulator.
// Ports: 0 = North, 1 = East, 2 = South, 3 = West

export const PORT_OFFSETS = [
  { dc: 0, dr: -1, opposite: 2 }, // 0: North
  { dc: 1, dr: 0, opposite: 3 },  // 1: East
  { dc: 0, dr: 1, opposite: 0 },  // 2: South
  { dc: -1, dr: 0, opposite: 1 }, // 3: West
];

export function rotatePorts(basePorts, orientationSteps) {
  const steps = ((orientationSteps % 4) + 4) % 4;
  return basePorts.map((p) => (p + steps) % 4);
}

export class ElectricalSystem {
  /**
   * Evaluates connected DC pathways starting from all active energy sources.
   * Returns energized node keys, active directed edges (for animated flow particles),
   * and per-rotor / per-seal power states.
   */
  evaluate(board) {
    const nodeMap = new Map();
    for (const node of board.nodes) {
      node.powered = false;
      nodeMap.set(`${node.col},${node.row}`, node);
    }

    // Gravity blocks resting on bridge slots act as conductive cross-bridges [0,1,2,3]
    const blockAt = new Map();
    for (const block of board.gravityBlocks) {
      block.powered = false;
      blockAt.set(`${block.col},${block.row}`, block);
    }

    const getEffectivePorts = (col, row) => {
      const key = `${col},${row}`;
      const node = nodeMap.get(key);
      const block = blockAt.get(key);

      if (node && node.contaminated) return [];
      if (node && node.type === "bridgeSlot") {
        // Bridge slot only conducts when a conductive gravity block sits inside it
        if (!block) return [];
        return node.activePorts || block.ports || [0, 1, 2, 3];
      }
      if (!node) {
        return block && block.conductive ? block.ports || [0, 1, 2, 3] : [];
      }
      if (node.type === "seal" && node.lockedByRotorId) {
        const reqRotor = board.rotors.find((r) => r.id === node.lockedByRotorId);
        if (reqRotor && reqRotor.charge < 0.99) {
          return node.entryPorts || [];
        }
      }
      return node.getActivePorts ? node.getActivePorts() : node.ports || [];
    };

    const queue = [];
    const visited = new Set();
    const activeEdges = [];

    for (const node of board.nodes) {
      if (node.type === "source" && !node.contaminated) {
        const key = `${node.col},${node.row}`;
        node.powered = true;
        visited.add(key);
        queue.push(node);
      }
    }

    while (queue.length > 0) {
      const curr = queue.shift();
      const currPorts = getEffectivePorts(curr.col, curr.row);

      for (const port of currPorts) {
        const { dc, dr, opposite } = PORT_OFFSETS[port];
        const nc = curr.col + dc;
        const nr = curr.row + dr;
        const nKey = `${nc},${nr}`;
        const neighbor = nodeMap.get(nKey);
        const neighborBlock = blockAt.get(nKey);

        if (!neighbor && !neighborBlock) continue;
        const neighborPorts = getEffectivePorts(nc, nr);
        if (!neighborPorts.includes(opposite)) continue;

        activeEdges.push({
          fromCol: curr.col,
          fromRow: curr.row,
          toCol: nc,
          toRow: nr,
          port,
        });

        if (neighborBlock) {
          neighborBlock.powered = true;
        }

        if (neighbor && !visited.has(nKey)) {
          visited.add(nKey);
          neighbor.powered = true;
          queue.push(neighbor);
        } else if (!neighbor && neighborBlock && !visited.has(nKey)) {
          visited.add(nKey);
          queue.push({ col: nc, row: nr });
        }
      }
    }

    const poweredCount = Array.from(visited).length;
    const totalConductive = board.nodes.filter((n) => n.type !== "wall").length;

    return {
      energizedKeys: visited,
      activeEdges,
      poweredCount,
      totalConductive,
    };
  }
}
