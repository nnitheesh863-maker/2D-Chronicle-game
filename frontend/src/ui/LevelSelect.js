import { ALL_LEVEL_CONFIGS } from "../levels/LevelManager.js";

export class LevelSelect {
  constructor(progressService, onSelectLevel) {
    this.el = document.getElementById("screen-levels");
    this.listEl = document.getElementById("levels-list");
    this.progressService = progressService;
    this.onSelectLevel = onSelectLevel;
  }

  render() {
    const progress = this.progressService.progress;
    const unlocked = progress.unlockedLevel || 1;
    this.listEl.innerHTML = "";

    for (const cfg of ALL_LEVEL_CONFIGS) {
      const isLocked = cfg.level > unlocked;
      const saved = progress.levels?.[String(cfg.level)];
      const stars = saved?.bestStars || 0;
      const starText = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `level-card ${isLocked ? "locked" : ""}`;
      btn.disabled = isLocked;

      const diffClass =
        cfg.difficulty === "easy"
          ? "diff-easy"
          : cfg.difficulty === "medium"
            ? "diff-medium"
            : "diff-hard";
      const diffLabel =
        cfg.difficulty === "easy"
          ? "Easy"
          : cfg.difficulty === "medium"
            ? "Medium"
            : cfg.level === 5
              ? "Hard · Final"
              : "Hard";

      btn.innerHTML = `
        <div>
          <span class="level-title">Ch. ${cfg.level}: ${cfg.title}</span>
          <span class="level-meta">${isLocked ? "Locked — Complete previous chapter" : `${starText} · Best: ${saved?.bestScore || 0} pts`}</span>
        </div>
        <span class="diff-tag ${diffClass}">${diffLabel}</span>
      `;

      if (!isLocked) {
        btn.addEventListener("click", () => this.onSelectLevel(cfg.level));
      }
      this.listEl.appendChild(btn);
    }
  }
}
