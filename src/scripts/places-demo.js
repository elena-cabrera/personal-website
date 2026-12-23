/** The saved list demo: same matching as the skill, every word anywhere, no accents. */
const root = document.querySelector('.places');

if (root) {
  const input = root.querySelector('input');
  const items = [...root.querySelectorAll('li')];
  const fold = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const haystacks = items.map((item) => fold(item.textContent));
  const empty = document.createElement('li');
  empty.textContent = 'Nothing saved about that.';
  empty.className = 'places__empty';
  empty.hidden = true;
  root.querySelector('ul').append(empty);

  const search = () => {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    let found = 0;
    items.forEach((item, i) => {
      item.hidden = !words.every((word) => haystacks[i].includes(word));
      if (!item.hidden) found += 1;
    });
    empty.hidden = found > 0;
  };
  input.addEventListener('input', search);
  search();
}
