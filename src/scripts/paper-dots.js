/**
 * The dotted paper notices the pointer: dots near it swell slightly and pick up
 * the ink colour, trail behind the movement and settle once it stops.
 * Only a small canvas patch is drawn, and nothing runs while the pointer rests.
 */
(function () {
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = document.querySelector('.paper-dots');
  if (!layer || !canHover || reduced) return;

  // Keep in step with the dot grid in global.css.
  const GRID = 22;
  const DOT_RADIUS = 1.1;

  const REACH = 120;
  const GROWTH = 1.1;
  const MAX_ALPHA = 0.6;
  const COLUMN_ALPHA = 0.4;
  const COLUMN_HALF_WIDTH = 368;
  const REST_AFTER_MS = 350;
  const FOLLOW_MS = 110;
  const FADE_MS = 260;

  const size = REACH * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  layer.appendChild(canvas);

  let pointer = null;
  let x = 0;
  let y = 0;
  let strength = 0;
  let movedAt = 0;
  let lastFrame = 0;
  let frame = 0;

  function draw() {
    const left = x - REACH;
    const top = y - REACH;
    const centre = document.documentElement.clientWidth / 2;
    canvas.style.transform = `translate(${left}px, ${top}px)`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = getComputedStyle(layer).color;

    const firstX = Math.ceil((left - GRID / 2) / GRID) * GRID + GRID / 2;
    const firstY = Math.ceil((top - GRID / 2) / GRID) * GRID + GRID / 2;
    for (let dotY = firstY; dotY < top + size; dotY += GRID) {
      for (let dotX = firstX; dotX < left + size; dotX += GRID) {
        const near = 1 - Math.hypot(dotX - x, dotY - y) / REACH;
        if (near <= 0) continue;
        const pull = near * near * (3 - 2 * near) * strength;
        const overCopy = Math.abs(dotX - centre) < COLUMN_HALF_WIDTH;
        ctx.globalAlpha = pull * MAX_ALPHA * (overCopy ? COLUMN_ALPHA : 1);
        ctx.beginPath();
        ctx.arc(dotX - left, dotY - top, DOT_RADIUS + GROWTH * pull, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick(now) {
    const elapsed = Math.min(now - lastFrame, 50);
    lastFrame = now;
    const targetX = pointer.x + window.scrollX;
    const targetY = pointer.y + window.scrollY;
    const follow = 1 - Math.exp(-elapsed / FOLLOW_MS);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;

    const target = now - movedAt < REST_AFTER_MS ? 1 : 0;
    strength += (target - strength) * (1 - Math.exp(-elapsed / FADE_MS));
    if (!target && strength < 0.01) {
      strength = 0;
      frame = 0;
      ctx.clearRect(0, 0, size, size);
      return;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      pointer = { x: event.clientX, y: event.clientY };
      movedAt = performance.now();
      if (frame) return;
      // Waking up: start under the pointer instead of sweeping across the page.
      x = pointer.x + window.scrollX;
      y = pointer.y + window.scrollY;
      lastFrame = movedAt;
      frame = requestAnimationFrame(tick);
    },
    { passive: true }
  );
})();
