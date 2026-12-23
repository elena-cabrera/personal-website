/** Figures in "The Illusion of Quality"; the motion lives in blog-figures.css. */

// Give every filler word its own moment to fade, in a scattered order.
document.querySelectorAll('.polish__sheet').forEach((sheet) => {
  let count = 0;
  [...sheet.childNodes].forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return;
    const words = node.textContent.split(/(\s+)/).map((part) => {
      if (!part.trim()) return part;
      const word = document.createElement('span');
      word.textContent = part;
      word.style.setProperty('--at', 16 + ((count++ * 37) % 80));
      return word;
    });
    node.replaceWith(...words);
  });
});

// Each figure plays once, the first time most of it is on screen.
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add('is-visible');
      observer.unobserve(target);
    });
  },
  { threshold: 0.6 }
);
document.querySelectorAll('.polish, .effort').forEach((figure) => observer.observe(figure));
