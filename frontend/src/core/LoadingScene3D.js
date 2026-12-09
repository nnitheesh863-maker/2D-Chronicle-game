// High-craft 3D Celestial Chronicle Emblem & Mechanical Commutator Model for the Loading Page.
// Features an extruded 3D 8-point Star Seal, beveled 12-tooth copper gear, faceted Prism Keystone,
// and 8 orbiting arcane rune crystals—using Three.js WebGL with a matching 3D software fallback.

export class LoadingScene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.running = false;
    this.rafId = 0;
    this.progress = 0;
    this.time = 0;
    this.threeCleanup = null;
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
      const height = this.canvas.clientHeight || 400;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.3;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.2, 7.2);

      // Rich multi-directional studio lighting
      scene.add(new THREE.AmbientLight(0xfff4d6, 0.7));

      const goldKey = new THREE.DirectionalLight(0xffd479, 2.8);
      goldKey.position.set(4, 5, 6);
      scene.add(goldKey);

      const cyanRim = new THREE.PointLight(0x55dde0, 16, 18);
      cyanRim.position.set(-3.2, -1.6, 3.6);
      scene.add(cyanRim);

      const violetRim = new THREE.PointLight(0xa855f7, 12, 16);
      violetRim.position.set(3.4, 2.6, -2.5);
      scene.add(violetRim);

      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      // Materials
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe3b857,
        metalness: 0.88,
        roughness: 0.18,
      });
      const copperMat = new THREE.MeshStandardMaterial({
        color: 0xb86d43,
        metalness: 0.85,
        roughness: 0.25,
      });
      const indigoEnamelMat = new THREE.MeshStandardMaterial({
        color: 0x25285a,
        metalness: 0.45,
        roughness: 0.3,
      });
      const emeraldMat = new THREE.MeshStandardMaterial({
        color: 0x24785d,
        emissive: 0x104d3a,
        emissiveIntensity: 0.4,
        metalness: 0.6,
        roughness: 0.22,
      });

      // 1. Extruded 3D 12-Tooth Mechanical Copper Gear (back layer)
      const gearShape = new THREE.Shape();
      const teeth = 12;
      const rIn = 1.38;
      const rOut = 1.68;
      for (let i = 0; i < teeth; i += 1) {
        const a0 = (i / teeth) * Math.PI * 2;
        const step = (Math.PI * 2) / teeth;
        const p0 = [Math.cos(a0) * rIn, Math.sin(a0) * rIn];
        const p1 = [Math.cos(a0 + step * 0.18) * rOut, Math.sin(a0 + step * 0.18) * rOut];
        const p2 = [Math.cos(a0 + step * 0.52) * rOut, Math.sin(a0 + step * 0.52) * rOut];
        const p3 = [Math.cos(a0 + step * 0.72) * rIn, Math.sin(a0 + step * 0.72) * rIn];
        if (i === 0) gearShape.moveTo(p0[0], p0[1]);
        else gearShape.lineTo(p0[0], p0[1]);
        gearShape.lineTo(p1[0], p1[1]);
        gearShape.lineTo(p2[0], p2[1]);
        gearShape.lineTo(p3[0], p3[1]);
      }
      gearShape.closePath();
      const holePath = new THREE.Path();
      holePath.absarc(0, 0, 0.96, 0, Math.PI * 2, true);
      gearShape.holes.push(holePath);

      const gearMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(gearShape, {
          depth: 0.18,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.035,
          bevelSegments: 3,
        }),
        copperMat,
      );
      gearMesh.position.z = -0.35;
      rootGroup.add(gearMesh);

      // 2. Extruded 3D 8-Point Celestial Chronicle Star Emblem (hero symbol)
      const starShape = new THREE.Shape();
      const points = 8;
      for (let i = 0; i < points * 2; i += 1) {
        const a = (i * Math.PI) / points;
        const r = i % 2 === 0 ? 1.48 : 0.68;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) starShape.moveTo(px, py);
        else starShape.lineTo(px, py);
      }
      starShape.closePath();

      const starMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(starShape, {
          depth: 0.22,
          bevelEnabled: true,
          bevelThickness: 0.055,
          bevelSize: 0.045,
          bevelSegments: 4,
        }),
        goldMat,
      );
      starMesh.position.z = -0.1;
      rootGroup.add(starMesh);

      // Sapphire Enamel Medallion Disc inside the Star
      const discMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.28, 36),
        indigoEnamelMat,
      );
      discMesh.rotation.x = Math.PI / 2;
      discMesh.position.z = 0.04;
      rootGroup.add(discMesh);

      // 3. Outer Tilted Astrolabe Halo Ring & Emerald Inner Ring
      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.05, 0.055, 18, 72),
        goldMat,
      );
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.04, 16, 56),
        emeraldMat,
      );
      innerRing.position.z = 0.14;
      rootGroup.add(haloRing, innerRing);

      // 4. Faceted Glowing Cyan Prism Keystone hovering in front
      const prismMat = new THREE.MeshPhysicalMaterial({
        color: 0x55dde0,
        emissive: 0x2563eb,
        emissiveIntensity: 0.75,
        metalness: 0.12,
        roughness: 0.06,
        clearcoat: 1,
      });
      const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), prismMat);
      keystone.scale.set(0.9, 1.35, 0.9);
      keystone.position.z = 0.36;
      rootGroup.add(keystone);

      // Luminous additive-style energy halo shell around the keystone
      const keystoneHalo = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 24, 24),
        new THREE.MeshBasicMaterial({
          color: 0x55dde0,
          transparent: true,
          opacity: 0.16,
        }),
      );
      keystoneHalo.position.z = 0.36;
      rootGroup.add(keystoneHalo);

      // 5. 8 Orbiting Vibrant Gem Runes (rainbow manuscript jewel spectrum)
      const runeColors = [0x55dde0, 0xfbbf24, 0xfb7185, 0x34d399, 0xa855f7, 0x4b91ff, 0xf97316, 0xfff4d6];
      const runes = runeColors.map((hex, idx) => {
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.55,
          metalness: 0.35,
          roughness: 0.18,
        });
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat);
        mesh.userData = { angle: (idx / runeColors.length) * Math.PI * 2, radius: 2.05 };
        rootGroup.add(mesh);
        return mesh;
      });

      // 6. Floating 3D Dual-Tone Starfield Particles
      const dustPositions = new Float32Array(72 * 3);
      for (let i = 0; i < 72; i += 1) {
        dustPositions[i * 3] = (Math.random() - 0.5) * 7.5;
        dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
        dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1.0;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
      const dustCloud = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ color: 0xfff4d6, size: 0.07, transparent: true, opacity: 0.8 }),
      );
      scene.add(dustCloud);

      let last = performance.now();

      const animate = (now) => {
        if (!this.running) return;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        this.time += dt;

        const boost = 1 + this.progress * 0.7;

        // Gentle dramatic 3D showcase tilt so extruded bevels catch light
        rootGroup.rotation.y = Math.sin(this.time * 0.8) * 0.38;
        rootGroup.rotation.x = Math.cos(this.time * 0.6) * 0.16;

        gearMesh.rotation.z -= dt * 0.45 * boost;
        starMesh.rotation.z += dt * 0.25 * boost;

        haloRing.rotation.x = 0.65 + Math.sin(this.time * 0.9) * 0.25;
        haloRing.rotation.y += dt * 0.55 * boost;

        innerRing.rotation.z -= dt * 0.7;
        innerRing.rotation.y = Math.sin(this.time * 1.1) * 0.3;

        keystone.rotation.y += dt * 1.8;
        keystone.position.y = Math.sin(this.time * 2.4) * 0.06;
        const pulse = 1 + Math.sin(this.time * 3.8) * 0.07;
        keystone.scale.set(0.9 * pulse, 1.35 * pulse, 0.9 * pulse);

        for (const rune of runes) {
          rune.userData.angle += dt * 0.75 * boost;
          const a = rune.userData.angle;
          rune.position.set(
            Math.cos(a) * rune.userData.radius,
            Math.sin(a) * Math.cos(haloRing.rotation.x) * rune.userData.radius,
            Math.sin(a) * Math.sin(haloRing.rotation.x) * rune.userData.radius,
          );
          rune.rotation.y += dt * 2.4;
          rune.rotation.x += dt * 1.2;
        }

        dustCloud.rotation.y += dt * 0.12;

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
      const scale = fov / (fov + z + 4.2);
      return { x: cx + x * scale * 92, y: cy + y * scale * 92, scale, z };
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

    const runePalette = ["#55DDE0", "#FBBF24", "#FB7185", "#34D399", "#A855F7", "#4B91FF"];

    let last = performance.now();
    const renderFrame = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.time += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.clientWidth || 390;
      const h = this.canvas.clientHeight || 400;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const tiltY = Math.sin(this.time * 0.8) * 0.38;
      const tiltX = Math.cos(this.time * 0.6) * 0.16;

      // Celestial multi-color glow behind the emblem
      const aura = ctx.createRadialGradient(cx, cy, 14, cx, cy, 185);
      aura.addColorStop(0, "rgba(85, 221, 224, 0.4)");
      aura.addColorStop(0.45, "rgba(212, 166, 74, 0.22)");
      aura.addColorStop(0.75, "rgba(168, 85, 247, 0.14)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // 1. Back 3D 12-tooth Copper Gear
      const gearPtsFront = [];
      const gearPtsBack = [];
      const teeth = 12;
      for (let i = 0; i < teeth * 4; i += 1) {
        const idx = Math.floor(i / 4);
        const sub = i % 4;
        const step = (Math.PI * 2) / teeth;
        const a = idx * step + [0, 0.18, 0.52, 0.72][sub] * step - this.time * 0.45;
        const r = sub === 1 || sub === 2 ? 1.55 : 1.28;
        const pF = rotatePoint({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -0.25 }, tiltX, tiltY, 0);
        const pB = rotatePoint({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -0.45 }, tiltX, tiltY, 0);
        gearPtsFront.push(project(pF.x, pF.y, pF.z, cx, cy));
        gearPtsBack.push(project(pB.x, pB.y, pB.z, cx, cy));
      }

      ctx.fillStyle = "#6E3D22";
      ctx.beginPath();
      gearPtsBack.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#C06C3E";
      ctx.strokeStyle = "#FFF4D6";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      gearPtsFront.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Extruded 3D 8-Point Golden Star Emblem
      const starBack = [];
      const starFront = [];
      for (let i = 0; i < 16; i += 1) {
        const a = (i * Math.PI) / 8 + this.time * 0.25;
        const r = i % 2 === 0 ? 1.38 : 0.64;
        const pB = rotatePoint({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -0.14 }, tiltX, tiltY, 0);
        const pF = rotatePoint({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.08 }, tiltX, tiltY, 0);
        starBack.push(project(pB.x, pB.y, pB.z, cx, cy));
        starFront.push(project(pF.x, pF.y, pF.z, cx, cy));
      }

      ctx.fillStyle = "#8C631E";
      ctx.beginPath();
      starBack.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();

      const starGrad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
      starGrad.addColorStop(0, "#FFF4D6");
      starGrad.addColorStop(0.45, "#E3B857");
      starGrad.addColorStop(1, "#9A6C24");
      ctx.fillStyle = starGrad;
      ctx.strokeStyle = "#FFF4D6";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      starFront.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3. Tilted Outer Astrolabe Ring & Orbiting Gem Runes
      const ringPts = [];
      const ringSegs = 48;
      const ringTilt = 0.68 + Math.sin(this.time * 0.9) * 0.2;
      for (let i = 0; i <= ringSegs; i += 1) {
        const a = (i / ringSegs) * Math.PI * 2;
        const p3 = rotatePoint({ x: Math.cos(a) * 1.85, y: Math.sin(a) * 1.85, z: 0 }, ringTilt, this.time * 0.5, 0);
        ringPts.push(project(p3.x, p3.y, p3.z, cx, cy));
      }
      ctx.strokeStyle = "#D4A64A";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ringPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      runePalette.forEach((color, idx) => {
        const a = (idx / runePalette.length) * Math.PI * 2 + this.time * 0.85;
        const p3 = rotatePoint({ x: Math.cos(a) * 1.85, y: Math.sin(a) * 1.85, z: 0 }, ringTilt, this.time * 0.5, 0);
        const pt = project(p3.x, p3.y, p3.z, cx, cy);
        ctx.fillStyle = color;
        ctx.strokeStyle = "#FFF4D6";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5 * pt.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // 4. Faceted 3D Prism Keystone hovering in front
      const rawVerts = [
        { x: 0, y: -0.58, z: 0 },
        { x: 0.42, y: 0, z: 0 },
        { x: 0, y: 0, z: 0.42 },
        { x: -0.42, y: 0, z: 0 },
        { x: 0, y: 0, z: -0.42 },
        { x: 0, y: 0.58, z: 0 },
      ];
      const transformed = rawVerts.map((v) => {
        const r = rotatePoint(v, 0.25, this.time * 1.8, 0.12);
        return project(r.x, r.y, r.z + 0.4, cx, cy);
      });
      const faces = [
        [0, 1, 2, "#55DDE0"],
        [0, 2, 3, "#4B91FF"],
        [0, 3, 4, "#38BDF8"],
        [0, 4, 1, "#818CF8"],
        [5, 2, 1, "#22D3EE"],
        [5, 3, 2, "#2563EB"],
        [5, 4, 3, "#A855F7"],
        [5, 1, 4, "#7DD3FC"],
      ];

      faces
        .map(([a, b, c, color]) => ({
          a,
          b,
          c,
          color,
          avgZ: (transformed[a].z + transformed[b].z + transformed[c].z) / 3,
        }))
        .sort((f1, f2) => f2.avgZ - f1.avgZ)
        .forEach((f) => {
          const va = transformed[f.a];
          const vb = transformed[f.b];
          const vc = transformed[f.c];
          ctx.fillStyle = f.color;
          ctx.strokeStyle = "#FFF4D6";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(va.x, va.y);
          ctx.lineTo(vb.x, vb.y);
          ctx.lineTo(vc.x, vc.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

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
