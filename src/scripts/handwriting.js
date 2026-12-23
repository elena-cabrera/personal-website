/**
 * Pen-on-paper entrances: each [data-write] element is written once, when it
 * scrolls into view. The text is wiped left to right, then its strokes are drawn.
 * `js-write` is set in the document head, and only when motion is allowed.
 */
(function () {
  if (!document.documentElement.classList.contains('js-write')) return;

  const MS_PER_CHAR = 55;
  const MIN_MS = 320;
  const MAX_MS = 850;
  const FONT_TIMEOUT_MS = 1200;

  function write(el) {
    const text = el.matches('.wipe') ? el : el.querySelector('.wipe');
    const length = text ? text.textContent.trim().length : 0;
    const duration = length
      ? Math.min(MAX_MS, Math.max(MIN_MS, length * MS_PER_CHAR))
      : 0;
    el.style.setProperty('--write-duration', `${duration}ms`);
    el.classList.add('is-written');
  }

  function start() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          write(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    document.querySelectorAll('[data-write]').forEach((el) => observer.observe(el));
  }

  // Don't write in the fallback font, but don't wait forever for the real one.
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-hand');
  Promise.race([
    document.fonts.load(`1em ${family}`).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS)),
  ]).then(start);
})();
