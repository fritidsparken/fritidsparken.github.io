const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('activity cards have matching, local WebP icons in both themes', () => {
  let neon = false;
  const mounted = [];
  const document = {
    body: {classList: {contains: name => name === 'fp-neon' && neon}},
    querySelectorAll: () => mounted
  };
  const ctx = vm.createContext({document});
  for (const file of ['js/data/activities.js', 'js/data/catalogs.js']) {
    vm.runInContext(read(file), ctx);
  }
  const site = read('js/site.js');
  const section = (start, end) => site.slice(site.indexOf(start), site.indexOf(end, site.indexOf(start)));
  vm.runInContext(read('js/activity-icons.js'), ctx);
  vm.runInContext(section('const funTools=', 'let funTool='), ctx);
  const {activityIcons, titles} = vm.runInContext(`({
    activityIcons,
    titles: [...activities, ...halloweenCrafts, ...christmasCrafts].map(a=>a[2])
      .concat(gymGames.map(g=>g.name), funTools.map(t=>t.name), ['How to Draw','Hinderbana'])
  })`, ctx);
  function card(title) {
    const html = activityIcons.image(title);
    const src = html.match(/src="([^"]+)"/)[1];
    const activityIcon = html.match(/data-activity-icon="([^"]+)"/)[1];
    assert.match(src, /^\.\/assets\/(?:category|activity)-icons\/[a-z0-9-]+\.webp$/);
    const file = path.join(root, src);
    assert.ok(fs.existsSync(file), 'Missing artwork for ' + title + ' at ' + src);
    assert.equal(fs.readFileSync(file).toString('ascii', 8, 12), 'WEBP');
    return {dataset:{activityIcon}, src};
  }
  mounted.push(...titles.map(card));
  for (const useNeon of [true, false]) {
    neon = useNeon;
    activityIcons.syncTheme();
    const paths = mounted.map(img => img.src);
    assert.deepEqual(paths, [...titles.map(title => card(title).src)]);
    assert.equal(paths[titles.indexOf('Hinderbana')], paths[titles.indexOf('Hinderbanan')]);
    assert.ok(paths[titles.indexOf('How to Draw')].endsWith(neon ? 'rita-neon.webp' : 'rita-light.webp'));
  }
});
