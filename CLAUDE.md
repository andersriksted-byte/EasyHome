# easyHome – arbejdsregler

Familie-dashboard (web-app på GitHub Pages) til en touchskærm/iPad på væggen. Brugeren skriver dansk; al tekst i app'en er på dansk.

## Ved HVER ændring der sendes op (push til main)
1. Hæv `APP_VERSION` i `updater.js` (1.2.0 → 1.3.0 for nye funktioner, 1.2.1 for rettelser).
2. Sæt samme nummer i `"version"` i `version.json`, og tilføj en ny note ØVERST i `"notes"`:
   `{ "version", "date" (fx "25. november 2026"), "title" (kort, på dansk), "items" (2–4 korte punkter på dansk, skrevet til familien – ikke teknisk) }`.
3. Er der kommet en ny fil, så tilføj den til `"files"` i `version.json`.
4. Commit og push til `main` – UDEN at spørge først (brugerens ønske, dec. 2026: "du skal ikke spørge om opdateringer skal lægges op, bare gør det"). Fortæl brugeren i chatten: der kommer en besked "Ny opdatering klar" på skærmen inden for 2 minutter → tryk **Opdater** → "Det er nyt" viser ændringerne.

- Kør ALTID `node --input-type=module --check < app.js` (og se siden i browseren) før push – en `//`-kommentar midt i en linje har én gang slukket skærmen. Nødnet i index.html: sætter app.js ikke `window.__ehBoot` inden 20 sek., hentes filerne igen og siden genindlæses hvert minut.

## Prioritering (brugerens ønske)
- **Den store skærm går forud for alt andet.** Vægskærmen (Android-appen, styreskærmen) skal altid køre hurtigt og stabilt. Telefoner og Mac'er er sekundære: hellere langsommere eller færre funktioner på dem end noget, der belaster eller forsinker den store skærm.
- Hold serverens forbrug (Cloudflare KV, gratis grænse 100.000 læsninger/1.000 skrivninger om dagen) lavt, så den store skærm aldrig rammer loftet. Ingen hyppig polling; skjulte faner spørger ikke.

## Aftaler holdes (brugerens krav)
- Det, vi har aftalt, gælder, indtil brugeren selv ændrer det. Strider et nyt ønske mod en aftale, så sig det FØR du bygger: hvilken aftale det strider mod, og hvad konsekvensen bliver (fx "så ser kortet ens ud i alle tre temaer og matcher ikke de andre kort"). Lad brugeren vælge. Vælg aldrig stille.
- Et referencebillede bruges til opbygning og stemning – ikke til farver – medmindre brugeren udtrykkeligt siger andet (og så siges konsekvensen).

## Designsystem (Regelsæt, aftalt december 2026 – udgave E "luftig mosaik")
- Tre temaer: **Lys** (dag), **Mørk** og **Blå** (aften). Samme kort, knapper, tal og opbygning i alle tre – KUN farverne skifter. Alle farver kommer fra temaets værdier i `THEMES` (app.js: card, text, muted, track, accent, pastel1–3, batt, mus* …). Ingen faste farver i et kort, der ikke findes i temaet.
- Kort: temaets kortfarve, hjørner 28 (indre elementer 16), ingen mørke skygger (glød er tilladt, se nedenfor). Skrift Outfit.
- Ét stort tal pr. kort – resten småt.
- Områdefarver (pastel, pr. tema i THEMES): lys = gul/lime (pastel1), musik = mint/blå (pastel2 / mus*), aftaler = lavendel (pastel3), bil/energi = rav/fersken (pastel4, ægte pastel – også i de mørke temaer), vejr = himmelblå (pastel5), Aula = koral (pastel6, aftalt dec. 2026 – før delte Aula gul med EasyHome).
- **Kortets farve (`--ca`):** hvert kort har ÉN områdefarve, som bærer udtrykket (inspireret af bil-udklippet): spotlys i kortets farve bag hovedmotivet (dybde), det store tal i kortets farve (mørke temaer; i Lys står tallet i tekstfarve), bjælker med lysende spids, primærknap som blank knap i kortets farve med glød, sekundærknap og mærker som glas. Hovedmotivet (fx bilen) svæver frit med blød skygge – ingen boks.
- Tænd/sluk (hjørneknap) altid øverst til højre.
- **Glød (fast del af udtrykket, ændret december 2026):** Alt, der er aktivt eller vigtigt, lyser blødt i sin egen temafarve – det er det, der gør udtrykket levende. Gælder: tændte lys (pastel1), primærknap/stærk knap (strong), ladebjælke og andre fyldte bjælker (batt/elementets farve, med lysende spids), fremhævet felt (fx "Nu"), statusprikker (good/warn), afspil-knap (musBtn), aktivt menupunkt, valgte knapper/faner.
  - Lys-temaet: blød farvet glød (ca. 0 6px 18px, 35–45 % af farven). Mørk og Blå: kraftigere glød (ca. 50–65 %), fordi lys på mørk bund er det, der giver liv.
  - Gløden holdes tæt på elementet (højst ca. 10px ud) og inden for kortet – listerne klipper, og stor udvendig glød bliver firkantet dis på vægskærmen. Rum/rækker lyser indefra (forløb i fladen), ikke med stor udvendig glorie.
  - Bevægelse kun ved levende tilstand (lader, spiller): et lysskær, der glider, eller en prik, der pulserer.
  - Ingen faste farver: gløden laves altid af elementets temafarve (color-mix), så den skifter med temaet.
