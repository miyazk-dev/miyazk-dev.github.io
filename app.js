(() => {
  const group = document.querySelector('.filters');
  if (!group) return;
  const buttons = [...group.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.catalog [data-category]')];
  const status = document.getElementById('filter-status');
  group.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    const selected = button.dataset.filter;
    cards.forEach(card => { card.hidden = selected !== 'all' && card.dataset.category !== selected; });
    status.textContent = cards.filter(card => !card.hidden).length + '件のアプリを表示しています。';
  }));
})();
