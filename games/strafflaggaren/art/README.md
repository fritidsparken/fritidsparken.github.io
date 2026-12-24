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

Provkört med reservrenderaren på dator i liggande och stående upplösning. En riktig WebGL-körning och test på fysisk mobil återstår.
