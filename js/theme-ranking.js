// Topplistan and the home preview share one board and the existing counters.
(() => {
  'use strict';
  const panel = document.getElementById('fp-board');
  if (!panel) return;
  panel.tabIndex = -1;
  panel.innerHTML = `
    <section class="fp-visitor-time" id="fpVisitorTime" aria-labelledby="fp-time-label"
      title="Ungefärlig sammanlagd tid i synliga flikar på Fritidsparken.">
      <div class="fp-time-art" aria-hidden="true"></div>
      <div>
        <h2 id="fp-time-label">Tid tillsammans</h2>
        <strong role="status">Hämtar tid…</strong>
        <p>Allas tid på Fritidsparken sedan mätningen började.</p>
      </div>
    </section>
    <div class="fp-board-results">
      <div class="fp-board-head">
        <h2><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
          <path d="M6 4H2v2a6 6 0 0 0 6 6m10-8h4v2a6 6 0 0 1-6 6M12 15v4m-5 2h10"/>
          <path fill="currentColor" d="M6 2h12v5c0 11-12 11-12 0Z"/>
          <path d="m12 4 1 2.2 2.4.3-1.7 1.7.4 2.4-2.1-1.1-2.1 1.1.4-2.4-1.7-1.7 2.4-.3Z" stroke="none" fill="#fff5c3"/>
        </svg><span>Vad lägger vi mest tid på?</span></h2>
        <p class="fp-board-period">De senaste 30 dagarna</p>
        <div class="fp-board-sort" role="group" aria-label="Sortera topplistan">
          <button type="button" aria-pressed="true" data-metric="seconds">Mest tid</button>
          <button type="button" aria-pressed="false" data-metric="opens">Flest öppningar</button>
        </div>
      </div>
      <ol></ol>
      <div class="fp-board-status" role="status">Hämtar topplistan…</div>
    </div>`;
  const status = panel.querySelector('.fp-board-status');
  const list = panel.querySelector('ol');
  const buttons = panel.querySelectorAll('[data-metric]');
  const heading = panel.querySelector('.fp-board-head h2 span');
  let rows = [], rankingLink, byTime = true;

  function render() {
    heading.textContent = byTime ? 'Vad lägger vi mest tid på?' : 'Vad öppnar vi oftast?';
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
      const opens = Number(row.opens);
      value.textContent = byTime ? duration.replace(' h', ' tim')
        : opens.toLocaleString('sv-SE') + (opens === 1 ? ' öppning' : ' öppningar');
      link.dataset.activity = row.activity_id;
      link.setAttribute('aria-label', (i + 1) + '. ' + title + ', ' + value.textContent);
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
