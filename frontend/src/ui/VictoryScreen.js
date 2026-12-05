function formatMs(ms) {
  const secs = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export class VictoryScreen {
  constructor({ onNext, onReplay, onLevels }) {
    this.el = document.getElementById("screen-victory");
    this.starsEl = document.getElementById("victory-stars");
    this.headingEl = document.getElementById("victory-heading");
    this.subtitleEl = document.getElementById("victory-subtitle");
    this.scoreEl = document.getElementById("vic-score");
    this.timeEl = document.getElementById("vic-time");
    this.actionsEl = document.getElementById("vic-actions");
    this.inkEl = document.getElementById("vic-ink");
    this.badgesEl = document.getElementById("victory-badges");
    this.nextBtn = document.getElementById("btn-vic-next");

    this.nextBtn.addEventListener("click", onNext);
    document.getElementById("btn-vic-replay").addEventListener("click", onReplay);
    document.getElementById("btn-vic-levels").addEventListener("click", onLevels);
  }

  populate({ level, isFinal, score, stars, durationMs, actionsUsed, inkDamage, newAchievements }) {
    this.starsEl.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    this.headingEl.textContent = isFinal
      ? "THE CHRONICLE HAS BEEN RESTORED"
      : `Chapter ${level} Restored`;
    this.subtitleEl.textContent = isFinal
      ? "Every manuscript page glows in steady golden current. Peace returns to the Archive."
      : "The ancient commutator seal resonates with balanced direct current.";

    this.scoreEl.textContent = String(score);
    this.timeEl.textContent = formatMs(durationMs);
    this.actionsEl.textContent = String(actionsUsed);
    this.inkEl.textContent = `${inkDamage}%`;
    this.nextBtn.hidden = isFinal || level >= 5;

    this.badgesEl.innerHTML = "";
    for (const badge of newAchievements || []) {
      const chip = document.createElement("span");
      chip.className = "badge-chip";
      chip.textContent = `Unlocked: ${badge.title}`;
      this.badgesEl.appendChild(chip);
    }
  }
}
