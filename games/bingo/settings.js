export const DEFAULT_SETTINGS = Object.freeze({
  mode: 'solo', goal: 'line', min: 1, max: 75, size: 5, theme: 'fair', count: 24, perPage: 2
});

const themes = { fair: 'Tivolikväll', forest: 'Skogsgläntan', stars: 'Stjärnhimlen' };
const layouts = [3, 4, 5];
const cardsPerPage = [1, 2, 4];
const numberCount = size => size * size - (size === 5 ? 1 : 0);
const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const modes = ['solo', 'teams'];

function invalidReason(s) {
  if (!s || !modes.includes(s.mode) || !['line', 'full'].includes(s.goal) || !layouts.includes(s.size) ||
      !Object.hasOwn(themes, s.theme) || !cardsPerPage.includes(s.perPage)) return 'Välj giltiga spelinställningar.';
  if (!inRange(s.min, 1, 90) || !inRange(s.max, 1, 90)) return 'Ange heltal mellan 1 och 90.';
  if (s.max < s.min) return 'Slutnumret måste vara större än startnumret.';
  if (s.max - s.min + 1 < numberCount(s.size)) return 'För ' + s.size + ' × ' + s.size + ' behövs minst ' + numberCount(s.size) + ' olika nummer i intervallet.';
  const minimum = s.mode === 'teams' ? 2 : 1;
  if (!inRange(s.count, minimum, 99)) return 'Välj mellan ' + minimum + ' och 99 brickor.';
  return '';
}

export const isValidSettings = settings => !invalidReason(settings);

function generateCard({ min, max, size }) {
  const pool = Array.from({ length: max - min + 1 }, (_, index) => min + index);
  const take = numberCount(size);
  for (let n = 0; n < take; n++) {
    const j = n + Math.floor(Math.random() * (pool.length - n));
    [pool[n], pool[j]] = [pool[j], pool[n]];
  }
  const card = pool.slice(0, take);
  if (size === 5) card.splice(12, 0, null);
  return card;
}

export function generateCards(settings) {
  const error = invalidReason(settings);
  if (error) throw new RangeError(error);
  const cards = [];
  const seen = new Set();
  while (cards.length < settings.count) {
    const card = generateCard(settings);
    const id = card.join(',');
    if (!seen.has(id)) {
      cards.push(card);
      seen.add(id);
    }
  }
  return cards;
}

const printer = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-3"/><path d="M7 14h10v7H7zM17 11h1"/></svg>';

function printCell(value) {
  return value === null ? '<td class="bp-free"><span aria-hidden="true">★</span><small>FRI</small></td>' : '<td>' + value + '</td>';
}

function cardMarkup(settings, card, index) {
  const team = settings.mode === 'teams';
  const tag = team ? 'Lag ' + (index % 2 + 1) : 'Bricka ' + (index + 1);
  const rows = [];
  for (let row = 0; row < settings.size; row++) {
    rows.push('<tr>' + card.slice(row * settings.size, (row + 1) * settings.size).map(printCell).join('') + '</tr>');
  }
  return '<article class="bp-card"><header><div><small>FRITIDSPARKEN</small><strong>Bingo</strong></div><b>' + tag +
    '</b></header><table class="bp-grid" style="--grid-size:' + settings.size + '" aria-label="' + tag + '"><tbody>' + rows.join('') +
    '</tbody></table><footer><span>Namn</span><i></i><span>' + settings.min + '–' + settings.max + '</span></footer></article>';
}

function validTeamCard(card, settings) {
  if (!Array.isArray(card) || card.length !== settings.size ** 2) return false;
  const values = card.filter(n => n !== null);
  return values.length === numberCount(settings.size) && new Set(values).size === values.length &&
    values.every(n => inRange(n, settings.min, settings.max)) && (settings.size !== 5 || card[12] === null);
}