- **Faste knaphøjder (aftalt dec. 2026, brugerens ønske om konsistens):** små betjeningsknapper – filtre, chips, valgknapper (seg), vælgere (select), pile og opdatér – er 40px (`--h-ctl`); handlingsknapper (Book, Opdater, Gem osv.) er 48px (`--h-btn`). Nye knapper bruger variablerne i stedet for egne højder. Menuknapperne under fotohovedet (`.auh-tabs`) har samme størrelse på alle sider: 1/7 af bredden, samlet i midten.
- **Underfaner på en side (aftalt dec. 2026):** faner som Hold/Vaner/Fremskridt (Claus Sloth) og Aktiviteter/Beskeder (Holdsport, DBU KampKlar) står ØVERST på siden, centreret, som lige brede knapper (150px hver, `--h-ctl` høje) – og præcis samme sted, uanset hvilken fane der er valgt (lægges uden for den enkelte visning, så de ikke hopper). Filtre/chips står på linjen under, også centreret. Gælder alle nye sider med underfaner.
- Fælles byggeklodser: overskrift (`cardHead`), stort tal, mærke/chip, knap, bjælke, fremhævet felt. Nye kort bygges af dem, så kortene ligner hinanden.
- Forslag vises ALTID på en hel forside sammen med de kort, brugeren allerede har godkendt – i alle tre temaer – ikke kun kortet alene.

