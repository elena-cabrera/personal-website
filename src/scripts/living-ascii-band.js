/**
 * Living ASCII band (sea / sky).
 *
 * Technique adapted from yusen-dev/living-ascii (MIT License, Copyright (c) 2026 Yusen):
 * https://github.com/yusen-dev/living-ascii
 *
 * living-ascii rebuilds an image as ~100k swaying strands, then draws 5×7 stroke
 * glyphs whose angle follows each strand. Here we keep that oriented-stroke idea
 * but drive a procedural flow field (gentle sea waves, or drifting clouds) so the
 * footer stays tiny: one WebGL1 fragment shader + a small glyph atlas — no Three.js,
 * no source image, and no strand geometry.
 */

const CELL_W = 5;
const CELL_H = 7;
const ANGLE_BINS = 8;
const WEIGHTS = 4;
const MAX_DPR = 1.5;

/** @typedef {'sea' | 'sky'} LivingAsciiVariant */

const VARIANTS = {
  sea: {
    // deep navy → mid blue → foam
    deep: [0.05, 0.14, 0.28],
    mid: [0.18, 0.45, 0.68],
    foam: [0.78, 0.91, 0.98],
    speed: 0.42,
    scale: 1.0,
  },
  sky: {
    deep: [0.42, 0.58, 0.76],
    mid: [0.68, 0.82, 0.94],
    foam: [0.96, 0.98, 1.0],
    speed: 0.1,
    scale: 0.65,
  },
};

function prefersReducedMotion() {
  return (
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function pageIsDark() {
  return document.documentElement.classList.contains('dark');
}

function strokeGlyph(theta, halfLen, halfThick) {
  const rows = [];
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const cx = 1.5;
  const cy = 3.5;
  for (let y = 0; y < CELL_H; y++) {
    let row = '';
    for (let x = 0; x < CELL_W; x++) {
      let hit = 0;
      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          if (x === CELL_W - 1 || y === 0) continue;
          const px = x + (sx + 0.5) / 4 - cx;
          const py = y + (sy + 0.5) / 4 - cy;
          const along = px * dx + py * dy;
          const across = Math.abs(-px * dy + py * dx);
          if (across <= halfThick && Math.abs(along) <= halfLen) hit++;
        }
      }
      row += hit >= 5 ? '#' : '.';
    }
    rows.push(row);
  }
  return rows;
}

function litCount(rows) {
  return rows.join('').split('#').length - 1;
}

function fitStroke(theta, halfLen, target) {
  let best = null;
  let bestCost = Infinity;
  for (let hl = 0.8; hl <= 4.6; hl += 0.1) {
    for (let ht = 0.2; ht <= hl * 0.5; ht += 0.05) {
      const g = strokeGlyph(theta, hl, ht);
      const cost =
        Math.abs(litCount(g) - target) * 10 + Math.abs(hl - halfLen) + ht * 0.1;
      if (cost < bestCost) {
        best = g;
        bestCost = cost;
      }
    }
  }
  return best;
}

/** Density ramp for low-coherence cells (living-ascii style). */
const RAMP = [
  ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  ['.....', '.....', '.....', '.....', '.....', '..#..', '.....'],
  ['.....', '.....', '..#..', '.....', '.....', '..#..', '.....'],
  ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  ['.....', '.....', '..#..', '.###.', '..#..', '.....', '.....'],
  ['.....', '.....', '.###.', '.....', '.###.', '.....', '.....'],
  ['.....', '.....', '..##.', '.#..#', '.#..#', '..##.', '.....'],
  ['.....', '..#..', '#.#.#', '.###.', '#.#.#', '..#..', '.....'],
];

const STROKE_TARGETS = [
  [1.6, 3],
  [3.6, 6],
  [3.6, 10],
  [3.6, 14],
];

function buildAtlas() {
  const glyphs = RAMP.map((g) => g.slice().reverse());
  for (let w = 0; w < WEIGHTS; w++) {
    for (let b = 0; b < ANGLE_BINS; b++) {
      const theta = (b / ANGLE_BINS) * Math.PI;
      glyphs.push(fitStroke(theta, ...STROKE_TARGETS[w]));
    }
  }

  const count = glyphs.length;
  const width = CELL_W * count;
  const data = new Uint8Array(width * CELL_H * 4);
  glyphs.forEach((g, gi) => {
    for (let y = 0; y < CELL_H; y++) {
      for (let x = 0; x < CELL_W; x++) {
        if (g[y][x] !== '#') continue;
        const o = (y * width + gi * CELL_W + x) * 4;
        data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 255;
      }
    }
  });
  return { data, width, height: CELL_H, count, rampCount: RAMP.length };
}

const VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform vec2 uCell;
uniform float uTime;
uniform float uCount;
uniform float uRamp;
uniform float uBins;
uniform float uWeights;
uniform float uSpeed;
uniform float uScale;
uniform float uDark;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uFoam;
uniform vec3 uBg;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

/*
 * Side-view sea: stacked horizontal swells travelling left→right.
 * uv is in [0,1] with origin at the BOTTOM-LEFT (WebGL frag coords).
 * top of band = uv.y → 1 (blends into page), bottom = uv.y → 0 (deep).
 */
float swell(vec2 uv, float t, float aspect) {
  float x = uv.x * aspect;
  // Displacement of each crest line (gentle, not vertical bars).
  float d1 = 0.045 * sin(x * 3.4 - t * 1.6);
  float d2 = 0.028 * sin(x * 5.8 - t * 2.3 + 1.1);
  float d3 = 0.018 * sin(x * 1.6 - t * 0.9 + 2.4);
  float y = (1.0 - uv.y) * uScale * 7.5; // 0 at horizon, increases downward
  float s = 0.0;
  s += sin(y * 1.15 + x * 0.35 - t * 1.3 + d1 * 8.0);
  s += 0.55 * sin(y * 2.1 - x * 0.55 - t * 1.9 + d2 * 10.0);
  s += 0.35 * sin(y * 3.4 + x * 0.2 - t * 2.6 + d3 * 12.0);
  return s / 1.9;
}

vec2 flowOf(vec2 uv, float t, float aspect) {
  float e = 0.01;
  float hx = swell(uv + vec2(e, 0.0), t, aspect) - swell(uv - vec2(e, 0.0), t, aspect);
  float hy = swell(uv + vec2(0.0, e), t, aspect) - swell(uv - vec2(0.0, e), t, aspect);
  // Surface tangent: mostly horizontal, pitched by swell slope.
  return normalize(vec2(1.8, clamp(-hx * 14.0 + hy * 2.0, -1.1, 1.1)));
}

void main() {
  vec2 fc = gl_FragCoord.xy;
  vec2 cell = floor(fc / uCell);
  vec2 local = fract(fc / uCell);
  vec2 cellCenter = (cell + 0.5) * uCell;

  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 uv = cellCenter / uRes;
  float t = uTime * uSpeed;

  float hSum = 0.0;
  vec2 dirSum = vec2(0.0);
  for (int iy = 0; iy < 7; iy++) {
    for (int ix = 0; ix < 5; ix++) {
      vec2 samplePx = cell * uCell + vec2(float(ix), float(iy)) + 0.5;
      vec2 suv = samplePx / uRes;
      float hh = swell(suv, t, aspect);
      hSum += hh;
      vec2 f = flowOf(suv, t, aspect);
      // Double-angle average (living-ascii): coherent heading across the cell.
      float ang = atan(f.y, f.x);
      dirSum += vec2(cos(2.0 * ang), sin(2.0 * ang));
    }
  }
  float h = hSum / 35.0;
  float coh = length(dirSum) / 35.0;
  float theta = 0.5 * atan(dirSum.y, dirSum.x);
  float bin = mod(floor(theta / (3.14159265 / uBins) + 0.5), uBins);

  // Deep water at bottom (uv.y→0), lighter toward the surface (uv.y→1).
  float depth = 1.0 - uv.y;
  float crest = pow(clamp(0.5 + 0.5 * h, 0.0, 1.0), 2.2);
  float shade = clamp(0.22 + 0.55 * (1.0 - depth) + 0.28 * h, 0.0, 1.0);
  vec3 water = mix(uDeep, uMid, shade);
  water = mix(water, uFoam, crest * (0.25 + 0.55 * uv.y));

  // Soft fade into the page background at the TOP of the band (uv.y→1).
  // (Do not call smoothstep with edge0 > edge1 — that is undefined in GLSL.)
  float seaMask = mix(0.0, 1.0, 1.0 - smoothstep(0.48, 0.92, uv.y));
  vec3 base = mix(uBg, water, seaMask);

  float luma = dot(base, vec3(0.2126, 0.7152, 0.0722));
  float v = smoothstep(0.08, 0.92, luma + crest * 0.2);
  float idx;
  if (coh > 0.15 && v > 0.05) {
    float weight = v < 0.2 ? 0.0 : v < 0.42 ? 1.0 : v < 0.7 ? 2.0 : 3.0;
    idx = uRamp + weight * uBins + bin;
  } else {
    idx = clamp(floor(pow(v, 1.1) * uRamp), 0.0, uRamp - 1.0);
  }

  float m = texture2D(uAtlas, vec2((idx + local.x) / uCount, local.y)).r;
  vec3 ink = mix(base * 1.12, uFoam, 0.3 + 0.5 * crest);
  vec3 gap = mix(uBg, base * (uDark > 0.5 ? 0.8 : 0.92), seaMask);
  vec3 col = m > 0.5 ? ink : gap;

  col += (hash(fc + t * 11.0) - 0.5) * 0.018;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(info || 'shader compile failed');
  }
  return shader;
}

