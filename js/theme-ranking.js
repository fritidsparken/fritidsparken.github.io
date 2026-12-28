// Home-page view of the existing activity ranking. It never starts a second stats request.
(() => {
  'use strict';
  const panel = document.getElementById('fp-board');
  if (!panel) return;
  panel.tabIndex = -1;
  panel.innerHTML = `
    <div class="fp-board-head">
      <h2><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
        <path d="M6 4H2v2a6 6 0 0 0 6 6m10-8h4v2a6 6 0 0 1-6 6M12 15v4m-5 2h10"/>
        <path fill="currentColor" d="M6 2h12v5c0 11-12 11-12 0Z"/>
        <path d="m12 4 1 2.2 2.4.3-1.7 1.7.4 2.4-2.1-1.1-2.1 1.1.4-2.4-1.7-1.7 2.4-.3Z" stroke="none" fill="#fff5c3"/>
      </svg>Topplistor</h2>
      <div class="fp-board-sort" role="group" aria-label="Sortera topplistan">
        <button type="button" aria-pressed="true" data-metric="opens">Mest spelade</button>
        <button type="button" aria-pressed="false" data-metric="seconds">Längst speltid</button>
      </div>
    </div>
    <ol></ol>
    <div class="fp-board-status" role="status">Hämtar topplistan…</div>`;
  const status = panel.querySelector('.fp-board-status');
  const list = panel.querySelector('ol');
  const buttons = panel.querySelectorAll('[data-metric]');
  let rows = [], rankingLink, byTime = false;

  function render() {
    const ordered = byTime ? [...rows].sort((a,b) => b.seconds-a.seconds || b.opens-a.opens) : rows;
    const focused = list.contains(document.activeElement) && document.activeElement.dataset.activity;
    const items = ordered.slice(0,5).map((row, i) => {
      const item = document.createElement('li');
      const {link, icon, title, duration} = rankingLink(row);
      const position = document.createElement('span');
      position.className = 'fp-board-place';
      position.textContent = i + 1;
      position.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.className = 'fp-board-name';
      name.textContent = title;
      const value = document.createElement('span');
      value.className = 'fp-board-value';
      value.textContent = byTime ? duration : Number(row.opens).toLocaleString('sv-SE');
      link.dataset.activity = row.activity_id;
      link.setAttribute('aria-label', (i + 1) + '. ' + link.title);
      link.append(position, icon, name, value);
      item.append(link);
      return item;
    });
    list.replaceChildren(...items);
    if (focused) {
      const next = [...list.querySelectorAll('a')].find(a => a.dataset.activity === focused);
      (next || panel).focus({preventScroll:true});
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    byTime = button.dataset.metric === 'seconds';
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    render();
  }));

  window.FPThemeRanking = {
    update(ranked, createLink) {
      rows = ranked;
      rankingLink = createLink;
      status.textContent = rows.length ? '' : 'Inga resultat ännu.';
      render();
      window.FPRankingRows = rows;
      document.dispatchEvent(new CustomEvent('fp:ranking-update', {detail:{rows}}));
    },
    unavailable(refresh) {
      if (rows.length) {
        status.textContent = 'Visar senast hämtade resultat.';
        return;
      }
      status.textContent = 'Topplistan kunde inte hämtas.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Försök igen';
      retry.addEventListener('click', () => {
        status.textContent = 'Hämtar topplistan…';
        panel.focus({preventScroll:true});
        refresh();
      });
      status.append(retry);
    }
  };
})();
