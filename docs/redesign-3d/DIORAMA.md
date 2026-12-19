# Diorama-pagina's: wijzigingslog en keuzes

Branch `feat/diorama-paginas`. Deze branch is gemaakt van `feat/3d-redesign`, met `main` erin gemerged. Hij staat in een aparte worktree (`~/Repo/lowi-cv-diorama`), zodat het kerstspel in `~/Repo/lowi-cv` ongestoord verder kan. Stand: 2026-12-17.

## Vraag

Het concept van het papieren kerst-diorama (`components/kerst/Diorama.tsx`) doortrekken naar de andere pagina's, met de informatie van elke pagina op of in het diorama. Het celconcept van LOWI moet overeind blijven.

## Keuzes van Klaas (17/12)

1. **Scène = pagina.** Het diorama vult het scherm en de pagina wordt de scène. Scrollen laat de camera door het diorama reizen. De inhoud staat op papieren kaartjes in de scène, en alle tekst blijft gewone HTML.
2. **De papieren 3D-cel op LOWI.** Het concept blijft hetzelfde: één cel, zeven blikken, en scrollen opent de cel. De cel zelf is nu een gelaagde papercut in 3D. Er zijn geen bordjes en er is geen tweede cel.

Een eerste poging werd afgewezen: een klein diorama naast de bestaande hero, met bordjes als links. Die was "niet wow", en de cel stond er raar in. Die code is verwijderd.

## Per pagina

| Pagina | Scène | Wat de camera doet | Inhoud |
|---|---|---|---|
| Home `/`, `/en` | **Papieren dorp** (`components/home/dorp/`): je atelier, de glazen LOWI-serre met de papieren cel, het mini-poppenhuis van Nidus, de ITP-studio en het loopbaanpad (2010 mengtafel → 2012 podium → 2021 analyse → 2026 nu) | Overzicht → Nidus → LOWI → atelier → pad | De kaartjes zijn de hero, Nidus, LOWI, "Wie ik ben" en "Ervaring". Daarna volgt de rest van de pagina ongewijzigd: LOWI-sectie, opleiding, skills, projecten en contact. |
| LOWI `/lowi`, `/en/lowi` | **Papieren cel** (`components/lowi-cel/PapierCel.tsx`): elk deel is een vel papier op een eigen hoogte, met schaduw | Bij het laden ligt de tekening plat en vouwt ze open. Per hoofdstuk vliegt en kantelt de camera naar het organel, dat omhoog komt. Labels zijn speldjes met vlaggetjes. | De hoofdstuktekst staat op papieren kaartjes boven de cel. De cel is de grote sticky kolom en loopt ingezoomd onder de tekst door. |
| Nidus `/nidus`, `/en/nidus` | **Opengewerkt poppenhuis** (`components/nidus/huis/`): het nest op de nok = AI, de zolder = client, de eerste verdieping = API (één deur), het gelijkvloers = data, het tuinhuis = edge (Pi) | Overzicht → nest → zolder → API → data → tuinhuis → huisregels | De intro en de architectuursectie worden één scène met kaartjes per laag: componenten, tech, hosting, rol en principes. Daarna volgen de interface (mockups), de beslissingen en de code, ongewijzigd. |

De twee oude proefcases zijn sinds de bouwronde van 17/12 korte log-posts (`/log/...`, `content/logPosts.ts`): een rustige leespagina, zonder eigen diorama.

## Regels uit het UX-onderzoek

Bronnen: NN/g, W3C/WAI en web.dev.

