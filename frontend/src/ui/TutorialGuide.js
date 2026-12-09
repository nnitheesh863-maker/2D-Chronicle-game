// Interactive arrow-guided walkthrough for Chapter 1 (or any guided practice).
// Points a glowing animated arrow at the exact next commutator contact or Flip action
// until the player aligns the electrical pathway and activates Seal I.

export class TutorialGuide {
  constructor() {
    this.active = false;
    this.time = 0;
  }

  enable() {
    this.active = true;
    this.time = 0;
  }

  disable() {
    this.active = false;
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;
  }

  /**
   * Computes the next contextual arrow target based on live board & selection state.
   */
  getCurrentPrompt(board, selectedId) {
    if (!this.active || !board) return null;

    const c1 = board.contacts.find((c) => c.id === "c1");
    const c2 = board.contacts.find((c) => c.id === "c2");
    const seal = board.seals[0];

    if (seal?.activated) return null;

    if (c1 && c1.orientation !== 1 && c1.orientation !== 3) {
      const isSelected = selectedId === c1.id;
      return {
        x: c1.centerX,
        y: c1.centerY,
        label: isSelected ? "Tap again or Flip!" : "1. Tap Contact c1",
        color: "#55DDE0",
      };
    }

    if (c2 && c2.orientation !== 0) {
      const isSelected = selectedId === c2.id;
      return {
        x: c2.centerX,
        y: c2.centerY,
        label: isSelected ? "Tap again to align East!" : "2. Tap Contact c2",
        color: "#FBBF24",
      };
    }

    if (seal) {
      return {
        x: seal.centerX,
        y: seal.centerY,
        label: "Current flowing — Seal charging!",
        color: "#34D399",
      };
    }

    return null;
  }

  render(ctx, board, selectedId) {
    const prompt = this.getCurrentPrompt(board, selectedId);
    if (!prompt) return;

    const bob = Math.sin(this.time * 4.8) * 6;
    const tipY = prompt.y - 36 + bob;
    const tailY = tipY - 38;
    const x = prompt.x;

    ctx.save();

    // Glowing target beacon ring
    ctx.strokeStyle = prompt.color;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.65 + Math.sin(this.time * 5) * 0.25;
    ctx.beginPath();
    ctx.arc(prompt.x, prompt.y, 40 + Math.sin(this.time * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Pill callout above the arrow
    ctx.font = "700 13px 'Plus Jakarta Sans', sans-serif";
    const textW = ctx.measureText(prompt.label).width;
    const pillW = textW + 22;
    const pillH = 26;
    const pillX = Math.max(18, Math.min(540 - pillW - 18, x - pillW / 2));
    const pillY = tailY - pillH - 6;

    ctx.fillStyle = "rgba(21, 23, 51, 0.94)";
    ctx.strokeStyle = prompt.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFF4D6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(prompt.label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    // Bold 3D-shaded directional arrow pointing downward onto the contact
    ctx.strokeStyle = "#211A20";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, tailY);
    ctx.lineTo(x, tipY);
    ctx.stroke();

    ctx.strokeStyle = prompt.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, tailY);
    ctx.lineTo(x, tipY);
    ctx.stroke();

    // Glowing tip pulse + arrowhead
    const tipGlow = ctx.createRadialGradient(x, tipY + 4, 2, x, tipY + 4, 18);
    tipGlow.addColorStop(0, "rgba(255, 244, 214, 0.7)");
    tipGlow.addColorStop(1, "rgba(85, 221, 224, 0)");
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(x, tipY + 4, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = prompt.color;
    ctx.strokeStyle = "#211A20";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, tipY + 10);
    ctx.lineTo(x - 10, tipY - 4);
    ctx.lineTo(x + 10, tipY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
