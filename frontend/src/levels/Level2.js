export const LEVEL_2 = {
  level: 2,
  title: "The Rotating Archive",
  subtitle: "Copper Clockwork Vault",
  difficulty: "easy",
  objective: "Synchronize both Rotors and trigger the 5th-action Gravity Shift to slide the copper bridge.",
  tutorialHint: "Every 5th action rotates gravity clockwise. Align the bridge slider at row 6!",
  inkDriftRate: 0.45,
  initialGravityIndex: 0,
  parTimeMs: 75_000,
  parActions: 10,
  tracks: [
    { id: "src1", type: "source", col: 1, row: 1, ports: [2] },
    { type: "track", col: 4, row: 2, ports: [3, 2] },
    { type: "track", col: 3, row: 3, ports: [0, 3] },
    { type: "track", col: 2, row: 3, ports: [1, 2] },
    { id: "pur1", type: "purifier", col: 4, row: 5, ports: [0] },
    { type: "bridgeSlot", col: 2, row: 5, activePorts: [0, 2] },
  ],
  contacts: [
    { id: "c1", col: 1, row: 2, basePorts: [0, 1], orientation: 2 }, // needs 0 -> [0,1]
    { id: "c2", col: 3, row: 2, basePorts: [0, 1, 2], orientation: 0 }, // needs 1 -> [1,2,3]
    { id: "c3", col: 4, row: 3, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
    { id: "c4", col: 2, row: 4, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
  ],
  rotors: [
    { id: "r1", col: 2, row: 2, ports: [3, 1], targetRpm: 3.6, chargeRate: 0.7 },
    { id: "r2", col: 4, row: 4, ports: [0, 2], targetRpm: 4.0, chargeRate: 0.7 },
  ],
  seals: [
    { id: "s1", label: "II", col: 2, row: 6, ports: [0], requiredRotorIds: ["r1", "r2"] },
  ],
  rails: [
    { col: 2, row: 5 },
    { col: 3, row: 5 },
  ],
  gravityBlocks: [
    { id: "gb1", col: 3, row: 5, conductive: true, ports: [0, 1, 2, 3] },
  ],
  inkHazards: [
    { id: "ink1", col: 0, row: 6, speed: 34 },
  ],
  gears: [
    { col: 0.8, row: 3.8, radius: 28, teeth: 10, color: "#A9633C", speed: 1.0 },
    { col: 4.9, row: 1.0, radius: 32, teeth: 12, color: "#24785D", speed: -0.8 },
  ],
};
