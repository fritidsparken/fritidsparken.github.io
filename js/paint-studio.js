/* Presentation only. Keep the painter's controls, canvas and event listeners intact. */
(() => {
  const icons = {
    undo: 'M9 5 3 11l6 6M4 11h10a7 7 0 0 1 7 7',
    redo: 'M15 5l6 6-6 6m5-6H10a7 7 0 0 0-7 7',
    reset: 'M3 6h18M9 6V3h6v3m-9 0 1 14q0 1 1 1h8q1 0 1-1l1-14m-8 4 .3 7m3.7-7-.3 7',
    minus: 'M5 12h14', plus: 'M5 12h14M12 5v14',
    save: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1',
    reference: 'M2 12Q12 -4 22 12 12 28 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    auto: 'm3 18 12-12 3 3L6 21zM12 9l3 3M5 3v5M2.5 5.5h5M19 14v6m-3-3h6M20 2v3m-1.5-1.5h3',
    prev: 'm14 5-7 7 7 7', next: 'm10 5 7 7-7 7',
    close: 'M5 5l14 14M19 5 5 19', down: 'm6 9 6 6 6-6'
  };
  const art = {
    brand: `<path fill="#f3a133" d="M25 5C8 2-2 23 7 36c7 11 29 12 32 2 2-6-8-4-7-10 1-4 12 0 12-9C44 11 35 5 25 5Z"/>
      <path fill="#ffda74" stroke="#fff1b1" stroke-width="1.6" d="M25 3C8 0-2 21 7 34c7 11 29 12 32 2 2-6-8-4-7-10 1-4 12 0 12-9C44 9 35 3 25 3Z"/>
      <circle cx="12" cy="23" r="4.3" fill="#ff515f"/><circle cx="18" cy="12" r="4.3" fill="#a14fff"/><circle cx="30" cy="11" r="4.3" fill="#1689fa"/><circle cx="16" cy="34" r="4.3" fill="#02ba98"/>
      <path fill="#ed604b" d="M23 36q0-9 6-10l4 4q-1 7-10 6"/><path fill="#8135d2" d="M31 25Q44 1 47 5q3 2-12 23Z"/><path d="m27 26 5-6 6 5-5 6Z" fill="#f8fcff"/> `,
    fill: `<path fill="#5c77a8" d="m5 24 17-17 19 18-17 17q-3 3-6 0L5 29q-2-2 0-5Z"/>
      <path fill="#afdaff" d="m5 24 17-17 17 17-17 16q-2 2-4 0L5 27Z"/>
      <path fill="#3185f7" d="M5 24h34L22 40q-2 2-4 0L5 27Z"/><path d="m10 24 11 11 3-3-9-8Z" fill="#fff" opacity=".42"/>
      <path d="M21 22Q9 1 19 3q5 1 8 8" stroke="#354776" fill="none" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M39 26q-12 16 0 17 11-1 0-17" fill="#189afe"/><path d="m37 35-.6 3" stroke="white" stroke-width="2.5" stroke-linecap="round"/>`,
    pen: `<g transform="rotate(42 24 24)"><path fill="#ffc059" d="M15 32h18l-9 15Z"/><path fill="#303859" d="m20 40 4 7 4-7Z"/>
      <rect x="15" y="1" width="18" height="13" rx="5" fill="#fe6479"/><path fill="#f99217" d="M15 13h18v20H15Z"/><path fill="#ffcf32" d="M15 13h12v20H15Z"/><path stroke="#fff29d" stroke-width="3" d="M18 14v18"/>
      <path fill="#88a2ce" d="M14 9h20v6H14Z"/><path fill="#e2efff" d="M14 9h14v4H14Z"/></g>`,
    erase: `<g transform="rotate(40 24 24)"><rect x="11" y="4" width="26" height="40" rx="6" fill="#ce437a"/><rect x="11" y="4" width="20" height="40" rx="5" fill="#ff88ae"/>
      <path fill="#6282d6" d="M10 15h28v17H10Z"/><path fill="#cfe6ff" d="M10 15h21v17H10Z"/><path d="M15 9v2m0 8v8" stroke="#fff" stroke-width="3" opacity=".75" stroke-linecap="round"/></g>`
  };
  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', art[key] ? '0 0 48 48' : '0 0 24 24');
    svg.innerHTML = art[key] || `<path d="${icons[key]}" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    return svg;
  }
  function el(tag, name, ...children) {
    const node = document.createElement(tag);
    node.className = 'studio-' + name;
    node.append(...children);
    return node;
  }
  window.FPLayoutPainter = (dialog, title) => {
    const find = selector => dialog.querySelector(selector);
    const action = key => find('[data-action="' + key + '"]');
    const tools = find('.fp-paint-tools');
    const palette = find('.fp-paint-palette');
    const nav = find('.fp-paint-navigation');
    const head = find('.fp-paint-head');
    const close = find('.fp-paint-close');
    const select = find('select');
    const size = el('label','size',el('span','size-title','Storlek'),select,icon('down'));
    const control = (btn,key,label) => {
      const name = label || btn.getAttribute('aria-label');
      btn.setAttribute('aria-label',name);
      if (!btn.title) btn.title = name;
      btn.replaceChildren(icon(key));
      if (label) btn.append(el('span','label',label));
    };
    for (const [key,label] of Object.entries({
      undo:'Ångra', redo:'Gör om', reset:'Börja om', minus:'', plus:'',
      auto:'Färglägg automatiskt', reference:'Visa färgförslag', print:'Skriv ut', save:'Spara bild'
    })) control(action(key),key,label);
    action('one').title = 'Återställ zoom till 100 %';
    for (const [key,label] of Object.entries({fill:'Fyll',pen:'Penna',erase:'Sudd'})) {
      control(find('[data-tool="'+key+'"]'),key,label);
    }
    control(nav.firstElementChild,'prev');
    control(nav.lastElementChild,'next');
    control(close,'close');
    const motif = el('span','motif',title);
    motif.title = title;
    nav.insertBefore(motif,nav.lastElementChild);
    head.replaceChildren(el('h2','brand',icon('brand'),el('span','name','Måla online')),nav,el('div','exit',action('save'),close));

    const history = el('div','history',action('undo'),action('redo'),action('reset'));
    const zoom = el('div','zoom',action('minus'),action('one'),action('plus'));
    const output = el('div','output',action('reference'),action('print'));
    const magic = action('auto');
    const custom = find('.fp-paint-custom');
    custom.prepend(el('span','rainbow'));
    custom.title = 'Välj egen färg';
    const picker = custom.querySelector("input");
    picker.addEventListener("input", () => custom.style.setProperty("--custom", picker.value));
    const swatches = el('div','colors',el('h3','heading','Färger'),custom);
    palette.prepend(swatches);
    const panel = el('aside','panel',el('h3','heading','Verktyg'),tools,size,palette,magic);
    const bar = el('div','bar',history,zoom,output);
    const stage = find('.fp-paint-stage');
    const footer = el('div','info',find('.fp-auto-progress'),find('.fp-paint-status'));
    dialog.replaceChildren(head, panel, bar, stage, footer);
    dialog.classList.add("studio-layout");
    dialog.parentElement.classList.add('fp-studio');
  };
})();
