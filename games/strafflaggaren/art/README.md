# Straffläggaren Pro – grafik och rigg
Original, Blender 5.2 / Three.js r160. Inga EA-modeller, loggor, arenamodeller eller animationer.

- Blender-export: huvud, fotbollssko och sula. Resten av den existerande skinnade riggen vidareutvecklas i Three.js.
- Kör Blender-skriptet i en separat fabriksstartad session. Det rensar den sessionens scen och skriver en .blend samt JS-export. 
- Match, träning och målvaktsträning använder samma ursprungliga sparstruktur, poäng och kontroller.
- Målvaktens kinematik delar funktion med fysiken. Glove centres verifierade mot de faktiska Three.js-benen med 795 pose samples.
- Kicken kontaktar bollen vid launch; kamera, ljus, gräs, publik, skuggor och nät justerade.

## Tester
node --test tests/strafflaggaren.test.mjs
node tests/rig-validation.mjs

WebGL/visuell och mobilgranskning återstår innan publicering. Lokala server- och webbläsarprocesser kunde inte startas i den aktuella arbetsmiljön.
