# Aktivitetsstatistik – granskning 2026-12-26

Bas: `main` vid `29ee39e48281461f96e07cf514f469a1862cf924`. Ursprunglig granskning av `55bc66f797498911bc1f041ca9a215df10a49688` uppdaterades mot Stockholmsbanans parallella commit utan att ändra dess spelkod. Produktionsmiljön har endast lästs.

## Före ändringen

- Spelhubben har 32 spel (29 egna spelsidor, 3 riktiga inline-spel). Statistikregistret har 25 spel och 7 övriga aktiviteter. 7 spel saknas i frontend och i Edge Function: Fjällglöd, NOVA, Tivolibingo, Hemlyckan, Midnight Motor Syndicate, Min matbutik, Högtryckstvätten.
- Supabase Edge Function `activity-stats`, version 3, har bara 25 tillåtna aktivitets-ID:n. Ytterligare 7 spel finns i frontendregistret och laddar statistikfilen, men avvisas av Edge Function: Pingis Legends, Monster Truck Legends, Construction Legends, RIFT ATV, Cat Escape, Billiards och Formula Legends.
- Moon och cave (The Lost World) har egna spel-HTML utan statistik. Skateparkens parksida har redan en statistikmodul. `skogsdrift` är en omdirigering till `midnight-syndicate`, inte ett eget spel.
- Direktbesök räknas av spelsidan, men äldre iframe-spel räknas på föräldrasidan. Tangent- och pekhändelser inne i iframe når inte förälderns aktivitetsmätare, vilket kan ge för kort tid eller felaktiga öppningar vid omdirigering.
- Befintlig klient skickar `tick` när fliken tappar fokus, men servern har ingen uttrycklig paus. En senare tick kan därför inkludera tid i en dold/inaktiv flik. Servern ignorerar dessutom intervall under 5 s; samma session kan öppnas igen efter 10 s.
- Topplistan sorteras efter öppningar, därefter sekunder; Supabase RPC läser senaste 30 kalenderdagar i Europe/Stockholm. Det bibehålls. Öppningar visas i länkens titel, tid fortsatt i etiketten.

## Efter ändringen

- 32/32 spel registrerade; 39/39 aktivitets-ID:n i Edge Function (32 spel + 7 övriga aktiviteter).
- 29 egna spelsidor, 3 verkliga inline-spel. Dessutom de 3 spelbara undersidorna moon, cave och parker. Varje sida har en statistikmodul; omdirigeringen har ingen.
- Äldre meny-ID:n (t.ex. `kart`, `penalty`, `skogsdrift`) har en tydlig kanonisk koppling. Länkarna använder spelhubbens faktiska URL eller iframe-spelsida, och de 3 inline-spelen öppnas via spelmenyn. Alla 32 omslagsbilder finns i det granskade Git-trädet.
- En visit får en slumpmässig, icke beständig UUID. Öppning sker när spelvyn är synlig, fokuserad och aktiv. Efter 30 s skickas tick; efter 90 s utan input, när fliken döljs eller fokus förloras, pausas den. Återkomst återställer serverns klocka utan ny öppning. Att lämna spelet skickar stop. En omladdning/ny spelvy är en ny öppning; detta är inte unika besökare eller ett exakt mått på aktiv 3D-speltid.
- Iframe-spel mäts i själva spelramen, om den är same-origin och förälderns hub har aktiverat detta. Inline-spel mäts i föräldern.
- Högst 30 s per serverevent, faktiska hela sekunder även under 5 s, idempotent open för en levande session, och pause/resume för att inte räkna dold tid. Misslyckad öppning återförsöks med samma ID. Ingen ny persondata, cookie eller persistent lokal lagring.
- Nätavbrott, stängning av webbläsaren och timer-throttling kan fortfarande göra tid kortare eller ge ett begränsat fel; keepalive är best effort. Historisk data som aldrig togs emot kan inte återskapas.

## Supabase – läskontroll

- Projektet `fritidsparken` är ACTIVE_HEALTHY.
- `fp_activity_private.daily_counts` har öppningar och sekunder; `sessions` har kortlivade sessioner. 24 aktivitets-ID:n hade historisk statistik vid kontrollen. Inget av de 14 saknade/tillåtelselisteblockerade spelen hade lagrade rader.
- `fp_activity_leaderboard()` gav 24 aggregerade rader för de senaste 30 dagarna. Tillgång till leaderboard och event-RPC är begränsad till service_role (anon/authenticated har inte EXECUTE). RLS är aktiv i privata tabeller. Säkerhetsrådgivaren visar även separata varningar för de befintliga visitor-time-RPC:erna `fp_read_time` och `fp_tick`; dessa är utanför denna ändring. Performance/health rapporterade inga lints.
- JWT-kontroll är aktiverad i befintlig Edge Function; CORS-origin är https://fritidsparken.se. Detta bibehålls. Service-role-nyckeln hämtas från servermiljön, aldrig i klientscriptet. Den befintliga publika anon-JWT:n behålls.
- Edge-loggarna för senaste dygnet vid avläsningen visade 155 lyckade POST (200), 52 avvisade POST (400), 33 lyckade GET (200) och 173 preflight (204). Cirka 25 % av POST-anropen gav 400; loggaggregatet avslöjar inte vilka spel eller exakt felorsak, så samtliga 400 ska inte automatiskt tillskrivas tillåtelselistan.
- Ingen skrivning, deploy eller syntetisk statistik i produktion.

