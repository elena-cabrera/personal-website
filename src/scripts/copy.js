/** A [data-copy] button copies the <code> beside it. */
document.querySelectorAll('[data-copy]').forEach((button) => {
  const label = button.textContent;
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
      button.textContent = 'copied';
    } catch {
      button.textContent = "couldn't copy";
    }
    clearTimeout(timer);
    timer = setTimeout(() => (button.textContent = label), 1500);
  });
});
