/**
 * Theme toggle. The site follows the system until the visitor picks the other
 * theme; picking the system's own theme again goes back to following it.
 */
const root = document.documentElement;
const toggle = document.getElementById('switch');
const system = window.matchMedia('(prefers-color-scheme: dark)');

function stored() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

function store(theme) {
  try {
    if (theme) localStorage.setItem('theme', theme);
    else localStorage.removeItem('theme');
  } catch {
    // The choice just won't outlive the page.
  }
}

function apply(dark) {
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  toggle.checked = dark;
}

apply(root.classList.contains('dark'));

toggle.addEventListener('change', () => {
  const dark = toggle.checked;
  apply(dark);
  store(dark === system.matches ? null : dark ? 'dark' : 'light');
});

system.addEventListener('change', (event) => {
  if (!stored()) apply(event.matches);
});
