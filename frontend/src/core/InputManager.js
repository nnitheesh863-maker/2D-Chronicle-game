// Unified Touch, Pointer, and Keyboard input handler for 540x960 logical Canvas coordinates.

export class InputManager {
  constructor(canvas, logicalWidth = 540, logicalHeight = 960) {
    this.canvas = canvas;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.handlers = {
      tap: null,
      key: null,
    };

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("keydown", this._onKeyDown);
  }

  onTap(fn) {
    this.handlers.tap = fn;
  }

  onKey(fn) {
    this.handlers.key = fn;
  }

  _toLogicalCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  _handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") {
      return;
    }
    const pos = this._toLogicalCoords(e.clientX, e.clientY);
    this.handlers.tap?.(pos.x, pos.y, e);
  }

  _handleKeyDown(e) {
    // Ignore shortcuts when typing inside inputs
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    this.handlers.key?.(e);
  }

  destroy() {
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("keydown", this._onKeyDown);
  }
}
