/** The /analytics page: one row per site, opening into its days and top lists. */
const main = document.querySelector('.visits');
const list = main.querySelector('.visits__list');
const status = main.querySelector('.visits__status');
const buttons = [...main.querySelectorAll('[data-days]')];

const number = new Intl.NumberFormat('en-US');
const regions = new Intl.DisplayNames('en', { type: 'region' });
const day = (date) =>
  new Date(date)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    .toLowerCase();
const count = (n, noun) => `${number.format(n)} ${noun}${n === 1 ? '' : 's'}`;

function country(code) {
  try {
    return regions.of(code);
  } catch {
    return code;
  }
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** One bar per day. `max` is shared by the rows, so their heights compare. */
function bars(days, max) {
  const chart = el('span', 'bars');
  chart.setAttribute('aria-hidden', 'true');
  for (const { visitors } of days) {
    const bar = el('i');
    bar.style.setProperty('--h', visitors / max);
    chart.append(bar);
  }
  return chart;
}

/** The big version says which day you're on; its bars can be read one by one. */
function dailyChart(days) {
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const total = `${day(days[0].date)} – ${day(days.at(-1).date)}`;
  const readout = el('p', 'daily__readout', total);
  const chart = el('ol', 'bars bars--big');
  for (const { date, visitors } of days) {
    const text = `${day(date)}, ${count(visitors, 'visitor')}`;
    const item = el('li', '', el('i'));
    item.setAttribute('aria-label', text);
    item.style.setProperty('--h', visitors / max);
    item.addEventListener('pointerenter', () => (readout.textContent = text));
    chart.append(item);
  }
  chart.addEventListener('pointerleave', () => (readout.textContent = total));
  return el('div', 'daily', readout, chart);
}

function topList(title, rows, label) {
  const items = rows.map((row) =>
    el('li', '', el('span', '', label(row.label)), el('span', 'num', number.format(row.visitors)))
  );
  return el('section', '', el('h2', '', title), el('ol', '', ...items));
}

function site(project, max) {
  if (project.failed) {
    return el(
      'li',
      'visits__row',
      el('span', 'row__name', project.name),
      el('span', 'visits__none', 'no data, check that analytics is on in Vercel')
    );
  }
  const summary = el(
    'summary',
    'visits__row',
    el('span', 'row__name', project.name),
    bars(project.days, max),
    el('span', 'num', count(project.visitors, 'visitor'))
  );
  const more = el('div', 'visits__more', dailyChart(project.days));
  if (project.pageviews > 0) {
    more.append(
      el(
        'div',
        'visits__tops',
        topList('pages', project.pages, (path) => path || '/'),
        topList('from', project.referrers, (host) => host || 'direct'),
        topList('countries', project.countries, (code) => (code ? country(code) : 'unknown'))
      )
    );
  }
  const details = el('details', '', summary, more);
  details.name = 'site';
  return el('li', '', details);
}

let latest = 0;

async function load(days) {
  const turn = ++latest;
  main.setAttribute('aria-busy', 'true');
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)));
  try {
    const response = await fetch(`/api/analytics?days=${days}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { projects } = await response.json();
    if (turn !== latest) return;
    const known = projects.filter((p) => !p.failed);
    const sum = (key) => known.reduce((total, p) => total + p[key], 0);
    const max = Math.max(1, ...known.flatMap((p) => p.days.map((d) => d.visitors)));
    status.textContent = `${count(sum('visitors'), 'visitor')} and ${count(sum('pageviews'), 'page view')} in the last ${days} days`;
    list.replaceChildren(...projects.map((p) => site(p, max)));
  } catch (error) {
    if (turn !== latest) return;
    console.error(error);
    status.textContent = "Couldn't load the visits.";
    list.replaceChildren();
  }
  main.setAttribute('aria-busy', 'false');
}

buttons.forEach((b) => b.addEventListener('click', () => load(Number(b.dataset.days))));
load(30);
