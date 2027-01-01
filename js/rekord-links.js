// The ranking panel moves between the home preview and /topplistan/.
(() => {
  'use strict';
  const link = document.createElement('button');
  link.type = 'button';
  link.className = 'fp-records-link';
  link.dataset.fpRecords = '';
  link.setAttribute('aria-haspopup', 'dialog');
  link.innerHTML = `
    <svg aria-hidden="true" width="38" height="38" viewBox="0 0 40 40">
      <path d="M5 2h10l10 15H15Z" fill="#5ad6ff"/>
      <path d="M35 2H25L15 17h10Z" fill="#ff8197"/>
      <circle cx="20" cy="24" r="13" fill="#ffc141" stroke="#fff4af" stroke-width="2"/>
      <path d="m20 15 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.5-4.4 6.2-.9Z" fill="#99490b"/>
    </svg>
    <span><strong>Rekordhallen</strong><small>Se spelens topp 5</small></span>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="m7 4 6 6-6 6"/>
    </svg>`;
  document.getElementById('standardHome')?.before(link);
  document.getElementById('fp-board')?.append(link.cloneNode(true));
})();
