/**
 * Hyperpad's demo: moving over an edge does what a finger on the trackpad would.
 * Like the app, it follows how far you slide, not where you start.
 */
const root = document.querySelector('.hyperpad');

if (root) {
  const DESKTOPS = 3;
  const values = { volume: 0.5, brightness: 0.9, desktop: 0 };
  const clamp = (value, max) => Math.min(max, Math.max(0, value));
  let hudTimer;

  const set = (zone, value) => {
    const name = zone.dataset.zone;
    const isDesktop = name === 'desktop';
    values[name] = clamp(value, isDesktop ? DESKTOPS - 1 : 1);
    root.style.setProperty(`--${name}`, values[name]);
    zone.setAttribute('aria-valuenow', isDesktop ? values.desktop + 1 : Math.round(values[name] * 100));
    if (isDesktop) return;
    root.dataset.hud = name;
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => delete root.dataset.hud, 900);
  };

  root.querySelectorAll('[role="slider"]').forEach((zone) => {
    const isDesktop = zone.dataset.zone === 'desktop';
    let last = null;
    let travelled = 0;

    const start = (event) => {
      last = isDesktop ? event.clientX : event.clientY;
      travelled = 0;
    };
    zone.addEventListener('pointerenter', start);
    zone.addEventListener('pointerdown', start);
    zone.addEventListener('pointerleave', () => (last = null));
    zone.addEventListener('pointermove', (event) => {
      const at = isDesktop ? event.clientX : event.clientY;
      if (last === null) last = at;
      const moved = at - last;
      last = at;
      if (!moved) return;
      if (!isDesktop) {
        set(zone, values[zone.dataset.zone] - moved / (zone.offsetHeight * 0.8));
        return;
      }
      travelled += moved;
      if (Math.abs(travelled) > zone.offsetWidth / 4) {
        set(zone, values.desktop + Math.sign(travelled));
        travelled = 0;
      }
    });
    zone.addEventListener('keydown', (event) => {
      const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      set(zone, values[zone.dataset.zone] + step * (isDesktop ? 1 : 0.1));
    });
  });

  const play = root.querySelector('[data-zone="play"]');
  let lastTap = -Infinity;
  play.addEventListener('click', (event) => {
    // From the keyboard, one press is enough.
    const isSecond = event.detail === 0 || event.timeStamp - lastTap < 400;
    lastTap = isSecond ? -Infinity : event.timeStamp;
    if (!isSecond) return;
    const playing = root.dataset.playing !== 'true';
    root.dataset.playing = String(playing);
    play.setAttribute('aria-pressed', String(playing));
  });
}
