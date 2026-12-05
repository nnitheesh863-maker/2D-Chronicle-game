import { hudEvents } from "./hudEvents.js";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export class HUD {
  constructor(game, onPause, onToggleSound) {
    this.game = game;
    this.chapterEl = document.getElementById("hud-chapter");
    this.timerEl = document.getElementById("hud-timer");
    this.gravityEl = document.getElementById("hud-gravity");
    this.rotorsEl = document.getElementById("hud-rotors");
    this.sealsEl = document.getElementById("hud-seals");
    this.inkFillEl = document.getElementById("hud-ink-fill");
    this.inkPctEl = document.getElementById("hud-ink-pct");
    this.inkWrapEl = document.getElementById("hud-ink-bar-wrap");
    this.objectiveEl = document.getElementById("hud-objective");
    this.feedbackEl = document.getElementById("hud-feedback");
    this.soundBtn = document.getElementById("btn-hud-sound");

    this._toastTimer = null;

    document.getElementById("btn-hud-pause").addEventListener("click", () => onPause());
    document.getElementById("btn-hud-restart").addEventListener("click", () => {
      this.game.audio.unlock();
      this.game.startLevel(this.game.currentLevel);
    });
    document.getElementById("btn-hud-flip").addEventListener("click", () => {
      this.game.audio.unlock();
      this.game.flipSelectedContact();
    });
    this.soundBtn.addEventListener("click", () => onToggleSound());

    hudEvents.on("hud:state", (state) => this._renderState(state));
    hudEvents.on("hud:feedback", (msg) => this.showToast(msg.text));
  }

  _renderState(s) {
    const diffLabel = s.difficulty.charAt(0).toUpperCase() + s.difficulty.slice(1);
    this.chapterEl.textContent = `Ch. ${s.level} · ${diffLabel}`;
    this.timerEl.textContent = formatClock(s.elapsedSeconds);
    this.gravityEl.textContent = `${s.gravityDirection} · ${s.actionsRemaining}`;
    this.rotorsEl.textContent = `${s.syncedRotors}/${s.totalRotors}`;
    this.sealsEl.textContent = `${s.activatedSeals}/${s.totalSeals}`;
    this.inkPctEl.textContent = `${s.inkPercent}%`;
    this.inkFillEl.style.transform = `scaleX(${Math.min(1, s.inkPercent / 100)})`;
    this.inkWrapEl.setAttribute("aria-valuenow", String(s.inkPercent));
    this.objectiveEl.textContent = s.level === 1 && s.totalActions === 0 ? s.tutorialHint : s.objective;
  }

  showToast(message) {
    this.feedbackEl.textContent = message;
    this.feedbackEl.hidden = false;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.feedbackEl.hidden = true;
    }, 2200);
  }
}
