export const LEVEL_3 = {
  level: 3,
  title: "The Inkbound Labyrinth",
  subtitle: "Emerald & Indigo Chamber",
  difficulty: "medium",
  objective: "Coordinate linked commutators, power the Purifier against Ink Wraiths, and restore the Seal.",
  tutorialHint: "Linked contacts (gold pips) rotate together! Power the green Purifier node to banish Ink Wraiths.",
  inkDriftRate: 0.65,
  initialGravityIndex: 0,
  parTimeMs: 110_000,
  parActions: 14,
  tracks: [
    { id: "src1", type: "source", col: 0, row: 1, ports: [1] },
    { type: "track", col: 3, row: 2, ports: [0, 2] },
    { id: "pur1", type: "purifier", col: 3, row: 3, ports: [0, 1] },
    { type: "track", col: 4, row: 3, ports: [3, 2] },
    { type: "track", col: 4, row: 5, ports: [0, 2] },
    { type: "track", col: 1, row: 2, ports: [0, 2] },
    { type: "track", col: 2, row: 3, ports: [3, 2] },
    { type: "bridgeSlot", col: 2, row: 5, activePorts: [0, 2] },
    { type: "track", col: 3, row: 6, ports: [3, 1] },
    { type: "wall", col: 0, row: 4 },
    { type: "wall", col: 5, row: 1 },
  ],
  contacts: [
    { id: "c1", col: 1, row: 1, basePorts: [0, 1, 2], orientation: 0 }, // needs 1 -> [1,2,3]
    { id: "c2a", col: 3, row: 1, basePorts: [0, 1], orientation: 1, linkedContactId: "c2b" }, // +1 -> 2 [2,3]
    { id: "c2b", col: 1, row: 3, basePorts: [0, 1], orientation: 3, linkedContactId: "c2a" }, // +1 -> 0 [0,1]
    { id: "c3", col: 2, row: 4, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
    { id: "c4", col: 2, row: 6, basePorts: [0, 1], orientation: 2 }, // needs 0 -> [0,1]
  ],
  rotors: [
    { id: "r1", col: 2, row: 1, ports: [3, 1], targetRpm: 3.8, chargeRate: 0.65 },
    { id: "r2", col: 4, row: 4, ports: [0, 2], targetRpm: 4.2, chargeRate: 0.65 },
  ],
  seals: [
    { id: "s1", label: "III", col: 4, row: 6, ports: [0, 3], requiredRotorIds: ["r1", "r2"] },
  ],
  rails: [
    { col: 2, row: 5 },
    { col: 3, row: 5 },
  ],
  gravityBlocks: [
    { id: "gb1", col: 3, row: 5, conductive: true, ports: [0, 1, 2, 3] },
  ],
  inkHazards: [
    { id: "ink1", col: 0, row: 6, speed: 44 },
    { id: "ink2", col: 5, row: 3, speed: 40 },
  ],
  gears: [
    { col: 0.6, row: 7.2, radius: 28, teeth: 10, color: "#A9633C", speed: 1.1 },
    { col: 5.1, row: 0.6, radius: 26, teeth: 9, color: "#C69A45", speed: -1.2 },
  ],
};