## Retning fremad (inspiration, december 2026)
Brugeren har vist AViiHub-dashboardet (Henrik Baron Vejrup) og "Vininvestoren"-siden som retning for både opbygning og design:
- **Skriftopsætning:** små, spærrede versal-etiketter i områdefarven over sektioner; store, lette tal med lille hævet enhed; overskrifter hvor slutningen skifter til accentfarven ("En kælder med **karakter.**").
- **Leg med farver:** farven bæres af skriften (ord, tal, etiketter) mere end af flader. I Lys-temaet skal pastellerne have en mørkere skrift-udgave for at kunne læses.
- **Stemningsskærme:** fx musik som pauseskærm (drejende plade, tyndt ur), fotokapitler, Mad med stort foto.
- Serif-tal (som i vinkælderen) er IKKE besluttet – Outfit gælder, indtil brugeren vælger andet.
- **Startside på vægskærmen (aftalt dec. 2026):** fem fotoknapper på tværs, uden numre (EasyHome → forsiden – adresse og husbillede ligger PRIVAT i indstillingerne (chapSub, chapImg1 = uploadet foto), aldrig i den offentlige kode; 02 Aula, 03 Sonos, 04 Madro, 05 Kalender og aktiviteter). Mørk og fotografisk – en bevidst undtagelse fra Regelsæt E, ligesom musik-pauseskærmen. Faste billeder i roden (chap1–5.jpg), valgt af brugeren. Vises ved start og når pauseskærmen lukkes (toner ind over 1 sek.). Kun på vægskærmen. Husikonet (forside) i sidemenuen åbner startsiden på vægskærmen; dashboardet nås via EasyHome-knappen.
- **Uden sidemenu (gennemført på vægskærmen dec. 2026):** Sidemenuen skal udgå. Trin 1: Aula, Sonos, Madro og Kalender (SOLO_PAGES) vises på vægskærmen uden sidemenu med en hjemknap øverst til venstre → startsiden. EasyHome (dashboard og dets sider) beholder sidemenuen, indtil de fire er tilpasset – den tilpasses til sidst.
- **Sidernes opbygning (valgt dec. 2026, først Aula):** fotohoved (samme billede som startsiden) med lille spærret etiket, stor titel og det vigtigste lige nu (tid i områdefarven), og under det en række firkantede knapper (ikon + navn + lille levende linje, rød ved noget nyt) som undermenu – knapperne overlapper bunden af fotohovedet som glas (valgt dec. 2026). Samme opbygning skal gå igen i Kalender og aktiviteter, Sonos og Madro – hver med sit billede og sin farve.
- **Madro på vægskærmen (valgt dec. 2026):** egen side i easyHome (ikke Madro-appen i en ramme): fotohoved (chap4 + Madros logo – ingen "I aften"-linje), knapper Madplan, Indkøb, Kogebog; farve pastel4 (fersken). Læser/skriver via madro.js (Firestore). "Åbn Madro" viser hele appen. Telefon/Mac viser stadig Madro-appen. Logoet bruges uændret (begge streger).
- **Kalender og aktiviteter på vægskærmen (dec. 2026):** fotohoved (chap5, lavendel/pastel3, "Næste: …") og knapper Overblik (næste 7 dage fra alle kilder), Kalender, To do, Holdsport, DBU KampKlar, Claus Sloth (træning) (kun tjenester der er slået til). To do/Holdsport/KampKlar/Træning er deres egne sider med samme top (KAL_GROUP). Sport/fodboldresultater hører IKKE til her (brugerens valg).
- **EasyHome på vægskærmen (dec. 2026):** fotohoved (husets private billede chapImg1, ellers chap1.jpg; etiket = chapSub; farve pastel1) og knapper Dashboard (den gamle forside – eget overblik), Lys, Vejret, Forbrug, Sport, Bil og trafik (én knap med underfanerne Tesla/Trafik – brugerens valg for at holde 7 knapper), Overvågning (EH_GROUP). Fuldt fotohoved også på Dashboard (brugerens valg). Siderne vises uden sidemenu; Indstillinger ligger i bunden. På Dashboard sidder "Rediger widgets" som en rund blyant-knap øverst til højre i fotohovedet (ingen knap-række over kortene); i redigering åbner "+" en dropdown med størrelse (Store/Mellem/Små) og alle widgets (alfabetisk, ✓/+), og ✓ afslutter.
- **Sidemenuen er fjernet på vægskærmen (dec. 2026):** lys/mørk, pauseskærm og sluk (hold 3 sek.) ligger i bunden til højre ved musikken. Øjet (hold skærmen tændt) ligger på pauseskærmen (dec. 2026). Telefon/Mac har stadig sidemenuen.
- **Fælles top på vægskærmen (aftalt dec. 2026):** startsiden og alle sider har samme top: hjemknap (på startsiden: åbner pauseskærmen), ur med dato, vejret og i højre side nedtælling (når en timer kører), mikrofon, klokke og tandhjul (Indstillinger) – `hdrHubRight()`.
- Billed-pauseskærmen har en Musik-knap, også når intet spiller (`phMusIdle`, `PHS.musPick`): den åbner musikpauseskærmen med afspilleren, så musikken kan startes derfra; Billeder går tilbage uden at ændre indstillingen.
- Pauseskærmens musik/billeder skiftes direkte på pauseskærmen (brugerens ønske: "nemt fra gang til gang") – samme valg som under Indstillinger → Pauseskærm.