export function printCards(settings, teamCards) {
  const error = invalidReason(settings);
  if (error) throw new RangeError(error);
  let cards;
  if (settings.mode === 'teams') {
    if (!teamCards || teamCards.length !== 2 || teamCards.some(c => !validTeamCard(c, settings))) {
      throw new Error('Lagbrickorna kunde inte hämtas. Öppna inställningarna igen.');
    }
    cards = Array.from({ length: settings.count }, (_, i) => teamCards[i % 2]);
  } else {
    cards = generateCards(settings);
  }
  const sheets = [];
  for (let i = 0; i < cards.length; i += settings.perPage) {
    const page = cards.slice(i, i + settings.perPage).map((card, at) => cardMarkup(settings, card, i + at)).join('');
    sheets.push('<section class="bp-sheet bp-per-' + settings.perPage + '">' + page + '</section>');
  }
  document.querySelector('#bingo-print-root')?.remove();
  const root = document.createElement('div');
  root.id = 'bingo-print-root';
  root.innerHTML = sheets.join('');
  document.body.append(root);
  document.body.classList.add('bingo-printing');
  const finish = () => { root.remove(); document.body.classList.remove('bingo-printing'); };
  window.addEventListener('afterprint', finish, { once: true });
  try {
    window.print();
  } catch (err) {
    window.removeEventListener('afterprint', finish);
    finish();
    throw err;
  }
  return cards;
}

function choices(name, values, label, selected) {
  return '<div class="bs-choices">' + values.map(value =>
    '<label><input type="radio" name="' + name + '" value="' + value + '"' + (value === selected ? ' checked' : '') +
    '><span>' + label(value) + '</span></label>').join('') + '</div>';
}

function read(form) {
  const fields = new FormData(form);
  const num = key => fields.get(key)?.trim() ? Number(fields.get(key)) : NaN;
  return { mode: fields.get('mode'), goal: fields.get('goal'), min: num('min'), max: num('max'), size: num('size'),
    theme: fields.get('theme'), count: num('count'), perPage: num('perPage') };
}

const sameRound = (a, b) => ['mode', 'min', 'max', 'size'].every(key => a[key] === b[key]) && (b.mode !== 'teams' || a.goal === b.goal);
const different = (a, b) => Object.keys(DEFAULT_SETTINGS).some(key => a[key] !== b[key]);

