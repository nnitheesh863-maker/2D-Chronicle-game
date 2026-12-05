export const LEVEL_1 = {
  level: 1,
  title: "The First Spark",
  subtitle: "Ancient Manuscript Workshop",
  difficulty: "easy",
  objective: "Align both brush contacts to spin the Rotor and ignite the Central Seal.",
  tutorialHint: "Tap a brush contact to select it, then tap again (or press Flip) to rotate.",
  inkDriftRate: 0.28,
  initialGravityIndex: 0,
  parTimeMs: 45_000,
  parActions: 6,
  tracks: [
    { id: "src1", type: "source", col: 1, row: 1, ports: [2] },
    { type: "track", col: 1, row: 2, ports: [0, 1] },
    { type: "track", col: 3, row: 2, ports: [3, 2] },
    { type: "track", col: 3, row: 3, ports: [0, 2] },
    { type: "track", col: 4, row: 5, ports: [3, 2] },
  ],
  contacts: [
    { id: "c1", col: 2, row: 2, basePorts: [0, 2], orientation: 0 }, // needs 1 -> [1,3]
    { id: "c2", col: 3, row: 5, basePorts: [0, 1], orientation: 2 }, // needs 0 -> [0,1]
  ],
  rotors: [
    { id: "r1", col: 3, row: 4, ports: [0, 2], targetRpm: 3.4, chargeRate: 0.85 },
  ],
  seals: [
    { id: "s1", label: "I", col: 4, row: 6, ports: [0], requiredRotorIds: ["r1"] },
  ],
  rails: [],
  gravityBlocks: [],
  inkHazards: [],
  gears: [
    { col: 4.5, row: 1.5, radius: 30, teeth: 10, color: "#A9633C", speed: 0.9 },
    { col: 1.2, row: 5.8, radius: 26, teeth: 8, color: "#C69A45", speed: -1.1 },
  ],
};
