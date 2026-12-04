/**
 * Mark the matching site-nav link as current from hash / scroll position.
 */
(function () {
  const nav = document.querySelector('[data-site-nav]');
  if (!nav) return;

  const links = [...nav.querySelectorAll('a[href*="#"]')].filter((link) => {
    const href = link.getAttribute('href') || '';
    return href.includes('#') && !link.classList.contains('site-nav__back');
  });
  if (links.length === 0) return;

  const SCROLL_MARGIN = 64;

  function sectionIdFromHref(href) {
    const hash = href.includes('#') ? href.slice(href.indexOf('#') + 1) : '';
    return hash || null;
  }

  function setCurrent(sectionId) {
    links.forEach((link) => {
      const id = sectionIdFromHref(link.getAttribute('href') || '');
      if (id && id === sectionId) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function activeFromScroll() {
    const ids = links
      .map((link) => sectionIdFromHref(link.getAttribute('href') || ''))
      .filter(Boolean);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (sections.length === 0) return null;

    const anchor = window.scrollY + SCROLL_MARGIN;
    let activeId = sections[0].id;
    for (const section of sections) {
      if (section.offsetTop <= anchor) activeId = section.id;
      else break;
    }
    return activeId;
  }

  function sync() {
    const fromHash = window.location.hash.replace(/^#/, '');
    if (fromHash && document.getElementById(fromHash)) {
      setCurrent(fromHash);
      return;
    }
    setCurrent(activeFromScroll());
  }

  window.addEventListener('hashchange', sync);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
})();
