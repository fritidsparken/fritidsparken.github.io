/* Category links open real pages. In portrait, start at the actual selection
   below the banner and category grid, after the leaderboard has moved into place. */
(() => {
  'use strict';
  if (self !== top || location.hash || location.pathname.replace(/index\.html$/, '') === '/') return;
  const navigation = performance.getEntriesByType('navigation')[0];
  if (navigation && navigation.type !== 'navigate') return; // Browser owns back/reload positions.
  const query = new URLSearchParams(location.search);
  if (['motiv', 'model', 'spel', 'aktivitet', 'verktyg', 'embedded'].some(key => query.has(key))) return;

  document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => {
    if (!matchMedia('(orientation: portrait)').matches || scrollY > 0) return;
    const target = document.querySelector('.std-results-heading:not([hidden]), #home:not([hidden]) #browse, .gallery-heading, main > .game-list');
    if (!target?.getClientRects().length || document.querySelector('dialog[open]')) return;
    const header = document.querySelector('.std-header, #top, .site-header');
    const fixed = header && ['fixed','sticky'].includes(getComputedStyle(header).position);
    // The catalog and drawing grid already have top padding. Scrolling flush
    // keeps the previous row and the Neon navigation out of the viewport.
    const spacing = target.matches('.std-results-heading, #browse') ? 0 : 10;
    const offset = (fixed ? header.getBoundingClientRect().height : 0) + spacing;
    const y = target.getBoundingClientRect().top + scrollY - offset;
    if (y > 0) window.scrollTo({top:y, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }), {once:true});
})();