## Regressionstester

```sh
node --test tests/activity-stats.test.cjs
```

14 tester godkända mot Git-källorna i en lokal granskningskopia. Testerna kör riktiga frontendkällor i ett simulerat webbläsar-API samt Edge Function med mockad RPC. De kontrollerar alla 32 menyval, samtliga canonical ID:n, 39 tillåtna ID:n, skripttaggar, länkar, iframe/inline-ägarskap, öppningar, tick, pause/resume, stop, BFCache, nätfel, sortering och Edge-validering. Kompletta jättestora spelsidor (Monster Truck, Construction Legends och RIFT ATV) kontrollerades också separat mot Git. Inga fullständiga spelsessioner i en riktig webbläsare eller verkliga produktions-POST:ar har körts.

`tests/activity-stats-db.test.sql` är en transaktionsbaserad integrationstest för lokal/staging-PostgreSQL: en öppning, 55 s inklusive max 30 s per event, dold tid ej räknad, sessionstädning och RPC-rättigheter. Den måste köras på staging efter att SQL-filen applicerats, eftersom det inte finns någon lokal Postgres i granskningsmiljön. Testet rullar tillbaka sin syntetiska statistik.

## Rekommenderad driftsättningsordning (inte utförd)

1. Ta backup av nuvarande Edge Function v3 och definitionen av `fp_activity_event`. Applicera gransknings-SQL `supabase/activity-stats.sql` i staging först (lägg till `is_active`, uppdatera RPC med oförändrade argument och service-only ACL).
2. Kör SQL-testet i staging, kontrollera RLS/ACL och leaderboard. Deploya `supabase/functions/activity-stats/index.ts` som `activity-stats` med JWT-verifiering fortsatt aktiverad. Först SQL, sedan Edge Function för bakåtkompatibilitet.
3. Kör frontendtesterna och testa två nya spel + ett iframe-spel och ett inline-spel manuellt på en staging-origin med motsvarande CORS-konfiguration. Kontrollera Network: open, tick, pause, resume, stop (HTTP 200). Staging/CORS ska inte utvidgas i produktionsfunktionen.
4. Efter godkännande: gör motsvarande backenduppdatering i produktion, sedan merge frontend till main. Befintliga klienter med gamla javascriptversioner fortsätter att kunna skicka open/tick/stop. Cacheade sidor kan använda äldre script tills cache förfaller.
5. Kontrollera aggregerad statistik efter ett verkligt besök (inga påhittade produktionsöppningar), samt länkarna. Vid rollback återställ frontend, sedan Edge Function, sedan gamla RPC-definitionen; kolumnen kan lämnas kvar ofarligt. Ta aldrig bort befintlig statistik.

Observera: den publika Edge Function är avsiktligt tillgänglig med anonym nyckel. Detta är inte manipulationssäker statistik; eventuell rate limiting, botfiltrering och separat härdning av visitor-time hör till ett senare uppdrag.

## Automatisk statistik för framtida spel

GitHub Pages kör nu `tools/activity-stats/build-registry.cjs` före publicering. Bygget läser spelhubbens katalog och hittar även egna spelkataloger under `games/`. Statistikregistret (JS) och en publik, validerbar lista över kanoniska spel-ID:n (`activity-games.json`) genereras automatiskt. Spelens HTML får exakt en statistikmodul och en versionerad registry-modul; omdirigeringar och rena kredit-/referenssidor registreras inte.

Edge Function accepterar framtida spel från den publicerade listan via den fasta, betrodda webbplatsadressen. Ingen manuell Edge Function-deploy eller separat statistiklista behövs för nya spel. Befintliga ID:n har en bakåtkompatibel fallback; ny okänd ID:n blockeras om listan inte går att läsa. Manifestet cachas per instans i upp till en minut. Nya spel följer samma vanliga katalogstruktur: giltig spelmapp under `games/` (eller inline-modul i spelhubben). Lägg spelet i spelhubben för att använda dess titel, ikon och menyväg; även olistade spelsidor med giltig spelmapp upptäcks.

Bygget kör båda regressionssviterna före uppladdning. 19 tester har godkänts, inklusive ett framtida spel utan statistiktagg, ett olistat spel, inline-spel, deduplicering, okända ID:n och felaktigt/otillgängligt manifest. Testgenererad statistik når aldrig produktionen. Totalt 32 spel och 34 HTML-sidor hittades i nuvarande katalog (inkl. start- och verktygssida).

Vid produktionsaktiveringen kördes SQL-testet inuti en återställd deltransaktion i samma SQL-migrering, med rollen `service_role`. Kontrollen efteråt bekräftade noll QA-rader i statistik- och sessionstabeller, bibehållen service-only RPC-rättighet och fungerande leaderboard. Det tidigare dokumenterade staging-steget ersattes därmed av transaktionstestet utan bestående testdata.
