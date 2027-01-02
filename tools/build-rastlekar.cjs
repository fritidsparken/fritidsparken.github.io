const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

const root = path.join(__dirname, '..');
const origin = 'https://fritidsparken.se';
const categoryPath = '/rastlekar/';
const source = readFileSync(path.join(root, 'js/data/activities.js'), 'utf8');
const games = runInNewContext(`${source}\nactivities.filter(activity => activity[1] === 'Rast').map(activity => ({
  name: activity[2],
  description: activity[3],
  duration: activity[4],
  steps: activity[5],
  cover: activity[7] || rastActivitySlug(activity[2]) + '.svg',
  icon: rastActivityIcon(activity[2]),
  tone: activityIconTone(rastActivitySlug(activity[2])),
  slug: rastActivitySlug(activity[2])
}));`);

const urls = games.map(game => `${categoryPath}${game.slug}/`);
if (!games.length || games.some(game => !game.slug) || new Set(urls).size !== urls.length) {
  throw new Error('Rastlekarna måste ha unika adresser.');
}

const escapeHtml = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function writePage(url, title, description, content, image) {
  const canonical = `${origin}${url}`;
  const directory = path.join(root, url.slice(1));
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, 'index.html'), `<!doctype html>
<!-- Skapad med node tools/build-rastlekar.cjs -->
<html lang="sv">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="sv_SE">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
${image ? `  <meta property="og:image" content="${origin}${escapeHtml(image)}">\n` : ''}  <link rel="icon" href="/assets/fritidsparken-logo.jpg" type="image/jpeg">
  <link rel="stylesheet" href="/rastlekar/rastlekar.css${url === categoryPath ? '?v=aktivitetsikoner-20270102-2' : ''}">
${url === categoryPath ? '  <link rel="stylesheet" href="/css/activity-icons.css?v=aktivitetsikoner-20270102-2">\n  <script defer src="/js/category-scroll.js?v=20261231-1"></script>\n' : ''}</head>
<body>
  <header class="site-header">
    <a href="/"><img src="/assets/fritidsparken-logo.jpg" width="36" height="36" alt=""> Fritidsparken.se</a>
  </header>
  <main>
${content}
  </main>
</body>
</html>
`);
}

const categoryTitle = 'Rastlekar för barn på skolgården | Fritidsparken';
const categoryDescription = 'Hitta rastlekar för skolgården och fritids. Välj en lek och se hur lång tid den tar och hur ni gör steg för steg.';
writePage(categoryPath, categoryTitle, categoryDescription, `    <h1>Rastlekar</h1>
    <p class="intro">${categoryDescription}</p>
    <ul class="game-list" role="list">
${games.map((game, index) => `      <li><a href="${urls[index]}">
        <img class="fp-activity-icon" data-activity-icon="${game.slug}" data-icon-tone="${game.tone}" src="${escapeHtml(game.icon)}" width="288" height="288" alt="" loading="lazy" decoding="async">
        <span><strong>${escapeHtml(game.name)}</strong><small>${escapeHtml(game.duration)}</small></span>
      </a></li>`).join('\n')}
    </ul>`);

games.forEach((game, index) => {
  const image = `/assets/rast/${game.cover}`;
  // The activity catalog authors inline source and license links in the steps.
  const steps = game.steps.map(step => `            <li>${step}</li>`).join('\n');
  writePage(urls[index], `${game.name} – rastlek | Fritidsparken`, game.description, `    <nav aria-label="Brödsmulor"><a href="/">Startsida</a> <span aria-hidden="true">›</span> <a href="${categoryPath}">Rastlekar</a></nav>
    <article>
      <h1>${escapeHtml(game.name)}</h1>
      <p class="intro">${escapeHtml(game.description)}</p>
      <p class="duration">Tid: ${escapeHtml(game.duration)}</p>
      <div class="instructions">
        <div>
          <h2>Så gör ni</h2>
          <ol>
${steps}
          </ol>
        </div>
        <img src="${escapeHtml(image)}" alt="" decoding="async">
      </div>
    </article>
    <p><a href="${categoryPath}">Se alla rastlekar</a></p>`, /\.webp$/i.test(image) ? image : null);
});

const sitemapPath = path.join(root, 'sitemap.xml');
const sitemap = readFileSync(sitemapPath, 'utf8');
const existingRoutes = /^ *<url><loc>https:\/\/fritidsparken\.se\/rastlekar\/[^<]*<\/loc><\/url>\r?\n/gm;
const sitemapEntries = [categoryPath, ...urls].map(url => `  <url><loc>${origin}${url}</loc></url>`).join('\n');
writeFileSync(sitemapPath, sitemap.replace(existingRoutes, '').replace('</urlset>', `${sitemapEntries}\n</urlset>`));
