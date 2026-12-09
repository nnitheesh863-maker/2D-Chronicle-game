// Loads optional external sprite/Blender-rendered PNG assets and caches offscreen parchment textures.

export class AssetManager {
  constructor() {
    this.images = new Map();
    this.parchmentCache = new Map();
  }

  async loadManifest(manifestUrl = "/public/assets/asset-manifest.json") {
    try {
      const res = await fetch(manifestUrl);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  /**
   * Generates and caches a crisp procedural illuminated-parchment page texture
   * tailored to the active chapter palette so 60fps frames avoid expensive grain recomputation.
   */
  getParchmentLayer(width, height, theme) {
    const cacheKey = `${width}x${height}:${theme.key}`;
    if (this.parchmentCache.has(cacheKey)) {
      return this.parchmentCache.get(cacheKey);
    }

    const offscreen = document.createElement("canvas");
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext("2d");

    // Rich radial gradient manuscript backdrop
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.44,
      40,
      width * 0.5,
      height * 0.5,
      height * 0.65,
    );
    grad.addColorStop(0, theme.pageCenter);
    grad.addColorStop(0.65, theme.pageMid);
    grad.addColorStop(1, theme.pageEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle organic fiber grain & deckle crease lines
    ctx.save();
    for (let i = 0; i < 420; i += 1) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(x) * width;
      const py = Math.abs(y) * height;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,244,214,0.07)" : "rgba(33,26,32,0.06)";
      ctx.fillRect(px, py, 2 + (i % 3), 1.5);
    }
    ctx.strokeStyle = "rgba(33, 26, 32, 0.08)";
    ctx.lineWidth = 1;
    for (let yLine = 110; yLine < height - 110; yLine += 180) {
      ctx.beginPath();
      ctx.moveTo(24, yLine);
      ctx.quadraticCurveTo(width * 0.5, yLine + 4, width - 24, yLine - 2);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle celestial astrolabe watermark centered under the manuscript stage
    ctx.save();
    ctx.translate(width * 0.5, height * 0.47);
    ctx.strokeStyle = "rgba(198, 154, 69, 0.14)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 178, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 134, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 65, Math.sin(a) * 65);
      ctx.lineTo(Math.cos(a) * 178, Math.sin(a) * 178);
      ctx.stroke();
    }
    ctx.restore();

    // Ornamental double manuscript frame
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.strokeStyle = "rgba(198, 154, 69, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Corner filigree flourishes & illuminated gold-leaf medallions
    const corners = [
      [20, 20, 1, 1],
      [width - 20, 20, -1, 1],
      [20, height - 20, 1, -1],
      [width - 20, height - 20, -1, -1],
    ];
    ctx.strokeStyle = "#D4A64A";
    ctx.lineWidth = 1.9;
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 26);
      ctx.quadraticCurveTo(cx, cy, cx + sx * 26, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + sx * 6, cy + sy * 18);
      ctx.bezierCurveTo(cx + sx * 6, cy + sy * 6, cx + sx * 18, cy + sy * 6, cx + sx * 18, cy + sy * 6);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + sx * 9, cy + sy * 9, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF4D6";
      ctx.fill();
      ctx.strokeStyle = "#D4A64A";
      ctx.stroke();
    }
    ctx.restore();

    this.parchmentCache.set(cacheKey, offscreen);
    return offscreen;
  }
}
