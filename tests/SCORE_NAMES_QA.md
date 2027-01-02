# Rekordhallens smeknamn – integritet och moderering

- Servervalideringen är gemensam för `game-records` och `swing-scores`. Ett kontaktliknande namn ger HTTP 400 med `error: "nickname", reason: "contact"` **före** anropet till spar-RPC:n. Det tidigare felvärdet förblir kompatibelt med äldre klienter. Svaret återger inte den inskickade uppgiften.
- Kontaktkontrollen använder en separat jämförelsenyckel (NFKC, ignorerbara tecken, Unicode-siffror). Det sparade namnet har exakt samma NFC-normalisering och gräns på 1–20 grafem som tidigare.
- E-postliknande domäner efter @ (inklusive Unicode, mellanslag kring avgränsare och vanliga at/dot-varianter) samt minst sju decimalsiffror i följd eller med telefonliknande skiljetecken stoppas. Korta siffersekvenser, en dekorativ @, flera språk och emojis tillåts fortfarande.
- Ord- och rollmodereringen är oförändrad. Den befintliga listan kan ge falska positiva utslag för vissa legitima namn som innehåller förbjudna delord; en bred ändring av ordlistan utan separat granskning skulle också kunna släppa igenom kränkande namn.
- Kontaktfiltret är en heuristik: exempelvis kan långa spelar-ID:n eller årtal i telefonliknande format stoppas, medan mer avancerade omskrivningar av kontaktuppgifter kan passera. Det är inte en garanti mot alla former av personuppgifter.
- Ingen migration, läsfiltrering, omskrivning eller radering av befintliga rekord ingår. Alla testvärden är syntetiska. Befintliga eventuella kontaktuppgifter behöver en separat, försiktig inventering.

## Regressionstester

```sh
node --test tests/score-names.test.cjs tests/game-records.cjs
# Med Python Playwright och installerad Chromium:
python tests/score-names-ui.py
# Alternativt: CHROMIUM=/sökväg/till/chromium python tests/score-names-ui.py
```

API-testerna använder lokala RPC-dubblar. Webbläsartestet avlyssnar alla nätverksanrop och öppnar båda verkliga rekorddialogerna med fejkade API-svar. Det testar att ett kontaktfel visas, att spelaren kan rätta sitt namn utan att förlora resultatet och att tidigare rekord finns kvar.

## Vid en framtida publicering

Publicera klientändringarna och distribuera **båda** Edge Functions med den uppdaterade gemensamma `score-name.ts` som lokal fil bredvid respektive `index.ts`, enligt befintlig bundlingsmodell. `game-records` behöver även `rekord-banor.js`, och `swing-scores` behöver `physics.js`. Ändringen kräver ingen databasmigration. Kontrollera båda tjänsterna i en testmiljö innan produktionsdistribution.
