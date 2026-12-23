/** Moves the dot along the story arc and names the stage it is in. */
// Corners of the line, as percentages; keep in step with the path in the post.
const LINE = [
  [0, 80],
  [26, 80],
  [60, 12],
  [72, 62],
  [100, 62],
];
const STAGES = [
  [26, 'exposition', 'Exposition'],
  [56, 'rising', 'Rising action'],
  [63, 'climax', 'Climax'],
  [72, 'falling', 'Falling action'],
  [100, 'resolution', 'Resolution'],
];

function heightAt(x) {
  const end = Math.max(1, LINE.findIndex(([cornerX]) => cornerX >= x));
  const [x0, y0] = LINE[end - 1];
  const [x1, y1] = LINE[end];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

document.querySelectorAll('.arc').forEach((arc) => {
  const range = arc.querySelector('.figure__range');

  function update() {
    const x = Number(range.value);
    const [, stage, name] = STAGES.find(([end]) => x <= end);
    arc.style.setProperty('--x', x);
    arc.style.setProperty('--y', heightAt(x));
    arc.dataset.stage = stage;
    range.setAttribute('aria-valuetext', name);
  }

  range.addEventListener('input', update);
  update();
});
