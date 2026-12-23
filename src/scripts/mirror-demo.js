/**
 * Mirror's demo: the menu bar icon opens the visitor's own camera, mirrored.
 * As in the app, the camera only runs while the mirror is open.
 */
const root = document.querySelector('.mirror');

if (root) {
  const button = root.querySelector('.mirror__icon');
  const popover = root.querySelector('.mirror__popover');
  const video = root.querySelector('video');
  const status = root.querySelector('[role="status"]');
  const clock = root.querySelector('.mirror__clock');
  let stream = null;

  const isOpen = () => root.dataset.state === 'open';

  function show(open) {
    root.dataset.state = open ? 'open' : 'closed';
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close the mirror' : 'Open the mirror');
  }

  function stop(media) {
    media?.getTracks().forEach((track) => track.stop());
  }

  function close() {
    if (!isOpen()) return;
    show(false);
    stop(stream);
    stream = null;
    video.srcObject = null;
  }

  async function open() {
    show(true);
    status.textContent = 'Starting camera…';
    let media = null;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 } },
      });
    } catch (error) {
      status.textContent =
        error.name === 'NotAllowedError'
          ? 'Your browser has the camera turned off for this page.'
          : "Couldn't find a camera.";
      return;
    }
    // Closed, or closed and opened again, while the browser was asking.
    if (!isOpen() || stream) {
      stop(media);
      return;
    }
    stream = media;
    video.srcObject = media;
    status.textContent = '';
    video.play().catch(() => {});
  }

  button.addEventListener('click', () => (isOpen() ? close() : open()));
  document.addEventListener('click', (event) => {
    if (!button.contains(event.target) && !popover.contains(event.target)) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close();
  });
  window.addEventListener('pagehide', close);

  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };
  tick();
  setInterval(tick, 10_000);
}
