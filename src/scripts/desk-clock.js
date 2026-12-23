/** The time in a demo's menu bar. */
const clock = document.querySelector('.desk__clock');

if (clock) {
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };
  tick();
  setInterval(tick, 10_000);
}
