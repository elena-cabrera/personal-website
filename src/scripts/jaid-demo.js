/** Jaid's demo: the arrow shows the hidden icons, and they hide again on their own. */
const root = document.querySelector('.jaid');

if (root) {
  const button = root.querySelector('.desk__icon');
  let timer;

  const show = (what) => {
    clearTimeout(timer);
    root.dataset.show = what;
    root.dataset.tried = '';
    button.setAttribute('aria-expanded', String(what !== 'none'));
    button.setAttribute('aria-label', what === 'none' ? 'Show the hidden icons' : 'Hide the icons');
    if (what !== 'none') timer = setTimeout(show, 6000, 'none');
  };

  button.addEventListener('click', (event) => {
    if (event.altKey) show('all');
    else show(root.dataset.show === 'none' ? 'hidden' : 'none');
  });
}
