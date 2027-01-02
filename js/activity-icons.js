// The same activity always uses the same artwork on the home page, in lists
// and in search. Instruction photos belong to createPreview() and open().
const activityIcons = (() => {
  const aliases = new Map([
    ['how-to-draw','rita'],
    ['hinderbanan','hinderbana'],
    ['klippdockor-farglagg-och-klipp-ut','klippdockor']
  ]);
  const themed = new Map([
    ['toarullefigurer','peach'], ['parlmonster','lilac'], ['rita','sun'],
    ['hinderbana','sky'], ['minifigurscen','mint'], ['klippdockor','lilac'], ['farglagga','mint']
  ]);
  const variant = () => document.body.classList.contains('fp-neon') ? 'neon' : 'light';
  const src = key => themed.has(key)
    ? './assets/category-icons/' + key + '-' + variant() + '.webp'
    : './assets/activity-icons/' + key + '.webp';

  function describe(title) {
    const slug = rastActivitySlug(title);
    const key = aliases.get(slug) || slug;
    const tone = themed.get(key) || activityIconTone(key);
    return {key, tone, path:src(key)};
  }

  function image(title, className = '') {
    const {key, tone, path} = describe(title);
    return `<img class="${className ? className + ' ' : ''}fp-activity-icon" data-activity-icon="${key}" data-icon-tone="${tone}" src="${path}" loading="lazy" decoding="async" alt="">`;
  }

  let previous = variant();
  function syncTheme() {
    if (previous === variant()) return;
    previous = variant();
    for (const img of document.querySelectorAll('img.fp-activity-icon')) {
      const key = img.dataset.activityIcon;
      if (themed.has(key)) img.src = src(key);
    }
  }
  return {image, describe, syncTheme};
})();
