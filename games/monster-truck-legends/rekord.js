/* Attach to the published Mega Dome page without rebuilding its bundled 3D assets. */
(() => {
  'use strict';
  const course = 'krossa-24';
  const menu = document.getElementById('menu');
  const finish = document.getElementById('finish');
  const tools = document.querySelector('header .row');
  if (!menu || !finish || !tools || !window.FPRecords || document.getElementById('truck-records')) return;

  const style = document.createElement('style');
  style.textContent = `
    #truck-records {
      width:auto;aspect-ratio:auto;height:clamp(40px,3.8vw,60px);padding:0 .82em;
      gap:.42em;color:var(--acid);border-color:#e1ff358f;letter-spacing:.02em;
      font:400 clamp(14px,1.15vw,19px) Anton,Arial,sans-serif;
    }
    #truck-records:focus-visible {outline:3px solid white;outline-offset:2px}
    header:has(#truck-records:not([hidden])) {justify-content:flex-end}
    header:has(#truck-records:not([hidden])) #brand {display:none}
    @media (max-height:500px) {#truck-records {height:35px}}
    @media (max-width:380px) {#truck-records {padding:0 .58em}}
    @media (max-width:355px) {
      #truck-records svg {display:none}
      body #fp-game-menu-back {padding-inline:6px!important}
    }
  `;
  document.head.append(style);
  const button = document.createElement('button');
  button.id = 'truck-records';
  button.className = 'sq';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.title = 'Topplista för Tidjakt';
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4H2Q2 12 8 12M18 4H22Q22 12 16 12M6 2H18V6C18 18 6 18 6 6ZM12 15V21M7 21H17"/></svg>Topplista';
  button.onclick = () => window.FPRecords.open(course);
  tools.prepend(button);
  const showMenu = () => { button.hidden = menu.hidden; };
  showMenu();
  new MutationObserver(showMenu).observe(menu, {attributes:true, attributeFilter:['hidden']});

  // The result is filled synchronously after #finish becomes visible. Its
  // first line is this run, and its second line is the previous/best time.
  let visible = !finish.hidden;
  new MutationObserver(() => {
    if (visible === !finish.hidden) return;
    visible = !finish.hidden;
    if (!visible || !/^TIDJAKT\b/.test(document.getElementById('roundName').textContent)) return;
    const line = document.getElementById('detail').textContent.split('\n')[0].trim();
    const parts = /^24 av 24 bilar\s*·\s*(\d+):([0-5]\d),(\d{2})$/.exec(line);
    if (!parts) return;
    const ms = Number(parts[1])*60000 + Number(parts[2])*1000 + Number(parts[3])*10;
    if (Number.isSafeInteger(ms) && ms > 0) window.FPRecords.finish({course, value:ms});
  }).observe(finish, {attributes:true, attributeFilter:['hidden']});
})();
