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
    ['raketfotboll', 'Rocket League – raketfotboll'],
    ['roblox-skate', 'Roblox – skateboard på rampen'],
    ['slemfarm', 'Slemfarmen – jordgubbsfesten'],
    ['minecraft-axolotl', 'Minecraft – axolotlen i undervattensgrottan'],
    ['fall-guys-krona', 'Fall Guys – hoppet mot kronan'],
    ['fruktpussel-vattenmelon', 'Suika Game – vattenmelonen och fruktkompisarna'],
    ['fortnite-quad', 'Fortnite – fyrhjulingen över sanddynen'],
    ['dansmatta-rytmspel', 'Rytmspel – dansmattan'],
    ['stardew-hons', 'Stardew Valley – hönan och kycklingen'],
    ['splatoon-blackfisk', 'Splatoon – bläckfisken och färgstänket'],
    ['zelda-kruka', 'Zelda – rupierna i skattkistan'],
    ['roblox-rymdpilot', 'Roblox – rymdpiloten och raketen'],
    ['geometry-dash-kubhopp', 'Geometry Dash – kubhoppet'],
    ['minecraft-gruvvagn', 'Minecraft – gruvvagnen med smaragder'],
    ['fall-guys-vippbrada', 'Fall Guys – balans på gungbrädan'],
    ['pacman-labyrint', 'Pac-Man – körsbären i labyrinten'],
    ['fortnite-peely', 'Fortnite – Peely dansar'],
    ['sonic-loop', 'Sonic – loopen vid palmen'],
    ['stardew-skord', 'Stardew Valley – skörd vid fågelskrämman'],
    ['splatoon-roller', 'Splatoon – färgrollern'],
    ['zelda-korok', 'Zelda – koroken med kotten'],
    ['roblox-dj', 'Roblox – DJ vid skivspelarna'],
    ['portalpokalen', 'Äventyrsspel – pokalen vid målportalen'],
    ['minecraft-drake', 'Minecraft – enderdraken och kristallen'],
    ['rocket-malvakt', 'Rocket League – räddningen i krysset'],
    ['pacman-spoken', 'Pac-Man – spöken i arkadhallen'],
    ['fortnite-glidare', 'Fortnite – regnbågsglidaren'],
    ['among-us-tradgard', 'Among Us – rymdväxthuset'],
    ['animal-fiske', 'Animal Crossing – fiskelycka på bryggan'],
    ['tetris-torn', 'Tetris – det växande tornet'],
    ['donkey-tunna', 'Donkey Kong – tunnan på djungelbron'],
    ['roblox-veterinar', 'Roblox – veterinären och valpen'],
    ['mario-kart-banan', 'Mario Kart – bananskalet och det gröna skalet'],
    ['minecraft-portal', 'Minecraft – portalen och svamparna'],
    ['rocket-pokal', 'Rocket League – vinnarpokalen'],
    ['sackboy-somnad', 'LittleBigPlanet – ett hjärta av tyg'],
    ['fortnite-durrburger', 'Fortnite – Durr Burger'],
    ['terraria-kristallgrotta', 'Terraria – kristallgrottan'],
    ['animal-fossil', 'Animal Crossing – fossilfyndet på ön'],
    ['tetris-raket', 'Tetris – blockraketen'],
    ['astrobot-manen', 'Astro Bot – ett skutt på månen']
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
