/**
 * The photo leans away from the pointer, wherever it is, and each click turns it
 * over, from grey to colour or back, and leaves it so. Styles are in home.css.
 */
const MAX_TILT = 11;
const STIFFNESS = 190;
const DAMPING = 23;

const portrait = document.querySelector('.portrait');
const tilt = portrait.querySelector('.portrait__tilt');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');

// A small spring per axis, so the photo has some weight and settles by itself.
const x = { value: 0, speed: 0, target: 0 };
const y = { value: 0, speed: 0, target: 0 };
let last = 0;

function step(axis, seconds) {
  axis.speed += (STIFFNESS * (axis.target - axis.value) - DAMPING * axis.speed) * seconds;
  axis.value += axis.speed * seconds;
  return Math.abs(axis.target - axis.value) > 0.02 || Math.abs(axis.speed) > 0.02;
}

function frame(now) {
  const seconds = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  const moving = [step(x, seconds), step(y, seconds)].some(Boolean);
  tilt.style.transform = `rotateX(${x.value}deg) rotateY(${y.value}deg)`;
  if (moving) requestAnimationFrame(frame);
  else last = 0;
}

function lean(towardsX, towardsY) {
  x.target = towardsX;
  y.target = towardsY;
  if (last) return;
  last = performance.now();
  requestAnimationFrame(frame);
}

portrait.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || still.matches) return;
  const box = portrait.getBoundingClientRect();
  const across = ((event.clientX - box.left) / box.width) * 2 - 1;
  const down = ((event.clientY - box.top) / box.height) * 2 - 1;
  lean(-down * MAX_TILT, across * MAX_TILT);
});

portrait.addEventListener('pointerleave', () => {
  lean(0, 0);
  portrait.classList.remove('is-grey');
});

// Always the same way round. Back on the grey side, it stays grey until the
// pointer leaves; otherwise hovering would colour it again straight away.
let turns = 0;
portrait.addEventListener('click', () => {
  turns += 1;
  const flipped = turns % 2 === 1;
  portrait.style.setProperty('--turns', String(turns));
  portrait.setAttribute('aria-pressed', String(flipped));
  portrait.classList.toggle('is-grey', !flipped);
});
