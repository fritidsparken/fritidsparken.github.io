/* Shared active visitor time and site likes. */
(()=>{'use strict';
// A game in an iframe reports its own activity, but its parent owns site time.
if (window.self !== window.top || window.fpVisitorTimeStarted) return;
window.fpVisitorTimeStarted = true;
const gamePage = /^\/(games\/|ansiktsloppan(?:\/|$))/.test(location.pathname);
const url='https://bglrvlswqsuahqyytvny.supabase.co/rest/v1/rpc/',key='sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw';
const channel = 'fp-time-leader';
const period = 30000;
const lastTickKey = 'fp-time-last-tick';
let total = null, timer = null, busy = false, lastTick = 0;
let session = globalThis.crypto?.randomUUID?.();
try {
  const key = 'fp-time-session-' + Math.floor(Date.now()/86400000);
  const existing = localStorage.getItem(key);
  if (existing) {
    session = existing;
    lastTick = Number(sessionStorage.getItem(lastTickKey)) || 0;
  } else if (session) localStorage.setItem(key,session);
} catch { /* A page-local session still works without browser storage. */ }
function mount() {
  const search = document.querySelector('.fp-visitor-tools .std-header-search');
  if (!search) return;

  if (!document.getElementById('fpVisitorTime')) {
    const el = document.createElement('div');
    el.id = 'fpVisitorTime';
    el.className = 'fp-visitor-time';
    el.title = 'Ungefärlig sammanlagd tid i synliga flikar, från att mätningen aktiverades.';
    el.innerHTML = '<span aria-hidden="true">◷</span><div><small>Tid tillsammans</small><strong></strong></div>';
    search.before(el);
    render();
  }
  mountSiteLike(search);
}

function render() {
  const el = document.querySelector('#fpVisitorTime strong');
  if (!el) return;

  let value = '– dagar · – timmar';
  if (total !== null) {
    const totalHours = Math.floor(total / 3600);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    value = `${days.toLocaleString('sv-SE')} ${days === 1 ? 'dag' : 'dagar'} · ${hours} ${hours === 1 ? 'timme' : 'timmar'}`;
  }
  if (el.textContent !== value) el.textContent = value;
}
async function requestCounter(name, body = {}) {
  const response = await fetch(url + name, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error('Counter unavailable');
  return response.json();
}

async function rpc(name, body) {
  const seconds = await requestCounter(name, body);
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) throw Error('Invalid total');
  total = seconds;
  render();
}

const likeStorageKey = 'fp-site-like-browser';
const likeNumber = new Intl.NumberFormat('sv-SE');
let siteLike = { total: null, liked: false };
let likeRead = 0;
let savingLike = false;
let likeError = false;

function mountSiteLike(search) {
  if (document.getElementById('fpSiteLike')) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'fpSiteLike';
  button.className = 'fp-site-like';
  button.setAttribute('aria-label', 'Gilla Fritidsparken');
  button.setAttribute('aria-describedby', 'fpSiteLikeStatus');
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 1 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg><span class="fp-site-like-count"></span><span id="fpSiteLikeStatus" class="fp-site-like-status" role="status"></span>';
  button.addEventListener('click', addSiteLike);
  search.before(button);
  renderSiteLike();
}

function renderSiteLike() {
  const button = document.getElementById('fpSiteLike');
  if (!button) return;

  const count = siteLike.total === null ? '–' : likeNumber.format(siteLike.total);
  const countLabel = siteLike.total === null ? 'Räknaren laddas' : `${count} ${siteLike.total === 1 ? 'gillning' : 'gillningar'}`;
  const status = likeError ? 'Kunde inte spara gillningen. Försök igen.' : countLabel;
  button.setAttribute('aria-pressed', String(siteLike.liked));
  button.setAttribute('aria-disabled', String(savingLike || siteLike.liked));
  button.setAttribute('aria-busy', String(savingLike));
  button.toggleAttribute('data-error', likeError);
  button.title = likeError ? status : siteLike.liked ? 'Du har gillat Fritidsparken' : 'Gilla Fritidsparken';
  const counter = button.querySelector('.fp-site-like-count');
  const message = button.querySelector('.fp-site-like-status');
  if (counter.textContent !== count) counter.textContent = count;
  if (message.textContent !== status) message.textContent = status;
}

function savedLikeId() {
  try { return localStorage.getItem(likeStorageKey); } catch { return null; }
}

async function requestSiteLike(body) {
  const state = await requestCounter('fp_site_like', body);
  if (!Number.isSafeInteger(state?.total) || state.total < 0 || typeof state.liked !== 'boolean') {
    throw Error('Invalid like counter');
  }
  return state;
}

async function refreshSiteLike() {
  if (savingLike || document.hidden) return;
  const read = ++likeRead;
  try {
    const state = await requestSiteLike({ p_browser_id: savedLikeId() });
    if (read !== likeRead) return;
    siteLike = state;
    if (state.liked) likeError = false;
    renderSiteLike();
  } catch {
    // Keep the last confirmed count if the connection is unavailable.
  }
}

async function addSiteLike() {
  if (savingLike || siteLike.liked) return;
  savingLike = true;
  likeRead++;
  likeError = false;
  renderSiteLike();
  try {
    let browserId = savedLikeId();
    if (!browserId) {
      browserId = crypto.randomUUID();
      localStorage.setItem(likeStorageKey, browserId);
    }
    siteLike = await requestSiteLike({ p_browser_id: browserId, p_liked: true });
  } catch {
    likeError = true;
  } finally {
    savingLike = false;
    renderSiteLike();
  }
}

async function tick() {
  if (document.hidden || busy || !session) return;
  busy = true;
  async function send() {
    if (document.hidden) return;
    const sentAt = Date.now();
    await rpc('fp_tick', {p_session:session});
    lastTick = sentAt;
    try { sessionStorage.setItem(lastTickKey,String(sentAt)); } catch {}
  }
  try {
    if (navigator.locks) {
      await navigator.locks.request(channel,{ifAvailable:true},lock => lock && send());
    } else await send();
  } catch {
    const el = document.getElementById('fpVisitorTime');
    if (el) el.title = 'Tidsmätaren är inte tillgänglig just nu.';
  } finally { busy = false; }
}
function stop() {
  clearTimeout(timer);
  timer = null;
}
function pulse() {
  timer = null;
  if (document.hidden) return;
  timer = setTimeout(pulse,period);
  tick();
}
function start() {
  if (document.hidden) return stop();
  if (timer !== null || !session) return;
  // Continue the same 30-second interval across page changes in this tab.
  const elapsed = Date.now() - lastTick;
  if (lastTick && elapsed >= 0 && elapsed < period) {
    timer = setTimeout(pulse,period - elapsed);
  } else pulse();
}
document.addEventListener('visibilitychange',start);
addEventListener('pageshow',start);
addEventListener('pagehide',stop);
start();

// Game pages need only a heartbeat. Avoid observing their changing DOM or
// fetching likes and header totals that are never displayed there.
if (gamePage) return;
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});
mount();
rpc('fp_read_time').catch(()=>{});
document.addEventListener('visibilitychange', refreshSiteLike);
addEventListener('pageshow', event => { if (event.persisted) refreshSiteLike(); });
refreshSiteLike();
})();
