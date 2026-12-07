import { hudEvents } from "./hudEvents.js";

export class MainMenu {
  constructor({ onPlay, onLevels, onLeaderboard, onHowTo, onSettings, onToggleSound }) {
    this.el = document.getElementById("screen-main-menu");
    this.soundBtn = document.getElementById("btn-menu-sound");
    this.realmDot = document.getElementById("realm-dot");
    this.realmText = document.getElementById("realm-status-text");
    this.progressPill = document.getElementById("menu-progress-pill");
    this.levelsBtn = document.getElementById("btn-levels");
    this.realmToastEl = document.getElementById("realm-toast");
    this._realmToastTimer = null;

    document.getElementById("btn-play").addEventListener("click", onPlay);
    document.getElementById("btn-levels").addEventListener("click", onLevels);
    document.getElementById("btn-leaderboard").addEventListener("click", onLeaderboard);
    document.getElementById("btn-how-to").addEventListener("click", onHowTo);
    document.getElementById("btn-settings").addEventListener("click", onSettings);
    this.soundBtn.addEventListener("click", onToggleSound);

    hudEvents.on("realm:status", ({ connected, onlineReaders, label }) => {
      this.realmDot.classList.toggle("online", connected);
      this.realmText.textContent =
        label ||
        (connected
          ? `Live Sanctuary · ${onlineReaders} reader${onlineReaders === 1 ? "" : "s"} online`
          : "Local Sanctuary Mode");
    });

    hudEvents.on("realm:toast", ({ text }) => {
      this.realmToastEl.textContent = text;
      this.realmToastEl.hidden = false;
      if (this._realmToastTimer) clearTimeout(this._realmToastTimer);
      this._realmToastTimer = setTimeout(() => {
        this.realmToastEl.hidden = true;
      }, 3000);
    });
  }

  setMutedLabel(muted) {
    this.soundBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  }

  updateProgress(progress) {
    const levelsMap = progress?.levels || {};
    let completedCount = 0;
    let totalStars = 0;
    for (let lvl = 1; lvl <= 5; lvl += 1) {
      const entry = levelsMap[String(lvl)];
      if (entry?.completed) completedCount += 1;
      totalStars += Number(entry?.bestStars) || 0;
    }
    if (this.progressPill) {
      this.progressPill.textContent = `Completed: ${completedCount} / 5 Chapters · ★ ${totalStars} / 15`;
    }
    if (this.levelsBtn) {
      this.levelsBtn.textContent = `Chapters (${completedCount}/5 Completed)`;
    }
  }
}
