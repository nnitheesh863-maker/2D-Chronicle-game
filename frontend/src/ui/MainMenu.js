import { hudEvents } from "./hudEvents.js";

export class MainMenu {
  constructor({ onPlay, onLevels, onLeaderboard, onHowTo, onSettings, onToggleSound }) {
    this.el = document.getElementById("screen-main-menu");
    this.soundBtn = document.getElementById("btn-menu-sound");
    this.realmDot = document.getElementById("realm-dot");
    this.realmText = document.getElementById("realm-status-text");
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
}
