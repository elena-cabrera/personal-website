/**
 * Hero lantern
 * A field of dust motes that sits in the dark. The cursor carries a small,
 * lagging light that reveals the motes near it; they cool off slowly after
 * it passes. When the pointer is away, a lone ember rests in the lower left
 * of the hero, barely lighting its surroundings.
 */
(function () {
  const canvas = document.querySelector('[data-hero-lantern]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SPACING = 20; // px between motes (jittered grid)
  const ACTIVE_RADIUS = 150;
  const REST_RADIUS = 46;
  const FOLLOW = 0.085; // lantern lag, lower = lazier
  const COOL = 0.965; // how slowly lit motes fade back into the dark

  const PALETTE = {
    dark: { mote: '255, 186, 120', glow: '255, 170, 95', base: 0.035, glowA: 0.07, core: '255, 214, 160', gain: 0.85 },
    light: { mote: '180, 83, 9', glow: '251, 146, 60', base: 0.06, glowA: 0.16, core: '234, 88, 12', gain: 1 },
  };

  let w = 0;
  let h = 0;
  let dpr = 1;
  let motes = [];
  let running = false;
  let visible = false;
  let rafId = 0;
  let last = 0;

  const light = { x: 0, y: 0, r: REST_RADIUS, intensity: 0.55 };
  const target = { x: 0, y: 0, r: REST_RADIUS, intensity: 0.55 };
  let pointerInside = false;

  function restPoint() {
    // Echo the composition of the reference: a small light low on the left.
    const hero = canvas.parentElement.parentElement;
    const heroRect = hero.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    return {
      x: heroRect.left - rect.left + Math.min(56, heroRect.width * 0.12),
      y: heroRect.bottom - rect.top + 22,
    };
  }

  function build() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    motes = [];
    for (let y = SPACING / 2; y < h; y += SPACING) {
      for (let x = SPACING / 2; x < w; x += SPACING) {
        if (Math.random() < 0.18) continue; // leave some gaps, less grid-like
        motes.push({
          x: x + (Math.random() - 0.5) * SPACING,
          y: y + (Math.random() - 0.5) * SPACING,
          vx: (Math.random() - 0.5) * 3,
          vy: -1 - Math.random() * 3, // dust rises, very slowly
          size: Math.random() < 0.12 ? 1.6 : 1,
          phase: Math.random() * Math.PI * 2,
          lit: 0,
        });
      }
    }

    if (!pointerInside) {
      const p = restPoint();
      target.x = p.x;
      target.y = p.y;
      if (!last) {
        light.x = p.x;
        light.y = p.y;
      }
    }
  }

  function frame(now) {
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    const t = now / 1000;
    const isDark = root.classList.contains('dark');
    const pal = isDark ? PALETTE.dark : PALETTE.light;

    // Ease the light toward its target
    const k = reduceMotion ? 1 : 1 - Math.pow(1 - FOLLOW, dt * 60);
    light.x += (target.x - light.x) * k;
    light.y += (target.y - light.y) * k;
    light.r += (target.r - light.r) * k * 0.6;
    light.intensity += (target.intensity - light.intensity) * k * 0.6;

    // Resting ember breathes a little
    const breath = pointerInside || reduceMotion ? 1 : 0.85 + Math.sin(t * 1.3) * 0.15;
    const r = light.r * breath;
    const intensity = light.intensity * breath;

    ctx.clearRect(0, 0, w, h);

    // Soft halo
    const glowR = r * 1.6;
    const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, glowR);
    g.addColorStop(0, `rgba(${pal.glow}, ${pal.glowA * intensity})`);
    g.addColorStop(1, `rgba(${pal.glow}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(light.x - glowR, light.y - glowR, glowR * 2, glowR * 2);

    // Motes
    ctx.fillStyle = `rgb(${pal.mote})`;
    const cool = Math.pow(COOL, dt * 60);
    const r2 = r * r;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!reduceMotion) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -2) m.y += h + 4;
        if (m.x < -2) m.x += w + 4;
        else if (m.x > w + 2) m.x -= w + 4;
      }

      const dx = m.x - light.x;
      const dy = m.y - light.y;
      const d2 = dx * dx + dy * dy;
      let l = 0;
      if (d2 < r2) {
        const f = 1 - Math.sqrt(d2) / r;
        l = f * f * intensity;
      }
      m.lit = Math.max(m.lit * cool, l);

      const twinkle = reduceMotion ? 1 : 0.75 + Math.sin(t * 2.2 + m.phase) * 0.25;
      const a = pal.base + m.lit * pal.gain * twinkle;
      if (a < 0.01) continue;
      ctx.globalAlpha = a;
      const s = m.size + m.lit * 0.6;
      ctx.fillRect(m.x - s / 2, m.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;

    // The ember itself, only when resting (the cursor is the light otherwise)
    const restWeight = 1 - Math.min(1, (light.r - REST_RADIUS) / (ACTIVE_RADIUS - REST_RADIUS));
    if (restWeight > 0.02) {
      ctx.globalAlpha = restWeight * (0.55 + 0.35 * breath);
      ctx.fillStyle = `rgb(${pal.core})`;
      ctx.beginPath();
      ctx.arc(light.x, light.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (running) rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function sync() {
    if (visible && !document.hidden) start();
    else stop();
  }

  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    if (inside) {
      pointerInside = true;
      target.x = x;
      target.y = y;
      target.r = ACTIVE_RADIUS;
      target.intensity = 1;
    } else if (pointerInside) {
      rest();
    }
  }

  function rest() {
    pointerInside = false;
    const p = restPoint();
    target.x = p.x;
    target.y = p.y;
    target.r = REST_RADIUS;
    target.intensity = 0.55;
  }

  build();

  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') rest();
  });
  document.documentElement.addEventListener('pointerleave', rest);

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 120);
  });

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
})();
