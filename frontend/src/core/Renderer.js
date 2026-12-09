import { BOARD_LAYOUT, LEVEL_THEMES } from "../levels/LevelConfig.js";

// High-craft 2D Canvas renderer with layered 3D lighting, parchment backdrop,
// energized DC arcs, rail channels, ink tendrils, golden finale glow, and arrow tutorial.

export class Renderer {
  constructor(canvas, assetManager) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.assetManager = assetManager;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = BOARD_LAYOUT.logicalWidth * dpr;
    this.canvas.height = BOARD_LAYOUT.logicalHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _drawElectricArc(ctx, x1, y1, x2, y2, seed) {
    const midX = (x1 + x2) * 0.5 + Math.sin(seed * 9.7) * 5.8;
    const midY = (y1 + y2) * 0.5 + Math.cos(seed * 11.3) * 5.8;
    const qX = (x1 + midX) * 0.5 + Math.cos(seed * 13.1) * 3.2;
    const qY = (y1 + midY) * 0.5 + Math.sin(seed * 15.7) * 3.2;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(qX, qY);
    ctx.lineTo(midX, midY);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = "rgba(75, 145, 255, 0.45)";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    ctx.strokeStyle = "rgba(85, 221, 224, 0.72)";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 244, 214, 0.9)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  render({
    board,
    player,
    gravitySystem,
    electricalState,
    inkSystem,
    particleSystem,
    animSystem,
    camera,
    tutorialGuide,
    selectedContactId,
    finaleProgress = 0,
  }) {
    const ctx = this.ctx;
    const { logicalWidth: W, logicalHeight: H, x: bx, y: by, cols, rows, cellSize } = BOARD_LAYOUT;
    const theme = LEVEL_THEMES[board?.config?.level || 1];

    ctx.clearRect(0, 0, W, H);
    camera.apply(ctx, W, H);

    // 1. Cached parchment texture backdrop
    const bgLayer = this.assetManager.getParchmentLayer(W, H, theme);
    ctx.drawImage(bgLayer, 0, 0);

    // 2. Ambient candlelight pulse
    const flicker =
      0.85 + Math.sin(animSystem.time * 3.1) * 0.08 + Math.sin(animSystem.time * 7.3) * 0.04;
    const lightGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 30, W * 0.5, H * 0.45, 350);
    lightGrad.addColorStop(0, theme.ambientGlow);
    lightGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, W, H);

    // Warm brass corner sconce candlelight halos
    const sconceSpots = [
      [26, 26],
      [W - 26, 26],
      [26, H - 26],
      [W - 26, H - 26],
    ];
    for (const [sx, sy] of sconceSpots) {
      const cg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 58);
      cg.addColorStop(0, "rgba(255, 224, 150, 0.32)");
      cg.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(sx, sy, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (!board) {
      // Cinematic warm-to-deep-indigo manuscript edge vignette
    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.5, 220, W * 0.5, H * 0.5, 560);
    vignette.addColorStop(0, "rgba(18, 20, 46, 0)");
    vignette.addColorStop(1, "rgba(12, 13, 30, 0.34)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    camera.restore(ctx);
      return;
    }

    // Floating illuminated manuscript runes drifting around the outer margins
    ctx.save();
    ctx.font = "700 13px 'Cinzel', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const glyphs = ["☉", "☽", "⚙", "✦", "❖", "⚡"];
    for (let i = 0; i < glyphs.length; i += 1) {
      const gx = i % 2 === 0 ? 18 : W - 18;
      const gy = 190 + i * 95 + Math.sin(animSystem.time * 1.4 + i) * 7;
      ctx.fillStyle = "rgba(212, 166, 74, 0.45)";
      ctx.fillText(glyphs[i], gx, gy);
    }
    ctx.restore();

    // 3. Background mechanical gears behind the board
    ctx.save();
    ctx.globalAlpha = 0.42;
    for (const gear of board.gears) {
      gear.render(ctx);
    }
    ctx.restore();

    // 4. 3D bevelled mahogany-and-brass recessed tray & manuscript grid lines
    ctx.save();
    ctx.fillStyle = "rgba(18, 20, 46, 0.14)";
    ctx.strokeStyle = "rgba(212, 166, 74, 0.58)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(bx - 5, by - 5, cols * cellSize + 10, rows * cellSize + 10, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(198, 154, 69, 0.18)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= cols; c += 1) {
      const gx = bx + c * cellSize;
      ctx.beginPath();
      ctx.moveTo(gx, by);
      ctx.lineTo(gx, by + rows * cellSize);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r += 1) {
      const gy = by + r * cellSize;
      ctx.beginPath();
      ctx.moveTo(bx, gy);
      ctx.lineTo(bx + cols * cellSize, gy);
      ctx.stroke();
    }

    for (const railKey of board.railSet) {
      const [rc, rr] = railKey.split(",").map(Number);
      const rx = bx + rc * cellSize + 8;
      const ry = by + rr * cellSize + 8;
      const rs = cellSize - 16;
      ctx.fillStyle = "rgba(21, 23, 51, 0.34)";
      ctx.strokeStyle = "rgba(227, 184, 87, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rs, rs, 10);
      ctx.fill();
      ctx.stroke();

      // Engraved rail guide groove & brass corner rivets
      ctx.strokeStyle = "rgba(85, 221, 224, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 6, ry + 6, rs - 12, rs - 12);
      ctx.fillStyle = "#D4A64A";
      for (const [dx, dy] of [[rx + 5, ry + 5], [rx + rs - 5, ry + 5], [rx + 5, ry + rs - 5], [rx + rs - 5, ry + rs - 5]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 5. Render tracks, sources, purifiers, rotors, seals, brush contacts
    for (const track of board.tracks) {
      track.render(ctx, cellSize);
    }
    for (const rotor of board.rotors) {
      rotor.render(ctx, cellSize);
    }
    for (const seal of board.seals) {
      seal.render(ctx, cellSize);
    }
    for (const contact of board.contacts) {
      contact.render(ctx, cellSize);
    }

    // 6. Animated electrical arcs & plasma beads flowing along active edges
    if (electricalState?.activeEdges?.length) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const phase = (animSystem.time * 2.3) % 1;
      electricalState.activeEdges.forEach((edge, idx) => {
        const x1 = bx + (edge.fromCol + 0.5) * cellSize;
        const y1 = by + (edge.fromRow + 0.5) * cellSize;
        const x2 = bx + (edge.toCol + 0.5) * cellSize;
        const y2 = by + (edge.toRow + 0.5) * cellSize;

        if (!animSystem.reducedMotion) {
          this._drawElectricArc(ctx, x1, y1, x2, y2, animSystem.time * 4 + idx);
        }

        const px = x1 + (x2 - x1) * phase;
        const py = y1 + (y2 - y1) * phase;
        const trailPhase = Math.max(0, phase - 0.14);
        const tx = x1 + (x2 - x1) * trailPhase;
        const ty = y1 + (y2 - y1) * trailPhase;

        ctx.strokeStyle = "rgba(85, 221, 224, 0.45)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = "#FFF4D6";
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // 7. Gravity-sensitive blocks
    for (const block of board.gravityBlocks) {
      block.render(ctx, cellSize);
    }

    // 8. Marginalia Ink Hazards (Wraiths) & border corruption vignette
    for (const wraith of board.inkHazards) {
      wraith.render(ctx);
    }

    if (inkSystem.corruption > 5) {
      const intensity = Math.min(0.7, (inkSystem.corruption / 100) * 0.72);
      const inkGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 190, W * 0.5, H * 0.5, 480);
      inkGrad.addColorStop(0, "rgba(33, 26, 32, 0)");
      inkGrad.addColorStop(1, `rgba(33, 26, 32, ${intensity})`);
      ctx.fillStyle = inkGrad;
      ctx.fillRect(0, 0, W, H);

      // Animated creeping marginalia ink tendrils from page borders
      ctx.save();
      ctx.fillStyle = `rgba(33, 26, 32, ${Math.min(0.65, intensity)})`;
      const reach = (inkSystem.corruption / 100) * 34;
      for (let i = 0; i < 6; i += 1) {
        const ty = by + 40 + i * 110;
        const sway = Math.sin(animSystem.time * 2.2 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(0, ty - 14);
        ctx.quadraticCurveTo(reach + sway, ty, 0, ty + 14);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(W, ty - 14);
        ctx.quadraticCurveTo(W - reach - sway, ty, W, ty + 14);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Chronicle Tinkerer character
    player?.render(ctx);

    // 10. Particles & shockwave rings
    animSystem.renderPulses(ctx);
    particleSystem.render(ctx);

    // 11. Interactive Arrow Tutorial Overlay
    tutorialGuide?.render(ctx, board, selectedContactId);

    // Dynamic 3D Gravity Compass Rose indicator in lower-right manuscript margin
    ctx.save();
    ctx.translate(W - 44, by + rows * cellSize + 36);
    ctx.fillStyle = "rgba(25, 26, 54, 0.88)";
    ctx.strokeStyle = "#D4A64A";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(gravitySystem.displayAngle);
    ctx.fillStyle = "#55DDE0";
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 12. Gravity shift flash overlay
    if (gravitySystem.shiftFlash > 0) {
      ctx.save();
      ctx.strokeStyle = "#4B91FF";
      ctx.globalAlpha = gravitySystem.shiftFlash * 0.55;
      ctx.lineWidth = 6;
      ctx.strokeRect(bx - 6, by - 6, cols * cellSize + 12, rows * cellSize + 12);
      ctx.restore();
    }

    // 13. Level 5 Final Illumination golden curtain sweep
    if (finaleProgress > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.42,
        20,
        W * 0.5,
        H * 0.42,
        520 * finaleProgress,
      );
      grad.addColorStop(0, `rgba(255, 244, 214, ${0.85 * finaleProgress})`);
      grad.addColorStop(0.5, `rgba(198, 154, 69, ${0.45 * finaleProgress})`);
      grad.addColorStop(1, "rgba(198, 154, 69, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Cinematic warm-to-deep-indigo manuscript edge vignette
    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.5, 220, W * 0.5, H * 0.5, 560);
    vignette.addColorStop(0, "rgba(18, 20, 46, 0)");
    vignette.addColorStop(1, "rgba(12, 13, 30, 0.34)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    camera.restore(ctx);
  }
}
