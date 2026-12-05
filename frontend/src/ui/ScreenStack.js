// Stack-based UI screen manager per game-ui-ux skill:
// Only the top screen takes input; popping restores focus to the screen below.

export class ScreenStack {
  constructor() {
    this.stack = [];
    this.previousFocus = [];
  }

  _setInteractive(el, interactive) {
    if (!el) return;
    el.hidden = !interactive;
    el.inert = !interactive;
  }

  replaceRoot(el, defaultFocusSelector = "button") {
    while (this.stack.length > 0) {
      this._setInteractive(this.stack.pop(), false);
    }
    this.previousFocus = [];
    this.push(el, defaultFocusSelector);
  }

  push(el, defaultFocusSelector = "button") {
    if (!el) return;
    if (this.stack.length > 0) {
      const below = this.stack[this.stack.length - 1];
      this.previousFocus.push(document.activeElement);
      // Keep gameplay HUD visible underneath modal overlays like Pause/Victory
      if (below.id !== "screen-hud") {
        below.hidden = true;
      }
      below.inert = true;
    }

    this.stack.push(el);
    this._setInteractive(el, true);

    const target = el.querySelector(defaultFocusSelector);
    if (target && typeof target.focus === "function") {
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  }

  pop() {
    if (this.stack.length <= 1) return;
    const top = this.stack.pop();
    this._setInteractive(top, false);

    const below = this.stack[this.stack.length - 1];
    this._setInteractive(below, true);

    const prevFocus = this.previousFocus.pop();
    if (prevFocus && below.contains(prevFocus) && typeof prevFocus.focus === "function") {
      requestAnimationFrame(() => prevFocus.focus({ preventScroll: true }));
    } else {
      const fallback = below.querySelector("button");
      if (fallback) requestAnimationFrame(() => fallback.focus({ preventScroll: true }));
    }
  }
}
