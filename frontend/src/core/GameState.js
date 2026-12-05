// Validated state machine for top-level game states (prevents invalid state transitions).

export const GAME_STATES = Object.freeze({
  LOADING: "LOADING",
  MAIN_MENU: "MAIN_MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  TUTORIAL: "TUTORIAL",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETED: "LEVEL_COMPLETED",
  GAME_OVER: "GAME_OVER",
  FINAL_VICTORY: "FINAL_VICTORY",
});

const ALLOWED_TRANSITIONS = {
  LOADING: ["MAIN_MENU"],
  MAIN_MENU: ["LEVEL_SELECT", "TUTORIAL", "PLAYING"],
  LEVEL_SELECT: ["MAIN_MENU", "PLAYING"],
  TUTORIAL: ["MAIN_MENU", "PLAYING"],
  PLAYING: ["PAUSED", "LEVEL_COMPLETED", "GAME_OVER", "FINAL_VICTORY", "MAIN_MENU", "LEVEL_SELECT"],
  PAUSED: ["PLAYING", "MAIN_MENU", "LEVEL_SELECT"],
  LEVEL_COMPLETED: ["PLAYING", "LEVEL_SELECT", "MAIN_MENU"],
  GAME_OVER: ["PLAYING", "LEVEL_SELECT", "MAIN_MENU"],
  FINAL_VICTORY: ["PLAYING", "LEVEL_SELECT", "MAIN_MENU"],
};

export class GameState {
  constructor() {
    this.current = GAME_STATES.LOADING;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  transition(nextState) {
    if (this.current === nextState) return true;
    const valid = ALLOWED_TRANSITIONS[this.current] || [];
    if (!valid.includes(nextState)) {
      console.warn(`Blocked invalid state transition: ${this.current} -> ${nextState}`);
      return false;
    }
    const prev = this.current;
    this.current = nextState;
    for (const fn of this.listeners) {
      fn(nextState, prev);
    }
    return true;
  }
}