export function openSettings(current, { onSave = () => {}, onPrint, getTeamCards, roundActive = false, section = 'settings' } = {}) {
  if (document.querySelector('#bingo-settings[open]')) return;
  const baseline = isValidSettings(current) ? { ...current } : { ...DEFAULT_SETTINGS };
  const trigger = document.activeElement;
  const d = document.createElement('dialog');
  d.id = 'bingo-settings';
  d.setAttribute('aria-labelledby', 'bs-title');
  d.innerHTML = '<div class="bs-head"><div><p>FRITIDSPARKEN</p><h2 id="bs-title">Bingoinställningar</h2></div>' +
    '<button type="button" class="bs-close" aria-label="Stäng inställningarna">×</button></div>' +
    '<form novalidate><div class="bs-scroll"><div class="bs-columns"><section><h3>Spelet</h3>' +
    '<fieldset><legend>Spelläge</legend>' + choices('mode', modes, v => v === 'solo' ? 'Enskilt' : 'Två lag', baseline.mode) + '</fieldset>' +
    '<fieldset id="bs-goal"><legend>Vad ger bingo?</legend>' + choices('goal', ['line', 'full'], v => v === 'line' ? 'En rad' : 'Full bricka', baseline.goal) + '</fieldset>' +
    '<fieldset><legend>Nummerintervall</legend><div class="bs-range"><label>Från<input name="min" type="number" inputmode="numeric" min="1" max="90" value="' + baseline.min + '"></label>' +
    '<span aria-hidden="true">–</span><label>Till<input name="max" type="number" inputmode="numeric" min="1" max="90" value="' + baseline.max + '"></label></div></fieldset>' +
    '<fieldset><legend><label for="bs-theme">Bakgrund</label></legend><select id="bs-theme" name="theme">' +
    Object.entries(themes).map(([key, label]) => '<option value="' + key + '"' + (key === baseline.theme ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></fieldset></section>' +
    '<section id="bs-print-area"><h3>Bingobrickor</h3><fieldset><legend>Rutnät</legend>' + choices('size', layouts, v => v + ' × ' + v, baseline.size) +
    '<p class="bs-hint" id="bs-grid-hint"></p></fieldset>' +
    '<fieldset><legend><label for="bs-count">Antal brickor</label></legend><input id="bs-count" name="count" type="number" inputmode="numeric" min="1" max="99" value="' + baseline.count + '">' +
    '<p class="bs-hint" id="bs-team-hint" hidden>Varannan bricka tillhör lag 1 och varannan lag 2.</p></fieldset>' +
    '<fieldset><legend>Brickor per A4</legend>' + choices('perPage', cardsPerPage, v => String(v), baseline.perPage) + '</fieldset>' +
    '<p class="bs-pages" aria-live="polite"></p></section></div><p class="bs-error" role="alert" hidden></p>' +
    '<div class="bs-confirm" hidden><strong>Starta en ny omgång?</strong><p>De nya spelreglerna tar bort omgångens dragna nummer och eventuella lagmarkeringar.</p></div></div>' +
    '<div class="bs-actions"><button class="bs-back" type="button">Avbryt</button><button class="bs-print" type="button">' + printer + '<span>Skriv ut brickor</span></button>' +
    '<button class="bs-save" type="submit">Spara</button></div></form>';
  document.body.append(d);
  const form = d.querySelector('form');
  const confirmBox = d.querySelector('.bs-confirm');
  const errorBox = d.querySelector('.bs-error');
  const print = d.querySelector('.bs-print');
  const save = d.querySelector('.bs-save');
  const back = d.querySelector('.bs-back');
  let pending = null;

  function refresh() {
    const s = read(form);
    const error = invalidReason(s);
    errorBox.textContent = error;
    errorBox.hidden = !error;
    form.elements.count.min = s.mode === 'teams' ? 2 : 1;
    d.querySelector('#bs-goal').hidden = s.mode !== 'teams';
    d.querySelector('#bs-team-hint').hidden = s.mode !== 'teams';
    d.querySelector('#bs-grid-hint').textContent = s.size === 5 ? '24 nummer och en fri mittruta.' : numberCount(s.size) + ' nummer på varje bricka.';
    const n = Math.ceil(s.count / s.perPage);
    d.querySelector('.bs-pages').textContent = error ? '' : s.count + (s.count === 1 ? ' bricka' : ' brickor') + ' på ' + n + (n === 1 ? ' sida.' : ' sidor.');
    save.disabled = print.disabled = Boolean(error);
    confirmBox.hidden = !pending;
    print.hidden = Boolean(pending);
    form.querySelector('.bs-columns').inert = Boolean(pending);
    back.textContent = pending ? 'Tillbaka' : 'Avbryt';
    save.textContent = pending === 'print' ? 'Starta om och skriv ut' : pending === 'save' ? 'Starta ny omgång' : 'Spara';
    print.querySelector('span').textContent = different(baseline, s) ? 'Spara och skriv ut' : 'Skriv ut brickor';
    if (pending) confirmBox.scrollIntoView({ block: 'nearest' });
  }

  function apply(action) {
    const settings = read(form);
    if (!isValidSettings(settings)) { refresh(); return; }
    if (!pending && roundActive && !sameRound(baseline, settings)) {
      pending = action;
      refresh();
      save.focus();
      return;
    }
    const nextAction = pending || action;
    try {
      if (different(baseline, settings)) {
        onSave(settings);
        Object.assign(baseline, settings);
        roundActive = false;
      }
      if (nextAction === 'print') {
        const cards = printCards(settings, settings.mode === 'teams' ? getTeamCards?.() : undefined);
        onPrint?.(settings, cards);
      }
      d.close();
    } catch (err) {
      pending = null;
      refresh();
      errorBox.hidden = false;
      errorBox.textContent = err instanceof Error ? err.message : 'Det gick inte att förbereda utskriften.';
    }
  }
  form.addEventListener('input', refresh);
  form.addEventListener('submit', event => { event.preventDefault(); apply('save'); });
  print.addEventListener('click', () => apply('print'));
  d.querySelector('.bs-close').addEventListener('click', () => d.close());
  back.addEventListener('click', () => {
    if (!pending) { d.close(); return; }
    const previous = pending;
    pending = null;
    refresh();
    (previous === 'print' ? print : save).focus();
  });
  d.addEventListener('click', event => {
    if (event.target === d) {
      const r = d.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) d.close();
    }
  });
  d.addEventListener('close', () => {
    d.remove();
    if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
  }, { once: true });
  refresh();
  d.showModal();
  if (section === 'print') {
    d.querySelector('#bs-print-area').scrollIntoView({ block: 'nearest' });
    print.focus({ preventScroll: true });
  } else {
    d.querySelector('input[name="mode"]:checked').focus({ preventScroll: true });
  }
  return d;
}
