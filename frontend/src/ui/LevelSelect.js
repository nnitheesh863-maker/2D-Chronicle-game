import { ALL_LEVEL_CONFIGS } from "../levels/LevelManager.js";

export class LevelSelect {
  constructor(progressService, onSelectLevel) {
    this.el = document.getElementById("screen-levels");
    this.listEl = document.getElementById("levels-list");
    this.summaryEl = document.getElementById("levels-summary");
    this.progressService = progressService;
    this.onSelectLevel = onSelectLevel;
  }

  render() {
    const progress = this.progressService.progress;
    const unlocked = progress.unlockedLevel || 1;
    this.listEl.innerHTML = "";

    let completedCount = 0;
    let totalStars = 0;

    for (const cfg of ALL_LEVEL_CONFIGS) {
      const isLocked = cfg.level > unlocked;
      const saved = progress.levels?.[String(cfg.level)];
      const isCompleted = Boolean(saved?.completed);
      const stars = saved?.bestStars || 0;
      if (isCompleted) completedCount += 1;
      totalStars += stars;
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

      const metaText = isLocked
        ? "Locked — Complete previous chapter"
        : `${isCompleted ? "Completed · " : ""}${starText} · Best: ${saved?.bestScore || 0} pts`;

      btn.innerHTML = `
        <div>
          <span class="level-title">Ch. ${cfg.level}: ${cfg.title}</span>
          <span class="level-meta">${metaText}</span>
        </div>
        <span class="diff-tag ${diffClass}">${diffLabel}</span>
      `;

      if (!isLocked) {
        btn.addEventListener("click", () => this.onSelectLevel(cfg.level));
      }
      this.listEl.appendChild(btn);
    }

    if (this.summaryEl) {
      this.summaryEl.textContent = `Completed: ${completedCount} / ${ALL_LEVEL_CONFIGS.length} Chapters · Total Stars: ${totalStars} / ${ALL_LEVEL_CONFIGS.length * 3}`;
    }
  }
}
