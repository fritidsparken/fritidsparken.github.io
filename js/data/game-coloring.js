// Each reference shares its outlines and dimensions with the printable drawing.
(() => {
  const base = './assets/coloring-originals-2026/spel/';
  const motifs = [
    ['fortnite-lama', 'Fortnite – laman och skattkistan'],
    ['roblox-obby', 'Roblox – hopp på hinderbanan'],
    ['mario-myntblock', 'Super Mario – myntet och frågeblocket'],
    ['blockbi', 'Minecraft – biet och blomman'],
    ['sonic-ring', 'Sonic – genom guldringen'],
    ['among-us-rymd', 'Among Us – kompisar i rymden'],
    ['animal-crossing-ostuga', 'Animal Crossing – stugan på ön'],
    ['fortnite-buss', 'Fortnite – Battle Bus bland molnen'],
    ['roblox-pizza', 'Roblox – pizzabagaren'],
    ['mario-slott', 'Super Mario – Peachs slott'],
    ['mario-kart', 'Mario Kart – redo på startlinjen'],
    ['minecraft-bygge', 'Minecraft – grisen i morotslandet'],
    ['raketfotboll', 'Rocket League – raketfotboll']
  ];

  for (const [id, title] of motifs) {
    const img = base + id + '.webp';
    mandalas.push({
      title, type: 'Spel', img, src: img,
      preview: base + id + '-preview.webp',
      reference: base + id + '-reference.webp',
      sourceLabel: 'Egen färgläggningsbild'
    });
  }
})();
