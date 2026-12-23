const root = document.querySelector('[data-collections]');
if (!root) {
  throw new Error('collections root missing');
}

const searchInput = root.querySelector('[data-collections-search]');
const countEl = root.querySelector('[data-collections-count]');
const emptyEl = root.querySelector('[data-collections-empty]');
const items = [...root.querySelectorAll('[data-collection-item]')];
const typeButtons = [...root.querySelectorAll('[data-type-filter]')];
const tagButtons = [...root.querySelectorAll('[data-tag-filter]')];
const statusButtons = [...root.querySelectorAll('[data-status-filter]')];
const statusRow = root.querySelector('[data-status-filter-row]');

const TYPE_VALUES = new Set([
  'tool',
  'book',
  'inspiration',
  'landing',
  'launch-video',
  'personal',
]);

const STATUS_VALUES = new Set(['all', 'read', 'to-read']);

function parseState() {
  const params = new URLSearchParams(window.location.search);
  const typeParam = params.get('type') ?? 'all';
  const type = typeParam === 'all' || TYPE_VALUES.has(typeParam) ? typeParam : 'all';
  const tags = params.getAll('tag').filter(Boolean);
  const statusParam = params.get('status') ?? 'all';
  const status =
    type === 'book' && STATUS_VALUES.has(statusParam) ? statusParam : 'all';

  return {
    q: params.get('q') ?? '',
    type,
    tags,
    status,
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.type !== 'all') params.set('type', state.type);
  for (const tag of state.tags) params.append('tag', tag);
  if (state.type === 'book' && state.status !== 'all') {
    params.set('status', state.status);
  }
  const qs = params.toString();
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(state, '', url);
}

function itemTags(el) {
  return el.dataset.tags ? el.dataset.tags.split(' ').filter(Boolean) : [];
}

function tagsForType(type) {
  const tags = new Set();
  for (const el of items) {
    if (type !== 'all' && el.dataset.type !== type) continue;
    for (const tag of itemTags(el)) tags.add(tag);
  }
  return tags;
}

function matches(el, state) {
  if (state.type !== 'all' && el.dataset.type !== state.type) return false;

  if (
    state.type === 'book' &&
    state.status !== 'all' &&
    (el.dataset.status ?? 'read') !== state.status
  ) {
    return false;
  }

  if (state.tags.length > 0) {
    const tags = itemTags(el);
    if (!state.tags.some((tag) => tags.includes(tag))) return false;
  }

  const query = state.q.trim().toLowerCase();
  if (query && !(el.dataset.search ?? '').includes(query)) return false;

  return true;
}

function syncButtons(state) {
  for (const button of typeButtons) {
    button.classList.toggle('is-active', button.dataset.typeFilter === state.type);
    button.setAttribute(
      'aria-pressed',
      button.dataset.typeFilter === state.type ? 'true' : 'false'
    );
  }

  const availableTags = tagsForType(state.type);
  for (const button of tagButtons) {
    const tag = button.dataset.tagFilter ?? '';
    const on = state.tags.includes(tag);
    button.hidden = !availableTags.has(tag);
    button.classList.toggle('is-active', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  // Hide the whole Style row when no style tags apply to the active type filter.
  const styleRow = root.querySelector('[data-style-tag-row]');
  if (styleRow instanceof HTMLElement) {
    const styleButtons = [...styleRow.querySelectorAll('[data-tag-filter]')];
    styleRow.hidden = styleButtons.length === 0 || styleButtons.every((btn) => btn.hidden);
  }

  if (statusRow instanceof HTMLElement) {
    statusRow.hidden = state.type !== 'book';
  }
  for (const button of statusButtons) {
    const value = button.dataset.statusFilter ?? 'all';
    const on = state.status === value;
    button.classList.toggle('is-active', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

function apply(state) {
  let visible = 0;
  for (const el of items) {
    const show = matches(el, state);
    el.hidden = !show;
    if (show) visible += 1;
  }

  if (countEl) {
    countEl.textContent = `${visible}`;
  }
  if (emptyEl instanceof HTMLElement) {
    emptyEl.hidden = visible !== 0;
  }
  syncButtons(state);
}

let state = parseState();
if (searchInput instanceof HTMLInputElement) {
  searchInput.value = state.q;
}

apply(state);

searchInput?.addEventListener('input', () => {
  if (!(searchInput instanceof HTMLInputElement)) return;
  state = { ...state, q: searchInput.value };
  writeState(state);
  apply(state);
});

for (const button of typeButtons) {
  button.addEventListener('click', () => {
    const nextType = button.dataset.typeFilter ?? 'all';
    const available = tagsForType(nextType);
    state = {
      ...state,
      type: nextType,
      tags: state.tags.filter((tag) => available.has(tag)),
      status: nextType === 'book' ? state.status : 'all',
    };
    writeState(state);
    apply(state);
  });
}

for (const button of tagButtons) {
  button.addEventListener('click', () => {
    const tag = button.dataset.tagFilter;
    if (!tag) return;
    const tags = state.tags.includes(tag)
      ? state.tags.filter((value) => value !== tag)
      : [...state.tags, tag];
    state = { ...state, tags };
    writeState(state);
    apply(state);
  });
}

for (const button of statusButtons) {
  button.addEventListener('click', () => {
    const nextStatus = button.dataset.statusFilter ?? 'all';
    state = { ...state, status: nextStatus };
    writeState(state);
    apply(state);
  });
}

window.addEventListener('popstate', () => {
  state = parseState();
  if (searchInput instanceof HTMLInputElement) searchInput.value = state.q;
  apply(state);
});