function createProgram(gl, vsSource, fsSource) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(info || 'program link failed');
  }
  return program;
}

function bgColor() {
  return pageIsDark() ? [0.09, 0.09, 0.11] : [1, 1, 1];
}

/**
 * Canvas 2D fallback when WebGL is unavailable.
 * @param {HTMLCanvasElement} canvas
 * @param {LivingAsciiVariant} variant
 * @param {{ staticFrame?: boolean }} opts
 */
function createCanvasFallback(canvas, variant, opts = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const palette = VARIANTS[variant] || VARIANTS.sea;
  const glyphs = ['·', ':', '~', '≈', '∼', '-', '=', '≃', '/', '\\'];
  let raf = 0;
  let running = false;
  let start = performance.now();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const draw = (now) => {
    resize();
    const t = opts.staticFrame ? 0 : ((now - start) / 1000) * palette.speed;
    const { width: w, height: h } = canvas;
    const bg = bgColor();
    ctx.fillStyle = `rgb(${bg.map((c) => Math.round(c * 255)).join(',')})`;
    ctx.fillRect(0, 0, w, h);

    const cellW = Math.max(6, Math.floor(10 * Math.min(window.devicePixelRatio || 1, MAX_DPR)));
    const cellH = Math.floor(cellW * 1.35);
    ctx.font = `${cellH}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < h; y += cellH) {
      for (let x = 0; x < w; x += cellW) {
        const ux = x / w;
        const uy = y / h;
        const wave =
          Math.sin(ux * 12 + t * 4) * 0.5 +
          Math.sin(ux * 7 - uy * 4 + t * 3.2) * 0.35;
        const depth = uy;
        const foam = Math.max(0, wave);
        const r = Math.round(
          (palette.deep[0] * (1 - depth) + palette.mid[0] * depth + palette.foam[0] * foam * 0.4) *
            255
        );
        const g = Math.round(
          (palette.deep[1] * (1 - depth) + palette.mid[1] * depth + palette.foam[1] * foam * 0.4) *
            255
        );
        const b = Math.round(
          (palette.deep[2] * (1 - depth) + palette.mid[2] * depth + palette.foam[2] * foam * 0.4) *
            255
        );
        const gi = Math.min(
          glyphs.length - 1,
          Math.max(0, Math.floor((0.5 + 0.5 * wave) * glyphs.length))
        );
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        const angle = wave * 0.45;
        ctx.save();
        ctx.translate(x + cellW / 2, y + cellH / 2);
        ctx.rotate(angle);
        ctx.fillText(glyphs[gi], 0, 0);
        ctx.restore();
      }
    }
  };

  const tick = (now) => {
    if (!running) return;
    draw(now);
    if (!opts.staticFrame) raf = requestAnimationFrame(tick);
  };

  return {
    start() {
      if (running) return;
      running = true;
      start = performance.now();
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resize() {
      if (opts.staticFrame) draw(performance.now());
    },
    setVariant(next) {
      Object.assign(palette, VARIANTS[next] || VARIANTS.sea);
      if (opts.staticFrame) draw(performance.now());
    },
    destroy() {
      this.stop();
    },
    renderStatic() {
      draw(performance.now());
    },
  };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {LivingAsciiVariant} variant
 * @param {{ staticFrame?: boolean }} opts
 */
function createWebGLRenderer(canvas, variant, opts = {}) {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  let program;
  try {
    program = createProgram(gl, VS, FS);
  } catch {
    return null;
  }

  const atlas = buildAtlas();
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    atlas.width,
    atlas.height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    atlas.data
  );

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, 'aPos');
  const uniforms = {
    uAtlas: gl.getUniformLocation(program, 'uAtlas'),
    uRes: gl.getUniformLocation(program, 'uRes'),
    uCell: gl.getUniformLocation(program, 'uCell'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uCount: gl.getUniformLocation(program, 'uCount'),
    uRamp: gl.getUniformLocation(program, 'uRamp'),
    uBins: gl.getUniformLocation(program, 'uBins'),
    uWeights: gl.getUniformLocation(program, 'uWeights'),
    uSpeed: gl.getUniformLocation(program, 'uSpeed'),
    uScale: gl.getUniformLocation(program, 'uScale'),
    uDark: gl.getUniformLocation(program, 'uDark'),
    uDeep: gl.getUniformLocation(program, 'uDeep'),
    uMid: gl.getUniformLocation(program, 'uMid'),
    uFoam: gl.getUniformLocation(program, 'uFoam'),
    uBg: gl.getUniformLocation(program, 'uBg'),
  };

  let palette = { ...(VARIANTS[variant] || VARIANTS.sea) };
  let raf = 0;
  let running = false;
  let start = performance.now();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const draw = (now) => {
    resize();
    const t = opts.staticFrame ? 0 : (now - start) / 1000;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uniforms.uAtlas, 0);
    // Upsample 5×7 atlas cells so glyphs stay readable on retina footers.
    const cellScale = Math.max(2, Math.round(Math.min(window.devicePixelRatio || 1, MAX_DPR)));
    gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
    gl.uniform2f(uniforms.uCell, CELL_W * cellScale, CELL_H * cellScale);
    gl.uniform1f(uniforms.uTime, t);
    gl.uniform1f(uniforms.uCount, atlas.count);
    gl.uniform1f(uniforms.uRamp, atlas.rampCount);
    gl.uniform1f(uniforms.uBins, ANGLE_BINS);
    gl.uniform1f(uniforms.uWeights, WEIGHTS);
    gl.uniform1f(uniforms.uSpeed, palette.speed);
    gl.uniform1f(uniforms.uScale, palette.scale);
    gl.uniform1f(uniforms.uDark, pageIsDark() ? 1 : 0);
    gl.uniform3fv(uniforms.uDeep, palette.deep);
    gl.uniform3fv(uniforms.uMid, palette.mid);
    gl.uniform3fv(uniforms.uFoam, palette.foam);
    gl.uniform3fv(uniforms.uBg, bgColor());
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const tick = (now) => {
    if (!running) return;
    draw(now);
    if (!opts.staticFrame) raf = requestAnimationFrame(tick);
  };

  return {
    start() {
      if (running) return;
      running = true;
      start = performance.now();
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resize() {
      if (opts.staticFrame) draw(performance.now());
    },
    setVariant(next) {
      palette = { ...(VARIANTS[next] || VARIANTS.sea) };
      if (opts.staticFrame) draw(performance.now());
    },
    destroy() {
      this.stop();
      gl.deleteTexture(tex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
    renderStatic() {
      draw(performance.now());
    },
  };
}

/**
 * Mount a living-ascii band on a canvas. Lazy: call after the element is in view.
 * @param {HTMLCanvasElement} canvas
 * @param {{ variant?: LivingAsciiVariant }} [options]
 */
export function mountLivingAsciiBand(canvas, options = {}) {
  const variant = options.variant === 'sky' ? 'sky' : 'sea';
  const reduced = prefersReducedMotion();
  const renderer =
    createWebGLRenderer(canvas, variant, { staticFrame: reduced }) ||
    createCanvasFallback(canvas, variant, { staticFrame: reduced });

  if (!renderer) return () => {};

  let visible = false;
  let pageVisible = document.visibilityState !== 'hidden';

  const sync = () => {
    if (reduced) {
      renderer.renderStatic();
      return;
    }
    if (visible && pageVisible) renderer.start();
    else renderer.stop();
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting && e.intersectionRatio > 0);
      sync();
    },
    { root: null, rootMargin: '80px 0px', threshold: 0.01 }
  );
  io.observe(canvas);

  const onVisibility = () => {
    pageVisible = document.visibilityState !== 'hidden';
    sync();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onResize = () => renderer.resize();
  window.addEventListener('resize', onResize, { passive: true });

  // Theme toggles flip the `dark` class on <html>.
  const mo = new MutationObserver(() => {
    if (reduced) renderer.renderStatic();
  });
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });

  if (reduced) renderer.renderStatic();

  return () => {
    io.disconnect();
    mo.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('resize', onResize);
    renderer.destroy();
  };
}

/**
 * Auto-mount every `[data-living-ascii]` canvas once it nears the viewport.
 * The module itself is loaded only when the footer island becomes visible.
 */
export function autoMountLivingAsciiBands(root = document) {
  /** @type {Map<Element, () => void>} */
  const cleanups = new Map();

  const mountOne = (el) => {
    if (!(el instanceof HTMLCanvasElement) || cleanups.has(el)) return;
    const variant = el.dataset.variant === 'sky' ? 'sky' : 'sea';
    cleanups.set(el, mountLivingAsciiBand(el, { variant }));
  };

  const nodes = root.querySelectorAll('[data-living-ascii]');
  if (!nodes.length) return () => {};

  const boot = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        mountOne(entry.target);
        boot.unobserve(entry.target);
      }
    },
    { root: null, rootMargin: '120px 0px', threshold: 0 }
  );

  nodes.forEach((n) => boot.observe(n));

  return () => {
    boot.disconnect();
    cleanups.forEach((fn) => fn());
    cleanups.clear();
  };
}
