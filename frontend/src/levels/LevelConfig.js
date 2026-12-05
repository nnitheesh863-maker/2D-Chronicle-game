// Shared board dimensions and level metadata for all 5 chapters of G1665: Chronicle Commutator.

export const BOARD_LAYOUT = {
  logicalWidth: 540,
  logicalHeight: 960,
  x: 30,
  y: 132,
  cols: 6,
  rows: 8,
  cellSize: 80, // 6*80 = 480w, 8*80 = 640h -> leaves 132px top HUD & 188px bottom controls
};

export const LEVEL_THEMES = {
  1: {
    key: "workshop",
    name: "The First Spark",
    difficulty: "easy",
    difficultyLabel: "Easy",
    pageCenter: "#EFE0BF",
    pageMid: "#E9D6AE",
    pageEdge: "#C5A875",
    borderAccent: "#59171B",
    ambientGlow: "rgba(255, 244, 214, 0.22)",
  },
  2: {
    key: "archive",
    name: "The Rotating Archive",
    difficulty: "easy",
    difficultyLabel: "Easy",
    pageCenter: "#E4DAB9",
    pageMid: "#D5C69A",
    pageEdge: "#24785D",
    borderAccent: "#24785D",
    ambientGlow: "rgba(85, 221, 224, 0.16)",
  },
  3: {
    key: "labyrinth",
    name: "The Inkbound Labyrinth",
    difficulty: "medium",
    difficultyLabel: "Medium",
    pageCenter: "#33376B",
    pageMid: "#292B58",
    pageEdge: "#1A1B38",
    borderAccent: "#C69A45",
    ambientGlow: "rgba(36, 120, 93, 0.2)",
  },
  4: {
    key: "fractured",
    name: "The Fractured Chronicle",
    difficulty: "hard",
    difficultyLabel: "Hard",
    pageCenter: "#4B1B24",
    pageMid: "#361420",
    pageEdge: "#1D1322",
    borderAccent: "#D87943",
    ambientGlow: "rgba(185, 50, 66, 0.22)",
  },
  5: {
    key: "illumination",
    name: "The Last Illumination",
    difficulty: "hard",
    difficultyLabel: "Hard — Final",
    pageCenter: "#2A2B54",
    pageMid: "#1F2042",
    pageEdge: "#121329",
    borderAccent: "#C69A45",
    ambientGlow: "rgba(198, 154, 69, 0.28)",
  },
};
