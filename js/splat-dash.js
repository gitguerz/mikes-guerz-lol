// Mike's Automobile Repair — 3D Gaussian-Splat Midnight Dashboard & Headlight Bokeh
// Two-layer Normal + AdditiveBlending splats, scroll scene palette morphing,
// kinetic pulse on every warning-light tap, all-clear emerald glow when all 6 lights clear,
// mobile particle capping, subtle desktop pointer parallax, and instant Pause motion.
(async () => {
  const canvas = document.getElementById('splat-canvas');
  if (!canvas) return;

  let THREE;
  try {
    THREE = await import('https://esm.sh/three@0.170.0');
  } catch {
    return;
  }

  const isMobile = window.matchMedia('(max-width: 760px)').matches;
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMQ.matches || Boolean(window.mikesMotion && window.mikesMotion.isPaused());

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 16;

  function makeGaussianTex() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.14)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  const tex = makeGaussianTex();

  const PALETTES = {
    hero:     [0xf5a524, 0xff5a47, 0x3b4d6b],
    cleared:  [0x2ecc71, 0x6df0a3, 0x3a82c4],
    services: [0xd9921e, 0x5c6b82, 0xc8d8a8],
    work:     [0xf5a524, 0x2c3648, 0xb56c00],
    reviews:  [0xb56c00, 0xf5a524, 0x45536b],
    visit:    [0xf5a524, 0x2ecc71, 0x3a527a]
  };

  const currentColors = PALETTES.hero.map((hex) => new THREE.Color(hex));
  const targetColors = PALETTES.hero.map((hex) => new THREE.Color(hex));

  function buildLayer(count, size, opacity, blending) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const basePos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const seed = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 28;
      const y = (Math.random() - 0.5) * 18;
      const z = (Math.random() - 0.5) * 10 - 2;
      pos[i * 3] = basePos[i * 3] = x;
      pos[i * 3 + 1] = basePos[i * 3 + 1] = y;
      pos[i * 3 + 2] = basePos[i * 3 + 2] = z;
      seed[i] = Math.random() * Math.PI * 2;
      const c = currentColors[i % 3];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size,
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      vertexColors: true,
      blending,
      sizeAttenuation: true
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);
    return { points, geo, basePos, seed, count };
  }

  const baseCount = isMobile ? 60 : 124;
  const glowCount = isMobile ? 28 : 56;
  const layerBase = buildLayer(baseCount, isMobile ? 2.4 : 3.1, 0.22, THREE.NormalBlending);
  const layerGlow = buildLayer(glowCount, isMobile ? 1.5 : 2.2, 0.36, THREE.AdditiveBlending);

  let burst = 0;
  let dashCleared = false;
  let activeScene = 'hero';
  let targetX = 0;
  let targetY = 0;

  function applyPalette(key) {
    const pal = PALETTES[key] || PALETTES.hero;
    pal.forEach((hex, idx) => targetColors[idx].setHex(hex));
  }

  window.addEventListener('mikes:scene', (e) => {
    activeScene = (e.detail && e.detail.scene) || 'hero';
    applyPalette(activeScene === 'hero' && dashCleared ? 'cleared' : activeScene);
  });

  window.addEventListener('mikes:light', (e) => {
    if (paused) return;
    const tone = e.detail && e.detail.tone;
    burst = Math.min(1.5, burst + 0.72);
    if (tone === 'red') {
      targetColors[1].setHex(0xff5a47);
    } else {
      targetColors[0].setHex(0xf5a524);
    }
  });

  window.addEventListener('mikes:clear', () => {
    dashCleared = true;
    burst = Math.min(1.8, burst + 1.25);
    applyPalette('cleared');
  });

  window.addEventListener('mikes:reset', () => {
    dashCleared = false;
    applyPalette(activeScene);
  });

  window.addEventListener('mikes:motion', (e) => {
    paused = Boolean(e.detail && e.detail.paused);
    if (!paused) {
      lastTime = performance.now();
      requestAnimationFrame(loop);
    } else {
      renderer.render(scene, camera);
    }
  });

  if (!isMobile) {
    window.addEventListener('pointermove', (e) => {
      targetX = ((e.clientX / window.innerWidth) - 0.5) * 1.05;
      targetY = ((e.clientY / window.innerHeight) - 0.5) * -0.65;
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (paused) renderer.render(scene, camera);
  }, { passive: true });

  let elapsed = 0;
  let lastTime = performance.now();

  function updateLayer(layer, t, speed) {
    const posAttr = layer.geo.attributes.position;
    const colAttr = layer.geo.attributes.color;
    const pos = posAttr.array;
    const col = colAttr.array;
    const { basePos, seed, count } = layer;

    for (let i = 0; i < count; i++) {
      const s = seed[i];
      const ix = i * 3;
      const bx = basePos[ix];
      const by = basePos[ix + 1];
      const bz = basePos[ix + 2];

      const kick = burst * (0.42 + (i % 4) * 0.16);
      pos[ix] = bx + Math.sin(t * speed + s) * (0.5 + kick * 0.55);
      pos[ix + 1] = by + Math.cos(t * speed * 0.8 + s) * (0.45 + kick * 0.45);
      pos[ix + 2] = bz + Math.sin(t * 0.28 + s) * 0.35;

      const c = currentColors[i % 3];
      col[ix] = c.r;
      col[ix + 1] = c.g;
      col[ix + 2] = c.b;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  function loop(now) {
    if (paused) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;
    burst = Math.max(0, burst - dt * 1.4);

    for (let i = 0; i < 3; i++) {
      currentColors[i].lerp(targetColors[i], Math.min(1, dt * 3.2));
    }

    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 2.5);
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 2.5);
    camera.lookAt(0, 0, 0);

    updateLayer(layerBase, elapsed, 0.32);
    updateLayer(layerGlow, elapsed + 1.9, 0.46);

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  renderer.render(scene, camera);
  if (!paused) requestAnimationFrame(loop);
})();
