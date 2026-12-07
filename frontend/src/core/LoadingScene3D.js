// Real-time 3D Chronicle Astrolabe & Prism Core for the Loading Screen.
// Attempts Three.js WebGL first and gracefully falls back to a crisp
// built-in 3D perspective projection renderer so it always shines offline too.

export class LoadingScene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.running = false;
    this.rafId = 0;
    this.progress = 0;
    this.time = 0;
    this.threeCleanup = null;
    this.useThree = false;
  }

  async start() {
    if (this.running) return;
    this.running = true;

    const initializedThree = await this._tryInitThree();
    if (!initializedThree) {
      this._startFallback3D();
    }
  }

  setProgress(value) {
    this.progress = Math.max(0, Math.min(1, value));
  }

  async _tryInitThree() {
    try {
      const THREE = await import(
        "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
      );
      if (!this.running) return false;

      const renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      const width = this.canvas.clientWidth || 390;
      const height = this.canvas.clientHeight || 520;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0.35, 6.4);

      // Dramatic multi-color studio lighting
      scene.add(new THREE.AmbientLight(0xfff4d6, 0.65));

      const goldKey = new THREE.DirectionalLight(0xffd27d, 2.4);
      goldKey.position.set(4, 5, 5);
      scene.add(goldKey);

      const cyanRim = new THREE.PointLight(0x55dde0, 12, 16);
      cyanRim.position.set(-3.2, -1.5, 3.2);
      scene.add(cyanRim);

      const violetFill = new THREE.PointLight(0xa855f7, 9, 14);
      violetFill.position.set(3.2, 2.2, -2.5);
      scene.add(violetFill);

      const astrolabe = new THREE.Group();
      scene.add(astrolabe);

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xd4a64a,
        metalness: 0.85,
        roughness: 0.22,
      });
      const copperMat = new THREE.MeshStandardMaterial({
        color: 0xb86d43,
        metalness: 0.82,
        roughness: 0.28,
      });
      const emeraldMat = new THREE.MeshStandardMaterial({
        color: 0x24785d,
        metalness: 0.55,
        roughness: 0.25,
      });

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.085, 20, 72),
        goldMat,
      );
      const midRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.36, 0.065, 18, 64),
        copperMat,
      );
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.98, 0.05, 16, 56),
        emeraldMat,
      );
      astrolabe.add(outerRing, midRing, innerRing);

      // Faceted glowing Prism Core
      const prismMat = new THREE.MeshPhysicalMaterial({
        color: 0x55dde0,
        emissive: 0x1e6091,
        emissiveIntensity: 0.65,
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.35,
        clearcoat: 1,
      });
      const prismCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), prismMat);
      astrolabe.add(prismCore);

      // Vibrant orbiting gem shards around the gimbal
      const shardColors = [0x55dde0, 0xfbbf24, 0xfb7185, 0x34d399, 0xa855f7];
      const shards = shardColors.map((hex, idx) => {
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.45,
          metalness: 0.35,
          roughness: 0.2,
        });
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
        mesh.userData = { angle: (idx / shardColors.length) * Math.PI * 2, radius: 2.15 };
        astrolabe.add(mesh);
        return mesh;
      });

      this.useThree = true;
      let last = performance.now();

      const animate = (now) => {
        if (!this.running) return;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        this.time += dt;

        const speedBoost = 1 + this.progress * 0.8;
        outerRing.rotation.x = Math.sin(this.time * 0.7) * 0.55;
        outerRing.rotation.y += dt * 0.65 * speedBoost;

        midRing.rotation.y -= dt * 0.9 * speedBoost;
        midRing.rotation.z += dt * 0.45;

        innerRing.rotation.x += dt * 1.15 * speedBoost;
        innerRing.rotation.z -= dt * 0.55;

        prismCore.rotation.y += dt * 1.6;
        prismCore.rotation.x = Math.sin(this.time * 1.4) * 0.25;
        const pulse = 1 + Math.sin(this.time * 3.5) * 0.06;
        prismCore.scale.setScalar(pulse);

        for (const shard of shards) {
          shard.userData.angle += dt * 0.85;
          const a = shard.userData.angle;
          shard.position.set(
            Math.cos(a) * shard.userData.radius,
            Math.sin(a * 1.5) * 0.55,
            Math.sin(a) * shard.userData.radius * 0.6,
          );
          shard.rotation.y += dt * 2.2;
        }

        renderer.render(scene, camera);
        this.rafId = requestAnimationFrame(animate);
      };

      this.rafId = requestAnimationFrame(animate);
      this.threeCleanup = () => {
        renderer.dispose();
      };
      return true;
    } catch {
      return false;
    }
  }

  _startFallback3D() {
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    const project = (x, y, z, cx, cy, fov = 360) => {
      const scale = fov / (fov + z + 3.8);
      return { x: cx + x * scale * 85, y: cy + y * scale * 85, scale, z };
    };

    const rotatePoint = (p, ax, ay, az) => {
      let { x, y, z } = p;
      const cy = Math.cos(ay), sy = Math.sin(ay);
      [x, z] = [x * cy + z * sy, -x * sy + z * cy];
      const cx = Math.cos(ax), sx = Math.sin(ax);
      [y, z] = [y * cx - z * sx, y * sx + z * cx];
      const cz = Math.cos(az), sz = Math.sin(az);
      [x, y] = [x * cz - y * sz, x * sz + y * cz];
      return { x, y, z };
    };

    let last = performance.now();
    const renderFrame = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.time += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.clientWidth || 390;
      const h = this.canvas.clientHeight || 420;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;

      // Ambient crystal aura
      const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, 160);
      aura.addColorStop(0, "rgba(85, 221, 224, 0.35)");
      aura.addColorStop(0.55, "rgba(168, 85, 247, 0.16)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // 3D Gimbal Rings
      const rings = [
        { r: 1.55, ax: Math.sin(this.time * 0.7) * 0.6, ay: this.time * 0.7, az: 0.2, color: "#D4A64A", w: 6 },
        { r: 1.2, ax: 0.8, ay: -this.time * 0.95, az: this.time * 0.4, color: "#C87544", w: 4.5 },
        { r: 0.88, ax: this.time * 1.1, ay: 0.4, az: -this.time * 0.6, color: "#34D399", w: 3.5 },
      ];

      for (const ring of rings) {
        const pts = [];
        const segs = 44;
        for (let i = 0; i <= segs; i += 1) {
          const a = (i / segs) * Math.PI * 2;
          const p3 = rotatePoint({ x: Math.cos(a) * ring.r, y: Math.sin(a) * ring.r, z: 0 }, ring.ax, ring.ay, ring.az);
          pts.push(project(p3.x, p3.y, p3.z, cx, cy));
        }
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.w;
        ctx.beginPath();
        pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }

      // Faceted 3D Octahedron Prism Core
      const rawVerts = [
        { x: 0, y: -0.62, z: 0 },
        { x: 0.48, y: 0, z: 0 },
        { x: 0, y: 0, z: 0.48 },
        { x: -0.48, y: 0, z: 0 },
        { x: 0, y: 0, z: -0.48 },
        { x: 0, y: 0.62, z: 0 },
      ];
      const transformed = rawVerts.map((v) =>
        project(
          ...Object.values(rotatePoint(v, 0.35, this.time * 1.4, 0.15)),
          cx,
          cy,
        ),
      );
      const faces = [
        [0, 1, 2, "#55DDE0"],
        [0, 2, 3, "#4B91FF"],
        [0, 3, 4, "#38BDF8"],
        [0, 4, 1, "#818CF8"],
        [5, 2, 1, "#22D3EE"],
        [5, 3, 2, "#2563EB"],
        [5, 4, 3, "#6366F1"],
        [5, 1, 4, "#7DD3FC"],
      ];

      const sortedFaces = faces
        .map(([a, b, c, color]) => {
          const avgZ = (transformed[a].z + transformed[b].z + transformed[c].z) / 3;
          return { a, b, c, color, avgZ };
        })
        .sort((f1, f2) => f2.avgZ - f1.avgZ);

      for (const f of sortedFaces) {
        const va = transformed[f.a];
        const vb = transformed[f.b];
        const vc = transformed[f.c];
        ctx.fillStyle = f.color;
        ctx.strokeStyle = "#FFF4D6";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(va.x, va.y);
        ctx.lineTo(vb.x, vb.y);
        ctx.lineTo(vc.x, vc.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      this.rafId = requestAnimationFrame(renderFrame);
    };

    this.rafId = requestAnimationFrame(renderFrame);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.threeCleanup) {
      this.threeCleanup();
      this.threeCleanup = null;
    }
  }
}
