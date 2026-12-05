import { Game } from "./core/Game.js";
import { GAME_STATES } from "./core/GameState.js";
import { ApiService } from "./services/ApiService.js";
import { ProgressService } from "./services/ProgressService.js";
import { SocketService } from "./services/SocketService.js";
import { ScreenStack } from "./ui/ScreenStack.js";
import { HUD } from "./ui/HUD.js";
import { hudEvents } from "./ui/hudEvents.js";
import { MainMenu } from "./ui/MainMenu.js";
import { LevelSelect } from "./ui/LevelSelect.js";
import { PauseMenu } from "./ui/PauseMenu.js";
import { Settings } from "./ui/Settings.js";
import { VictoryScreen } from "./ui/VictoryScreen.js";
import { GameOverScreen } from "./ui/GameOverScreen.js";

async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const game = new Game(canvas);
  const api = new ApiService();
  const progressService = new ProgressService(api);
  const socketService = new SocketService();
  const stack = new ScreenStack();

  const hudEl = document.getElementById("screen-hud");
  const howToEl = document.getElementById("screen-how-to");
  const leaderboardEl = document.getElementById("screen-leaderboard");
  const leaderboardListEl = document.getElementById("leaderboard-list");

  const toggleSound = () => {
    game.audio.unlock();
    const nextMuted = !game.audio.muted;
    game.audio.setMuted(nextMuted);
    progressService.updateSettings({ muted: nextMuted });
    mainMenu.setMutedLabel(nextMuted);
  };

  const launchLevel = (levelNum) => {
    game.audio.unlock();
    stack.replaceRoot(hudEl, "#btn-hud-flip");
    game.startLevel(levelNum);
  };

  const mainMenu = new MainMenu({
    onPlay: () => launchLevel(progressService.progress.unlockedLevel || 1),
    onLevels: () => {
      levelSelect.render();
      stack.push(levelSelect.el, "button:not([disabled])");
    },
    onLeaderboard: async () => {
      stack.push(leaderboardEl, ".close-btn");
      leaderboardListEl.innerHTML = '<p class="muted-note">Consulting archive rankings...</p>';
      try {
        const entries = await api.getLeaderboard();
        if (!entries.length) {
          leaderboardListEl.innerHTML =
            '<p class="muted-note">No chapters recorded yet. Be the first illuminator!</p>';
          return;
        }
        leaderboardListEl.innerHTML = entries
          .map(
            (e, idx) => `
          <div class="rank-row">
            <span>#${idx + 1} · ${e.displayName} (Ch. ${e.level || 1})</span>
            <strong class="tabular">${e.score} pts</strong>
          </div>`,
          )
          .join("");
      } catch {
        leaderboardListEl.innerHTML =
          '<p class="muted-note">Rankings are available when connected to the backend sanctuary.</p>';
      }
    },
    onHowTo: () => stack.push(howToEl, ".close-btn"),
    onSettings: () => stack.push(settingsScreen.el, ".close-btn"),
    onToggleSound: toggleSound,
  });

  const levelSelect = new LevelSelect(progressService, launchLevel);
  const settingsScreen = new Settings(game, progressService);

  new HUD(
    game,
    () => game.pause(),
    toggleSound,
  );

  const pauseMenu = new PauseMenu({
    onResume: () => game.resume(),
    onRestart: () => launchLevel(game.currentLevel),
    onSettings: () => stack.push(settingsScreen.el, ".close-btn"),
    onMenu: () => {
      game.state.transition(GAME_STATES.MAIN_MENU);
      stack.replaceRoot(mainMenu.el, "#btn-play");
    },
  });

  const victoryScreen = new VictoryScreen({
    onNext: () => launchLevel(Math.min(5, game.currentLevel + 1)),
    onReplay: () => launchLevel(game.currentLevel),
    onLevels: () => {
      levelSelect.render();
      stack.replaceRoot(mainMenu.el, "#btn-play");
      stack.push(levelSelect.el, "button:not([disabled])");
    },
  });

  const gameOverScreen = new GameOverScreen({
    onRetry: () => launchLevel(game.currentLevel),
    onLevels: () => {
      levelSelect.render();
      stack.replaceRoot(mainMenu.el, "#btn-play");
      stack.push(levelSelect.el, "button:not([disabled])");
    },
    onMenu: () => {
      game.state.transition(GAME_STATES.MAIN_MENU);
      stack.replaceRoot(mainMenu.el, "#btn-play");
    },
  });

  // Pop-screen buttons
  document.querySelectorAll("[data-pop-screen]").forEach((btn) => {
    btn.addEventListener("click", () => stack.pop());
  });

  // Sync GameState -> ScreenStack cleanly
  game.state.subscribe((next, prev) => {
    if (next === GAME_STATES.PAUSED) {
      stack.push(pauseMenu.el, "#btn-pause-resume");
    } else if (prev === GAME_STATES.PAUSED && next === GAME_STATES.PLAYING) {
      stack.pop();
    } else if (next === GAME_STATES.GAME_OVER) {
      stack.push(gameOverScreen.el, "#btn-go-retry");
    }
  });

  hudEvents.on("game:victory", async (summary) => {
    const saved = await progressService.recordLevelCompletion(summary);
    victoryScreen.populate({
      ...summary,
      score: saved.score,
      stars: saved.stars,
      newAchievements: saved.newAchievements,
    });
    stack.push(victoryScreen.el, summary.isFinal ? "#btn-vic-replay" : "#btn-vic-next");
  });

  hudEvents.on("hud:action_synced", (payload) => {
    socketService.emitAction(payload);
  });

  window.addEventListener("resize", () => game.renderer.resize());

  // Apply saved audio settings & start
  const savedSettings = progressService.progress.settings || {};
  game.audio.setVolumes({
    master: savedSettings.masterVolume ?? 0.8,
    music: savedSettings.musicVolume ?? 0.45,
    sfx: savedSettings.sfxVolume ?? 0.75,
  });
  game.audio.setMuted(Boolean(savedSettings.muted));
  mainMenu.setMutedLabel(Boolean(savedSettings.muted));

  game.start();
  stack.replaceRoot(mainMenu.el, "#btn-play");

  // Non-blocking backend + Socket.IO/REST initialization
  progressService.syncInitialSession().then((healthInfo) => {
    socketService.connect(healthInfo);
  });
}

window.addEventListener("DOMContentLoaded", bootstrap);
