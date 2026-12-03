/**
 * Footer time-of-day scene + one-shot signature draw.
 * Override with ?tod=dawn|day|dusk|night for screenshots.
 */
(function () {
  const PERIODS = ['dawn', 'day', 'dusk', 'night'];
  const footer = document.querySelector('[data-footer-scene]');
  if (!footer) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function periodFromHour(hour) {
    if (hour >= 5 && hour < 8) return 'dawn';
    if (hour >= 8 && hour < 18) return 'day';
    if (hour >= 18 && hour < 21) return 'dusk';
    return 'night';
  }

  function resolvePeriod() {
    try {
      const params = new URLSearchParams(window.location.search);
      const override = params.get('tod');
      if (override && PERIODS.includes(override)) return override;
    } catch {
      // no-op
    }
    return periodFromHour(new Date().getHours());
  }

  function applyPeriod(period) {
    footer.dataset.tod = period;
    footer.setAttribute('data-tod', period);
  }

  applyPeriod(resolvePeriod());

  // Softly refresh around hour boundaries (no flicker when override is set).
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('tod')) {
      setInterval(() => applyPeriod(resolvePeriod()), 60_000);
    }
  } catch {
    // no-op
  }

  const signature = footer.querySelector('[data-signature]');
  if (!signature) return;

  const paths = signature.querySelectorAll('path');

  function preparePaths() {
    paths.forEach((path) => {
      const length = path.getTotalLength();
      path.style.setProperty('--sig-len', `${length}`);
      path.style.strokeDasharray = `${length}`;
      if (reducedMotion) {
        path.style.strokeDashoffset = '0';
        path.classList.add('is-drawn');
      } else {
        path.style.strokeDashoffset = `${length}`;
      }
    });
  }

  function drawSignature() {
    if (signature.dataset.drawn === '1') return;
    signature.dataset.drawn = '1';
    if (reducedMotion) {
      paths.forEach((path) => {
        path.style.strokeDashoffset = '0';
        path.classList.add('is-drawn');
      });
      return;
    }
    paths.forEach((path, index) => {
      path.style.transition = `stroke-dashoffset 700ms cubic-bezier(0.4, 0, 0.2, 1) ${index * 180}ms`;
      requestAnimationFrame(() => {
        path.style.strokeDashoffset = '0';
        path.classList.add('is-drawn');
      });
    });
  }

  preparePaths();

  if (reducedMotion) {
    drawSignature();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          drawSignature();
          observer.disconnect();
        }
      });
    },
    { threshold: 0.35 }
  );

  observer.observe(footer);
})();
