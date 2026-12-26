# Straffläggaren Nord

Originalgrafik för Fritidsparken. Spelet använder Three.js och Blender. Öppna den fristående HTML-filen i webbläsaren för spel utan server. På Fritidsparken anropas games/strafflaggaren/index.html som tidigare.

## Redigera grafiken

* Nord.blend är ett Blender-bibliotek. Hämta samlingen Nord • Match kit via File → Append → Collection. I tailor.py skapas plaggen med sammanhängande ärmhål, grenkonstruktion, veck och ledvikter. Kör med Blender i bakgrundsläge för att exportera kit.mjs. Skriptet skriver om filerna Nord.blend och kit.mjs.
* Huvud, fotbollsskor och sulor finns i blender-assets.mjs. Kör enbart build_assets.py i en ny, tom Blender-process med fabriksinställningar eftersom skriptet tömmer den aktiva scenen. Det skapar en redigerbar modell och en läsbar JS-export.
* De genererade bildtexturerna ligger som WebP i spelmappen. stands är läktaren, face är ansikte och hår, cloth innehåller tröja, shorts, gräs och hud. I surfaces.mjs kopplas material till bilderna. På skolplanen och stadsarenan används separata miljöer.
* players.mjs sköter leder, skottben, stödfot och tröjtryck. physics.mjs beräknar bollbana, målvaktsrörelser och kontaktpunkter med ett fysiksteg på 1/240 sekund. Kameran ligger i scene.mjs. Ljus och arenor finns i stadium.mjs.
* Under ljudinställningar finns källor för ljudeffekter och publik. Spelet har ingen bakgrundsmusik.

## Kontrollera från projektroten

```sh
node --test tests/strafflaggaren.test.mjs
node tests/rig-validation.mjs
```

Vid juluppdateringen provkördes reservrenderaren på dator i liggande och stående upplösning. WebGL-resultat för granskningsgrenen finns nedan; test på fysisk mobil återstår.

## Granskningsgren 26 december 2026

Utgångspunkt: `29ee39e48281461f96e07cf514f469a1862cf924`. Separat granskningsgren, inte en publicering.

- WebGL 2, Three.js r160 i headless Chromium/ANGLE med SwiftShader (CPU), inte reservrenderaren. Närbilder vid beredskap, hög och låg dykning, landning, uppresning och finalarenan. Dator och emulerade mobilvyer i 390 × 844 samt 844 × 390.
- `physics.mjs`: markstödet beräknas från de exporterade skonätens punkter och dubbar, med stöd för höft och lår. Kapsel längs handskens axel ersätter den stora sfären; en boll på väg bort räknas inte som en räddning utan impuls.
- `players.mjs`: mjukare viktning i shortsens gemensamma gren och justerad krage. `scene.mjs`: kontaktskuggor även vid målvaktens fötter. `stadium.mjs`: dämpad gräsfärg och starkare kontrast på finalarenan. Mörk läktarplatshållare för att undvika vit blixt innan bildtexturen laddats.
- `game.mjs`: bollens avspark (age=0) renderas och spelas in före första fysiksteget. `game.css`: separerad resultattavla på mobil, läsbara selectfält och pausikon.
- Resultat: 17/17 fysiktester, 795 riggposer med exakta handskkapseländpunkter, 1 113 poser med skinnade nät (inga markpenetrationer över 5 mm), 162 blandade vertices i målvaktens shorts. Hög/låg handskkontakt avleder bollen; mus gav mål och emulerat touchsvep gav räddning. Ingen JavaScript-pageerror i det lokala visuella testet; blockerade externa anrop kan synas i konsolen.
- Fysisk iPhone/Android och verklig GPU-prestanda återstår. WebGL med SwiftShader verifierar rendering och shaders, men inte mobilens drivrutiner, batteri, temperatur eller bildfrekvens. Animeringen är fortfarande procedurdriven och når inte en fotbollsstudios mocap- och hudkvalitet.

Från projektroten:

```sh
node --test tests/strafflaggaren.test.mjs
node tests/rig-validation.mjs
node tests/nord-ground-validation.mjs
# Separat terminal, från projektroten:
python -m http.server 8765 --bind 127.0.0.1
# Installera Playwright och Chromium vid behov:
# python -m pip install playwright && python -m playwright install chromium
python tests/nord-webgl-visual.py /tmp/nord-screenshots
# Eller ange CHROMIUM_EXECUTABLE=/path/to/chromium
```

Det visuella testet blockerar externa nätanrop (ingen produktionsstatistik eller externa ljudanrop) och sparar lokala skärmbilder. På fysisk enhet: kontrollera touch från boll till målyta, paus/fortsätt, rotation och säkra ytor, både målvakts- och skytteläge, repriser, alla arenor och WebGL-kontextförlust.
