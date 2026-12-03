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

  const stroke = signature.querySelector('[data-signature-stroke]');
  if (!stroke) return;

  function showStatic() {
    stroke.style.strokeDasharray = 'none';
    stroke.style.strokeDashoffset = '0';
    stroke.style.fill = 'currentColor';
    stroke.style.stroke = 'none';
    signature.dataset.drawn = '1';
  }

  function prepareStroke() {
    // Normalized pathLength=1 on the glyph → dash units are 0..1
    stroke.style.strokeDasharray = '1';
    stroke.style.strokeDashoffset = '1';
    stroke.style.fill = 'none';
    stroke.style.stroke = 'currentColor';
  }

  function drawSignature() {
    if (signature.dataset.drawn === '1') return;
    signature.dataset.drawn = '1';

    if (reducedMotion) {
      showStatic();
      return;
    }

    prepareStroke();
    // Force layout so the initial dashoffset sticks before transitioning
    void stroke.getBoundingClientRect();

    requestAnimationFrame(() => {
      stroke.style.transition =
        'stroke-dashoffset 1.35s cubic-bezier(0.4, 0, 0.2, 1), fill 280ms ease 1.05s, stroke-opacity 280ms ease 1.15s';
      stroke.style.strokeDashoffset = '0';

      window.setTimeout(() => {
        stroke.style.fill = 'currentColor';
        stroke.style.strokeOpacity = '0';
      }, 1050);
    });
  }

  if (reducedMotion) {
    showStatic();
    return;
  }

  prepareStroke();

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