## Stemme (aftalt dec. 2026)
- Vægskærmen har en mikrofon nederst (og på pauseskærmen) og i alle tekstfelter (diktér). Talegenkendelsen sker i Android-appen (op "listen").
- **Bekræftelse (ændret af brugeren dec. 2026):** stemmen viser altid, hvad den hørte, og en beskrevet handling. Er kommandoen tydelig (rum/lampe fundet, sikker match på musik), udføres den med det samme efter et kort "Udfører …" med Fortryd (1,5 sek.). Er den i tvivl, venter den på Udfør (ret teksten/fravælg/tal igen/annullér). Indkøb og madplan går altid gennem Madros rettevindue. Gælder alle nye stemmekommandoer (sæt `sure` på handlingen).
- Bekræftelsesvinduerne skal kunne bruges oven på pauseskærmen uden at lukke den.
- Pauseskærmen viser favoritholdenes, stjernemarkerede (settings.spStar) og fulgte spilleres kampe live (over knapperne; kun mens de spilles).
- Person ved døren (dec. 2026): UniFi-person/ring på de valgte kameraer (Indstillinger → Kameraer, settings.camPop; udgangspunkt kameraer med dør/indgang i navnet) viser det levende billede over alt i 30 sek.; tryk lukker, siden bagved er uændret.
- Jul (dec. 2026): når titel, kunstner eller playlistens navn handler om jul (`XMAS_RE`), daler sne på musikpauseskærmen (canvas `snowFall()`, halv opløsning) og juleoptrin i tilfældig rækkefølge (alle én gang pr. runde, aldrig samme to gange i træk – også efter genindlæsning, `xmPick()`; ca. 25 sek. pause mellem optrinene; `XMAS_SCENES` i `.pm-xs`, bevares når pladen skifter): julemanden i kanen under pladen, hvor en pakke falder ud undervejs (`SANTA_SVG`, `.pm-gift`), nisser med sneboldkamp, nisser der bygger snemand og selv sætter arme, øjne og gulerodsnæse på (derefter hat og halstørklæde), nisser der sætter juletræ op med lys, og en nisse klatrer op ad en stige og sætter stjernen på toppen, mens to andre nisser kommer ind med pakker og lægger dem under træet (`NIS_SCENE`; egne tegninger, kun transform/opacity). Brug unikke klassenavne i optrinene – vægskærmen kører `app-lite`, hvor `.app-lite .star` (vejret) er skjult; stjernen hedder derfor `.xstar`.
- Pauseskærmens knapper nederst (dec. 2026): Overblik (dagens overblik for familien – morgendagens, når dagens sidste aftale er gået i gang) · Opslagstavle · mikrofon · klokke · øje (hold tændt) – alle åbner oven på pauseskærmen.

## Designregler fra brugeren
- **Kort (widgets): oplæg før upload.** Når et kort laves eller ændres, gennemgås ALLE størrelser (mindst 1×1, 2×1, 1×2, 2×2, 3×1, 3×2 og de største, kortet kan få – dvs. alle fire former tiny/wide/tall/big), og hver størrelse får sin bedst mulige opstilling. Brugeren får skærmbilleder af kortet i alle størrelserne (gerne samlet på ét billede) sammen med besked om opdateringen, så der kan justeres bagefter. Der pushes uden at vente på godkendelse (ændret dec. 2026).
- Ændringer af indstillinger (steder, kilder, kalendere, forbindelser osv.) sker KUN under Indstillinger. Forsiden og de andre sider viser og styrer (fx afspil, skift sted med pile) – de har ingen "tilføj"- eller opsætningsknapper.
- To do-siden på vægskærmen (valgt dec. 2026): underfaner Opgaver | Faste opgaver; Opgaver er sorteret efter tid – Nu (for sent + i dag, alle typer, "Klaret i dag" overstreget nederst), Snart (næste 7 dage), Senere (foldet, inkl. uden dato); hvem-knapper med antal; "＋ Ny to do" åbner formularen.
- Undtagelse (brugerens ønske, dec. 2026): på To do-siden oprettes, rettes og slettes alle to do'er direkte – også gentagne og husets opgaver med frekvens (dag til hvert 2. år), hvem og næste gang. Indstillinger → To do kan blive som forslag/oversigt.
- Undtagelse (brugerens ønske, dec. 2026): på Opslagstavlen (Kalender og aktiviteter → Opslagstavle) sættes sedler og tegninger op, rettes (tryk på sedlen), placeres frit (hold og træk; x/y som brøkdel af tavlens bredde, `ord` = øverst; flad tegning uden slørede skygger) og tages ned direkte (× eller træk til papirkurven nederst) – også fra pauseskærmen (knap ved mikrofonen; lukkes med Luk-knappen nederst; 2 min uden berøring = gem og luk) (settings.board, deles mellem skærme; hvem + tidspunkt på hver seddel).
- Undtagelse (brugerens ønske, dec. 2026): på Lys-siden vælges festlysets lamper (settings.disco.macs; udgangspunkt Stue + Køkken) og tilstand (Farveskift/Puls). Festlys = Android-appens mikrofon (Disco.java, op "disco") styrer lamperne direkte over UDP; tændes/slukkes med diskokuglen på musikpauseskærmen, ved Sonos-afspilleren eller på Lys-siden, stopper selv efter 1 min uden musik, sætter lyset tilbage bagefter, holder pause når stemmen lytter. Mens det kører, viser musikpauseskærmen en drejende diskokugle i hjørnet i stedet for pladen (`.pm.disco .pm-ball`, tegnet på canvas i `discoBall()` ca. 20 gange i sek., kun mens festlyset kører) og diskolys (`.pm-dl` med ét canvas i halv opløsning, `discoLights()`: pletter og stråler fra kuglens midte, ca. 30 billeder/sek., samme omløbsretning som kuglen – ingen store drejende CSS-lag, de hakkede).
- Lys-panelet (dec. 2026): farvering (farve vælges rundt på ringen, midten viser lysstyrke og valg), forudindstillede hvide toner og vandret lysstyrkebjælke (`lyr-*`).
- Undtagelse (brugerens ønske, dec. 2026): podcasts søges, tilføjes og fjernes direkte på Sonos-siden under Podcasts (ikke længere i Indstillinger).
- Undtagelse (brugerens ønske): på Sport kan ligaer og sportsgrene vælges til og fra direkte på siden ("✎ Ligaer") – det er valgmuligheder for visningen, samme valg som under Indstillinger → Sport.
- Indstillinger er delt i faner efter emne (`SET_TABS` i app.js). Nye indstillinger lægges i den fane, de hører til.
- Tryk på et kort på Dashboard (ikke på dets knapper) åbner den side, kortet hører til (`W_PAGE` i app.js) – nye kort skal have en side i `W_PAGE`, hvis der findes en.
- Nye funktioner må ikke selv tilføje kort til forsiden. Kun brugeren vælger kort under "Tilpas forside".
- Forsiden er et gitter (rækkehøjden tilpasses skærmen; Store/Mellem/Små = 3/4/5 i bredden og 2/3/4 rækker i højden uden scroll, skaleret med zoom); kort har w×h (1–5 i bredden, 1–4 i højden; vælges i et 5×4-gitter). Kortene skaleres op til 1,4× på store skærme. Hvert kort SKAL udfylde sin form (brug `shapeKind`: tiny/wide/tall/big) – intet tomt hvidt rum, og intet indhold må skæres over (lister bruger `data-trim`, kalenderen `FIT` – kompakt visning og derefter scroll inde i kortet). Kortets størrelse er brugerens valg og må ALDRIG ændres automatisk.

