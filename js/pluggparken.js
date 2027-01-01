// The same button moves from the initial banner to the enhanced one.
(() => {
  'use strict';
  const trigger = document.querySelector('header button.std-plugg');
  if (!trigger) return;

  const destination = 'https://pluggparken.se/';
  const question = 'Vill du lämna Fritidsparken?';
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') {
    trigger.addEventListener('click', () => {
      if (window.confirm(question + '\nGå till Pluggparken.se?')) location.assign(destination);
    });
    return;
  }

  dialog.className = 'fp-leave';
  dialog.setAttribute('aria-labelledby', 'fp-leave-title');
  dialog.innerHTML = `
    <form method="dialog">
      <div class="fp-leave-icons" aria-hidden="true">
        <img src="${document.querySelector('.fp-brand img').src}" width="58" height="58" alt="">
        <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor"
          stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h23m-9-9 9 9-9 9"/></svg>
        <img src="/assets/pluggparken-icon.svg" width="58" height="58" alt="">
      </div>
      <h2 id="fp-leave-title">${question}</h2>
      <div class="fp-leave-actions">
        <button type="submit" autofocus>Stanna kvar</button>
        <a href="${destination}">Gå till Pluggparken</a>
      </div>
    </form>`;
  document.body.append(dialog);
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus({preventScroll:true}));
})();
