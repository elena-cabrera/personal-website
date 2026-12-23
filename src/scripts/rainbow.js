/**
 * Rainbow sweep: starts on hover and always finishes, so leaving early doesn't
 * cut the colour off halfway. The sweep itself is in global.css.
 */
document.addEventListener('pointerover', (event) => {
  event.target.closest?.('.rainbow, .post__body strong')?.classList.add('is-sweeping');
});

document.addEventListener('animationend', (event) => {
  if (event.animationName === 'rainbow-sweep') event.target.classList.remove('is-sweeping');
});
