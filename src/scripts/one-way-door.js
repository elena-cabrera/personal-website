/**
 * One-way door, drawn by hand: walk through it from the office and, once you
 * turn round, it has no handle on this side.
 * Every line is redrawn a few times a second with a slightly different wobble,
 * like the frames of a hand-made animation.
 */
const WIDTH = 400;
const HEIGHT = 205;
const FLOOR = 182;
const DOOR = { left: 164, top: 40, width: 72, height: FLOOR - 40 };
const EYE = { x: 200, y: 108 };
const REDRAW_MS = 150;
const AJAR = 0.3;
const WIDER = 0.6;

const allowsMotion = matchMedia('(prefers-reduced-motion: no-preference)');
const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const span = (time, from, to) => clamp((time - from) / (to - from));

/* The pen. */

function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

// Smooth along the line, so it wavers instead of trembling.
function waver(seed, at) {
  const i = Math.floor(at);
  const t = at - i;
  return mix(hash(seed + i), hash(seed + i + 1), t * t * (3 - 2 * t));
}

function draw(points, seed, wobble = 0.9) {
  const out = [];
  let walked = 0;
  points.slice(1).forEach(([x1, y1], n) => {
    const [x0, y0] = points[n];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(length / 5));
    for (let i = n ? 1 : 0; i <= steps; i++) {
      const at = (walked + (length * i) / steps) / 13;
      out.push([
        mix(x0, x1, i / steps) + waver(seed, at) * wobble,
        mix(y0, y1, i / steps) + waver(seed + 500, at) * wobble,
      ]);
    }
    walked += length;
  });
  return `M${out.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
}

/* A drawing is a list of [kind, points]; "fill" hides what is behind it. */

const line = (...points) => ['ink', points];

function oval(x, y, rx, ry = rx, kind = 'ink') {
  const points = [];
  // A little past the full turn, as a pen does.
  for (let a = -1.4; a < 5.1; a += 0.25) points.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
  return [kind, points];
}

// Four strokes that overshoot at the corners.
function box(x, y, w, h) {
  return [
    ['fill', [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]],
    line([x - 1.5, y], [x + w + 1, y]),
    line([x + w, y - 1], [x + w, y + h + 1.5]),
    line([x + w + 1.5, y + h], [x - 1, y + h]),
    line([x, y + h + 1], [x, y - 1.5]),
  ];
}

function office(time) {
  const minute = time / 2600;
  return [
    line([8, FLOOR], [DOOR.left - 7, FLOOR]),
    line([DOOR.left + DOOR.width + 7, FLOOR], [392, FLOOR]),
    // Clock
    oval(84, 58, 15),
    line([84, 58], [84 + Math.sin(minute) * 10, 58 - Math.cos(minute) * 10]),
    line([84, 58], [89, 63]),
    // Desk with paperwork
    line([38, 134], [132, 134]),
    line([38, 139], [132, 139]),
    line([45, 139], [43, FLOOR]),
    line([125, 139], [127, FLOOR]),
    ...box(52, 128, 34, 6),
    ...box(55, 122, 33, 6),
    ...box(51, 116, 34, 6),
    ...box(54, 110, 33, 6),
    line([104, 134], [105, 122], [116, 122], [116, 134]),
    line([116, 125], [121, 126], [120, 131], [116, 131]),
    // Org chart
    ...box(276, 38, 78, 56),
    ...box(307, 46, 16, 10),
    line([315, 56], [315, 67]),
    line([292, 74], [292, 67], [338, 67], [338, 74]),
    ...box(284, 74, 16, 10),
    ...box(307, 74, 16, 10),
    ...box(330, 74, 16, 10),
    // Plant that has seen better days
    line([300, 158], [303, FLOOR], [321, FLOOR], [324, 158], [299, 158]),
    line([312, 158], [311, 138], [304, 125], [295, 124], [291, 132]),
    line([312, 158], [314, 136], [322, 126], [331, 129], [334, 138]),
    line([312, 158], [312, 130], [315, 117]),
  ];
}

// `turn` goes from 0, looking ahead, to 1, looking back at the door.
function outdoors(time, turn) {
  const hill = (base, height, length, shift) => {
    const points = [];
    for (let x = -10; x <= WIDTH + 10; x += 10) {
      points.push([x, base - height * Math.sin((x + shift * turn) / length) - (height / 3) * Math.sin((x + shift * turn) / (length / 2.3))]);
    }
    return points;
  };
  const covered = (points) => [
    ['fill', [...points, [WIDTH + 10, HEIGHT + 5], [-10, HEIGHT + 5]]],
    ['ink', points],
  ];
  const sun = [mix(221, 82, turn), 72];
  const scribble = [];
  for (let i = 0; i <= 14; i++) {
    const across = mix(-13, 13, i / 14);
    const half = Math.sqrt(17 ** 2 - across ** 2) * 0.92 * (i % 2 ? 1 : -1);
    scribble.push([sun[0] + across * 0.8 + half * 0.55, sun[1] + across * 0.6 - half * 0.8]);
  }
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const far = 30 + Math.sin(time / 420 + i * 2) * 1.5;
    rays.push(['sun', [[sun[0] + Math.cos(a) * 23, sun[1] + Math.sin(a) * 23], [sun[0] + Math.cos(a) * far, sun[1] + Math.sin(a) * far]]]);
  }
  const bird = (x, y, beat) => {
    const lift = Math.sin(time / 190 + beat) * 3;
    return line([x - 8, y - lift], [x - 3, y - 2], [x, y + 1], [x + 3, y - 2], [x + 8, y - lift]);
  };
  const drift = Math.sin(time / 2400) * 7;
  const flower = (x, y, kind) => {
    const sway = Math.sin(time / 700 + x) * 1.2;
    return [
      line([x, y], [x + sway / 2, y - 6], [x + sway, y - 11]),
      oval(x + sway, y - 14, 3, 3, kind),
    ];
  };
  const grass = (x, y) => [line([x - 4, y - 6], [x, y], [x + 1, y - 8]), line([x, y], [x + 6, y - 5])];
  return [
    ['sun', scribble],
    ...rays,
    bird(mix(190, 292, turn) + drift, 58, 0),
    bird(mix(203, 318, turn) + drift, 46, 1.7),
    ...covered(hill(146, 13, 46, 330)),
    ...covered(hill(FLOOR - 3, 2.5, 60, 520)),
    ...flower(mix(212, 58, turn), 192, 'red'),
    ...flower(mix(224, 74, turn), 197, 'blue'),
    ...flower(mix(330, 330, turn), 194, 'red'),
    ...flower(mix(120, 345, turn), 199, 'blue'),
    ...grass(mix(186, 118, turn), 196),
    ...grass(mix(290, 286, turn), 197),
  ];
}

// The leaf in perspective. From the office it opens away from us; from outside
// it is hinged on the other side, opens towards us and has no handle.
function leaf(angle, outside, shake = 0) {
  const { left, top, width, height } = DOOR;
  const at = (u, v) => {
    const reach = width * u * Math.cos(angle);
    const depth = width * u * Math.sin(angle) * (outside ? -1 : 1);
    const scale = 260 / (260 + depth);
    const x = (outside ? left + width - reach : left + reach) + shake;
    return [EYE.x + (x - EYE.x) * scale, EYE.y + (top + height * v - EYE.y) * scale];
  };
  const panel = (u0, v0, u1, v1) => [
    line(at(u0, v0), at(u1, v0)),
    line(at(u1, v0), at(u1, v1)),
    line(at(u1, v1), at(u0, v1)),
    line(at(u0, v1), at(u0, v0)),
  ];
  const parts = [['fill', [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]], ...panel(0, 0, 1, 1), ...panel(0.18, 0.09, 0.82, 0.43), ...panel(0.18, 0.6, 0.82, 0.91)];
  if (!outside) {
    const [x, y] = at(0.88, 0.515);
    parts.push(oval(x, y, 1 + 2.6 * Math.cos(angle), 3.6, 'knob'));
  }
  return parts;
}

function frame() {
  const { left, top, width } = DOOR;
  const right = left + width;
  return [
    line([left, FLOOR], [left, top], [right, top], [right, FLOOR]),
    line([left - 7, FLOOR + 1], [left - 7, top - 7]),
    line([left - 8.5, top - 7], [right + 8.5, top - 7]),
    line([right + 7, top - 8], [right + 7, FLOOR + 1]),
  ];
}

function thud(strength) {
  if (!strength) return [];
  const { left, top, width } = DOOR;
  const marks = [];
  [[left - 14, -1], [left + width + 14, 1]].forEach(([x, side]) => {
    [[top + 8, -0.5], [top + 52, 0], [top + 96, 0.4]].forEach(([y, slope]) => {
      const from = 5 * (1 - strength);
      marks.push(line([x + side * from, y + slope * from], [x + side * (from + 9 * strength), y + slope * (from + 9 * strength)]));
    });
  });
  return marks;
}

const move = (drawing, change) => drawing.map(([kind, points]) => [kind, points.map(change)]);

/* The walk, in milliseconds from the click. */
const WALK = { open: [0, 480], cross: [300, 1350], turn: [1300, 2050], shut: [1950, 2230], end: 2550 };

document.querySelectorAll('.door').forEach((door, index) => {
  const button = door.querySelector('.door__scene');
  const reset = door.querySelector('.door__reset');
  const svg = button.querySelector('svg');
  const caption = door.querySelector('figcaption');
  const view = `door-view-${index}`;
  svg.innerHTML = `<clipPath id="${view}"><path/></clipPath><g clip-path="url(#${view})"></g><g></g>`;
  const opening = svg.querySelector('clipPath path');
  const [behind, front] = svg.querySelectorAll('g');

  let side = 'office'; // office, walking, outside
  let started = 0;
  let knocked = -1e6;
  let angle = AJAR;
  let hovered = false;
  let visible = false;
  let last = 0;
  let drawn = -Infinity;
  let seed = 1;
  let looping = false;

  function paint(group, drawing) {
    while (group.childElementCount < drawing.length) {
      group.append(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    }
    while (group.childElementCount > drawing.length) group.lastElementChild.remove();
    drawing.forEach(([kind, points], i) => {
      const path = group.children[i];
      path.setAttribute('class', `door__${kind}`);
      path.setAttribute('d', kind === 'fill' ? `M${points.join('L')}Z` : draw(points, seed * 1000 + i * 37));
    });
  }

  function render(now) {
    const time = allowsMotion.matches ? now : 0;
    const walk = side === 'office' ? 0 : side === 'outside' ? WALK.end : now - started;
    const turn = easeInOut(span(walk, ...WALK.turn));
    const zoom = 1 + 7 * easeInOut(span(walk, ...WALK.cross)) ** 1.6;
    const closer = ([x, y]) => [EYE.x + (x - EYE.x) * zoom, EYE.y + (y - EYE.y) * zoom];
    const { left, top, width } = DOOR;
    const hole = [[left, top], [left + width, top], [left + width, FLOOR], [left, FLOOR]];

    opening.setAttribute('d', `M${(turn ? [[0, 0], [WIDTH, 0], [WIDTH, HEIGHT], [0, HEIGHT]] : hole.map(closer)).join('L')}Z`);
    paint(behind, outdoors(time, turn));

    if (!turn) {
      const open = side === 'office' ? angle : mix(angle, 1.5, easeOut(span(walk, ...WALK.open)));
      paint(front, move([...office(time), ...frame(), ...leaf(open, false)], closer));
      return;
    }
    const shut = span(walk, ...WALK.shut) ** 2;
    const rattle = clamp(1 - (now - knocked) / 420);
    const shake = Math.sin((now - knocked) / 22) * 1.8 * rattle;
    const slam = shut === 1 ? 1 - span(walk, WALK.shut[1], WALK.end) : 0;
    const aside = ([x, y]) => [x + (1 - turn) * 300, y];
    paint(front, move([['dark', hole], ...frame(), ...leaf(1.15 * (1 - shut), true, shake), ...thud(Math.max(slam, rattle))], aside));
  }

  function say(text) {
    if (caption.textContent !== text) caption.textContent = text;
  }

  function arrive() {
    side = 'outside';
    button.setAttribute('aria-label', 'Try to go back through the door');
    say('your own');
    reset.hidden = false;
  }

  function tick(now) {
    const passed = Math.min(50, now - last);
    last = now;
    if (side === 'walking' && now - started >= WALK.end) arrive();
    const target = hovered ? WIDER : AJAR;
    const swinging = side === 'office' && Math.abs(target - angle) > 0.002;
    if (swinging) angle += (target - angle) * (1 - Math.exp(-passed / 90));
    const redraw = now - drawn >= REDRAW_MS;
    if (redraw) {
      seed = (seed % 5) + 1;
      drawn = now;
    }
    if (redraw || swinging || side === 'walking' || now - knocked < 500) render(now);
    looping = visible && allowsMotion.matches;
    if (looping) requestAnimationFrame(tick);
  }

  function play() {
    if (looping || !visible || !allowsMotion.matches) return;
    looping = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }

  button.addEventListener('pointerenter', (event) => { hovered = event.pointerType === 'mouse'; });
  button.addEventListener('pointerleave', () => { hovered = false; });
  button.addEventListener('click', () => {
    if (side === 'walking') return;
    if (side === 'outside') {
      knocked = performance.now();
      say('no handle on this side');
    } else if (allowsMotion.matches) {
      side = 'walking';
      started = performance.now();
      say('');
    } else {
      arrive();
    }
    if (!allowsMotion.matches) render(0);
  });

  // Back in the office, with the door swinging to where it was.
  reset.addEventListener('click', () => {
    side = 'office';
    angle = allowsMotion.matches ? 1.2 : AJAR;
    knocked = -1e6;
    button.setAttribute('aria-label', 'Walk through the door');
    say('someone else’s playbook');
    button.focus({ preventScroll: true });
    reset.hidden = true;
    render(performance.now());
  });

  allowsMotion.addEventListener('change', play);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  }).observe(door);
  render(0);
});
