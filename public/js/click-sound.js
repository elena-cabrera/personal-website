/**
 * Trackpad-like click on interactive controls: one sound going down, a quieter
 * one coming back up. Delays same-tab navigations until both have been heard,
 * so unload doesn't cut them off.
 *
 * Covered: links, theme toggle, the expandable work rows and the photo.
 */
(function () {
  const PRESS_SRC = '/assets/sounds/click-press.wav';
  const RELEASE_SRC = '/assets/sounds/click-release.wav';
  const VOLUME = 0.3;
  // A tap can go down and up in a couple of ms; a real key never does.
  const MIN_HOLD_MS = 45;
  const RELEASE_LENGTH_MS = 25;
  // Guard against label→checkbox synthesizing a second click
  const PLAY_GAP_MS = 120;
  const CONTROL_SELECTOR = '.theme-toggle, summary, .portrait';

  [PRESS_SRC, RELEASE_SRC].forEach((src) => {
    const audio = new Audio(src);
    audio.preload = 'auto';
  });

  let pressedAt = -Infinity;
  let releaseAt = -Infinity;
  let isDown = false;

  // No two real clicks are identical, so neither are these.
  function play(src) {
    const audio = new Audio(src);
    audio.preservesPitch = false;
    audio.playbackRate = 0.97 + Math.random() * 0.06;
    audio.volume = VOLUME * (0.88 + Math.random() * 0.12);
    audio.play().catch(() => {});
  }

  function press() {
    const now = performance.now();
    if (now - pressedAt < PLAY_GAP_MS) return false;
    pressedAt = now;
    play(PRESS_SRC);
    return true;
  }

  function release() {
    const wait = Math.max(0, pressedAt + MIN_HOLD_MS - performance.now());
    releaseAt = performance.now() + wait;
    window.setTimeout(() => play(RELEASE_SRC), wait);
  }

  // Keyboard and scripted clicks have no pointer to follow.
  function playClick() {
    if (press()) release();
  }

  function findLink(event) {
    if (typeof event.composedPath === 'function') {
      const path = event.composedPath();
      for (let i = 0; i < path.length; i++) {
        const node = path[i];
        if (node && node.tagName === 'A' && node.hasAttribute('href')) {
          return node;
        }
      }
    }

    const target = event.target;
    if (target && typeof target.closest === 'function') {
      return target.closest('a[href]');
    }

    return null;
  }

  function findControl(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return null;
    // Resolve to the label root so checkbox + label share one identity
    const theme = target.closest('.theme-toggle');
    if (theme) return theme;
    return target.closest(CONTROL_SELECTOR);
  }

  function isPlainLeftClick(event) {
    return (
      (event.button === 0 || event.button === undefined) &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }

  function leavesCurrentDocument(link) {
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;

    try {
      const url = new URL(link.href, window.location.href);
      const next = `${url.origin}${url.pathname}${url.search}`;
      const current = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      return next !== current;
    } catch {
      return false;
    }
  }

  function markPlayed(el) {
    el.dataset.clickSoundPlayed = '1';
  }

  function consumePlayed(el) {
    if (el.dataset.clickSoundPlayed === '1') {
      delete el.dataset.clickSoundPlayed;
      return true;
    }
    return false;
  }

  function navigateAfterSound(href) {
    const wait = Math.max(0, releaseAt - performance.now()) + RELEASE_LENGTH_MS;
    window.setTimeout(() => window.location.assign(href), wait);
  }

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;

      const target = findLink(event) || findControl(event);
      if (!target) return;
      isDown = press();
      markPlayed(target);
    },
    true
  );

  document.addEventListener(
    'pointerup',
    () => {
      if (isDown) release();
      isDown = false;
    },
    true
  );

  // The gesture turned into a scroll or a drag: nothing was clicked.
  document.addEventListener('pointercancel', () => (isDown = false), true);

  // Theme toggle: label click also fires change + a synthetic click on the
  // checkbox. Play on pointerdown (mouse/touch) or change (keyboard only).
  document.addEventListener(
    'change',
    (event) => {
      const input = event.target;
      if (!input || input.id !== 'switch') return;
      const theme = input.closest('.theme-toggle');
      if (!theme) return;
      if (consumePlayed(theme)) return;
      playClick();
    },
    true
  );

  document.addEventListener(
    'click',
    (event) => {
      const link = findLink(event);
      if (link) {
        if (!consumePlayed(link)) playClick();

        if (!isPlainLeftClick(event) || event.defaultPrevented) return;
        if (!leavesCurrentDocument(link)) return;

        event.preventDefault();
        navigateAfterSound(link.href);
        return;
      }

      const control = findControl(event);
      if (!control) return;

      // Theme sounds via pointerdown/change — never on click (avoids label→input double).
      // Leave the mark for the change handler to consume.
      if (control.classList.contains('theme-toggle')) return;

      if (!consumePlayed(control)) playClick();
    },
    true
  );
})();