- Strenge rammer for udseendet: alle kort bruger `cardHead(titel, højre)` – én linje i fast højde (36px); for lang tekst forkortes med … (aldrig ombrydning, der flytter indholdet). Tekster i kort har fast maks. antal linjer (line-clamp) eller ellipsis, så lange navne aldrig ændrer opsætningen.
- Tjenester (Indstillinger → Tjenester): en tjeneste, der er slået fra, er helt væk – hverken punkt i sidemenuen, kort på forsiden, fane i Indstillinger eller beskeder (og dens data hentes ikke). Kortene bliver liggende i opsætningen og kommer tilbage, når tjenesten slås til. Hvilke ikoner der vises i sidemenuen, vælger hver bruger selv under Tjenester → Sidemenuen.
- Ingen forklaringstekster i UI'et (brugeren læser dem ikke). Kun korte etiketter; nødvendige vejledninger gemmes bag et fold-ud-punkt.
- Indstillinger vises som vandrette rækker i hele bredden (ét kort pr. række, brugerens ønske). Faner og lister i Indstillinger står i alfabetisk rækkefølge (de generelle faner først).

## Workeren
`cloudflare-worker.js` deployes automatisk af Cloudflare Workers Builds ved push til main (opsætning i `wrangler.toml`, `keep_vars = true` bevarer variabler/secrets fra dashboardet). Hvis Builds ikke er forbundet, skal brugeren kopiere filen ind manuelt (Workers & Pages → easyhome → Edit code). Rør ikke KV-id'et i wrangler.toml.
Variabler i Cloudflare: DASH_KEY (secret), APP_ORIGIN, SONOS_CLIENT_ID, SONOS_CLIENT_SECRET (secret). KV-binding: DASH_KV (Sonos-login + fælles indstillinger `shared_settings`).

## Deling mellem skærme
`sync.js` deler alle indstillinger undtagen `LOCAL_ONLY` (proxy, navOpen) via workerens `/settings`. Nye indstillingsfelter deles automatisk; skal noget være pr. skærm, tilføj det til `LOCAL_ONLY` i util.js.

## Struktur
Alle filer ligger i roden (Safari kan ikke uploade mapper til GitHub). ES-moduler uden byggetrin.
- `app.js` layout, sider, forside-widgets, indstillinger · `util.js` indstillinger (localStorage) · `updater.js` opdateringsbesked · `sync.js` deling mellem skærme
- `weather.js` Open-Meteo (DMI m.fl.) · `news.js` RSS · `calendar.js` iCal (iCloud offentlige links) · `sonos.js` Sonos Control API
- `cloudflare-worker.js` proxy til RSS/iCal, Sonos-login og fælles indstillinger (deployes automatisk af Cloudflare Builds – bruges ikke af selve siden)
