export const LEVEL_4 = {
  level: 4,
  title: "The Fractured Chronicle",
  subtitle: "Shattered Folio of Three Seals",
  difficulty: "hard",
  objective: "Activate Seals I, II, and III in sequence while adapting to two Gravity Sliders and Ink Wraiths.",
  tutorialHint: "Seal I unlocks Seal II; Rotor II unlocks Seal III. Watch both Left (5) & Up (10) gravity shifts!",
  inkDriftRate: 0.85,
  initialGravityIndex: 0,
  parTimeMs: 145_000,
  parActions: 18,
  tracks: [
    { id: "src1", type: "source", col: 0, row: 0, ports: [1, 2] },
    { type: "track", col: 0, row: 2, ports: [0, 2] },
    { type: "track", col: 0, row: 3, ports: [0, 2] },
    { id: "pur1", type: "purifier", col: 0, row: 4, ports: [0] },
    { type: "track", col: 3, row: 2, ports: [3, 2] },
    { type: "bridgeSlot", col: 3, row: 3, activePorts: [0, 2] },
    { type: "bridgeSlot", col: 2, row: 6, activePorts: [0, 3] },
    { type: "wall", col: 5, row: 1 },
    { type: "wall", col: 1, row: 4 },
    { type: "wall", col: 5, row: 5 },
  ],
  contacts: [
    { id: "c1", col: 1, row: 0, basePorts: [0, 1], orientation: 1 }, // needs 2 -> [2,3] (3 flips)
    { id: "c2", col: 2, row: 2, basePorts: [0, 2], orientation: 0 }, // needs 1 -> [1,3]
    { id: "c3", col: 3, row: 4, basePorts: [0, 1], orientation: 3 }, // needs 0 -> [0,1]
    { id: "c4", col: 3, row: 5, basePorts: [0, 2], orientation: 0 }, // needs 1 -> [1,3]
    { id: "c5", col: 2, row: 5, basePorts: [0, 1], orientation: 0 }, // needs 1 -> [1,2]
    { id: "c6", col: 0, row: 1, basePorts: [0, 2], orientation: 1 }, // needs 0 -> [0,2]
  ],
  rotors: [
    { id: "r1", col: 1, row: 1, ports: [0, 2], targetRpm: 4.0, chargeRate: 0.72 },
    { id: "r2", col: 4, row: 4, ports: [3, 2], targetRpm: 4.5, chargeRate: 0.65 },
  ],
  seals: [
    { id: "s1", label: "I", col: 1, row: 2, ports: [0, 1], requiredRotorIds: ["r1"] },
    { id: "s2", label: "II", col: 4, row: 5, ports: [0, 3], requiredRotorIds: ["r1", "r2"], lockedByRotorId: "r1" },
    { id: "s3", label: "III", col: 1, row: 6, ports: [1], requiredRotorIds: ["r1", "r2"], lockedByRotorId: "r2" },
  ],
  rails: [
    { col: 3, row: 3 },
    { col: 4, row: 3 },
    { col: 2, row: 6 },
    { col: 2, row: 7 },
  ],
  gravityBlocks: [
    { id: "gb1", col: 4, row: 3, conductive: true, ports: [0, 1, 2, 3] },
    { id: "gb2", col: 2, row: 7, conductive: true, ports: [0, 1, 2, 3] },
  ],
  inkHazards: [
    { id: "ink1", col: 5, row: 2, speed: 50 },
    { id: "ink2", col: 0, row: 7, speed: 48 },
  ],
  gears: [
    { col: 4.9, row: 6.9, radius: 34, teeth: 12, color: "#A9633C", speed: 1.4 },
    { col: 0.7, row: 5.5, radius: 24, teeth: 8, color: "#C69A45", speed: -1.5 },
  ],
};