- De naam, de rol en de CTA zijn gewone HTML, meteen leesbaar en vóór elke animatie (recruiters).
- De scènes zijn decoratief (`aria-hidden`). Alle inhoud staat in de kaartjes, dus schermlezers, SEO en agents zien dezelfde tekst als vroeger.
- Er is geen eindeloze beweging (WCAG 2.2.2). Scènes komen binnen en staan dan stil, en lichtjes knipperen een paar keer. De zweefbeweging van de cel heeft de bestaande pauzeknop.
- Bij `prefers-reduced-motion` zijn er geen animaties of overgangen.
- Op `.camera`, `.rig` en `.groep` staan geen `filter`, `opacity` of `overflow`, want dat maakt `preserve-3d` plat. Die eigenschappen staan enkel op de bladeren (SVG's).
- Ankers en sectie-id's (analytics) blijven gelijk: `#about`, `#experience`, `#nidus-intro`, `#nidus-architectuur` en `#lowi-cel-*`.

## Ronde 2: vloeiend en toegankelijk (17/12)

Feedback van Klaas: "niet vloeiend, het hakt van de ene naar de andere plaats. Denk ook aan accessibility."

- **Camera volgt de scroll** (`hooks/useScrollCamera.ts`). Elk `[data-phase]`-element is een halte. De camera staat op de halte als dat kaartje in het midden staat, en glijdt daartussen mee (smoothstep, met een rustzone rond elke halte), met lichte inertie. Bij grote verplaatsingen zoomt hij onderweg uit in een boog. Er is geen scroll-hijacking en geen React-render per frame.
- **Beweging aan/uit** (`hooks/useBeweging.ts`, `components/diorama/BewegingKnop.tsx`):
  - Een zichtbare knop "Beweging" met `aria-pressed`. De keuze wordt onthouden en geldt op alle pagina's.
  - Zonder eigen keuze volgt de knop `prefers-reduced-motion`.
  - Met beweging uit springt de camera naar de dichtstbijzijnde halte, en er zijn geen intro-, pop- of knipperanimaties.
  - Op LOWI doet de bestaande knop "Beweging pauzeren" hetzelfde.
- **Controle:**
  - axe (WCAG 2.2 AA) op `/`, `/lowi`, `/nidus` en `/en`, licht en donker: 0 schendingen in de scènes.
  - Wat axe wel vindt, bestond al:
    - `statusChipMuted` (home, LOWI-sectie): contrast;
    - `statusAccent` (LOWI-projecten): contrast;
    - `NidusMockups`: contrast, `aria-required-children` en een scrollbaar vlak zonder focus. Dat component mag niet aangeraakt worden.
  - Tabvolgorde: header → bewegingsknop → kaartjes in leesvolgorde, met overal zichtbare focus.
  - De pauzeknop van de cel staat nu rechtsboven, zodat de vaste Jarvis-knop hem niet bedekt (2.4.11).

## Ronde 3: rust (17/12)

Feedback van Klaas: "alles is nu heel druk", met daarna de opdracht "doe alle zes, stop niet tot het rustig is, mik op minstens 9/10". Werkwijze: telkens bouwen, screenshots nemen (desktop en mobiel, licht en donker, mobiel op DPR 3) en een onafhankelijke reviewer laten scoren. Na vijf rondes stond alles op 9/10.

| Pagina | Desktop licht | Desktop donker | Mobiel licht | Mobiel donker |
|---|---|---|---|---|
| Home | 9 | 9 | 9 | 9 |
| Nidus | 9 | 9 | 9 | 9 |
| LOWI | 9 | 9 | 9 | 9 |

De eerste beoordeling lag op 4,5 tot 7.

Wat de rust bracht:
- **Eén plek tegelijk scherp** (`Regio` in `components/diorama/Kamer.tsx`).
  - Overdag vervaagt de rest naar het papier. 's Nachts gaat het licht uit: de rest verdwijnt volledig (`visibility`).
  - Opacity alleen werd in Chrome binnen de 3D-ruimte niet volledig toegepast.
  - Bij Nidus verdwijnen de kamers buiten focus.
- **Kalme achtergrond:**
  - een naadloze lucht, zonder wand, wolken of zon; 's nachts enkel een maan en een paar sterren;
  - een papier-scrim achter de kaartjes (overdag), lichte kaartjes zonder blur, en 's nachts een gedempt eiland.
- **Minder op de kaartjes:**
  - één display-kop per kaartje en minder handschrift;
  - de hero met enkel rol, naam, stelling en CTA;
  - op LOWI één leesbare kolom en geen standlabel in de scène.
- **Interface:**
  - X-ray en Beweging zijn icoonknoppen in de header geworden;
  - lichtere schakelaars, met de nav altijd in het midden;
  - de Jarvis-knop verbergt zich tijdens het lezen (op mobiel een rond icoon).
- **Beweging:** geen pop-ups per object, geen knipperen, zweven, parallax of wapperen. De scène komt als geheel binnen.
- **Mobiel:** hetzelfde systeem op elke pagina: de scène bovenaan, de kaartjes schuiven erover (ook LOWI).
- **Scherpte:** de papierlagen van de cel worden op 2× getekend, zodat ze ingezoomd scherp blijven.
- **Donker:** de fluo-markering is een lage band (op x-hoogte las ze als een doorhaling).

Gedeelde onderdelen die in deze ronde ook veranderden: `components/sketch/sketch.module.css` (markering in het donker), `styles/siteChrome.module.css` en `SiteHeader.tsx`/`XrayToggle.tsx` (header), en `components/jarvis/JarvisAsk.*` (zwevende knop).

## Ronde 4: de boodschap (17/12, bouwronde)

Volgt op het UX- en tekstonderzoek (Obsidian: `UX- en tekstonderzoek portfolio 2026-12-17`). Main (met PR #8) is eerst in de branch gemerged.

**Beslist door Klaas:**
- Klanten zijn de hoofddoelgroep, maar ook klanten willen de CV zien. Daarom staat "CV" overal op één klik.
- De ene zin: "Ik help organisaties van AI-ambitie naar iets dat echt werkt.", met "Eerst begrijpen. Dan bouwen." als handtekening.
- Linguix en biotech waren proefcases bij een sollicitatie. Ze worden vage log-posts, en de naam van het bureau achter die proefcases wordt nergens vermeld (ook niet in deze docs).
- X-ray verdwijnt.
- Geen "Aanbod" in de navigatie.
- Over het bureau: trajecten lopen normaal via In The Pocket, maar een klant mag ook via Klaas binnenkomen.
- `NidusMockups` mag aangepast worden.

**Home = rondleiding in zes haltes** (`components/home/dorp/`). De camera gaat overzicht → studio → huis → serre → pad → brievenbus:

| Halte | Plek | Kaartje |
|---|---|---|
| `overzicht` | het eiland | rol, naam, de ene zin, handtekening, *Mail me* en *Bekijk mijn CV* |
| `studio` | In The Pocket-studio en atelier | "Waarmee je bij mij terecht kunt" (uit `llms.txt`), de bureauzin en "Vertel me waar je staat" |
| `nidus` | het poppenhuis | "Wat ik maakte": Nidus plus de twee log-posts (`LogLinks.tsx`) |
| `lowi` | de serre | "Hoe ik werk", met LOWI als lab |
| `pad` | het loopbaanpad | `Loopbaan.tsx`: CV in het kort (nieuwste eerst), opleiding en talen, PDF, en de volledige CV in een `<details>` |
| `post` | de brievenbus | contact |

- De vlakke CV-pagina na de scène is weg, net als de X-ray-strook.
- Ankers: `#werk`, `#cv` (ook `#experience`), `#contact`.
- Sectie-id's voor analytics: `hero`, `aanbod`, `werk`, `werkwijze`, `experience`, `contact`.

**Overal:**
- **Header:** Werk · LOWI · Nidus · CV · Contact. Op mobiel staat "CV" naast de menuknop. Er is een skip-link "Naar de inhoud" (`#inhoud`).
- **Footer:** mailadres, CV (PDF), LinkedIn en de privacyzin, op elke pagina.
- **Tekst:**
  - Geen em dashes in de zichtbare tekst en de paginatitels.
  - LOWI heet overal "lab".
  - Eén tagline voor Nidus: "Het digitale zenuwstelsel van ons huis".
  - De themaknoppen heten DONKER/LICHT, met het aria-label "Licht thema" en `aria-pressed`.
  - Het Jarvis-label is "antwoordt uit mijn site".

**Nidus:**
- Nieuwe intro en titel "Nidus: case study".
- De sectie "Code" is vervangen door een slot met een mailknop (`NidusSlot.tsx`).
- De koppen heten "Interface" en "Beslissingen".
- Bij elke beslissing staat één regel "Voor een organisatie:" (veld `les`).
- Geen markeerstift meer per beslissing.

**`NidusMockups`:**
- In donker gedimd.
- Op schermen onder 600 px start de mockup in "Mobiel".
- De Web/Mobiel-knoppen staan in een `role="group"`.
- De scrollvlakken zijn focusbaar.
- Er staan geen koppen meer in de paginastructuur.
- Het contrast is verbeterd (aparte tekstvarianten voor amber, terra en sage).
- Niet-werkende menu-items zijn echt grijs, met een uitleg eronder.

**LOWI:**
- De brugzin staat in het slot.
- "Één lab" is verbeterd.
- Op mobiel staat de tekst in het eerste scherm.
- In de stand "membraan" is de vulling een doorschijnend vlies in plaats van een volle teal vlek.
- De projectkaartjes zijn zacht, zonder harde gekleurde schaduw.
- De pijlen lopen niet meer over de tekst.
- Onderaan staat ook "Contact opnemen".

**Rust:**
- Overdag zakt wat uit focus is weg tot ongeveer 7% (`--vaag-sterkte: 0.93`).
- 's Nachts blijven de bomen rond de brievenbus staan.
- Op mobiel begint elk kaartje na de eerste halte onder een strook scène (30svh).

**Log** (`content/logPosts.ts`, `components/log/`):
- Twee posts: `/log/tweede-corrector` en `/log/agents-in-het-lab`.
- Ze zijn vaag gehouden, zonder klant, werkgever of sollicitatie. Het label is "Proefcase".
- De oude `/cases/*`-URL's sturen permanent door.
- Alle Linguix- en biotechcode en -content is verwijderd. De naam van het bureau staat wel nog in de git-historie (publieke repo). Op main blijft `/cases/linguix` live tot de merge; Klaas wil dat ook zo.

**Controle:**
- Een onafhankelijke reviewer scoorde vier rondes. De scores staan in de tabel hieronder.
- Op de productiebuild en de dev-server zijn alle pagina's in vier modi 20 keer geladen, telkens zonder foutscherm. Het foutscherm dat de reviewer af en toe zag, kwam van HMR tijdens het bewerken.
- typecheck, eslint en vitest (582 groen) zijn schoon.

**Eindscore (onafhankelijke reviewer, ronde 8):** alles 9/10.

| Onderdeel | Desktop licht | Desktop donker | Mobiel licht | Mobiel donker |
|---|---|---|---|---|
| Rust: home | 9 | 9 | 9 | 9 |
| Rust: Nidus (incl. mockup) | 9 | 9 | 9 | 9 |
| Rust: LOWI | 9 | 9 | 9 | 9 |
| Rust: log | 9 | 9 | 9 | 9 |

Boodschap voor klant, recruiter en vakgenoot: 9. CV vinden en contact vinden: 9. Copy: 9. Toegankelijkheid (axe 0 fouten in 15 combinaties, toetsenbord in orde): 9.

Verloop: ronde 1 lag tussen 6 en 7,5 (Nidus, klant, copy, toegankelijkheid). Daarna kwamen er nog verbeterpunten op mobiel:
- de camera wacht op het kaartje (`kaartAnker` in `useScrollCamera`);
- het onderwerp staat in een strook boven het kaartje;
- de Nidus-kaartjes plakken onder het object (`usePlakHoogte`).

Verbeterpunten die niet onder 9 duwen:
- op Nidus mobiel staat een vertrekkend kaartje even zonder object;
- op 375×667 bedekken lange kaartjes hun object;
- op home mobiel staat een korte lege band tussen de hero en het aanbod;
- op LOWI desktop hebben de hoofdstuknummers geen zichtbare labels;
- de contacthalte in donker heeft drie scherpe objecten.

## Ronde 5: de kerstcase (17/12, branch `feat/kerstcase`)

Vraag van Klaas: een heel uitgebreide case over het kerstproject, in de log. Zijn keuzes:
- **Zichtbaarheid:** publiek en geïndexeerd, dus ook in de sitemap, llms.txt en Jarvis. Nooit de kerst-URL, de code, namen van gezinsleden of echte cijfers.
- **Beelden:** de Klaas-figuur, Wolleke en de knuffels, het spel en werkbeelden. Geen gezinsleden en niets uit de film.
- **Vorm:** een scrollpagina in de log met een diorama, niet druk. Tekst en uitleg primeren.
- **Stem en invalshoek:** in de stem van Klaas, over het verhaal én de werkwijze.

**Gebouwd:**
- **Pagina:** `/log/een-kerst-in-wol` (EN `/en/log/een-kerst-in-wol`). De slug bevat bewust geen `/kerst`, want de tests in `lib/kerst.test.ts` en `app/sitemap.test.ts` bewaken dat de verborgen kerstpagina nergens opduikt.
- **Scène:** `components/log/kerst/Kerstkamer.tsx`, een papieren woonkamer met het raam met sneeuw, de platenkast met vijf sokken, de zetel met Maurice en Marcel, de salontafel met de kaart, het statief en de kerstboom. De haltes zijn kaart → film → spel → sokken → slot. In het slot slaapt Wolleke in de vijfde sok. `KerstkamerScene.tsx` volgt het patroon van Nidus: sticky podium, kaartjes en `useScrollCamera`.
- **Inhoudsmodel:** `content/logPosts.ts` kreeg de blokken `beeld`, `beelden`, `citaat` en `cijfers`, plus een optionele `rondleiding`. De tekst staat in `content/kerstcase.ts`, de beelden in `public/log/een-kerst-in-wol/` (12 WebP-bestanden).
- **Bedrading:** `LogPostRoute` toont de scène als een post een rondleiding heeft (en dan ook de knop "Beweging"). Verder:
  - de Markdown-versie, met beelden en een rondleiding onder "In het kort";
  - de sitemap en `MARKDOWN_ROUTES`;
  - een Jarvis-chunk (`project-log-een-kerst-in-wol`);
  - de CTA `kerst_case_cta`;
  - een blok op de home onder "Wat ik maakte". Op mobiel tonen de proefcases daar enkel hun titel.
- **Feitenbron:** een feitenblad uit de 27 sessienotities van het kerstproject (scratchpad, niet in de repo).

**Review:**
- **Ronde 1:** 8/10. Axe gaf 0 fouten, en de harde regels waren in orde. Werkpunten:
  - de knop "Beweging" ontbrak;
  - de klantwaarde kwam te laat;
  - de galerij werkte niet op mobiel;
  - het anker viel onder de header;
  - de cijfers stonden niet op één lijn;
  - de camera bij de film zat niet goed;
  - het slotbeeld mist de afloop;
  - de copy had nog werk nodig.
- **Ronde 2:** desktop 9, toegankelijkheid 9,5, axe 0 fouten (NL en EN, licht en donker, desktop en mobiel). Daarna nog drie punten opgelost:
  - de lessen stonden er drie keer, dus de dubbele alinea is weg;
  - de zoom op mobiel in het overzicht is nu 0.8, zodat er geen lege band meer is;
  - de kersttagline op de home is korter, zodat het kaartje weer lucht heeft onder de header.

  Daarmee haalt de pagina volgens de reviewer een 9.

**Beslist door Klaas (na de review):**
- De blockout van de echte living mag blijven.
- De zin over de publieke repo is vager gemaakt. De sectie heet nu "Privé, ook als de code openbaar is", en noemt niet meer dat de kerstsite in dezelfde repo zit.

## Ronde 6: Oudenaarde 1550 (17/12, branch `feat/oudenaarde-project`)

Een projectpagina van LOWI over de wandelbare 3D-wereld van Oudenaarde rond 1550 (privé repo `oudenaarde-walk`, live op `/lowi/oudenaarde-1550/wereld` sinds PR #17).

- **Keuzes van Klaas:** een projectpagina op `/lowi/oudenaarde-1550` (geen log-post), verhaal én werkwijze, alle soorten beelden (kiekjes uit de wereld, historische kaarten, werkbeelden, een papieren scène), Heurne enkel neutraal als dorp langs de heirweg. De pagina mag vindbaar zijn voor bots (sitemap, llms.txt, Markdown, JSON-LD, Jarvis); de wereld zelf blijft noindex.
- **Scène:** `components/lowi/oudenaarde/Stad.tsx`: een rond eiland met de kaart op de vloer (Schelde, meersen, kouters, dubbele grachten, wegen) en uitknipsels: stadhuis met gouden kroon, lakenhalle, Sint-Walburga zonder bekroning, de Einepoort met muurtorens, de brug en de Pamelekerk, Eine, en de abdij van Ename met het veer. Vijf standen: overzicht, markt, muur, schelde, ename. 's Avonds branden de vensters. Kaartjes in `StadScene.tsx`, met in het titelkaartje de knop naar de wereld (gewone `<a>`, want de wereld is een rewrite).
- **Inhoud:** `content/oudenaarde1550.ts` (NL en EN, eigen type `ProjectPagina`, hergebruikt `LogBlok`). De leespagina (`OudenaardeRoute.tsx`) gebruikt de opmaak en de inhoudstafel van de procespost (`components/log/proces/Hoofdstukken.tsx`, `Proces.module.css`) en `Blok` uit `LogPostRoute`. `LogBeeld.src` mag nu ook `/lowi/…` zijn.
- **Beelden:** 13 WebP-bestanden in `public/lowi/oudenaarde-1550/` (kiekjes zonder labels of HUD, niets in of naar Heurne; GIS-beelden afgeknipt ten noorden van y 174000), plus `opengraph-image.jpg` per taal.
- **/lowi:** derde projectkaart (`placeholderContent.lowi.projects`) met een link, en een derde pijl uit de cel. Klik-ID `lowi_cel_cta_oudenaarde`.
- **Review:** onafhankelijke reviewer ronde 1 = 8/10, ronde 2 = 9/10 op alles. Gefixt na ronde 1: feiten (Einepoort, gracht van Eine, ophoging), `.breed` in `LogPost.module.css` volgt nu `--breed` (overlapte de inhoudstafel), Ename met het veer in beeld, kortere intro op mobiel, Engels, proxy-matcher.
- **Home (op vraag van Klaas):** op halte 4 ("Hoe ik werk", de serre van LOWI) staat een kleine papieren maquette van de ommuurde stad naast de cel (`Maquette()` in `components/home/dorp/Dorp.tsx`), en in het kaartje een blokje "Nu in het lab · Oudenaarde 1550" met een link (klik-ID `oudenaarde_cta_home`; de zin valt weg onder 760 px). Bewust niet op halte 3: dat is het bewijs voor klanten en zit al vol.
- **Jarvis:** chunk `project-lowi-oudenaarde-1550`, bewust zonder de generieke projecttrefwoorden ("gebouwd", "systeem"): anders verdringt hij Nidus bij "welke systemen heeft hij gebouwd?" (`lib/ai/answers.test.ts`).

## Ronde 7: de sitefilm (18/12, branch `feat/sitefilm`)

De brandfilm uit `Personal_branding/10_export` (62 s, Engels gesproken, papier en wol) staat op de home.

- **Plaats:** een knopje met een still in het eerste kaartje, onder "Mail me" en "Bekijk mijn CV". Het opent een speler in een `<dialog>`. Klanten zien meteen wie Klaas is; de film blijft ondergeschikt aan de mail-knop (afspeelbolletje in inkt, niet in het accent).
- **Bewust geen hero-loop**, ook al levert de export er een (`sitefilm_hero_loop_*.mp4`). De scène is het dorp, een tweede bewegend beeld ernaast trekt de aandacht weg van de kernzin, en de site belooft "geen eindeloze animaties". Een loop kost op mobiel ook 2 tot 8 MB voor iets wat niemand vroeg. Niet alsnog toevoegen.
- **Geen eigen halte** in de rondleiding: die volgt de volgorde waarin een klant beslist; een film ertussen breekt die.
- De film start pas na een klik, met geluid. Escape, "Sluiten" en een klik naast de film sluiten; de pagina scrolt niet mee zolang hij open is. Ondertitels in het Engels en het Nederlands (`/sitefilm/<taal>.vtt`), en in de speler een uitgeschreven versie met wat er gezegd en getoond wordt (WCAG 1.2.3). Een foutmelding als de opslag faalt.
- **Bestanden:** de mp4's staan niet in de repo maar in openbare opslag; `NEXT_PUBLIC_SITEFILM_URL` is de map. Zonder die waarde verschijnt de film nergens (geen knop, geen VideoObject, niets in de Markdown of llms.txt). Enkel de poster (31 KB) staat in `public/film/`. Een nieuwe versie: nieuwe bestanden uploaden en `SITEFILM_BESTANDEN` in `lib/sitefilm.ts` aanpassen.
- **Bron van de tekst:** `content/sitefilm.ts`, met de tijden uit `Personal_branding/08_audio/_scripts/mix.py`.
- Analytics: `sitefilm_open` en `sitefilm_einde`.

## Ronde 8: de vlucht op Oudenaarde 1550 (19/12, branch `feat/oudenaarde-vlucht`)

Een korte vlucht (seconde 10 tot 20 van de video van Klaas) tussen de papieren stad en het verhaal op `/lowi/oudenaarde-1550`. Je speelt ze af met de scroll; daarna loopt het laatste beeld over in het papier en begint het verhaal.

- **Plaats:** na de scène, voor het verhaal (`#vlucht`). Het begin van de video (over het platteland) valt bewust weg. De knop "Lees het verhaal" bovenaan springt er gewoon over, en in de sectie staat "Sla de vlucht over".
- **Opbouw:** sectie van 400svh (260svh in de mobiele opstelling), een podium plakt onder de header. Het kader groeit bij het binnenkomen tot de volle breedte; de film loopt met lichte inertie (zelfde TAU als de camera's) over ± 77 % van de plakkende baan (± 270 px scroll per seconde film op een laptop). Daarna loopt het laatste beeld over in het papier: een masker, zodat het stippenpatroon van de pagina doorloopt. Vier onderschriften met een balk per stuk. De rekensom staat zonder DOM in `components/lowi/oudenaarde/vluchtVoortgang.ts`.
- **Overgang naar het verhaal:** de sectie heeft een negatieve marge onderaan (-40svh) en het verhaal (`.naVlucht`, boven de vlucht) schuift over het laatste stuk. De overgang is klaar op het moment dat de tekst de onderrand van het kader haalt; in de mobiele opstelling schuift de tekst al in het papier onder het kader terwijl het beeld nog uitloopt. Zo valt er geen leeg papier tussen film en tekst.
- **Laden:** zolang de film niet binnen is, blijven de onderschriften op het eerste staan en toont het podium "De film laadt · 33 %".
- **Mobiel:** een film van 16:9 over een staand scherm snijdt te veel weg. In de mobiele opstelling staat de kop erboven, een vierkant kader (gsm) of 4:3 (tablet in portret), en het onderschrift eronder op het papier.
- **Bestand:** `public/lowi/oudenaarde-1550/vlucht.mp4`, H.264 1280×720, 24 fps, sleutelbeeld om de 6 beelden, zonder geluid, 2,4 MB; plus twee stills (`vlucht-begin.webp`, `vlucht-einde.webp`). Bewust wel in de repo, anders dan de sitefilm: klein genoeg, en zelfde herkomst, zodat de pagina het bestand in één keer als blob kan ophalen (zoeken in het geheugen is op elk toestel meteen raak, ook in Safari op iOS) zonder CORS. Opnieuw maken: `ffmpeg -ss 10 -i bron.mp4 -t 10.04 -an -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -crf 28 -g 6 -keyint_min 6 -sc_threshold 0 -bf 0 -movflags +faststart vlucht.mp4`.
- **Ophalen:** pas als de sectie tweeënhalf scherm ver is. Gemeten tijdens doorlopend scrollen: zoeken duurt gemiddeld 2,5 ms (Chrome) en 3,8 ms (WebKit).
- **iPhone (fix 19/12, na de eerste release):** Safari op iOS haalt zonder afspeelopdracht enkel de metadata op en tekent geen beeld bij het zoeken, waardoor de film op "laadt" bleef hangen. Nu start de film na de metadata even en pauzeert hij meteen. Weigert iOS dat (spaarstand), dan staat "Start de vlucht" op het beeld: een tik mag wel. Is er 5 s na de bron nog geen beeld zonder weigering, dan eerst het bestand rechtstreeks, daarna de gewone speler. Getest met een nagebootste spaarstand in WebKit; een echte iPhone blijft de laatste controle.
- **Zonder beweging** (de knop of `prefers-reduced-motion`) of met Save-Data: geen scrollfilm, maar een gewone speler die je zelf start. Kan het toestel de film niet afspelen: het laatste beeld als foto.
- **Tekst:** eyebrow "Impressie · gemaakt met AI", kop "Een vlucht naar de Markt". De film is met AI gemaakt (bevestigd door Klaas, 19/12): een impressie, geen bronnenwerk, en dat staat er ook zo. De onderschriften benoemen enkel wat je ziet (Schelde, stadsmuur, daken, Markt en stadhuis).

## Gewijzigde bestanden

Nieuw:
- `components/diorama/`: de bouwstenen (`Kamer.tsx`, `maat.ts`, `papier.tsx`, `Diorama.module.css`) en de gedeelde scène-layout (`Scene.module.css`).
- `components/lowi-cel/PapierCel.tsx` en `.module.css`.
- `components/nidus/huis/`: `Poppenhuis.tsx`, `NidusHuisScene.tsx` en hun CSS.
- `components/home/dorp/`: `Dorp.tsx`, `DorpScene.tsx` en hun CSS.

Aangepast:
- `components/lowi-cel/LowiCelPagina.tsx` en `.module.css`: gebruiken nu `PapierCel`, met kaartjes en een grotere celkolom.
- `components/lowi-cel/celFasen.ts`: `CAMERA`, `LABEL_ANKERS` en `LabelAnker` worden nu geëxporteerd. Dat is enkel een export; het gedrag blijft hetzelfde.
- `components/routes/NidusRoute.tsx`: `NidusHuisScene` vervangt de intro en de architectuursectie.
- `components/HomePage.tsx`: `DorpScene` vervangt de hero, het duo, "Wie ik ben" en "Ervaring".

Niet aangeraakt: `components/kerst/*` (live, QR-kaart), het kerstspel, `NidusMockups`.

Na akkoord ongebruikt (nog niet verwijderd): `Hero.tsx`, `home/HomeDuo.tsx`, `home/SystemSketch.tsx` (met de X-ray-labels in de hero), `nidus/NidusIntro.tsx`, `nidus/NidusArchitecture.tsx` en `NidusArchitectureLegend`, en `lowi-cel/CelTekening.tsx`. `CelTekening.module.css` wordt nog gebruikt voor het kader.

## Testen

- Lokaal: `npx next dev -p 3300` in de worktree. Screenshots met Playwright, desktop (1440×900) en mobiel (390×844), licht en donker, NL en EN.
- `npm run typecheck` en `eslint` zijn schoon op de gewijzigde mappen.
- `vitest`: 511 groen, 2 overgeslagen. De twee kerstspel-timeouts uit de eerste ronde (`banen.test.ts`) slagen nu: ze zijn wankel onder load.

## Open

- **Oudenaarde 1550:** de link "Terug naar LOWI" in de wereld (`oudenaarde-walk/06_app/index.html`) kan naar `/lowi/oudenaarde-1550` wijzen; dat vraagt een nieuwe publicatie van de wereld.
- **Kerstcase:** gebouwd op `feat/kerstcase` (ronde 5), live sinds 17/12 via PR #15.
- Testen op de telefoon met een productiebuild (`npm run build && ./node_modules/.bin/next start -p 3200 -H 0.0.0.0`), vooral in Safari.
- Prestaties meten: aantal lagen en geheugen op mobiel.
- Ongebruikte componenten opruimen. Na deze ronde zijn onder meer niet meer in gebruik: `Hero`, `HomeDuo`, `SystemSketch`, `XrayStackStrip`, `LowiSection`, `ProjectCard`, `ContactFooter`, `ExperienceTimeline`, `Skills`, `EducationLanguages`, `NidusIntro`, `NidusArchitecture`, `NidusPlaceholder` (verwijderd), `CelTekening`, `ControlStack`/`XrayToggle` en de X-ray-context. Ook `three` en `@react-three/*` hingen enkel nog aan het verwijderde biotechlabo.
- `docs/redesign-3d/OVERDRACHT.md` en `CONTEXT.md` bijwerken: de three.js-wereld (stijl D) is niet meer de richting.
- Bij de merge naar main: `/cases/linguix` gaat dan offline (redirect zit in deze branch).

## Wereldklasse-review (18/12)

Op 2026-12-18 liep een review-fix-loop over de hele site met zes onafhankelijke reviewers. Scores, wat er gedaan is en de backlog voor 9/10 staan in [WERELDKLASSE-REVIEW.md](WERELDKLASSE-REVIEW.md).
