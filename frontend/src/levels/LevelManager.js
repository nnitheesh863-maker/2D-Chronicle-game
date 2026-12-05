import { BOARD_LAYOUT } from "./LevelConfig.js";
import { LEVEL_1 } from "./Level1.js";
import { LEVEL_2 } from "./Level2.js";
import { LEVEL_3 } from "./Level3.js";
import { LEVEL_4 } from "./Level4.js";
import { LEVEL_5 } from "./Level5.js";
import { BrushContact } from "../entities/BrushContact.js";
import { ConductiveTrack } from "../entities/ConductiveTrack.js";
import { Rotor } from "../entities/Rotor.js";
import { Seal } from "../entities/Seal.js";
import { GravityBlock } from "../entities/GravityBlock.js";
import { Gear } from "../entities/Gear.js";
import { InkHazard } from "../entities/InkHazard.js";

export const ALL_LEVEL_CONFIGS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5];

export class LevelManager {
  getConfig(levelNumber) {
    return ALL_LEVEL_CONFIGS.find((cfg) => cfg.level === levelNumber) || LEVEL_1;
  }

  buildBoard(levelNumber, layout = BOARD_LAYOUT) {
    const config = this.getConfig(levelNumber);

    const tracks = config.tracks.map((t) => new ConductiveTrack(t, layout));
    const contacts = config.contacts.map((c) => new BrushContact(c, layout));
    const rotors = config.rotors.map((r) => new Rotor(r, layout));
    const seals = config.seals.map((s) => new Seal(s, layout));
    const gravityBlocks = config.gravityBlocks.map((b) => new GravityBlock(b, layout));
    const inkHazards = config.inkHazards.map((h) => new InkHazard(h, layout));
    const gears = config.gears.map(
      (g) =>
        new Gear({
          x: layout.x + g.col * layout.cellSize,
          y: layout.y + g.row * layout.cellSize,
          radius: g.radius,
          teeth: g.teeth,
          color: g.color,
          rimColor: g.rimColor,
          speed: g.speed,
        }),
    );

    const railSet = new Set(config.rails.map((r) => `${r.col},${r.row}`));
    const nodes = [...tracks, ...contacts, ...rotors, ...seals];
    const nodeGrid = new Map();
    for (const node of nodes) {
      nodeGrid.set(`${node.col},${node.row}`, node);
    }

    const walls = tracks.filter((t) => t.type === "wall").map((w) => ({ col: w.col, row: w.row }));

    return {
      config,
      tracks,
      contacts,
      rotors,
      seals,
      gravityBlocks,
      inkHazards,
      gears,
      railSet,
      nodes,
      walls,
      nodeAt(col, row) {
        return nodeGrid.get(`${col},${row}`) || null;
      },
    };
  }
}
