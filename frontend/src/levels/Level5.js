export const LEVEL_5 = {
  level: 5,
  title: "The Last Illumination",
  subtitle: "Sovereign Golden Commutator",
  difficulty: "hard",
  objective: "Synchronize all three Rotors and channel dual energy sources into the Sovereign Seal.",
  tutorialHint: "Outer Ring contacts (gold pips) rotate in unison. Guard every circuit with both Purifiers!",
  inkDriftRate: 0.95,
  initialGravityIndex: 0,
  parTimeMs: 195_000,
  parActions: 24,
  tracks: [
    { id: "src1", type: "source", col: 0, row: 0, ports: [1, 2] },
    { id: "src2", type: "source", col: 5, row: 7, ports: [0, 3] },
    { type: "track", col: 0, row: 1, ports: [0, 2] },
    { id: "pur1", type: "purifier", col: 0, row: 2, ports: [0, 2] },
    { type: "bridgeSlot", col: 2, row: 2, activePorts: [0, 2] },
    { type: "track", col: 4, row: 7, ports: [1, 3] },
    { type: "track", col: 2, row: 7, ports: [0, 1] },
    { type: "bridgeSlot", col: 2, row: 4, activePorts: [0, 2] },
    { type: "track", col: 5, row: 6, ports: [0, 2] },
    { id: "pur2", type: "purifier", col: 4, row: 5, ports: [1] },
    { type: "wall", col: 1, row: 4 },
    { type: "wall", col: 4, row: 1 },
  ],
  contacts: [
    { id: "c1", col: 1, row: 0, basePorts: [0, 2], orientation: 0, ringGroup: "outer" }, // needs 1 -> [1,3]
    { id: "c4", col: 3, row: 7, basePorts: [0, 2], orientation: 0, ringGroup: "outer" }, // needs 1 -> [1,3]
    { id: "c2", col: 2, row: 1, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
    { id: "c3", col: 0, row: 3, basePorts: [0, 1], orientation: 3 }, // needs 0 -> [0,1]
    { id: "c5", col: 2, row: 5, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
    { id: "c6", col: 5, row: 5, basePorts: [0, 1], orientation: 0 }, // needs 2 -> [2,3]
  ],
  rotors: [
    { id: "r1", col: 2, row: 0, ports: [3, 2], targetRpm: 4.5, chargeRate: 0.62, pulseOnFlip: true },
    { id: "r2", col: 1, row: 3, ports: [3, 1], targetRpm: 4.8, chargeRate: 0.62, pulseOnFlip: true },
    { id: "r3", col: 2, row: 6, ports: [0, 2], targetRpm: 5.0, chargeRate: 0.62, pulseOnFlip: true },
  ],
  seals: [
    {
      id: "s1",
      label: "V",
      col: 2,
      row: 3,
      ports: [0, 2, 3],
      requiredRotorIds: ["r1", "r2", "r3"],
    },
  ],
  rails: [
    { col: 2, row: 2 },
    { col: 3, row: 2 },
    { col: 2, row: 4 },
    { col: 3, row: 4 },
  ],
  gravityBlocks: [
    { id: "gb1", col: 3, row: 2, conductive: true, ports: [0, 1, 2, 3] },
    { id: "gb2", col: 3, row: 4, conductive: true, ports: [0, 1, 2, 3] },
  ],
  inkHazards: [
    { id: "ink1", col: 5, row: 0, speed: 54 },
    { id: "ink2", col: 0, row: 7, speed: 52 },
    { id: "ink3", col: 4, row: 3, speed: 46 },
  ],
  gears: [
    { col: 2.5, row: 3.5, radius: 56, teeth: 16, color: "#C69A45", rimColor: "#FFF4D6", speed: 0.7 },
    { col: 0.6, row: 5.8, radius: 28, teeth: 10, color: "#A9633C", speed: -1.3 },
    { col: 5.0, row: 2.0, radius: 28, teeth: 10, color: "#24785D", speed: 1.3 },
  ],
};
