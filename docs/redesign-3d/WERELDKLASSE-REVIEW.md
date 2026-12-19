# Wereldklasse-review: review-fix-loop over de hele site

Branch `feat/wereldklasse-review`, worktree `~/Repo/lowi-cv-topnotch`. Stand: 2026-12-18. Niets is gecommit of gepusht op het moment van schrijven.

## Vraag

Klaas vroeg een orchestrator met meerdere UI/UX-reviewers die de volledige site reviewt en verbetert tot elke reviewer minstens 9/10 geeft, met aandacht voor toegankelijkheid en agent experience. Na ronde 1 besliste hij dat de volgende ronde voorlopig de laatste was. Dit document legt vast wat gedaan is, waar de scores staan en wat er nog nodig is voor 9/10.

## Resultaat

Geen enkele lens haalt 9/10. Alle zes zijn wel vooruitgegaan.

| Lens | Ronde 1 | Slotreview | Open bevindingen (major / minor / polish) |
|---|---|---|---|
| Visueel design (desktop) | 8,0 | 8,5 | 2 / 10 / 6 |
| Mobiel en responsive | 7,4 | 8,5 | 1 / 7 / 4 |
| Toegankelijkheid (WCAG 2.2 AA) | 8,2 | 8,7 | 2 / 4 / 3 |
| UX, inhoud en informatiearchitectuur | 7,9 | 8,3 | 3 / 9 / 5 |
| Performance en robuustheid | 7,3 | 8,3 | 3 / 4 / 5 |
| Agent experience | 7,3 | 8,2 | 4 / 9 / 2 |

De scores komen van verse reviewers per ronde: de slotreviewers kenden de scores en bevindingen van ronde 1 niet.

## Werkwijze

- **Zes onafhankelijke reviewers**, elk met een eigen lens. Ze namen screenshots (licht en donker, desktop, tablet en gsm), draaiden axe-core, maten frametijden bij 4x CPU-throttle en testten het agent-oppervlak met curl. Ze wijzigden geen bestanden.
- **Een planner** ontdubbelde de bevindingen van ronde 1 tot 73 taken en verdeelde ze over zes bestandsgebieden (schil, home, LOWI, Nidus, log, agent-oppervlak), zodat zes fixers tegelijk konden werken zonder elkaars bestanden te raken.
- **Een controle** draaide na de fixes typecheck, lint, tests en build.
- **Verloop:** in ronde 1 werden vijf van de zes fixers onderbroken door een gebruikslimiet. De slotronde werkte hun taken af, voerde de beslissingen van Klaas uit, en eindigde met de slotreview. Na de slotreview is niets meer gefixt.
- **Modellen:** design- en UX-reviewers en de fixers op het sterkste model; de audits voor toegankelijkheid, performance en agent experience op Opus; de controle op Sonnet.

## Scope

In scope: `/`, `/lowi`, `/lowi/oudenaarde-1550`, `/nidus`, `/log` en de log-posts, de 404 en de foutpagina's, telkens in het Nederlands en het Engels, en het agent-oppervlak (`/llms.txt`, `/llms-full.txt`, `/cv.json`, `/cv.pdf`, robots, sitemap, Markdown-routes, JSON-LD, `proxy.ts`, `next.config.ts`).

Buiten scope en niet gewijzigd: de kerstpagina (`app/(kerst)`, `components/kerst`), het kerstspel (`app/(kerstspel)`), het beheer, de prototypes en Supabase.

## Beslissingen van Klaas (18/12)

| Vraag | Beslissing | Stand |
|---|---|---|
| Klantnamen als bewijs op de home | Voorlopig niet | Neutrale bewijsregel zonder namen |
| Klantencase bovenaan in "Wat ik maakte" | Hoeft niet | Volgorde ongewijzigd |
| CV-PDF als statisch bestand in de repo | Akkoord | `public/cv/Klaas-Vanslambrouck-CV.pdf`, terugval van `/cv.pdf` |
| Zin over reactietijd bij contact | Akkoord | "Ik antwoord meestal binnen twee werkdagen." in NL en EN |
| Datumvolgorde van de beslissingen op /nidus loslaten | Akkoord | Nieuwe volgorde, VLamax onderaan (door Klaas na te kijken) |
| `CLAUDE.md` naast `AGENTS.md` | Akkoord | Aangemaakt, verwijst naar `AGENTS.md` |
| HSTS preload, max-age twee jaar | Akkoord | Header aangepast; aanmelden op hstspreload.org doet Klaas zelf |
| Eigen beeld op de opengraph-kaart van de kerstcase | Nee | Titel en soort, geen foto |

## Wat er gedaan is

### Gedeelde schil (header, footer, Jarvis, 404, tokens)

- **shell-01:** 404 en foutscherm in de huisstijl stonden er al grotendeels; nagekeken en afgewerkt. Eigen module styles/siteStatus.module.css, kop met wollen Klaas en links, papieren kaartje, een taal per scherm via inline script, RouteError met neutrale tekst, app/global-error.tsx met inline stijl.
- **shell-02:** Thema zonder flits en een site die zonder JavaScript klopt: stond er al, nagekeken. Lintwaarschuwing op <head> in RootDocument opgelost met een toegelichte uitzondering.
- **shell-03:** Bediening in de header nagekeken en afgewerkt. Taal- en themahelften zijn nu 44 px hoog (was 41). De taalwissel behoudt de leesplek preciezer: naast de sectie-hash onthoudt hij de kop waar je las (index + afstand tot de bovenrand), met de paginafractie als terugval, en stuurt 2,5 s bij terwijl de pagina nog groeit. Ongebruikte prop van ThemeToggle geschrapt.
- **shell-04:** Header op de inhoudskolom en --header-offset: stond er al, nagekeken.
- **shell-05:** Jarvis als modale <dialog>: stond er al. Toegevoegd: Tab en Shift+Tab lopen rond binnen het paneel (voorheen ging de focus na het laatste element even naar de browser).
- **shell-06:** Jarvis zonder backend: lokale kennisbank via dynamische import en een rustige uitweg; stond er al, nagekeken.
- **shell-07:** Jarvis vindbaar op mobiel: ingang in menu en footer stond er al. Aangepast: de zwevende knop staat nu op alles onder 1024 px enkel onderaan de pagina (was onder 768), want op tablet-portret lag hij op de hoek van het eerste kaartje.
- **shell-08:** Scene-opstelling voor tablet-portret, lage schermen en kleine telefoons: stond er al, nagekeken op alle gevraagde formaten.
- **shell-09:** Scrim, uitloop van de scene, maan en gebalanceerde koppen: stond er al, nagekeken.
- **shell-10:** Scroll-padding onder de header, 'Beweging uit' stopt alles, een focusring: stond er al, nagekeken.
- **shell-11:** Typeschaal als tokens en enkel de nodige font-preloads: stond er al. CtaLink.module.css stond nog op vaste rem-waarden en gebruikt nu --tekst-2 en --tekst-3.
- **shell-12:** Header en footer zonder placeholderContent: stond er al, met content/siteChrome.ts en de bewakende test.
- **shell-13:** Printstijl gedeeld deel: stond er al. Toegevoegd: wat lucht onder de kop van een split-sectie op papier.
- **shell-14:** Slot van Nidus: een kolom tot 960 px stond er al. Daarboven stak de Engelse kop op 961 px nog 8 px in de knop; de kopkolom is nu minstens zo breed als het langste woord (minmax(min-content, 4fr)).
- **shell-15:** Voortgangslijn op de leespagina's: stond er al, nagekeken.
- **shell-16:** Footer compacter: stond er al, nagekeken.
- **shell-17:** Mobiel menu als overlay: stond er al. Toegevoegd: op lage schermen (header plakt niet) hangt het paneel onder de header in plaats van op een vaste plek in het venster.
- **shell-18:** Doorlopende onderlijning bij tekstlinks met een pijl: nieuw gedaan. De lijn staat op de tekst zelf, de pijl heeft er geen; de link is zo breed als zijn inhoud.
- **shell-19:** Dode code van de schil verwijderd na een grep per bestand over app, components, hooks, context, lib, content, styles en scripts: XrayToggle, ControlStack, styles/controlStack.module.css, de vier ArchitectureScene-bestanden, de twee SkillConstellation-bestanden, CareerMotifBackground, LiveStatBadge, JarvisPresence, LowiMark, AIEngineeringPlayground en components/ai/**, ContactFooter, context/XrayContext.tsx, hooks/useXray.ts, components/toggleClasses.ts. Daardoor ook zonder importeur en verwijderd: hooks/useSceneSupport.ts, components/JarvisExplainButton.tsx en styles/cv.module.css (2208 regels, door niets meer geimporteerd). De prop allowXray is uit PortfolioDesign.

### Home

- **extra-reactietijd:** Beslissing Klaas uitgevoerd: op het contactkaartje staat onder het mailadres 'Ik antwoord meestal binnen twee werkdagen.' / 'I usually reply within two working days.' (nieuw veld contactAntwoord).
- **home-01:** Was al gebouwd door de vorige fixer; gecontroleerd op alle gevraagde formaten. Eén fout gevonden en hersteld: op 1024x768 stak het mailadres buiten het contactkaartje (kaartje is daar 38vw); het adres schaalt nu mee in de landscape-query 761-1100 px.
- **home-02:** Af (vorige fixer): mailadres op een regel, schaalt mee, 44 px hoog.
- **home-03:** Af (vorige fixer): eigen stand 'post', pad naar de brievenbus, horizon onder de maan.
- **home-04:** Af (vorige fixer): twee kaartbreedtes (560/440), 'Wat ik maakte' 710 px hoog op 1440x900, link 'Alle posts' naar /log. Zelf toegevoegd: de log-links zijn nu minstens 24 px hoog als raakdoel, zonder dat het lijstje hoger werd.
- **home-05:** Af (vorige fixer): bewijsregel uit de loopbaan (aanbodBewijs.ts met test), links naar Nidus en de gesloten procespost (nofollow, geen prefetch), 'Bekijk mijn CV'. Geen klantnamen.
- **home-06:** Af (vorige fixer): DorpPodium bezit stand en camera, kaartjes zijn een gememoiseerde boom, vaste delen van het dorp staan buiten het component; hero-foto met preload en fetchPriority high.
- **home-07:** Af (vorige fixer): meta description begint met de kernzin, zonder plaatsnaam in beide talen.
- **home-08:** Af (vorige fixer): 'Bekijk Oudenaarde 1550' overal, eyebrow met ' · ' in NL en EN (roleEyebrow), status 'In opbouw'.
- **home-09:** Af (vorige fixer): printstijl, details open bij beforeprint en hersteld bij afterprint, contactregel onder de naam.
- **home-10:** Af (vorige fixer): alle Karla-groottes op de tokens, tussenkopjes in Karla 800.
- **home-11:** Af (vorige fixer): wrapper is een div, zes zuster-regio's met hun eigen kop.
- **home-12:** Af (vorige fixer): knop 'Kopieer adres' met aria-live-bevestiging en terugval, mailto's met onderwerp per plek, 'CV bijgewerkt in december 2026' bij beide CV-knoppen (cvVersie.ts met test).
- **home-13:** Af (vorige fixer): handtekening breekt op de zinsgrens, rol op het middelpunt, pijl buiten de onderlijning, tekstlinks zo breed als hun tekst.
- **home-14:** Dode code verwijderd (was nog niet begonnen): Hero, CVSection, ExperienceTimeline, EducationList, Skills, LanguageSkillsList, ProjectCard, LowiSection, home/HomeDuo, home/SystemSketch, home/XrayStackStrip, home/EducationLanguages en home/homeRedesignCopy. Ze werden enkel nog door elkaar geimporteerd. styles/home.module.css teruggebracht van 802 naar ongeveer 90 regels: .page, .main en de klassen die ContactFooter nog gebruikt.

### LOWI en Oudenaarde 1550

- **lowi-01:** Papieren cel goedkoper: de vorige fixer had de papierdikte al als tweede SVG-pad en de schaduwen als radiale verlopen gezet (geen filter meer op de vellen). Ik heb dat nagekeken en afgewerkt: Projecten, het introkaartje en de hoofdstuklinks zijn nu memo-componenten en de vaste delingsvormen staan buiten het component, zodat een standwissel enkel nog PapierCel rendert. De 1,5x-vellen op DPR 2 heb ik teruggezet naar 2x: gemeten op DPR 2 was 1,5x ingezoomd zichtbaar kartelig en scrolde het niet vlotter (vaste beslissing: ingezoomd scherp).
- **lowi-02:** Kaartje bij 'Deling': was al gebouwd door de vorige fixer (compacte plakkende lijst met actieve stap als gevuld bolletje plus vette tekst, scrollruimte buiten het kaartje, data-phase zonder data-section-id). Nagekeken en goed bevonden. Extra: het vlaggetje 'Chromosomen naar de polen' schoof links onder de papierovergang en was half onleesbaar; het wijst nu naar rechts.
- **lowi-03:** Mobiele LOWI-opstelling geldt nu met de afgesproken query (max-width: 900px), (max-width: 1023px) and (orientation: portrait); koppen schalen op de kaartbreedte (container query op het kaartje) met overflow-wrap en hyphens. Dit stond er al van de vorige fixer; nagemeten.
- **lowi-04:** Hoofdstukbalk en focus: binnenring in de balk, een enkele ring op de summary, balk in paginakleur met uitloop, label van hoofdstuk 01 in de beginstand, --anker-extra en --header-offset, balk niet plakkend onder 500 px hoogte, 100svh met 100vh-fallback (grotendeels al gedaan, nagekeken). Nieuw: op lage schermen waar de header niet plakt, stond de rij nummerknoppen bovenaan de pagina over de cel; haar plaats in de stroom is nu gelijk aan haar plakpositie.
- **lowi-05:** De Schelde heeft geen doorlopende witte middenlijn meer. In de plaats staan korte, licht gebogen waterlijntjes, onregelmatig verspreid over lengte en breedte en berekend op het lint zelf (drie per bocht, afwisselend links en rechts van de as). De armen door de stad hadden geen streepjeslijn; het veer en de paden zijn ongewijzigd.
- **lowi-06:** Oudenaarde op mobiel en tablet: in de mobiele opstelling is 'Lees het verhaal' de primaire knop (52 px, #verhaal) met 'Stap de wereld in' als tekstlink eronder en de noot over de computer erbij; op desktop blijft de volgorde. De CSS gebruikt de letterlijke afgesproken query, de camera leest MOBIEL uit hooks/useScrollCamera plus een tabletquery. Op tablet-portret staat het hele eiland nu in de strook boven het kaartje. De haltes zijn in de mobiele opstelling korter (72svh, op telefoon een strook van 26svh tussen de kaartjes).
- **lowi-07:** Haltenummers krijgen dezelfde tint als de hoofdstuknummers op /lowi (accent, een tikje naar de inkt), werkt in licht en donker. De links .verder volgen nu de stijl van de tekstlinks elders: inkt, vet, oranje lijn van 2 px op 6 px, hover naar accent, 44 px hoog, pijl buiten de onderlijning.
- **lowi-08:** JarvisAsk staat nu ook op de Oudenaarde-pagina, na de footer, zonder props.
- **lowi-09:** Oudenaarde-scene: een klein StadPodium bezit de stand, de bewegingsvoorkeur en de camera; StadScene (de kaartjes) rendert niet meer bij een halte of een klik op Beweging. De inhoud van elke plek en de kaart zijn vaste elementen. Elk uitknipsel is nog een enkel element in plaats van drie (eigen Knip in Stad.tsx in plaats van de gedeelde Uitknip), en de slagschaduwen zitten per plek in een vlak SVG.
- **lowi-10:** De cijfers met een maalteken of een eenheid gebruiken vaste spaties, in NL en EN.
- **lowi-11:** De gloed achter de cel dooft nu in kleine stappen uit in plaats van lineair naar nul, zodat er in donker geen rand meer te zien is. Lopende tekst en labels op /lowi en de noot op Oudenaarde staan op de schaal van de site (--tekst-1 tot --tekst-5, met fallback); display-koppen en clamp-waarden zijn gebleven. De kernzin gaat daardoor van 22 naar 20 px, de projecttekst van 19 naar 20 px.
- **lowi-12:** Verwijderd: CelCanvas.tsx, CelModel.tsx, DnaHelix.tsx, CelEffecten.tsx, CelMedium.tsx, celMaterialen.ts, CelTekening.tsx en useEenmaligeReveal.ts (nergens meer geimporteerd, ook niet in beheer, prototype of de kerst-mappen). CelTekening.module.css is ingekort tot het kader (.cel, .kop, .stempel, .bijschrift). De test die CelTekening server-side renderde, test nu PapierCel. Ook de altijd verborgen pijl tussen de twee deelkoppen en de ongebruikte klasse .scrollHint zijn weg.
- **extra-ax-labels:** De eyebrow boven de projecten en de labels 'In de cel' en 'Binnen LOWI' staan nu in content/lowiCelTekst.ts als lowiPaginaTekst.projectenEyebrow, lowiPaginaTekst.inDeCel en lowiPaginaTekst.binnenLowi; de pagina leest ze daar.

### Nidus

- **extra-volgorde-beslissingen:** Datumvolgorde van de beslissingen losgelaten (NL en EN samen, want het is een lijst met tweetalige velden). Nieuwe volgorde: 1) Gespreksgeheugen in de browser, niet de database, 2) Een peer-reviewed formule verslaat eigen terugrekening, 3) Custom SVG in plaats van een chart-library, 4) Power curve als JSONB, 5) VLamax zonder bloedlactaat (onderaan). Opgelet: het voorbeeld uit de opdracht ('de API als enige deur naar de data') bestaat niet als beslissing in de lijst, het is een van de drie Huisregels. Ik heb er geen beslissing met datum voor verzonnen; de privacykeuze rond gespreksgeheugen staat nu bovenaan omdat die het best naar een organisatie vertaalt. De Markdown-versie volgt de nieuwe volgorde vanzelf.
- **extra-teksten-naar-copy:** De teksten van de haltes (verdiepingtitels en zinnen), 'Loop door het huis', 'Huisregels', 'Verder' en 'Van het huis naar het scherm' letterlijk verhuisd van NidusHuisScene.tsx naar nidusRedesignCopy.ts als NIDUS_STOPS, nidusSceneCopy en het type NidusLaag. De component importeert ze onder dezelfde lokale namen, dus de JSX is ongewijzigd.
- **nidus-01:** Gecontroleerd, was af: standen 'api' en 'ai' opnieuw gekadreerd. Bord, deur en label 'api' staan vrij, de zijwand staat ruim naast het kaartje; het nest zit rond het midden van de rechterhelft en de dakrand begint rechts van de scrim. Geen losse basislijn meer onder het tuinhuis. Niets meer gewijzigd.
- **nidus-02:** Gecontroleerd, was af: toelichting in Karla zonder bruine streep, schakelaar Web/Mobiel als omlijnde pil in kapitalen met oranje onderlijning en teal focusring, bovenlabels 'Zo ziet het eruit' en 'De keuzes erachter'. Een regressie die ik op tablet vond, heb ik opgelost: in het energiescherm braken de vier cijfers midden in het getal ('10 4,8', '39 1,2') tussen 641 en 900 px; daar staan ze nu twee per rij.
- **nidus-03:** Gecontroleerd, was af: de pulse loopt drie keer en staat stil bij Beweging uit en bij prefers-reduced-motion; de mockup is een figure met role=group, aria-roledescription en figcaption, zonder landmarks; schermknoppen met aria-pressed; aria-live-melding bij schermwissel; niet-werkende menu-items met een slotje in plaats van lage contrast.
- **nidus-04:** Gecontroleerd, was af: de mobiele opstelling gebruikt dezelfde query als Scene.module.css, met eigen zoomwaarden voor telefoon, tablet-portret en landscape; korte intro op lage schermen; onderweg tussen twee haltes blijft het hele huis zichtbaar.
- **nidus-05:** Gecontroleerd, was af: 'Beslissingen' / 'Decisions' in kop, ankerlinks en description; NL-description zonder 'decision log'.
- **nidus-06:** Gecontroleerd, was af: datum voluit per taal als klein teal label, de titel van de beslissing is het zwaarste element; dateTime houdt de ISO-waarde.
- **nidus-07:** Gecontroleerd, was af: HuisPodium bezit de stand, useBeweging en de camera, de kaartjes renderen niet mee; onderdelen van het poppenhuis zijn gememoiseerd; NidusSlot krijgt het mailadres als prop en de mailto heeft een onderwerp per taal.
- **nidus-08:** Gecontroleerd, grotendeels af: lettergroottes in nidus.module.css op de --tekst-stappen, geen monospace buiten het mockupvenster; NidusIntro, NidusArchitecture en NidusSectionAsides zijn verwijderd en worden nergens meer geimporteerd.

### Log

- **log-01:** Logoverzicht op /log en /en/log gecontroleerd en in orde: h1, lead, drie open posts met soort, periode en leestijd, de gesloten teaser met rel=nofollow en prefetch uit, mailknop en Jarvis. Elke post heeft de kruimel 'Log' (nav Kruimelpad/Breadcrumb), 'Alle posts' naast 'Ook in de log' en 'Terug naar de log'. De pagina's gebruiken logIndexPage, logIndexMetadata en logIndexGraph van ax (die bestaan). Was al gebouwd door de vorige fixer; ik heb het nagekeken, niets hoeven herstellen.
- **log-02:** Kop van elke post toont 'Proefcase · 2026 · 2 min lezen' met het jaar in <time>; de kerstcase 'december 2026' met dateTime 2026-12. Velden gepubliceerd/bijgewerkt staan op LogPost, 'oude'/'old'/'Een tijd geleden' zijn weg, Engels overal 'test case'. Nieuw deze ronde: de leestijd breekt niet meer halverwege af ('11 min' / 'lezen' stond op 1440 over twee regels).
- **log-03:** Plakkende inhoudstafel werkt op de kerstcase en op Oudenaarde: onder 1240 px een regel van 44 px onder de header met het huidige hoofdstuk, klapt open, sluit na een keuze en springt naar het hoofdstuk; vanaf 1240 px de zijbalk. aria-current=location in beide vormen, de voortgangslijn van de header blijft zichtbaar. Was al gebouwd; nagekeken, niets gebroken.
- **log-04:** Kerstscene op tablet en kleine telefoons in orde: zelfde MOBIEL-query als de gedeelde scene, de camera past de kamer in de strook boven het titel- en slotkaartje, elke halte toont haar onderwerp boven het kaartje. 'Lees het verhaal' is 44 px hoog, de eilandrand kartelt niet meer bij de halte 'spel'. Nieuw deze ronde: die sprong-link is verborgen bij afdrukken.
- **log-05:** Leespagina's: tekstkolom 620 px, beelden 680 px en brede beelden 960 px, sizes per layout voor galerijen, cijferrij op een regel met bijschriften op dezelfde bovenrand, 100svh met 100vh als fallback, printstijlen en de lettergrootte-stappen (--tekst-1 tot --tekst-5) met fallback. Was al gebouwd; nagekeken.
- **log-06:** JarvisAsk staat op elke open post en op het overzicht, niet op de gesloten post. De mailknop van een post heeft een onderwerp met de titel ('Vraag bij "..."' / 'Question about "..."'). Was al gebouwd; nagekeken.
- **log-07:** Kerstscene rendert niet meer volledig per halte: het kleine Podium-component bezit stand, Beweging, rig en scroll-camera; de kaartjes blijven een stabiele boom en de tekeningen in Kerstkamer zijn vaste elementen buiten de render. Was al gebouwd; nagemeten.

### Agent-oppervlak en repo-docs

- **ax-01:** Markdown volgt nu de zichtbare pagina. homeMarkdown() leest rondleidingCopy.ts, experienceFor en placeholderContent en staat in de volgorde van de HTML (kernzin, vijf diensten met bureauzin, Nidus, kerstcase, log-posts, werkwijze met LOWI en Oudenaarde, CV, contact); de sectie Projecten is weg. lowiMarkdown() heeft de drie projectkaarten, nidusMarkdown() heeft Huisregels, de brug en de slot-CTA met mailto. Rolkoppen met ' · ', nergens een em-dash, 404-kop is '# 404: Page not found'. Huisregels en de brug staan enkel in NidusHuisScene.tsx: letterlijk overgenomen als NIDUS_SCENE_TEKST, met een test die faalt als de component wijzigt. De bureauzin staat een keer (bij het aanbod), zoals in de HTML.
- **ax-02:** Elke pagina met een Markdown-route heeft nu <link rel=alternate type=text/markdown>. De Markdown-respons heeft X-Robots-Tag: noindex naast de canonical Link. llms.txt herschreven: Markdown-link per pagina, beschrijvingen ingekort tot hoogstens twee zinnen (helper kort()), Oudenaarde kort, nieuwe home-regel, proefcases onder '## Optional', geen em-dashes, link naar llms-full.txt. Nieuw: /llms-full.txt (alle Engelse pagina's, statisch, zelfde Cache-Control). '/llms-full.txt' staat in de proxy-matcher. 'our home' kwam enkel uit content/nidusCaseStudy.ts; llms.txt gebruikt die tekst niet meer.
- **ax-03:** logPostGraph levert per open post een BlogPosting (headline, description, inLanguage, datePublished, dateModified, author, publisher, mainEntityOfPage, isPartOf, image) en zoekt de post zelf op via basePath; de bestaande aanroep werkt ongewijzigd. BreadcrumbList op /nidus, /lowi, /lowi/oudenaarde-1550, /log en elke log-post. @id's genormaliseerd (NL-home '<site>/#profilepage', EN '<site>/en#profilepage'). Person-node op subpagina's draagt jobTitle, worksFor en sameAs. logPostMetadata zet article:published_time en modified_time. Afwijking van de taak: de afbeelding is niet '<canonical>/opengraph-image' (dat geeft 404, Next plakt in een route group een hash achter de naam); lib/ogImagePath.ts rekent de echte URL na en een test vergelijkt met Next zelf. dateModified komt uit de sitemap-tabel, niet uit post.bijgewerkt; een test faalt als bijgewerkt later is dan lastModified.
- **ax-04:** logOgImage/logOgAlt en logIndexOgImage/logIndexOgAlt in lib/og.tsx (zelfde kaart en bouwstenen, kleinere kop voor lange titels, enkel tekst en een abstract motief). Acht nieuwe opengraph-image.tsx-bestanden. Ook de em-dashes uit de bestaande alt-teksten van Nidus en LOWI gehaald. Let op: het bestand in app/(nl)/log en app/(en)/en/log wordt door Next overgeerfd door onderliggende segmenten zonder eigen afbeelding, dus de gesloten post toont voor mensen de generieke 'Log'-kaart in plaats van de home-kaart; ze heeft geen eigen bestand en er staat niets van haar inhoud op.
- **ax-05:** Een positionering overal. PERSON_THESIS wordt afgeleid uit rondleiding.stelling ('Klaas helps organisations go from AI ambition to something that actually works.'). llms.txt heeft '## Working with Klaas' (voor wie, de vijf diensten samengevoegd uit de oude sectie, samenwerkingsmodel met mailadres, werktalen, regio). Person-JSON-LD: nieuwe description, contactPoint 'first conversation', knowsLanguage. cv.json: summary opent met de kernzin en bevat de bureauzin, basics.image, work[0].url, projects[] (Nidus, Oudenaarde 1550, CRISPR & CHICKN, kerstcase met de URL van de log-post), meta.language en meta.pages; Cache-Control toegevoegd. De zesde bullet 'Functional analysis' is een achtergrondzin geworden, zodat het aantal gelijk loopt met de home. Rollen en trefwoorden van de projecten komen uit bestaande tekst (architectuur van Nidus, de JSON-LD, de kerstcase).
- **ax-06:** lastModified op 2026-12-18 voor home, nidus, lowi, oudenaarde, /log en de log-posts; CV_LAST_MODIFIED ook op 2026-12-18 omdat samenvatting en projecten in cv.json wijzigen. Nieuwe tabel ROUTE_SOURCES en een test die faalt wanneer een bronbestand recenter gecommit is dan de datum van zijn route, en zichzelf overslaat zonder git of bij een ondiepe clone. dateModified van ProfilePage en BlogPosting leest dezelfde tabel. npm run indexnow niet uitgevoerd.
- **ax-07:** Nieuwe AGENTS.md (stack, commando's, mappenkaart, vaste beslissingen, buiten scope, gesloten post, synchronisatieregel, agent-oppervlak, /cv.pdf). CONTEXT.md herschreven naar de woordenschat van vandaag. README en ARCHITECTURE.md bijgewerkt (pagina's, diorama's, agent-oppervlak, headers, validatiecommando's, schrijfwijze Vanslambrouck). De vier audits staan in docs/archive/ met een regel 'verouderd' bovenaan. De twee zinnen in DIORAMA.md noemen de naam niet meer; OVERDRACHT.md kreeg een verwijzing dat de three.js-richting verlaten is. .env.local.example: uitleg bij NIDUS_API_URL aangepast. Verplaatst met gewoon mv in plaats van git mv, omdat git mv de index wijzigt terwijl andere fixers in dezelfde map werken. Geen CLAUDE.md, niets gecommit.
- **ax-08:** '/log' staat in PUBLIC_ROUTES, LOCALIZED_PAGES, MARKDOWN_ROUTES (slug 'log') en llms.txt; logIndexPage, logIndexMetadata, logIndexGraph (CollectionPage met ItemList en BreadcrumbList) en logIndexMarkdown bestaan onder de afgesproken namen. LOG_INDEX was er al van gebied log. Een onbekend pad onder /markdown/ krijgt de Markdown-404; gedaan met een beforeFiles-rewrite in next.config.ts en dynamicParams blijft false, zodat een willekeurig pad geen statische pagina in de cache zet. De proxy-matcher '/log/:path*' dekt '/log' al (nagerekend met path-to-regexp); niets aan de kerst- of gesloten-logica gewijzigd.
- **ax-09:** /cv.pdf is een route handler in plaats van een rewrite: upstream met 3 s timeout en gedeelde cache, dan de statische kopie public/cv/Klaas-Vanslambrouck-CV.pdf als die bestaat, anders een 503 met Retry-After en uitleg in NL en EN. De logica staat in lib/cvPdf.ts omdat een route-bestand van Next geen extra exports mag hebben. Rewrite en waarschuwing uit next.config.ts gehaald. Geen PDF toegevoegd. Het upstream-pad is in productie niet getest (geen NIDUS_API_URL lokaal), enkel met gemockte fetch.
- **ax-10:** poweredByHeader: false, CSP met form-action 'self', upgrade-insecure-requests enkel onder dezelfde voorwaarde als HSTS, Cross-Origin-Opener-Policy: same-origin, images.formats met AVIF en WebP. HSTS ongewijzigd, geen preload. De regels voor /k, /kerst en de wereld staan er exact zoals voorheen. Alle formulieren in de repo posten naar de eigen origin en er zijn geen popups of OAuth-vensters; de kerstpagina's en de Oudenaarde-wereld zijn niet in een browser nagelopen.
- **ax-11:** llms.txt heeft onder de log de regel 'Some posts are closed to automated clients by design; they return 404. Ask Klaas directly via <mail>.' notFoundMarkdown() legt uit dat een 404 ook een pagina enkel voor mensen kan zijn, met llms.txt en het mailadres. proxy.ts en content/gesloten niet aangeraakt.
- **ax-12:** robots: Applebot-Extended, Meta-ExternalAgent, Amazonbot, DuckAssistBot en MistralAI-User toegevoegd met dezelfde disallow-regels; 'host' weg. Nieuw /.well-known/security.txt (Contact, Expires een half jaar na de build, Preferred-Languages, Canonical).
- **beslissing-cv-pdf:** CV-PDF gekopieerd naar public/cv/Klaas-Vanslambrouck-CV.pdf (2 pagina's, Nederlands, nagelezen: geen verboden naam). /cv.pdf serveert lokaal de kopie. Extra, omdat de terugval anders op Vercel stil zou falen: next.config.ts neemt de map mee in de functie via outputFileTracingIncludes (het pad wordt pas bij het draaien samengesteld, dus de tracing ziet het niet) en zet X-Robots-Tag: noindex op het rechtstreekse pad /cv/... AGENTS.md beschrijft hoe het bestand ververst wordt (curl bij nidus-api zelf, niet via de site; nalezen; tests). README, ARCHITECTURE en het commentaar in app/cv.pdf/route.ts zijn bijgewerkt (lokaal geen 503 meer).
- **beslissing-claude-md:** CLAUDE.md in de root aangemaakt: eerste regel '@AGENTS.md', daarna een regel uitleg dat de afspraken in AGENTS.md staan en dat men dat bestand aanpast, niet dit.
- **beslissing-hsts-preload:** Strict-Transport-Security is nu 'max-age=63072000; includeSubDomains; preload', achter dezelfde schakelaar (VERCEL_ENV=production of ENABLE_HSTS=true). AGENTS.md heeft een nieuwe sectie 'HSTS en de preload-lijst': aanmelden op hstspreload.org is een handmatige stap van Klaas; ARCHITECTURE.md is aangepast.
- **gesloten-metadata:** Gecontroleerd dat de gesloten post niets lekt: de head bevat enkel de publieke teaser (titel en een zin uit content/gesloten/openbaar.ts), geen eigen opengraph-afbeelding (erft de algemene Log-kaart, lib/og.tsx kent de gesloten inhoud niet), geen Markdown-alternate, geen trefwoorden, robots noindex/nofollow. Vastgelegd in een nieuwe test. AGENTS.md vermeldt dit nu, en ook dat robots.txt het pad bewust uitsluit (stond al zo op main, met test).
- **agent-oppervlak-controle:** Het agent-oppervlak nagelopen met curl. Alle interne links uit llms.txt geven 200; de 8 Engelse en 8 Nederlandse Markdown-routes geven de juiste inhoud (ook via Accept: text/markdown); onbekende URL's geven de Markdown-404; cv.json is geldige JSON; de JSON-LD van 16 pagina's parseert, met de verwachte types en een Markdown-alternate per pagina; de 18 URL's uit de sitemap geven 200; security.txt klopt. Nergens de verboden naam of een em-dash in de machinebestanden. Daarbij een regressie van een parallelle fixer opgevangen: de Nidus-fixer verhuisde de scene-teksten naar nidusSceneCopy, waardoor lib/markdownPages.test.ts faalde. De Markdown leest die teksten nu uit dezelfde bron in plaats van een letterlijke kopie (NIDUS_SCENE_TEKST is weg).
- **ax-12:** Leesbare .md-aliassen toegevoegd: de pagina-URL plus '.md' (/nidus.md, /en/log/tweede-corrector.md, /en.md; de NL-home is /index.md). Het zijn rewrites naar de bestaande Markdown-route, enkel voor de routes in MARKDOWN_ROUTES. De gesloten post staat daar niet in en heeft dus geen alias; haar .md-adres geeft dezelfde 404 als elke onbekende URL. llms.txt, AGENTS.md, README en ARCHITECTURE vermelden de alias.

### Controle na de fixes

- **Typecheck:** Groen (tsc --noEmit), ook na mijn wijzigingen.
- **Lint:** Groen (eslint . zonder meldingen), ook na mijn wijzigingen.
- **Tests:** Volledige run: 62 bestanden, 1047 geslaagd, 3 overgeslagen, 0 gefaald. Geen kerstspel-timeouts bij deze run. Na mijn wijzigingen draaide ik enkel markdownPages, site en nidus opnieuw (166 geslaagd); de volledige suite niet meer.
- **Build:** npx next build slaagt, zonder waarschuwingen of fouten in de uitvoer. Alle routes in scope worden gebouwd. De build draaide vóór mijn kleine wijzigingen hieronder en is daarna niet herhaald.
- **Kleine herstellingen door de controle:**
  - lib/markdownPages.ts: de home-Markdown (en dus llms-full.txt) bevat nu copy.contactAntwoord ('Ik antwoord meestal binnen twee werkdagen.' / EN-variant) onder contactTekst; gecontroleerd op /markdown/nl/home.
  - components/nidus/NidusMockups.tsx: <figure role=group> vervangen door <div role=group> en <figcaption> door <p> (aria-allowed-role van axe). styles/nidusMockup.module.css: .note kreeg margin 0.
  - styles/nidusMockup.module.css: zonder JavaScript (html:not([data-js])) zijn de schakelaars .deviceToggle en .mobileTabs (Web/Mobiel en schermtabs) verborgen.
  - components/log/proces/Proces.module.css: het nummer in .inhoudKleinNu span gebruikt color-mix(in srgb, var(--accent) 84%, var(--ink)) voor voldoende contrast (axe 4,07:1).
  - Reeds in orde bevonden: lastModified voor /lowi, /lowi/oudenaarde-1550 en /nidus staat op 2026-12-18 in lib/site.ts; de test 'overgenomen Nidus-teksten' in markdownPages.test.ts slaagt nu.

### Eindcontrole na de slotreview (18/12)

Op de volledige werkmap, na alle wijzigingen, opnieuw gedraaid: `npm run typecheck` groen, `npm run lint` groen, `npm test` 62 bestanden en 1047 tests geslaagd (3 overgeslagen), `npx next build` geslaagd.

Niet gecontroleerd:

- een productiebuild op een echt toestel (iPhone in Safari, middenklasse-Android);
- een preview-deploy op Vercel, onder meer om te zien of de statische CV-kopie in de functie van `/cv.pdf` zit;
- de gesloten post `/log/proces-in-kaart` (lokaal een 404 zonder sleutel);
- de foutpagina's met een echte renderfout;
- axe-core na de drie kleine herstellingen van de controle (de slotreview voor toegankelijkheid draaide wel daarna en vond 0 axe-schendingen).

## Bewust niet gedaan door de fixers

- **Gedeelde schil, shell-20:** Minder compositing-lagen in de diorama-bouwstenen (could) niet begonnen. Het vraagt een herbouw van Wand/Regio in Kamer.tsx met LayerTree-metingen voor en na, terwijl vier gebieden die bouwstenen tegelijk gebruiken en herkadreren. Te riskant om in de laatste ronde half te doen.
- **Gedeelde schil, shell-01-foutscherm-visueel:** RouteError en app/global-error.tsx zijn niet met een screenshot gecontroleerd: lokaal kan ik geen renderfout uitlokken zonder een bestand van een ander gebied te breken. Code, typecheck en lint zijn in orde; de opmaak is dezelfde kaart als de 404.
- **LOWI en Oudenaarde 1550, lowi-01 (deel: 1x of 1,5x vellen op DPR 2):** Bewust niet gedaan. De vorige fixer had 1,5x ingesteld; op DPR 2 is dat ingezoomd zichtbaar kartelig tegenover 2x en het scrolde in de meting niet vlotter. De vaste beslissing 'ingezoomd blijft de cel scherp' gaat voor, dus 2x op elk scherm. Het geheugenvoordeel van 1,5x valt daarmee weg.
- **LOWI en Oudenaarde 1550, lowi-01 (deel: p99 strikt onder 33 ms):** Op de dev-server haalt /lowi bij 4x throttle p99 33,3 tot 50 ms naargelang de run (1 tot 2 gemiste frames per standwissel door de React-render in dev-modus). Geen frame boven 100 ms en GPUTask max 6,6 ms zijn wel gehaald. Een meting op een productiebuild mocht ik niet draaien.
- **LOWI en Oudenaarde 1550, lowi-06 (deel: 5 schermen op 360x740):** Op 360x740 begint het verhaal na 5,5 schermen. Verder inkorten zou de strook scene tussen de kaartjes te klein maken; de eis in de taak gold voor 390x844 (4,95).
- **LOWI en Oudenaarde 1550, lowi-09 (deel: nachtfilter):** In donker staat op elk uitknipsel nog de bestaande nachtfilter (brightness en saturate uit --d-svg-filter). Die verklaart de 5 tragere frames in donker. De tinten in de tekeningen zelf aanpassen zou het beeld veranderen, dus gelaten.
- **Nidus, nidus-08-NidusCta:** components/NidusCta.tsx en NidusCta.module.css zijn niet verwijderd: ze worden nog geimporteerd door components/Hero.tsx, components/LowiSection.tsx en components/Skills.tsx (gebied home/shell). Of die drie zelf nog gebruikt worden, heb ik niet kunnen vaststellen.
- **Nidus, nidus-03-kleine-tekst:** Binnen het mockupvenster staat nog tekst van 8,3 tot 10,4 px (eenheden als 'm³' en 'kWh', kleine labels). De pixelmeting geeft daar 2,98 tot 4,42:1; bij zulke kleine letters haalt de anti-aliasing de volle inktkleur niet, dus de echte kleurcontrast is wellicht hoger, maar dat heb ik niet hard kunnen aantonen (mijn eigen berekening uit de CSS-kleuren was onbetrouwbaar door gradients en color-mix). De lettergroottes in de hele mockup optrekken raakt de layout van beide schermen op alle breedtes; dat wou ik in de slotronde niet half doen.
- **Nidus, nidus-07-meting:** De long tasks tijdens scrollen bij 4x CPU-throttle (perf-r1-scroll.mjs) zijn deze ronde niet opnieuw gemeten; enkel de structuur is nagekeken.
- **Log, log-01-teaser-eyebrow:** De gesloten teaser op /log heeft geen regel met soort, periode en leestijd, de drie open posts wel. Het publieke teaserbestand bevat enkel titel en samenvatting; de soort staat in het versleutelde bestand. Ik heb er geen label bij verzonnen. Wil Klaas er een, dan moet hij het zelf kiezen (bv. een veld soort in content/gesloten/openbaar.ts).
- **Log, log-03-proces:** De inhoudstafel en de kruimel op /log/proces-in-kaart zijn niet visueel getest: de pagina geeft lokaal een 404 zonder sleutel. De wijzigingen zijn generiek en dezelfde componenten werken op Oudenaarde en de kerstcase.
- **Log, log-07-mobiel:** De long-task-meting is enkel op desktop met 4x throttle gedraaid, niet met het mobiele profiel.
- **Agent-oppervlak en repo-docs, ax-12 (leesbare .md-aliassen):** Optioneel onderdeel, bewust weggelaten: een alias zoals /log/<slug>.md raakt aan isGeslotenPad en de proxy-matcher, en de taak zegt bij twijfel weglaten. De adressen /markdown/<taal>/<slug> zijn nu officieel en overal gelinkt.
- **Agent-oppervlak en repo-docs, ax-07 (git mv):** De vier audits zijn verplaatst met mv, niet met git mv: dat laatste wijzigt de index en de werkafspraak verbiedt staging terwijl andere fixers in dezelfde map werken. Git herkent de verplaatsing bij het committen.
- **Agent-oppervlak en repo-docs, volledige testsuite:** lib/kerstspel/runner/banen.test.ts (buiten scope) faalde tijdens mijn runs op de timeout van 5 s terwijl de machine door de parallelle fixers belast was; niet onderzocht en niet aangeraakt. Alle andere tests (49 bestanden, 910 tests), tsc en eslint op mijn bestanden zijn groen. next build is niet gedraaid.
- **Agent-oppervlak en repo-docs, screenshots:** Niet van toepassing: deze ronde wijzigde niets zichtbaars in mijn gebied (headers, rewrites, een PDF, docs en tests). In de plaats alle pagina's met curl op status nagelopen (alles 200, de 404's zoals verwacht).
- **Agent-oppervlak en repo-docs, controle-na-andere-fixers:** De controle van het agent-oppervlak is een momentopname terwijl de andere fixers nog werkten. Wijzigen zij daarna nog koppen of tekst, dan moet 'npx vitest run lib' opnieuw draaien; die tests vergelijken de Markdown met de pagina's.
- **Agent-oppervlak en repo-docs, build-verificatie-cv-kopie:** Of de statische CV-kopie echt in de Vercel-functie van /cv.pdf zit (outputFileTracingIncludes) kan enkel een build of preview-deploy tonen; 'next build' was niet toegestaan.

## Open opmerkingen van de controle

- Controles op git status, de naam van het vroegere bureau en em-dashes: niets onder app/(kerst), app/(kerstspel), components/kerst, beheer of prototype gewijzigd. De naam komt enkel voor in content/logPosts.test.ts, een test die controleert dat hij nergens anders staat. Em-dashes staan enkel in tests en docs/archive, niet in nieuwe tekst.
- Dev-server op 3410 antwoordt: alle pagina's in scope en het agent-oppervlak geven 200, /log/proces-in-kaart en /bestaat-niet geven 404. In dev.log staan alleen oude '[browser] unhandledRejection: No link element found for chunk ..css' (HMR-ruis in dev). Geen server-runtimefouten gezien.
- Niet gedaan, voor Klaas of de gebieden: oude home-componenten opruimen (Hero, CVSection, ExperienceTimeline, EducationList, LanguageSkillsList, LowiSection, ProjectCard, Skills, NidusCta, ContactFooter, home.module.css-klassen, X-ray-context, JarvisExplain*). Een deel is volgens de lijst al weg; ik heb niets verwijderd.
- Niet gedaan, docs: DIORAMA.md (regels 89 en 277, secties 'Open' en 'Na akkoord ongebruikt', CelTekening), docs/observatory.md, scripts/screenshots.ts en commentaar in JarvisPresence.tsx en SketchSection.tsx noemen nog verwijderde componenten.
- Niet gedaan: trackValidation.ts aanvaardt nog het event xray_toggle (bewust laten staan); markdownPages.ts kan LABELS.inTheCell, LABELS.inLowi en de verdiepingtitels uit NIDUS_STOPS uit hun bronbestand lezen (optionele opschoning).
- Niet gedaan, visueel en design (grotere ingrepen, meten in de browser): nidus-print (blad 1 halfleeg, mockup afgesneden op blad 3), log-print (footer alleen op laatste blad), Jarvis-knop dicht bij bijschrift op /lowi (1440) en tegen de leestekst op 768, Jarvis-knop bedekt footerlink 'Nidus' bij focus op 390, kaartjes iets hoger dan het venster op 1024x768 en 1280x720, zwarte band bij programmatische scroll in donker (body-achtergrond), dubbele gestippelde lijn onder de header op Nidus, pijl met eigen onderstreping in 'Alle posts' en 'Terug naar de log'.
- Voor Klaas: de CV-PDF in public/cv bevat het Gmail-adres en em-dashes als opsommingsteken (komt uit nidus-api); de site toont hello@klaasvanslambrouck.dev. De terugval van /cv.pdf bij onbereikbare nidus-api moet op de preview-deploy getest worden. .env.local.example kan een regel krijgen over de statische CV-kopie en HSTS-preload. Ongebruikte three.js-bestanden in components/lowi-cel (useCelInterpolatie, celGeometrie, celInstellingen, celPalet) blijven staan en worden enkel door een test gebruikt.
- Hulpje shot.mjs zet localStorage 'theme', maar de site leest 'cv-theme'. De screenshots volgen dus enkel colorScheme; een test op een bewaarde themakeuze moet 'cv-theme' zetten.
- Geen axe- of printcontrole opnieuw gedraaid na mijn drie kleine CSS- en JSX-wijzigingen. Alleen curl op 200/404, typecheck, lint en de gerichte tests.

## Hoe verdergaan

De kortste weg naar 9/10 op elke lens, in volgorde van effect:

1. **De CV-PDF** (agent experience, UX): een nieuwe export uit nidus-api met het adres van de site, de site-URL en LinkedIn, ingebedde lettertypes zonder ligatuurverlies, titel, auteur en taal; op de Engelse pagina's het label "PDF in Dutch" of een Engelse versie. Zie `ax-slot-01`, `ax-slot-02`, `ux-slot-03`.
2. **De log vindbaar maken en afwerken** (UX, visueel): "Log" in footer en mobiel menu (beslissing van Klaas of het ook in de kop mag), een metaregel op de gesloten teaser (Klaas kiest het label), een visueel anker op het overzicht en de korte posts. Zie `ux-slot-02`, `visueel-slot-03`, `visueel-slot-04`.
3. **Opengraph-beelden in de papieren huisstijl** met de kernzin. Zie `ux-slot-01`.
4. **LOWI**: de hoofdstukrij die op tablet over de projecten ligt (`mobiel-slot-01`, `mobiel-slot-02`) en de harde hoek van de hoofdstukbalk over de cel in donker (`visueel-slot-01`).
5. **Toegankelijkheid**: de menuknop zonder afwijkend `aria-label`, een accenttoken voor tekst van minstens 4,5:1, het huidige hoofdstuk ook zonder kleur herkenbaar, en een `forced-colors`-blok. Zie `a11y-slot-01` tot `a11y-slot-04`. Dit is klein werk en brengt de lens wellicht op 9.
6. **Bundels** (performance): leesposts zonder kerst- en procesmodules, de home als servercomponent, de gedeelde CSS-chunk van 114 KB opsplitsen. Zie `performance-slot-01` tot `performance-slot-03`. Meten tegen een productiebuild.
7. **404 en foutpagina's**: volledige navigatie, footer en een merkmoment. Zie `visueel-slot-02`.
8. **Nederlands in de Engelse uitvoer** wegwerken en bewaken met een test. Zie `ax-slot-03`, `ux-slot-04`.

Startprompt voor een volgende sessie:

> Lees `docs/redesign-3d/WERELDKLASSE-REVIEW.md` in de worktree `~/Repo/lowi-cv-topnotch` (branch `feat/wereldklasse-review`). Werk de lijst onder "Hoe verdergaan" af, begin bij punt 1, en laat daarna zes verse reviewers (visueel, mobiel, toegankelijkheid, UX, performance, agent experience) opnieuw scoren tot elke lens minstens 9/10 geeft. Raak de kerstpagina, het kerstspel, het beheer en de prototypes niet aan. Commit of push niet zonder akkoord.

Open beslissingen voor Klaas:

- Mag "Log" in de kop van de site, of enkel in footer en mobiel menu?
- Welk label krijgt de gesloten post in het overzicht (soort, periode, leestijd)?
- Klopt de nieuwe volgorde van de beslissingen op /nidus?
- Komt er een Engelse CV-PDF, of volstaat het label "PDF in Dutch"?
- Het domein aanmelden op hstspreload.org (handmatig, moeilijk terug te draaien).
- De naam van de vroegere werkgever achter de proefcases staat nog in de git-historie van de publieke repo.

## Backlog per lens: wat er nog nodig is voor 9/10

Elke lens hieronder geeft eerst het minimum voor 9/10 volgens de slotreviewer, dan de scores per pagina en dan alle open bevindingen, de belangrijkste eerst. De id's (zoals `visueel-slot-01`) zijn bedoeld om in een volgende sessie naar te verwijzen.

### Visueel design (desktop): 8,5

**Minimaal nodig voor 9/10**

Totaal nu 8,5. Voor minstens 9 moeten minimaal deze punten weg: (1) de naad en het gordijn in de donkere LOWI-cel (visueel-slot-01); (2) de 404 en foutpagina op het niveau van de rest brengen met volledige navigatie, footer en een papieren of wollen merkmoment (02); (3) het logoverzicht en de twee korte posts een visueel anker en schetsboek-accenten geven, en de gesloten post een metaregel (03, 04, 11); (4) de afgesneden of loszwevende elementen in de scènes opruimen: boom achter het hero-kaartje, stempel VEREENVOUDIGD, gebouw achter het kaartje op Oudenaarde, afgeknipte labels op het poppenhuis (05, 06, 13, 14); (5) de hoofdtekst op de home-kaartjes naar 16-17px (07). De overige punten (donker eiland, Nidus-leessecties, 1920-schaal) tillen het geheel daarna richting 9,2.

Wat ik niet heb kunnen beoordelen: de foutpagina's zijn niet gerenderd (enkel code gelezen), /log/proces-in-kaart toont lokaal enkel de 404, en van /en/lowi, /en/log en de donkere varianten van de twee korte posts zijn de screenshots wel genomen maar niet elk apart in detail bekeken. Hover- en focusstanden en de stand met Beweging uit vielen buiten wat ik gecontroleerd heb. Alle screenshots staan in /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-visueel/ (contactbladen als sheet-<pagina>-<breedte>-<thema>.png), de scripts in /private/tmp/claude-502/s/564922825017/scratchpad/tools/ (visueel-batch.mjs, visueel-meet.mjs, visueel-contrast.mjs). Er is niets in de repo gewijzigd.

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / (NL) | 8,7 | Sterkste pagina. Hero, dorp en kaartjes zijn rustig en coherent in licht en donker, op 1440 en 1920. Onder 9 door kleine afwerkfouten: een boom die half achter het hero-kaartje uitsteekt, 15px als hoofdtekst op de kaartjes, een vlakke grijsgroene eilandmassa in donker en afgeknipte handschriftlabels op het poppenhuis. |
| /en | 8,7 | Loopt visueel gelijk met NL (6 scrollstanden licht bekeken, hero donker). Zelfde punten als NL; de fluo-band in donker oogt als een vuile olijfkleurige veeg onder 'something that actually works'. |
| /lowi (en /en/lowi) | 8,6 | De papieren cel is prachtig en scherp ingezoomd. In donker is er een harde rechthoekige naad waar de hoofdstukbalk de cel afsnijdt en een verticale 'gordijn'-overgang; de stempel VEREENVOUDIGD zweeft los van de cel in hoofdstuk 07. /en/lowi enkel als screenshots genomen, niet apart in detail bekeken. |
| /lowi/oudenaarde-1550 | 8,9 | Bijna 9: scène, drop cap, inhoudstafel, voortgangslijn en beeldritme kloppen in beide thema's. Enkel een gebouw dat half achter het kaartje uitsteekt bij halte 02. |
| /nidus (en /en/nidus) | 8,6 | Poppenhuis en haltes zijn sterk, de overgang naar 'Interface' is netjes. De leessecties daarna zijn vlakker: mockup staat niet op het raster van de kop, de margekolom bij Beslissingen is bij de meeste items leeg, en het slot 'En in jouw organisatie?' is kaal. |
| /log (overzicht, NL en EN) | 8,0 | Rustig en correct, maar het vlakste scherm van de site: vier tekstregels in een kolom van 620px, geen enkel beeld of papieren accent, en de gesloten post mist de metaregel die de drie andere wel hebben. |
| /log/agents-in-het-lab | 8,3 | Goede leestypografie (18px/29.7px, 620px), consistent in donker. Geen enkel visueel anker of schetsboek-accent, waardoor de pagina generiek oogt naast de rest. |
| /log/tweede-corrector | 8,3 | Zelfde oordeel als agents-in-het-lab; EN-variant op 1920 genomen en in orde. |
| /log/een-kerst-in-wol | 8,9 | Rijkste leespagina: kerstkamer, inhoudstafel, beeldparen. Tussen de haltes zijn de vervaagde objecten vrij zichtbaar (rommeliger dan op de andere scènes). |
| /log/proces-in-kaart | 7,8 | Lokaal zonder sleutel enkel de 404 (verwacht), in licht en donker bekeken. De post zelf is niet beoordeeld; de score is die van de 404. |
| 404 (/bestaat-niet, /en/bestaat-niet) | 7,8 | Verzorgd kaartje, maar een uitgeklede kop (geen Contact, geen taal- of themaknop), geen footer en een volledig lege rechterhelft. Geen merkmoment op een site die van papieren scènes leeft. |
| Foutpagina's (error.tsx, global-error.tsx) | 7,5 | Niet gerenderd, enkel de code gelezen: RouteError deelt de opbouw van de 404 (StatusKop + StatusKaart), dus dezelfde beperkingen; global-error gebruikt inline kleuren. De score is een inschatting, geen visuele meting. |

**Open bevindingen**

#### visueel-slot-01 (major) · /lowi, /en/lowi (donker)

**Probleem.** In donker snijdt de achtergrond van de hoofdstukbalk (01-07) de cel af met een harde rechthoekige hoek: rond x=600-620, y=75-140 staat een donker blok over de crèmekleurige cel, terwijl de cel er vlak onder zacht uitvloeit tussen x=600 en x=760. Samen leest dat als een naad plus een verticaal 'gordijn' in plaats van één zachte overgang. Reproduceren: /lowi, donker, 1440x900, scroll 40% (hoofdstuk 04 Ribosomen). Bewijs: shots/slot-visueel/lowi-1440-dark-s40.png. In licht valt dit weg omdat balk en papier dezelfde kleur hebben.

**Oplossing.** Laat de achtergrond van de hoofdstukbalk met dezelfde horizontale gradient uitvloeien als de scrim onder de kaartkolom (of beperk de balk tot de breedte van de kaartkolom en geef hem rechts een mask-image linear-gradient). Controleer daarna hoofdstuk 03-06 in donker op 1440 en 1920. Niets op .camera/.rig/.groep zetten.

**Bestanden.** `components/lowi-cel/LowiCelPagina.module.css`, `components/lowi-cel/LowiCelPagina.tsx`

#### visueel-slot-02 (major) · 404 en foutpagina's

**Probleem.** De 404 valt uit de toon van de site: de kop toont enkel WERK / LOWI / NIDUS / CV rechts (geen Contact, geen NL/EN, geen DONKER/LICHT), er is geen footer, en het kaartje (640px) staat links met een volledig lege rechterhelft, op 1920 nog nadrukkelijker. Er is geen enkel papieren of wollen merkmoment. De foutpagina (RouteError) deelt dezelfde opbouw. Bewijs: shots/slot-visueel/bestaat-niet-1440-light-s0.png, en_bestaat-niet-1920-light-s0.png.

**Oplossing.** Binnen de bestaande opzet zonder providers: (1) zet rechts van het kaartje een statische, decoratieve illustratie (aria-hidden), bijvoorbeeld de wollen Klaas bij de brievenbus of een wegwijzer uit het dorp als SVG of WebP; (2) voeg een eenvoudige statische footer toe met mailadres, CV (PDF) en LinkedIn in dezelfde stijl als SiteFooter; (3) voeg Contact toe aan de kop zodat de navigatie gelijk is aan de andere pagina's. Doe hetzelfde in RouteError via de gedeelde StatusKop/StatusKaart.

**Bestanden.** `components/SiteNotFound.tsx`, `components/SiteStatus.tsx`, `components/RouteError.tsx`, `styles/siteStatus.module.css`, `app/global-error.tsx`

#### visueel-slot-03 (minor) · /log, /en/log

**Probleem.** Het logoverzicht is het vlakste scherm van de site: titel, lead en vier tekstitems in één kolom van 620px, zonder beeld, zonder schetsboek-accent en zonder onderscheid tussen een uitgebreide case van 11 minuten en een proefcase van 2 minuten. Bewijs: shots/slot-visueel/sheet-log-1440-light.png en sheet-log-1440-dark.png.

**Oplossing.** Geef de kerstcase (en eventueel andere posts met beelden) een klein beeld of papieren vignet naast de titel, en maak het eerste item iets groter als uitgelichte post. Hou het rustig: één beeld per item, geen kaartjesraster. Een fluo-accent op één woord in de lead volstaat als schetsboek-signaal.

**Bestanden.** `components/log/LogIndexRoute.tsx`, `components/log/LogPost.module.css`, `content/logPosts.ts`

#### visueel-slot-04 (minor) · /log, /en/log

**Probleem.** De gesloten post ('Een commercieel proces in kaart brengen met AI als werkpartner') heeft geen metaregel, terwijl de drie open posts er elk een hebben (soort · datum · leestijd). Daardoor breekt het verticale ritme van de lijst en lijkt het item onaf. Oorzaak in de code: GESLOTEN_TEASERS rendert geen LogMeta.

**Oplossing.** Geef gesloten teasers een eigen korte metaregel in dezelfde stijl, bijvoorbeeld 'Praktijk · 2026 · gesloten post' (NL) en de EN-tegenhanger, uit content/gesloten/openbaar.ts. Geen inhoud van de post zelf prijsgeven.

**Bestanden.** `components/log/LogIndexRoute.tsx`, `components/log/LogKop.tsx`, `content/gesloten/openbaar.ts`

#### visueel-slot-05 (minor) · / en /en (hero)

**Probleem.** In de hero steekt een boom van het dorp half achter de rechterrand van het hero-kaartje uit: op 1440 rond x=655, y=490, op 1920 rond x=895, y=575. Het leest als een afgesneden element. Bewijs: shots/slot-visueel/home-1440-light-s0.png, home-1920-light-s0.png, enx-dark-s0.png.

**Oplossing.** Verschuif die boom in de overzichtsstand een stuk naar rechts of naar achteren, of laat hem in de halte 'overzicht' weg. Controleer op 1440 en 1920, licht en donker.

**Bestanden.** `components/home/dorp/Dorp.tsx`, `components/home/dorp/DorpScene.tsx`

#### visueel-slot-06 (minor) · /lowi, /en/lowi (hoofdstuk 07 Deling)

**Probleem.** De stempel VEREENVOUDIGD staat los linksboven in de scènekolom (rond x=645-790, y=130-170 op 1440), ver van de cel en met weinig contrast. Hij oogt als een verdwaald element en niet als een stempel op de tekening. Bewijs: shots/slot-visueel/lowi-1440-light-s80.png (ook in donker zichtbaar in sheet-lowi-1440-dark.png).

**Oplossing.** Zet de stempel op of tegen de rand van de cel (bijvoorbeeld rechtsonder over de celrand, licht gekanteld) of verplaats hem naar het kaartje naast de zin 'Vereenvoudigde overgang'. Verhoog het contrast tot het niveau van de andere schetsboek-stempels.

**Bestanden.** `components/lowi-cel/LowiCelPagina.tsx`, `components/lowi-cel/LowiCelPagina.module.css`, `components/lowi-cel/PapierCel.tsx`

#### visueel-slot-07 (minor) · / en /en

**Probleem.** De hoofdtekst op de home-kaartjes is 15px (gemeten: 2334 tekens op 15px, 534 op 13px), terwijl LOWI en Nidus 17px gebruiken en de leespagina's 18px. Het kaartje 'Waarmee je bij mij terecht kunt' is de kernboodschap voor klanten en is net het kleinst gezet. Op 1920 schaalt niets mee en oogt de tekst nog kleiner.

**Oplossing.** Zet de lopende tekst op de home-kaartjes op 16 tot 17px (zoals de kaartjes op Nidus) en de kleine regels op minstens 14px. Controleer dat het kaartje 'Wat ik maakte' op 1440x900 dan nog onder de header past of netjes doorschuift.

**Bestanden.** `components/home/dorp/DorpScene.module.css`, `components/home/dorp/Loopbaan.tsx`, `components/diorama/Scene.module.css`

#### visueel-slot-08 (minor) · /, /en, /nidus (donker)

**Probleem.** In donker is het eiland één grote, vlakke grijsgroene massa. Bij ingezoomde haltes (bijvoorbeeld home halte 2 en Nidus 'Gelijkvloers') vult dat vlak de halve viewport zonder textuur of lichtval, terwijl de objecten hun dagkleuren houden. De nachtversie oogt daardoor minder afgewerkt dan de dagversie. Bewijs: shots/slot-visueel/home-1440-dark-s20.png, sheet-nidus-1440-dark.png.

**Oplossing.** Geef het eiland in donker een zachte radiale lichtval (maanlicht van rechtsboven, donkerder naar de rand) en maak de tint iets dieper en blauwer zodat hij bij de nachtlucht aansluit. Enkel op de bladeren (SVG-vlakken), niet op .camera/.rig/.groep.

**Bestanden.** `components/home/dorp/Dorp.module.css`, `components/home/dorp/Dorp.tsx`, `components/nidus/huis/Poppenhuis.tsx`, `components/diorama/Diorama.module.css`

#### visueel-slot-09 (minor) · /nidus, /en/nidus (Beslissingen)

**Probleem.** De margekolom links bij Beslissingen bevat bij sommige items een handgeschreven correctie ('Recharts → custom', 'database → browser') en bij de meeste enkel een datum. Het ritme is daardoor onregelmatig en de kolom van 260px blijft meestal leeg. Bewijs: shots/slot-visueel/nidusx-light-s90.png.

**Oplossing.** Kies één lijn: ofwel krijgt elke beslissing een korte margenotitie (twee tot drie woorden in handschrift), ofwel versmalt de margekolom en verhuist de correctie naar boven de kop. Hou NL en EN gelijk.

**Bestanden.** `components/nidus/NidusDecisions.tsx`, `content/placeholderContent.ts`, `components/routes/NidusRoute.tsx`

#### visueel-slot-10 (minor) · /nidus, /en/nidus (Interface)

**Probleem.** De mockup staat gecentreerd (x=273 tot 1167 op 1440) terwijl de kop 'Interface', de intro en de Web/Mobiel-knoppen links op het raster staan (x=96). De linkerrand van de mockup lijnt met niets uit. Bewijs: shots/slot-visueel/nidusx-dark-s70.png.

**Oplossing.** Lijn de mockup links uit op x=96 en laat hem tot de volle contentbreedte (1248px) lopen, of centreer ook de kop en de knoppen boven de mockup. De eerste optie sluit aan bij de rest van de pagina.

**Bestanden.** `components/nidus/NidusMockups.tsx`, `components/nidus/nidusMockup.module.css`

#### visueel-slot-11 (minor) · /log/agents-in-het-lab, /log/tweede-corrector (NL en EN)

**Probleem.** De twee korte posts zijn typografisch in orde maar hebben geen enkel visueel anker: geen drop cap (Oudenaarde heeft er wel een), geen fluo, geen annotatie, geen beeld. Naast de kerstcase en Oudenaarde ogen ze als een standaard blogsjabloon. Bewijs: shots/slot-visueel/sheet-log_tweede-corrector-1440-light.png, sheet-log_agents-in-het-lab-1440-dark.png.

**Oplossing.** Gebruik het schetsboek dat volgens CONTEXT.md bij elke weergave hoort: dezelfde drop cap als op Oudenaarde, één fluo-markering op de kernzin van de lead, en één margenotitie of uitgelicht citaat per post. Geen diorama, de pagina blijft rustig.

**Bestanden.** `components/log/LogPostRoute.tsx`, `components/log/LogPost.module.css`, `content/logPosts.ts`

#### visueel-slot-12 (minor) · /log/een-kerst-in-wol (licht)

**Probleem.** Tussen de haltes zijn de objecten buiten focus duidelijk zichtbaarder dan op de home en Nidus: raam, zetel met katten, platenkast, statief en boom staan als bleke silhouetten achter en rond de scherpe salontafel. Het beeld is daar rommeliger dan de regel 'één plek tegelijk scherp' belooft. Reproduceren: 1440x900, licht, scroll 8%. Bewijs: shots/slot-visueel/kerstx-light-s8.png.

**Oplossing.** Trek de vervaging van de kerstkamer gelijk met het dorp (--vaag-sterkte rond 0.93) of laat de scrim achter de scène tijdens een halte sterker dekken. Controleer de vijf haltes in licht.

**Bestanden.** `components/log/kerst/Kerstkamer.tsx`, `components/log/kerst/KerstkamerScene.tsx`, `components/diorama/Kamer.tsx`, `components/diorama/Diorama.module.css`

#### visueel-slot-13 (polish) · /lowi/oudenaarde-1550 (halte 02 De muur)

**Probleem.** Bij halte 02 steekt een gebouw (de abdij) half achter de rechterrand van het kaartje uit, rond x=536-575, y=450-540 op 1440. Bewijs: shots/slot-visueel/oudx-dark-s10.png.

**Oplossing.** Verschuif de camerastand 'muur' een fractie naar rechts of verberg Ename in die stand, zodat er niets half achter het kaartje staat.

**Bestanden.** `components/lowi/oudenaarde/StadScene.tsx`, `components/lowi/oudenaarde/Stad.tsx`

#### visueel-slot-14 (polish) · / en /en (halte 'Wat ik maakte'), /nidus

**Probleem.** De handgeschreven labels op het poppenhuis worden door de geometrie afgesneden: 'client' leest als 'clie' en 'api' zit half achter een balk. Bewijs: shots/slot-visueel/home-1440-light-s40.png, nidusx-light-s64.png (api half verborgen).

**Oplossing.** Verplaats de labels naar een vlak dat in elke camerastand vrij ligt (bijvoorbeeld op de achterwand hoger of op de vloerrand), of verberg ze in de standen waar ze niet volledig zichtbaar zijn.

**Bestanden.** `components/nidus/huis/Poppenhuis.tsx`, `components/home/dorp/Dorp.tsx`

#### visueel-slot-15 (polish) · / en /en, /nidus (donker)

**Probleem.** De fluo-markering in donker is een lage band in gedempt geel op teal. Onder 'something that actually works' en 'zenuwstelsel van ons huis' oogt ze olijfkleurig en vuil, niet als een markeerstift. Bewijs: shots/slot-visueel/enx-dark-s0.png.

**Oplossing.** Verhoog in donker de verzadiging en helderheid van de band (dichter bij het geel van de dagversie, met iets minder dekking) of maak er een heldere, 3px dikke handgetekende onderlijning van.

**Bestanden.** `components/sketch/sketch.module.css`

#### visueel-slot-16 (polish) · / en /en (halte contact)

**Probleem.** Bij de contacthalte zijn de twee bomen veel groter dan de brievenbus, die het eigenlijke onderwerp is, en de stam van de voorste boom lost onderaan op in de overgang naar de footer. Bewijs: shots/slot-visueel/home-1440-light-s100.png.

**Oplossing.** Zoom in de stand 'post' iets verder in op de brievenbus of schuif de voorste boom uit beeld, en laat de uitvloeiing naar de footer onder de boomvoet beginnen.

**Bestanden.** `components/home/dorp/DorpScene.tsx`, `components/home/dorp/Dorp.tsx`

#### visueel-slot-17 (polish) · / (hero, 1920)

**Probleem.** Onder het hero-kaartje op 1920x1080 is een flauwe band met verticale strepen zichtbaar (rond x=660-900, y=830-1000): een spoor van de vervaagde scène achter de scrim. Bewijs: shots/slot-visueel/home-1920-light-s0.png.

**Oplossing.** Laat de papier-scrim op brede schermen tot onder het kaartje volledig dekken, of verberg de vervaagde objecten in de overzichtsstand met visibility in plaats van een lage dekking.

**Bestanden.** `components/home/dorp/DorpScene.module.css`, `components/diorama/Scene.module.css`

#### visueel-slot-18 (polish) · alle pagina's op 1920

**Probleem.** Op 1920x1080 blijft alles op de breedte van 1248px en schalen enkel de displaykoppen mee (bijvoorbeeld 56 naar 60px, 34.6 naar 41.6px). Lopende tekst en kaartjes blijven even groot, waardoor de pagina's op een groot scherm klein in het midden staan. Bewijs: shots/slot-visueel/sheet-home-1920-light.png, sheet-nidus-1920-light.png.

**Oplossing.** Laat boven 1680px de contentbreedte en de basisgrootte licht meegroeien met clamp (bijvoorbeeld contentbreedte tot 1360px en kaarttekst plus 1px), en laat de scènes de extra ruimte rechts gebruiken.

**Bestanden.** `styles/siteChrome.module.css`, `components/diorama/Scene.module.css`, `app/globals.css`

**Wat al sterk is en zo moet blijven**

- Eén herkenbare beeldtaal over alle pagina's: Alfa Slab One voor koppen, Karla voor tekst, papierkleur, teal en terracotta, met dezelfde kaartjes, links en knoppen overal.
- De scènes (dorp, cel, poppenhuis, kerstkamer, Oudenaarde) zijn op elke bekeken scrollstand scherp, zonder horizontale scroll en zonder consolefouten buiten de geblokkeerde tracking.
- Header en footer lijnen op alle pagina's exact uit (links 96px, rechts 1344px op 1440; 336/1584 op 1920), de footer is overal 219px hoog.
- De leestypografie is sterk: 18px op 29.7px regelhoogte in een kolom van 620px, met inhoudstafel en voortgangslijn op de lange pagina's.
- Donker is een eigen ontwerp (nachtlucht, maan, verlichte vensters in Oudenaarde), geen omgekeerde kleuren.
- NL en EN lopen visueel gelijk op de bekeken pagina's.

### Mobiel en responsive: 8,5

**Minimaal nodig voor 9/10**

Minimaal nodig voor 9: (1) mobiel-slot-01 oplossen, de hoofdstukrij van LOWI mag niet over de projecten liggen; dat is de enige echte fout en ze zit op tablet helemaal onderaan in beeld. (2) mobiel-slot-02: één betrouwbaar gedrag voor die rij op smalle schermen. (3) mobiel-slot-03: de lege banden tussen de kaartjes op gsm inkorten op de vier scene-pagina's. (4) mobiel-slot-04: tablet-portret een eigen stand geven in plaats van de opgeschaalde gsm-layout. (5) De kleine raakdoelen wegwerken (mobiel-slot-05 en -06). Daarmee komen LOWI, Nidus en home op 9; de log zit er al.

Wat ik niet getest heb, en wat dus nog open staat: echte toestellen en Safari/iOS (alles is Chromium-emulatie, dus adresbalk, svh en veilige zones zijn niet bewezen); de foutpagina's (geen fout uitgelokt); de gesloten post (lokaal een 404); prefers-reduced-motion en de knop Beweging op gsm; het Jarvis-paneel met een antwoord erin en met het toetsenbord open; EN donker enkel op 360 en 768. Het agent-oppervlak (llms.txt, cv.json, Markdown, enzovoort) heeft geen mobiele weergave en is in deze lens niet gescoord. Alle screenshots en audits staan in /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-mobiel/, de scripts in /private/tmp/claude-502/s/564922825017/scratchpad/tools/ (mob-audit.mjs, slot-mob-int.mjs, slot-mob-int2.mjs, slot-mob-lowinav.mjs). In de repo is niets gewijzigd.

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / en /en (home) | 8,7 | Geen horizontale scroll op 360/390/768/820/1024/844x390. Hero, menu, CV-knop en Jarvis-paneel zijn op gsm heel verzorgd; landscape is een eigen, goede layout. Onder 9 door lege banden tussen kaartjes (tot ~40% van het scherm, vooral donker rond y3520 op 390) en door tablet-portret, dat een opgeschaalde gsm-layout is met een smal kaartje en een leeg onderste derde. Twee log-links van 30 px hoog. |
| /lowi en /en/lowi | 8,0 | De cel en de kaartjes werken goed op gsm en tablet. Eén echte fout: de plakkende hoofdstukrij 01-07 blijft staan voorbij de cel en ligt over de projectensectie (op 820x1180 in het Nidus-kaartje naast de knop, op 390 over de eyebrow). Op gsm verdwijnt de rij ook telkens half onder de kaartjes. In landscape is de cel amper te zien en valt de lede buiten het eerste scherm. |
| /lowi/oudenaarde-1550 (NL en EN) | 8,6 | Sterke leespagina met plakkende inhoudstafel en voortgangsbalk; beelden en cijfers schalen goed. 22 schermen op 390 en 36 in landscape is lang, maar de inhoudstafel vangt dat op. Lege banden tussen de scene-kaartjes en een lege strook voor het artikel begint. |
| /nidus en /en/nidus | 8,5 | Poppenhuis en kaartjes lezen goed op 390 en 360; de mockup start terecht in 'Mobiel'. Rond y500 op 390 en op 768 (y600, y1200, y6600) is de onderste helft van het scherm leeg. Op 768 ligt het kaartje 'Op de nok: het nest' over het nest zelf. Web/Mobiel-knoppen zijn 42 px hoog, drie mockup-teksten zijn kleiner dan 12 px. |
| /log en /en/log (overzicht) | 9,0 | Rustig, leesbaar, grote raakdoelen, 2,3 schermen op 390, geen overflow, licht en donker in orde. Geen merkbare gebreken op de geteste formaten. |
| /log/agents-in-het-lab en /log/tweede-corrector (NL en EN) | 9,0 | Goede leesmaat (17 px op gsm, 18 px op tablet), voortgangsbalk, duidelijke slotblokken. Enige smet: de kruimel 'Log' is een raakdoel van 32x15 px. |
| /log/een-kerst-in-wol (NL en EN) | 8,6 | Scene, cijfers, galerij en inhoudstafel werken op alle geteste breedtes. De inhoudstafel opent netjes met rijen van 44 px. Zelfde lege banden tussen de scene-kaartjes als elders (donker y600 en y2400), kruimel 'Log' te klein, 23 schermen op 390. |
| /log/proces-in-kaart | 8,5 | Geeft lokaal de verwachte 404; beoordeeld als de 404-pagina. De echte post kon ik niet bekijken. |
| 404 (/bestaat-niet, /en/bestaat-niet) | 8,5 | Duidelijk, tweetalig correct, licht en donker in orde. Op 360x740 is de pagina 41 px hoger dan het scherm en valt 'CV' alleen op een tweede regel; navigatielinks zijn smaller dan 44 px (20 tot 41 px breed). |
| Foutpagina's (error.tsx, global-error.tsx) | 8,0 | Niet visueel getest: ik heb geen fout uitgelokt. Ze delen de stijl van de 404 (styles/siteStatus.module.css), dus de score is een afgeleide schatting, geen meting. |

**Open bevindingen**

#### mobiel-slot-01 (major) · /lowi, /en/lowi

**Probleem.** De plakkende hoofdstukrij (01-07, `.hoofdstukKnoppen`) blijft zichtbaar voorbij de cel en ligt over de projectensectie. Bewijs: op 820x1180 donker, helemaal onderaan de pagina, staat de rij in het Nidus-projectkaartje naast de knop 'Ontdek Nidus' (shots/slot-mobiel/820/_lowi-820x1180-dark-s100.png). Op 390x844 donker ligt ze rond scrollY 8640 over de eyebrow 'ÉÉN LAB. VERSCHILLENDE RICHTINGEN.' (shots/slot-mobiel/strip/lowi390d/y08640.png). Oorzaak: de nav is `position: sticky; height: 0; z-index: 2` in een container die ook `#lowi-projecten` omvat.

**Oplossing.** Laat de rij eindigen met het laatste hoofdstuk: zet de nav in een wrapper die enkel de hoofdstukken omvat (niet de projecten), of geef `.projecten` een eigen stapelcontext boven de rij (`position: relative; z-index: 3` met dekkende achtergrond), of verberg de rij met `visibility: hidden` zodra `#lowi-projecten` in beeld komt. Controleer daarna op 390, 768, 820 en 844x390, licht en donker, tot helemaal onderaan.

**Bestanden.** `components/lowi-cel/LowiCelPagina.tsx`, `components/lowi-cel/LowiCelPagina.module.css`

#### mobiel-slot-02 (minor) · /lowi, /en/lowi

**Probleem.** Op gsm en tablet-portret staat de hoofdstukrij midden in het scherm (rond y 430 op 390x844) en schuiven de kaartjes eroverheen. De rij is daardoor afwisselend zichtbaar, half afgesneden door de kaartrand (shots/slot-mobiel/strip/lowi390d/y00720.png: 02-07 half weg, actieve bol half onder het kaartje) of volledig bedekt. Een raakdoel dat komt en gaat is onbetrouwbaar; de audit meldt de zeven links als bedekt op scroll 0,8.

**Oplossing.** Kies één gedrag op smalle schermen: plak de rij vast direct onder de header als een dunne balk boven de kaartjes (zoals de inhoudstafel 'In dit verhaal' op de log), of toon ze enkel in de vrije strook en laat ze vervagen voor een kaartje haar raakt. De breedte van de links mag dan van 40 naar 44 px.

**Bestanden.** `components/lowi-cel/LowiCelPagina.module.css`, `components/lowi-cel/LowiCelPagina.tsx`

#### mobiel-slot-03 (minor) · /, /nidus, /log/een-kerst-in-wol, /lowi/oudenaarde-1550 (NL en EN)

**Probleem.** Tussen twee kaartjes valt op gsm geregeld een lege band van 30 tot 45% van het scherm, terwijl de scene al achter het vertrekkende kaartje zit of in donker gedoofd is. Bewijs op 390x844: home donker y3520 (onderste ~40% leeg), Nidus licht y500 (onderste helft leeg), kerst donker y600 en y2400, Oudenaarde donker y1000. Zie shots/slot-mobiel/m-strip-home390d.png, m-strip-nidus390.png, m-strip-kerst390d.png, m-strip-oud390d.png. Het voelt als wachten en verlengt de scroll.

**Oplossing.** Verklein op smalle schermen de afstand tussen de haltes (de marge of min-height per kaartje in de gedeelde scene-layout) tot het volgende kaartje al binnenkomt terwijl het vorige vertrekt, of houd in donker het onderwerp van de volgende halte zichtbaar in die strook. De camera-haltes in `useScrollCamera` volgen de kaartjes, dus hermeet daarna de stand per halte.

**Bestanden.** `components/diorama/Scene.module.css`, `components/home/dorp/DorpScene.module.css`, `components/nidus/huis/NidusHuisScene.module.css`, `components/log/kerst/KerstkamerScene.tsx`, `components/lowi/oudenaarde/StadScene.tsx`, `hooks/useScrollCamera.ts`

#### mobiel-slot-04 (minor) · /, /nidus, /lowi op 768x1024 en 820x1180

**Probleem.** Tablet-portret krijgt de gsm-layout, opgeschaald: een kaartje van ongeveer 560 px breed in het midden, de scene in een strook bovenaan en daaronder vaak een leeg onderste derde (Nidus 768: y600, y1200, y6600, y7200 in shots/slot-mobiel/m-strip-nidus768.png; home 820 donker s20-s60 in m-home-820-dark.png). Op Nidus 768 (y2400) ligt het kaartje 'Op de nok: het nest' over het nest zelf, zodat het onderwerp niet te zien is. Het werkt, maar het benut het scherm niet en mist de kwaliteit van 1024 en van de gsm.

**Oplossing.** Geef 700 tot 1023 px een eigen stand: de scene hoger (bijvoorbeeld 45 tot 50svh in plaats van de gsm-strook) en de kaartjes daaronder verankerd, of schakel vanaf 768 px al naar de tweekoloms desktoplayout met een smaller kaartje links. Controleer per halte dat het onderwerp vrij blijft.

**Bestanden.** `components/diorama/Scene.module.css`, `components/nidus/huis/NidusHuisScene.module.css`, `components/home/dorp/DorpScene.module.css`, `components/lowi-cel/LowiCelPagina.module.css`, `hooks/usePlakHoogte.ts`

#### mobiel-slot-05 (minor) · /log/agents-in-het-lab, /log/tweede-corrector, /log/een-kerst-in-wol (NL en EN)

**Probleem.** De kruimellink 'Log' bovenaan elke post is een raakdoel van 32x15 px (gemeten op 360, 390, 768 en 820). Het is de enige weg terug naar het overzicht bovenaan de pagina, want het menu heeft geen 'Log'.

**Oplossing.** Geef de link `display: inline-flex; align-items: center; min-height: 44px; padding-inline: 6px` met een negatieve marge zodat de tekst visueel blijft staan.

**Bestanden.** `components/log/LogPost.module.css`, `components/log/LogPostRoute.tsx`

#### mobiel-slot-06 (minor) · / en /en

**Probleem.** In 'Wat ik maakte' zijn de log-links maar 30 px hoog (`.logLink`: 'AI als tweede corrector' 183x30, 'Waar agents in het lab echt helpen' 281x30) en staan ze dicht onder elkaar. Gemeten op 360, 390 en 768.

**Oplossing.** Zet `min-height: 44px` met `display: inline-flex; align-items: center` op `.logLink` en verklein de tussenruimte, zodat het kaartje even hoog blijft.

**Bestanden.** `components/home/dorp/DorpScene.module.css`, `components/home/dorp/LogLinks.tsx`

#### mobiel-slot-07 (minor) · /lowi en /en/lowi op 844x390 (landscape)

**Probleem.** In landscape is de cel bij het laden een klein plaatje boven het kaartje en daarna vrijwel niet meer te zien: de kaartjes vullen de breedte (shots/slot-mobiel/m-lowi-land-light.png). De lede 'Ik onderzoek hoe dingen werken' wordt op de vouw afgesneden. Home en Nidus hebben in landscape wel een goede layout met kaartje links en scene rechts.

**Oplossing.** Neem voor `(orientation: landscape) and (max-height: 500px)` dezelfde tweekoloms opzet als home en Nidus: kaartjes links (ongeveer 55%), de cel plakkend rechts.

**Bestanden.** `components/lowi-cel/LowiCelPagina.module.css`

#### mobiel-slot-08 (minor) · alle pagina's, gsm

**Probleem.** De zwevende Jarvis-knop staat op gsm de hele pagina buiten beeld (`pointer-events: none`, y 880 op een scherm van 844) en verschijnt pas op 100% scroll, bij de footer. Ook terugscrollen brengt hem niet terug. Gemeten op 390, 360, 768 en 844x390 op scroll 0 tot 0,9. De assistent is wel bereikbaar via Menu > 'Vraag Jarvis' en via de footer, dus het is geen blokkade, maar het sterkste onderscheidende element is op gsm verstopt.

**Oplossing.** Toon de ronde knop bij het laden (scroll 0) en telkens de bezoeker omhoog scrolt, en verberg hem enkel bij omlaag scrollen. De verberglogica zit bij de knop zelf; let op dat hij geen CTA in een kaartje bedekt.

**Bestanden.** `components/jarvis/JarvisAsk.tsx`, `components/jarvis/JarvisAsk.module.css`

#### mobiel-slot-09 (polish) · /nidus en /en/nidus

**Probleem.** In de mockup zijn de knoppen Web/Mobiel 42 px hoog (88x42 en 93x42) en de zijbalkitems 41 px. Drie teksten zijn kleiner dan 12 px: `dashboardDate` en `detailEyebrow` 10,9 px, `aiInsightText` 11,5 px. Het is een nagebouwd scherm, maar de knoppen zijn echt bedienbaar.

**Oplossing.** `min-height: 44px` op `.deviceButton` en `.sidebarItem`; til de drie teksten naar minstens 12 px.

**Bestanden.** `components/nidus/nidusMockup.module.css`

#### mobiel-slot-10 (polish) · 404 en foutpagina's

**Probleem.** Op 360x740 is de 404 781 px hoog en scrolt ze dus 41 px voor niets; 'CV' valt alleen op een tweede regel in de linkrij. De navigatielinks zijn smaller dan 44 px (CV 20 px, Log 28 px, LOWI 39 px, Werk 41 px). In landscape (844x390) is de pagina twee schermen hoog.

**Oplossing.** Verklein op lage schermen de verticale padding van het kaartje en de bovenmarge zodat alles in 740 px past, geef de links `min-width: 44px; justify-content: center` en laat de rij op 360 px in één regel passen met een kleinere `gap`.

**Bestanden.** `styles/siteStatus.module.css`, `app/global-not-found.tsx`

#### mobiel-slot-11 (polish) · alle pagina's, Jarvis-paneel op gsm

**Probleem.** De placeholder van het vraagveld wordt op 390 en 360 afgesneden: 'Stel een vraag over ervaring, projecten of LO' (shots/slot-mobiel/int/jarvis-390x844.png). In landscape nog korter ('…ervaring, pro').

**Oplossing.** Gebruik onder 480 px een kortere placeholder in beide talen, bijvoorbeeld 'Stel je vraag' / 'Ask your question'; het label 'Je vraag' staat er al boven.

**Bestanden.** `components/jarvis/JarvisAsk.tsx`

#### mobiel-slot-12 (polish) · footer, alle pagina's op gsm

**Probleem.** Net voor het einde van de pagina (ongeveer 55 px voor de bodem, bijvoorbeeld /lowi 390 op scrollY 10080 van 10135) ligt de ronde Jarvis-knop over de footerlink 'Vraag Jarvis'. Helemaal onderaan staat hij eronder. Beide doen hetzelfde, dus het is enkel een schoonheidsfout.

**Oplossing.** Geef de footerlijst op gsm rechts onderaan ruimte (`padding-bottom` van ongeveer 72 px, of laat de laatste kolom leeg), of verberg de footerlink 'Vraag Jarvis' waar de zwevende knop zichtbaar is.

**Bestanden.** `styles/siteChrome.module.css`, `components/jarvis/JarvisAsk.module.css`

**Wat al sterk is en zo moet blijven**

- Geen horizontale scroll op enige pagina: scrollWidth is gelijk aan innerWidth op 360x740, 390x844, 768x1024, 820x1180, 1024x768 en 844x390, NL en EN, licht en donker (ongeveer 95 paginaladingen, 6 scrollstanden elk).
- Het mobiele menu is voorbeeldig: alle doelen 44 px of meer, taal, thema, Beweging en Vraag Jarvis in hetzelfde paneel, past in landscape (267 px hoog op 390), sluit bij scrollen.
- CV staat op elk formaat met één tik in de header, naast de menuknop.
- Het Jarvis-paneel is een echt onderblad op gsm en een zwevend paneel in landscape (366 van 390 px); het invoerveld is 16 px, dus geen zoom op iOS.
- Landscape op home en Nidus heeft een eigen layout met kaartje links en scene rechts, en de header maakt plaats tijdens het lezen.
- Leespagina's hebben een goede maat (17 px op gsm, 18 px op tablet), een voortgangsbalk en een plakkende inhoudstafel met rijen van 44 px.
- Ankers landen vrij van de header: #cv, #contact, #werk, #nidus-architectuur en de sectie-ankers van de kerstcase tonen hun kop zichtbaar.
- Licht en donker zijn op gsm gelijkwaardig afgewerkt, ook de 404.

### Toegankelijkheid (WCAG 2.2 AA): 8,7

**Minimaal nodig voor 9/10**

Minimaal nodig: (1) a11y-slot-01: de menuknop zonder aria-label, zodat de zichtbare tekst ('Menu'/'Sluiten') ook de toegankelijke naam is (2.5.3, niveau A, op elke pagina mobiel). (2) a11y-slot-02: een --accent-tekst-token van minstens 4,5:1 (bv. color-mix 84% accent met ink = #ad4527) voor alle accenttekst kleiner dan 24px in het lichte thema (1.4.3). (3) a11y-slot-03 en -04: het huidige hoofdstuk in de TOC's ook zonder kleur herkenbaar maken (inset-streep of marker), plus een @media (forced-colors: active)-blok voor de hoofdstukbalk, de TOC en de primaire CTA. Daarmee komen de kerstcase, Oudenaarde en LOWI op 9 of hoger. Voor 9,5: daarna ook het mobiele menu als echte modale dialoog of met sluiten bij focusout (05), H3's onder 'Hoe het gemaakt is' (06) en de aria-hidden-glyphs (08). Wat nu al op wereldklasseniveau zit en zo moet blijven: axe-core 0 schendingen op 20 URL's x 2 thema's x 4 scrollstanden, een overal zichtbare focusring van 3px met offset zonder verberging onder de plakkende header, de Jarvis-dialoog (native showModal, focusval, Escape, focus terug, aria-live), en volledige reduced motion plus de knop Beweging.

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / (home NL) | 8,8 | axe-core: 0 schendingen in licht en donker, gemeten op 4 scrollstanden (wcag2a/2aa/21aa/22aa). Tab en Shift+Tab: 38 stops, elke stop heeft een zichtbare ring (3px teal met offset, 4,9:1 in licht en 6,8:1 in donker). Geen focus onder de plakkende header (scroll-padding-top 92px) en geen toetsenbordval. De skip-link gaat naar main#inhoud (tabindex=-1). 'Kopieer adres' meldt 'Gekopieerd' via aria-live=polite. Het CV-uitklapblok werkt met Enter. Wat nog ontbreekt: het label-in-name-probleem van de menuknop (mobiel) en de CTA zonder rand in forced-colors. |
| /en (home EN) | 8,8 | Zelfde resultaat als NL: lang=en en alle aria-labels Engels (Main navigation, Theme, Motion). Hetzelfde menuprobleem. |
| /lowi (+ /en/lowi) | 8,4 | axe meldt niets. De hoofdstukbalk en de 7 secties zijn met het toetsenbord bereikbaar, en de scene heeft een rol en een naam ('Artistieke visualisatie...'). Echte AA-fout: de actieve hoofdstuknaam (#c9461f op #f4ecda, 13px) haalt maar 4,08:1. In forced-colors krijgen alle 7 hoofdstukken dezelfde onderstreping. Bij een schermlezer staan 14 identieke H3's ('IN DE CEL' en 'BINNEN LOWI') in de lijst met koppen. |
| /lowi/oudenaarde-1550 (+ EN) | 8,5 | Alt-teksten zijn uitstekend en beschrijvend. Landmarks kloppen. In de inhoudsopgave 'Hoofdstukken' toont het huidige hoofdstuk zich enkel met kleur (1,79:1 tegen de andere items), en in forced-colors verdwijnt die aanduiding helemaal. '01 Waarom 1550'...'07' zijn H2's naast 'Hoe het gemaakt is' (H2), terwijl ze eronder horen. |
| /nidus (+ EN) | 8,8 | De WEB/MOBIEL-knoppen en de schermknoppen gebruiken aria-pressed. Het scrollbare scherm is een group met tabindex=0 en een naam. Er is geen focusprobleem. De knopnamen bevatten emoji ('🏠 Vandaag' wordt voorgelezen als 'huis Vandaag'). In forced-colors gaat de actieve stand in de zijbalk van de mockup verloren. |
| /log (overzicht) | 9,0 | Schone structuur: H1 Log, één H2 per post en een aside 'Mail me'. Contrast in beide thema's in orde, focus in orde. De gesloten post staat er als gewone link. Enkel het menuprobleem dat de hele site raakt. |
| /log/agents-in-het-lab (+ EN) | 9,0 | Rustige leespagina met een correcte kopstructuur (H1 en 5 H2's), een kruimelpad en een aside. Geen bevindingen buiten de punten die de hele site raken. |
| /log/tweede-corrector (+ EN) | 9,0 | Zelfde patroon als agents-in-het-lab. Reflow op 320px en tekstafstand (WCAG 1.4.12) zijn zonder verlies. |
| /log/een-kerst-in-wol (+ EN) | 8,3 | Alt-teksten zijn sterk en er zijn geen video's. AA-fout: het actieve TOC-item gebruikt #c9461f op #f4ecda (15px), goed voor 4,08:1. Het huidige hoofdstuk toont zich enkel met kleur, en in forced-colors gaat dat verloren. '01'..'09' staan op H2-niveau naast 'Hoe het gemaakt is'. |
| /log/proces-in-kaart (lokaal 404) | 8,8 | Geeft zoals verwacht de 404. Zelfde beoordeling als de 404-pagina. |
| 404 (/bestaat-niet, /en/bestaat-niet) | 8,8 | Taal klopt (nl/en), net als de titel. Er is 1 zichtbare H1, en de anderstalige kopie staat op display:none. Er is geen skip-link: 'Naar de inhoud' ontbreekt en main heeft geen id. Dat is geen AA-fout, want de landmarks volstaan, maar het is inconsistent met de rest van de site. |
| Foutpagina's (global-error, RouteError) | 8,7 | Enkel beoordeeld op code, want ze zijn niet live op te roepen. lang=nl met een lang=en-deel, er is een h1, en de knop haalt 4,8:1 (wit op #c9461f). Na een fout wordt de focus niet op de kop gezet en is er geen role=alert. RouteError is wel een volledige pagina. |
| Jarvis-dialoog | 9,2 | Native <dialog> met showModal. Bij openen gaat de focus naar het invoerveld. Tab en Shift+Tab blijven in de dialoog en lopen rond. Escape sluit, en de focus keert terug naar 'Vraag over mijn werk'. Er is een label 'Je vraag', het antwoord en de fout ('Jarvis is even niet bereikbaar...') komen in aria-live=polite, en axe meldt binnen de dialoog niets. Ook bruikbaar op 320x256, want het paneel scrolt. |
| Hele site: beweging, reflow, forced-colors | 8,8 | Met reduced motion: 0 Web Animations, 0 transitions, scroll-behavior auto, en de camera staat stil. De knop Beweging (aria-pressed) zet data-beweging=uit en dat blijft bewaard (localStorage). Op 320x256 (400% zoom) geen horizontale scroll, en de header wordt niet-plakkend. Tekstafstand op 390 en 1280 zonder verlies. Bij routewissels gaat de focus naar body en meldt de route-announcer de titel. In forced-colors ontbreekt elke @media (forced-colors)-regel, waardoor sommige staten verdwijnen. |

**Open bevindingen**

#### a11y-slot-01 (major) · Alle pagina's, mobiel (<= breakpoint van het hamburgermenu)

**Probleem.** WCAG 2.5.3 Label in Name (A). De menuknop heeft aria-label='Menu' (EN: 'Menu'), maar toont in open toestand de zichtbare tekst 'SLUITEN' (EN: 'Close'). Wie met spraakbediening 'klik Sluiten' zegt, raakt de knop niet. Reproductie: viewport 390x844, Tab naar 'Menu', Enter. De knop toont 'SLUITEN' en de toegankelijke naam blijft 'Menu' (screenshot /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/menu-open.png). De code zegt het zelf: 'De naam blijft "Menu"' met <span aria-hidden> rond de zichtbare tekst.

**Oplossing.** Haal aria-label weg en laat de zichtbare tekst de naam zijn: <button aria-expanded aria-controls>{menuOpen ? 'Sluiten' : 'Menu'}</button>, zonder aria-hidden op de span. De stand blijft in aria-expanded. Wil je de naam stabiel houden, toon dan ook in open toestand 'Menu' met een kruisje erbij (aria-hidden) in plaats van het woord 'Sluiten'. Pas NL en EN tegelijk aan (copy.menuClose).

**Bestanden.** `components/SiteHeader.tsx`

#### a11y-slot-02 (major) · /lowi, /log/een-kerst-in-wol, /lowi/oudenaarde-1550, /log/proces-in-kaart (+ EN), licht thema

**Probleem.** WCAG 1.4.3 Contrast (AA). De actieve staat in de hoofdstuknavigatie kleurt de tekst met --accent #c9461f op --paper #f4ecda, goed voor 4,08:1 bij 13 tot 15px normaal gewicht (minstens 4,5:1 nodig). Gemeten op /lowi: '.hoofdstukBalk a[aria-current] .balkNaam' ('Cytoplasma', 13px). Op de kerstcase: '.hoofdstukken a[aria-current]' ('Waarom een kerstproject', 15px). Op het kaartje (#faf4e6) haalt hetzelfde accent ook maar 4,38:1. De decoratieve sectienummers ('.sectieNummer', 13px, aria-hidden) gebruiken dezelfde kleur. In het donkere thema is alles in orde (#ef936c, 6:1 en meer). Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/lowi-light-1440.png en /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/kerst-toc-light.png.

**Oplossing.** Voeg in styles/sketchbook.module.css een teksttoken toe, bijvoorbeeld --accent-tekst: color-mix(in srgb, var(--accent) 84%, var(--ink)) (= #ad4527, 4,88:1 op paper; 78% geeft 5,23:1), voor licht en voor de lichte fallback in prefers-color-scheme. In donker en in print blijft het gelijk aan --accent. Gebruik --accent-tekst voor alle accenttekst kleiner dan 24px: LowiCelPagina.module.css r. 277 en 283, Proces.module.css r. 414 en 418, en .sectieNummer. Randen en strepen mogen --accent houden (3:1 volstaat daar).

**Bestanden.** `styles/sketchbook.module.css`, `components/lowi-cel/LowiCelPagina.module.css`, `components/log/proces/Proces.module.css`

#### a11y-slot-03 (minor) · /log/een-kerst-in-wol, /lowi/oudenaarde-1550, /log/proces-in-kaart (+ EN)

**Probleem.** WCAG 1.4.1 Use of Color (A). Het huidige hoofdstuk in de inhoudsopgave 'In dit verhaal' / 'Hoofdstukken' verschilt enkel in kleur: tekst --ink2 tegenover --accent (1,79:1 onderling) en linkerrand --rule tegenover --accent (2,54:1). Er is geen vorm-, dikte- of tekstverschil. Wie kleurenblind is, ziet niet waar hij staat. aria-current='true' helpt enkel schermlezers. De code kiest bewust 'enkel kleur en de streep: vet zou de lijst laten verspringen'.

**Oplossing.** Voeg een niet-kleursignaal toe dat niet verspringt. Bijvoorbeeld: .hoofdstukken a[aria-current] { box-shadow: inset 3px 0 0 currentColor; } (de streep wordt dikker zonder layoutverschuiving), of een '▸'-marker in een vaste kolom met een gereserveerde breedte. Combineer met de forced-colors-regel uit a11y-slot-04.

**Bestanden.** `components/log/proces/Proces.module.css`

#### a11y-slot-04 (minor) · /lowi, /log/een-kerst-in-wol, /lowi/oudenaarde-1550, /nidus (mockup), home (CTA)

**Probleem.** Forced colors (Windows Hoog contrast; ondersteunt 1.4.1, 1.4.11 en 2.4.7). De repo bevat geen enkele @media (forced-colors: active)-regel. Gevolgen, met forcedColors:'active' gemeten: (1) LOWI-hoofdstukbalk: alle 7 items krijgen dezelfde dikke onderstreping, want transparante randen worden CanvasText (/private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/fc_lowi-1440.png). (2) De TOC van de kerstcase en Oudenaarde: alle items dezelfde linkerrand, het huidige hoofdstuk is niet te zien (/private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/fc_log_een_kerst_in_wol-5300.png). (3) De primaire CTA 'MAIL ME' verliest de knopvorm en wordt losse tekst (/private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/fc_-0.png). (4) In de zijbalk van de Nidus-mockup is de actieve stand weg. De focusring blijft wel zichtbaar.

**Oplossing.** Voeg per module een blok toe: @media (forced-colors: active) { .hoofdstukBalk a:not([aria-current]) { border-bottom-color: Canvas; } .hoofdstukBalk a[aria-current] { border-bottom-color: Highlight; } .hoofdstukken a { border-left-color: Canvas; } .hoofdstukken a[aria-current] { border-left-color: Highlight; text-decoration: underline; } } In CtaLink.module.css: .primary { border: 2px solid transparent; } (in forced-colors wordt dat ButtonText). Voor de Nidus-mockup: het actieve zijbalkitem krijgt in forced-colors outline: 2px solid Highlight.

**Bestanden.** `components/lowi-cel/LowiCelPagina.module.css`, `components/log/proces/Proces.module.css`, `components/CtaLink.module.css`, `components/nidus/nidusMockup.module.css`

#### a11y-slot-05 (minor) · Alle pagina's, mobiel menu

**Probleem.** WCAG 2.4.3 Focus Order en 2.4.11 Focus Not Obscured (ondersteunend). Het mobiele menu is een disclosure met een donkere scrim over de pagina. Na het laatste menu-item ('Vraag Jarvis') gaat Tab verder naar 'MAIL ME', 'Bekijk mijn CV' en de rest van de pagina achter de gedimde scrim, terwijl het menu open blijft (aria-expanded=true). Reproductie: 390x844, Menu openen, 11x Tab: de focus staat op 'MAIL ME' onder de scrim. Ook de sluitknop en het paneel zelf bedekken het bovenste deel van de pagina.

**Oplossing.** Kies één patroon. (a) Disclosure: sluit het menu bij focusout buiten #menuId en de knop (onFocusOut op een wrapper die de knop en het paneel bevat, met relatedTarget-check) en laat de scrim weg of maak hem klikdoorlatend. (b) Modaal: gebruik net als Jarvis een <dialog> met showModal(), zodat de pagina inert wordt en Escape vanzelf werkt. De kopie van de navigatie blijft dan behouden.

**Bestanden.** `components/SiteHeader.tsx`, `styles/siteChrome.module.css`

#### a11y-slot-06 (minor) · /log/een-kerst-in-wol, /lowi/oudenaarde-1550, /log/proces-in-kaart (+ EN)

**Probleem.** WCAG 1.3.1 Info and Relationships en 2.4.6. 'Hoe het gemaakt is' is een H2, en de hoofdstukken die eronder horen ('01 Waarom een kerstproject' ... '09', of '01 Waarom 1550' ... '07') zijn ook H2's. In de koppenlijst van een schermlezer staan ze daardoor op hetzelfde niveau als de verhaalhaltes ('Een QR-code op papier', 'Een stadhuis van dertien jaar oud'). Het tweeledige verhaal (halte-verhaal en maakverhaal) is niet af te lezen.

**Oplossing.** Maak de hoofdstukkoppen onder 'Hoe het gemaakt is' H3's. Of maak 'Hoe het gemaakt is' de aria-labelledby-kop van een omvattende <section>. Kies dan in de inhoudsopgave nav aria-label 'Hoofdstukken van hoe het gemaakt is'. Visueel verandert er niets, want de klasse blijft dezelfde. Laat de ankers en id's ongewijzigd.

**Bestanden.** `components/log/proces/ProcesRoute.tsx`, `components/log/LogPostRoute.tsx`, `components/lowi/oudenaarde/OudenaardeRoute.tsx`

#### a11y-slot-07 (polish) · /lowi (+ EN)

**Probleem.** WCAG 2.4.6 Headings and Labels (beste praktijk). Elke celsectie heeft twee H3's met exact dezelfde tekst: 'IN DE CEL' en 'BINNEN LOWI' (7x2 = 14 identieke koppen). In de koppenlijst van VoiceOver of NVDA zie je '... IN DE CEL, BINNEN LOWI, IN DE CEL, BINNEN LOWI ...' zonder context, waardoor navigeren per kop weinig oplevert.

**Oplossing.** Maak het een eyebrow-<p> in plaats van een H3. De H2 per sectie volstaat voor navigatie. Of houd de H3, maar geef ze een unieke naam met visueel verborgen context: <h3>In de cel<span class=srOnly>: het membraan</span></h3>. Doe hetzelfde in EN.

**Bestanden.** `components/lowi-cel/LowiCelPagina.tsx`, `content/lowiCellContent.ts`

#### a11y-slot-08 (polish) · Home, LOWI, Nidus, log, Oudenaarde (+ EN)

**Probleem.** Toegankelijke namen bevatten leestekens die als glyph worden voorgelezen. 'Bekijk hoe Nidus in elkaar zit →' wordt 'pijl naar rechts', 'Lees het verhaal ↓' wordt 'pijl omlaag', 'Van idee naar systeem · Nidus +' wordt 'plus', en de Nidus-mockupknoppen '🏠 Vandaag' en '⚡ Energie' worden 'huis' en 'hoogspanning'. Gemeten via de Tab-volgorde (accessible names).

**Oplossing.** Zet de pijl, het plusteken en de emoji in <span aria-hidden="true">. Voor CTA-links met een pijl kan dat centraal in de CtaLink-component. Op de mockupknoppen: <span aria-hidden>🏠</span> Vandaag.

**Bestanden.** `components/CtaLink.tsx`, `components/nidus/NidusMockup.tsx`, `components/lowi-cel/LowiCelPagina.tsx`, `components/log/proces/ProcesRoute.tsx`

#### a11y-slot-09 (polish) · 404 (/bestaat-niet, /en/bestaat-niet, /log/proces-in-kaart lokaal) en de foutpagina's

**Probleem.** De statuspagina's wijken af van de rest van de site: geen skip-link 'Naar de inhoud' en main zonder id='inhoud'. De eerste Tab gaat direct naar het merk (gemeten). In RouteError en global-error krijgt de kop na een fout geen focus en is er geen role=alert. Wie een schermlezer gebruikt en midden in een pagina een fout krijgt, hoort niet wat er gebeurde. Geen AA-fout (de landmarks volstaan voor 2.4.1), wel een inconsistentie (3.2.3-geest).

**Oplossing.** Geef StatusKop dezelfde skip-link als SiteHeader en zet id='inhoud' tabIndex={-1} op main in SiteStatus. Focus in RouteError bij het mounten de h1 (tabIndex=-1, useEffect(() => ref.current?.focus())). Zorg in global-error dat de <h1> tabIndex=-1 krijgt met autoFocus, of zet role=alert op de intro.

**Bestanden.** `components/SiteStatus.tsx`, `components/RouteError.tsx`, `app/global-error.tsx`

**Wat al sterk is en zo moet blijven**

- axe-core 4.x (wcag2a/2aa/21a/21aa/22aa): 0 schendingen op alle 20 URL's (NL en EN, inclusief 404's), in licht en donker, telkens op 4 scrollstanden. Rapport: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-a11y/axe-1440.json
- Toetsenbord: geen vallen. Elke focusstop heeft een zichtbare ring van 3px met offset (4,9:1 in licht, 6,8:1 in donker). Met Tab en met Shift+Tab, op desktop en mobiel, verdwijnt geen focus onder de plakkende header dankzij scroll-padding-top.
- Jarvis: native <dialog> met showModal. De focus gaat naar het invoerveld en Tab loopt rond. Escape sluit en geeft de focus terug aan de openknop. Er is een echt label, het antwoord en de foutmelding staan in aria-live=polite, en de dialoog werkt nog op 320x256.
- Beweging: prefers-reduced-motion en de knop Beweging (aria-pressed, bewaard in localStorage) zetten alle transitions, animaties en smooth scroll uit. De camera springt dan.
- Reflow op 320x256 (400% zoom) zonder horizontale scroll, met een header die niet plakt bij een lage hoogte. Tekstafstand 1.4.12 zonder verlies op 390 en 1280.
- Sterke alt-teksten op Oudenaarde en de kerstcase. De scenes zijn aria-hidden of hebben een rol en een beschrijvende naam. Er staat geen focusbaar element in aria-hidden.
- Bij routewissels gaat de focus naar body en meldt de Next-route-announcer de nieuwe titel. lang wisselt correct naar en, en de EN-links dragen lang en hreflang.
- Statusberichten: 'Kopieer adres' meldt 'Gekopieerd' via een live region. Het CV-uitklapblok is een native details/summary.

### UX, inhoud en informatiearchitectuur: 8,3

**Minimaal nodig voor 9/10**

Vier dingen scheiden de site van een 9. (1) Teken de opengraph-beelden opnieuw in de papieren huisstijl met de kernzin: nu is de eerste indruk bij een gedeelde link die van een andere site (ux-slot-01). (2) Maak de log vindbaar: 'Log' in de footer en het mobiele menu, liefst ook in de kop, en geef de gesloten post in het overzicht dezelfde metaregel en een prominente plaats (ux-slot-02, -05, -16). (3) Breng de CV-PDF op het niveau van de site: een Engelse versie of minstens de vermelding 'PDF in Dutch' op /en, hetzelfde mailadres als de site, site-URL en LinkedIn erop, en dezelfde periodes en namen (ux-slot-03). (4) Werk de taal af: de twee Nederlandse strings op Engelse pagina's, 'test case' vervangen door een ondubbelzinnige term, en de loopbaanregel in de ik-vorm (ux-slot-04, -10, -12). Met daarbovenop Jarvis zichtbaar in de hero van de home en een vervolgpad onderaan Nidus (ux-slot-06, -07) is er geen merkbaar gebrek meer in dit domein. Niet beoordeeld en dus nog na te kijken in productie: de inhoud van de gesloten post, de PDF zoals nidus-api hem genereert, en de knop 'Stap de wereld in' (lokaal een 404 omdat de wereld achter een proxy zit).

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / en /en (home) | 8,6 | 5-secondentest geslaagd: rol, naam, kernzin, portret, 'Mail me' en 'Bekijk mijn CV' staan boven de vouw, ook op mobiel. Zes haltes lopen logisch van aanbod naar contact; contactkaart met kopieerknop, reactietijd en LinkedIn is sterk. NL en EN lopen gelijk (27 koppen elk). Minpunten: Jarvis is op de home onzichtbaar tot aan de footer, Log zit niet in de navigatie, EN toont 'Switchfully (onderdeel van Cegeka)', en de gedeelde link (OG-beeld) is een donker tech-beeld dat niets met de site te maken heeft. |
| /lowi en /en/lowi | 8,3 | Helder wat het is ('een persoonlijk lab van Klaas'), twee duidelijke startlinks, zeven hoofdstukken met voortgangsbalk, en een goed einde met 'Meer werk bekijken' en 'Contact opnemen'. Voor een beslisser blijft de brug naar 'wat heb ik hieraan' tot helemaal onderaan wachten; CRISPR & CHICKN is een kaart zonder vervolg. |
| /lowi/oudenaarde-1550 (NL/EN) | 8,4 | Sterke hero met een primaire actie en eerlijke verwachting ('Werkt het best op een computer'), inhoudstafel, bronnen en 'wat nog niet klopt' geven veel geloofwaardigheid. Het slot is rommelig: een blok 'Ook in de log' op een LOWI-project, zonder 'Alle posts', en een mailknop zonder onderwerp. |
| /nidus en /en/nidus | 8,2 | Duidelijke case study met status ('In productie, persoonlijk gebruik'), drie sprongen en per beslissing een regel 'Voor een organisatie'. Eindigt enkel op 'Mail me': geen weg naar log, LOWI of CV. EN-tabel toont 'Thuisnetwerk'. Beslissingen staan niet chronologisch en met ISO-datums. |
| /log en /en/log (overzicht) | 7,8 | Rustig en scanbaar, met soort, datum en leestijd per post en een mail-CTA. Maar de pagina is nergens in de navigatie of footer te vinden, de gesloten post staat er zonder metaregel of uitleg tussen, en titel en OG-titel zijn enkel 'Log / Klaas Vanslambrouck'. |
| /log/tweede-corrector en /log/agents-in-het-lab (NL/EN) | 8,5 | Voorbeeldige leespagina's: kruimelpad, leestijd, korte secties, afsluiter die terugkoppelt naar de kernzin, mail met onderwerp, 'Ook in de log', 'Alle posts' en 'Terug naar de log'. Geen dode eindes. EN-term 'test case' voor proefcase is dubbelzinnig. |
| /log/een-kerst-in-wol (NL/EN) | 8,6 | Sterke opener die meteen zegt wat het is en waarom het relevant is ('geen klantproject, wel een eerlijk beeld van hoe ik werk'), inhoudstafel met negen hoofdstukken, einde met 'Wat ik meeneem naar klanten' en dezelfde wegwijzers als de andere posts. |
| /log/proces-in-kaart (gesloten) | 7,5 | Lokaal zonder sleutel een 404, zoals verwacht; de inhoud zelf kon ik dus niet beoordelen. Beoordeeld is enkel hoe de post wordt aangekondigd: op de home als 'Voorbeeld: een proces in kaart' (goed), in het logoverzicht zonder soort, datum, leestijd of aanduiding dat hij anders is. |
| 404 (/bestaat-niet) en foutpagina's | 8,0 | Vriendelijke 404 in de huisstijl met startknop, vijf wegwijzers (inclusief Log), mailadres, sitemap en llms.txt; status 404 en noindex kloppen, licht en donker werken. Zwakker: geen taal- of themaknop, geen 'Contact' in de kop, geen footer, en /en/... zonder JavaScript toont Nederlands. RouteError en global-error zijn tweetalig en bieden opnieuw proberen plus mail. |
| Jarvis zonder backend | 8,5 | Getest op /nidus: paneel opent, drie voorbeeldvragen, en zonder backend een nette terugval ('Jarvis is even niet bereikbaar. Je vraag mag ook rechtstreeks naar mij') met mailadres en links naar CV en Nidus. Geen doodlopend scherm. |
| Agent-oppervlak (llms.txt, llms-full.txt, cv.json, cv.pdf, robots, sitemap, Markdown, JSON-LD) | 8,6 | llms.txt is uitzonderlijk bruikbaar (wanneer naar Klaas verwijzen, hoe contact nemen, disambiguatie van LOWI). Alle Markdown-aliassen geven 200, de gesloten post 404, sitemap en hreflang kloppen, geen verboden bureaunaam gevonden. Aftrek voor /cv.pdf: enkel Nederlands, met een ander mailadres dan de site, en twee Nederlandse strings in de Engelse Markdown. |

**Open bevindingen**

#### ux-slot-01 (major) · Alle pagina's (opengraph-beelden)

**Probleem.** Het beeld dat verschijnt wanneer iemand de site deelt (LinkedIn, Slack, mail) hoort bij een andere site: zwart vlak, netwerk van gekleurde bolletjes, een ander lettertype, en op de home het label 'PORTFOLIO · CV'. Geen papier, geen wollen Klaas, geen portret, geen kernzin. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/og.png (home) en /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/og-log.png (log). Voor de hoofddoelgroep is dit vaak het allereerste contact, en het zegt 'CV van een techneut' in plaats van 'ik help organisaties'.

**Oplossing.** Teken de opengraph-beelden opnieuw in de huisstijl: papierkleur als achtergrond, het display-lettertype van de koppen, de wollen Klaas als merkbeeld, en op de home de kernzin ('Ik help organisaties van AI-ambitie naar iets dat echt werkt.') in plaats van 'PORTFOLIO · CV'. Per pagina dezelfde opbouw met titel en soort. De kerstcase blijft titel + soort zonder foto (beslist), maar krijgt wel dezelfde kleuren en letters. Controleer daarna met een linkvoorbeeld in LinkedIn Post Inspector.

**Bestanden.** `app/(nl)/opengraph-image.tsx`, `app/(en)/en/opengraph-image.tsx`, `app/(nl)/log/opengraph-image.tsx`, `app/(nl)/nidus/opengraph-image.tsx`, `app/(nl)/lowi/opengraph-image.tsx`, `lib/ (gedeelde OG-tekenfunctie, naam te verifiëren)`

#### ux-slot-02 (major) · Alle pagina's (kop, mobiel menu, footer)

**Probleem.** De log is nergens in de vaste navigatie te vinden. Kop: Werk, LOWI, Nidus, CV, Contact. Footer: Naar boven, Home, LOWI, Nidus, CV (PDF), LinkedIn. Mobiel menu: idem. De enige weg naar /log is de link 'Alle posts' onderaan het kaartje 'Wat ik maakte' op de home, of het kruimelpad in een post. Op /log en in elke post licht 'Werk' op, maar wie daarop klikt, belandt op /#werk en niet op het overzicht. De 404-pagina toont 'Log' wel als wegwijzer, wat de inconsistentie bevestigt. Een vakgenoot die diepte zoekt, vindt het nieuwe overzicht niet.

**Oplossing.** Voeg 'Log' toe aan de footerlinks op elke pagina (laagste risico, geen invloed op de kop). Overweeg daarnaast 'Log' in de kop tussen Nidus en CV; als de kop te vol wordt, laat 'Werk' op /log en /log/* dan naar het logoverzicht verwijzen of toon 'Log' enkel in het mobiele menu en de footer. NL en EN samen aanpassen.

**Bestanden.** `content/siteChrome.ts`, `components/SiteHeader.tsx`, `components/SiteFooter.tsx`, `content/siteChrome.test.ts`

#### ux-slot-03 (major) · /cv.pdf (vanaf /en en alle footers)

**Probleem.** De PDF die een recruiter downloadt, is enkel Nederlands, ook via 'Download my CV (PDF)' op /en, zonder waarschuwing. Bovendien staat er een persoonlijk gmail-adres op, terwijl de site overal hello@klaasvanslambrouck.dev toont; er staat geen link naar de site of LinkedIn op; de ondertitel is 'Bouwer van AI-gedreven systemen' in plaats van de kernzin; 'Sound Engineer, Hoofd afdeling geluid' bevat een em-dash; de klantenlijst bij Soundfield wijkt af van de site (PDF: Adecco, Barry Callebaut, Samsonite, ALDE, AWS; site: Adecco, Samsonite, AWS); en Student Kick-Off staat zonder jaartallen. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/cv.pdf.png. Lokaal is dit de statische kopie; de versie van nidus-api moet apart nagekeken worden.

**Oplossing.** Korte termijn: zet op /en naast de knop 'PDF in Dutch' en verwijs Engelstaligen naar de volledige CV op de pagina (#cv) of /cv.json. Daarna: laat nidus-api een Engelse variant genereren (bijvoorbeeld /cv.pdf?lang=en, met een tweede statische kopie als terugval) en trek de PDF gelijk met de site: hetzelfde mailadres, site-URL en LinkedIn in de kop, kernzin als ondertitel, dezelfde periodes en klantnamen als content/placeholderContent.ts, geen em-dash. Ververs daarna de kopie volgens AGENTS.md.

**Bestanden.** `public/cv/Klaas-Vanslambrouck-CV.pdf`, `lib/cvPdf.ts`, `app/cv.pdf/route.ts`, `components/home/rondleidingCopy.ts`, `nidus-api (extern, cv-pdf-sjabloon)`

#### ux-slot-04 (minor) · /en (CV), /en/nidus, /llms-full.txt

**Probleem.** Twee Nederlandse strings staan op Engelse pagina's. (1) /en, volledige CV, opleiding: 'Switchfully (onderdeel van Cegeka)'. (2) /en/nidus, architectuurtabel, hosting van nidus-pi: 'Thuisnetwerk'. Beide komen ook in /llms-full.txt en de Engelse Markdown terecht (regels 110 en 185). Reproduceren: curl -s http://localhost:3410/en | grep 'onderdeel van Cegeka' en curl -s http://localhost:3410/en/nidus | grep Thuisnetwerk.

**Oplossing.** Maak beide velden tweetalig: institution { nl: 'Switchfully (onderdeel van Cegeka)', en: 'Switchfully (part of Cegeka)' } en hosting { nl: 'Thuisnetwerk', en: 'Home network' }. Voeg een test toe die in de Engelse Markdown zoekt naar een korte lijst Nederlandse woorden ('onderdeel', 'Thuisnetwerk') zodat dit niet terugkomt.

**Bestanden.** `content/placeholderContent.ts`, `content/nidusCaseStudy.ts`, `lib/markdownPages.ts`, `lib/cvResume.ts`

#### ux-slot-05 (minor) · /log en /en/log

**Probleem.** De gesloten post 'Een commercieel proces in kaart brengen met AI als werkpartner' staat als vierde in het overzicht zonder metaregel: geen soort, geen datum, geen leestijd, terwijl de drie andere die wel hebben. Het is nochtans de enige post over echt klantwerk en dus de sterkste voor een beslisser. Op de home staat diezelfde post net als eerste onder 'Uit mijn log'. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/log-nl-full.png.

**Oplossing.** Geef de teaser in content/gesloten/openbaar.ts publieke velden voor soort (bijvoorbeeld 'Uit de praktijk' / 'From practice'), jaar en leestijd, en toon die in dezelfde metaregel als de andere posts. Zet de post in het overzicht op dezelfde plaats als op de home (bovenaan of tweede). Hou de tekst algemeen zoals nu; er komt geen inhoud bij in klare tekst.

**Bestanden.** `content/gesloten/openbaar.ts`, `components/log/LogIndexRoute.tsx`, `components/home/dorp/LogLinks.tsx`

#### ux-slot-06 (minor) · / en /en (Jarvis)

**Probleem.** Op de home is de knop 'Vraag over mijn werk' onbereikbaar tot de bezoeker de footer bereikt: gemeten op scrollstand 0, 10, 30, 50, 70 en 90 procent staat hij buiten beeld (y=920 bij een venster van 900 hoog, pointer-events none), pas op 100 procent verschijnt hij. Op /nidus, /lowi, /log en de posts staat hij wel meteen in beeld. Net op de pagina waar een beslisser in 30 seconden een antwoord wil, ontbreekt de assistent. Reproduceren: node /private/tmp/claude-502/s/564922825017/scratchpad/tools/uxjarvis.mjs.

**Oplossing.** Toon de knop op de home ook in de hero (scrollstand 0) en laat hem pas verdwijnen zodra de bezoeker begint te lezen, zoals op de andere pagina's bedoeld is. Alternatief dat de rust bewaart: een tekstlink 'Of stel je vraag aan Jarvis' in het kaartje 'Waarmee je bij mij terecht kunt' en in het contactkaartje, die hetzelfde paneel opent.

**Bestanden.** `components/jarvis/JarvisAsk.tsx`, `components/jarvis/JarvisAsk.module.css`, `components/home/dorp/ (kaartjes studio en post)`, `components/home/rondleidingCopy.ts`

#### ux-slot-07 (minor) · /nidus en /en/nidus

**Probleem.** De case study eindigt op één uitweg: 'Mail me'. In de inhoud staat geen enkele link naar de log, LOWI, Oudenaarde of de CV (gemeten: de hoofdinhoud bevat enkel drie ankers en de mailknop). Een vakgenoot die niet wil mailen maar verder wil lezen, moet terug naar de kop. Ter vergelijking: elke log-post sluit af met 'Ook in de log' en LOWI met 'Meer werk bekijken'.

**Oplossing.** Voeg onder het slot 'En in jouw organisatie?' een rustige rij 'Verder lezen' toe met twee of drie links: de kerstcase ('hoe ik met AI bouw'), LOWI ('waar Nidus vandaan komt') en 'Bekijk mijn CV'. Hergebruik de stijl van 'Ook in de log' uit de log-posts.

**Bestanden.** `components/nidus/NidusSlot.tsx`, `content/nidusCaseStudy.ts`, `lib/markdownPages.ts`

#### ux-slot-08 (minor) · /lowi/oudenaarde-1550 (NL/EN)

**Probleem.** Het slot van de projectpagina wijkt op drie punten af van de log-posts. (1) Het blok heet 'Ook in de log', maar deze pagina is zelf geen log-post; de lezer krijgt geen uitleg waarom er drie posts volgen. (2) De link 'Alle posts' ontbreekt hier, in de posts staat hij er wel. (3) De teruglink is 'Terug naar LOWI' zonder pijl, elders '← Terug naar de log'. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/oud-nl-s100.png.

**Oplossing.** Hernoem het blok hier naar 'Meer lezen in de log' / 'More from the log', voeg rechts 'Alle posts →' toe, en geef de teruglink dezelfde pijl en opmaak als in de posts ('← Terug naar LOWI'). Overweeg als eerste item een link naar Nidus, het andere LOWI-project.

**Bestanden.** `components/lowi/ (Oudenaarde-route, naam te verifiëren)`, `content/oudenaarde1550.ts`, `components/log/LogPostRoute.tsx`

#### ux-slot-09 (minor) · 404 (/bestaat-niet, /en/bestaat-niet)

**Probleem.** De 404 heeft een uitgeklede kop: Werk, LOWI, Nidus, CV, maar geen Contact, geen taalknop en geen themaknop, en er is geen footer. Wie op een Nederlandse 404 belandt en Engels wil, kan niet wisselen. Verder is de server-HTML altijd lang='nl' met twee h1's (NL en EN); een script kiest daarna de taal. Zonder JavaScript toont /en/bestaat-niet daardoor de Nederlandse versie. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/404-nojs.png (opgevraagd op /en/bestaat-niet).

**Oplossing.** Voeg 'Contact' toe aan de kop van de statuspagina en een eenvoudige taallink ('English' / 'Nederlands') die naar de start in de andere taal gaat. Toon zonder JavaScript beide taalblokken onder elkaar (NL eerst, EN met lang='en') in plaats van enkel NL, zodat een Engelstalige bezoeker ook dan geholpen is. Hou de pagina verder identiek voor elke onbekende URL, zodat de gesloten post niet herkenbaar wordt.

**Bestanden.** `components/SiteNotFound.tsx`, `components/SiteStatus.tsx`, `styles/siteStatus.module.css`, `app/global-not-found.tsx`

#### ux-slot-10 (minor) · /en/log en de Engelse log-posts, llms.txt

**Probleem.** 'Proefcase' is in het Engels vertaald als 'test case' ('A test case about AI that helps mark exams', 'A second test case', kicker 'TEST CASE'). Voor een technisch publiek betekent 'test case' een softwaretest; de bedoelde betekenis (een oefenopdracht, uitgewerkt zonder klant) gaat verloren. Dezelfde term staat in llms.txt.

**Oplossing.** Kies één Engelse term en gebruik hem overal: 'practice case' (dichtst bij de definitie in CONTEXT.md: 'een oefencase') of 'case exercise'. Vervang in content/logPosts.ts (kicker, samenvatting, intro), in de meta-beschrijvingen, in lib/llmsTxt.ts en in de CONTEXT.md-woordenlijst als Engelse tegenhanger.

**Bestanden.** `content/logPosts.ts`, `lib/llmsTxt.ts`, `lib/localizedPages.ts`, `CONTEXT.md`

#### ux-slot-11 (minor) · /log en /en/log (titel en meta)

**Probleem.** De paginatitel en de OG-titel van het overzicht zijn 'Log | Klaas Vanslambrouck'. In een zoekresultaat of browsertab zegt dat niets over de inhoud; de andere pagina's hebben wel een beschrijvende titel ('Nidus: case study', 'Oudenaarde 1550, een wandelbare 3D-wereld'). De h1 'Log' is op de pagina zelf prima.

**Oplossing.** Maak de titel beschrijvend, bijvoorbeeld 'Log: proefcases en eigen AI-projecten | Klaas Vanslambrouck' en in het Engels 'Log: practice cases and personal AI projects | Klaas Vanslambrouck'. Laat de h1 kort. Pas de BreadcrumbList en llms.txt enkel aan als de naam daar meeverandert.

**Bestanden.** `lib/localizedPages.ts`, `content/metaCopy.test.ts`

#### ux-slot-12 (minor) · / en /en (CV), /cv.json

**Probleem.** De eerste loopbaanregel staat in de derde persoon ('Begeleidt organisaties van AI-ambitie naar adoptie', 'Guides organisations from AI ambition to adoption'), terwijl de rest van de site en de CV in de ik-vorm of verleden tijd staat ('Ik help organisaties', 'Vertaalde business-behoeften'). AGENTS.md zegt dat cv.json in de eerste persoon staat, maar work[0].summary begint met 'Guides'. Het leest alsof iemand anders over Klaas schrijft.

**Oplossing.** Herschrijf naar de ik-vorm: 'Ik begeleid organisaties van AI-ambitie naar adoptie: use cases kiezen, processen herdenken, prototypes bouwen en verandering meetbaar maken.' / 'I guide organisations from AI ambition to adoption: ...'. Controleer de andere regels op dezelfde stem en werk cv.json en de PDF-bron mee bij.

**Bestanden.** `content/role.ts`, `content/placeholderContent.ts`, `lib/cvResume.ts`

#### ux-slot-13 (polish) · /nidus en /en/nidus (Beslissingen)

**Probleem.** De vijf beslissingen staan niet in tijdsvolgorde (2026-07-08, 2026-06-30, 2026-07-08, 2026-07-08, 2026-06-30) en tonen ISO-datums, terwijl de rest van de site 'december 2026' of 'juni 2022' schrijft. De eerste beslissing gaat bovendien over de assistent op deze portfolio, niet over Nidus zelf, wat de lezer even op het verkeerde been zet.

**Oplossing.** Sorteer nieuwste eerst of kies bewust een inhoudelijke volgorde en laat de datum dan weg. Toon datums als 'juli 2026' / 'July 2026'. Zet de beslissing over het gespreksgeheugen van de portfolio-assistent achteraan of geef ze een korte aanloop ('Ook buiten Nidus:').

**Bestanden.** `content/nidusCaseStudy.ts`, `components/nidus/ (beslissingenlijst)`

#### ux-slot-14 (polish) · /log, /lowi/oudenaarde-1550, footer, 404

**Probleem.** De mailknoppen gedragen zich niet overal gelijk. Home, Nidus en de log-posts vullen een onderwerp in ('Kennismaking via je website', 'Vraag bij "AI als tweede corrector"'). De knop 'Mail me' op /log en op de Oudenaarde-pagina, het adres in de footer en dat op de 404 openen een lege mail. Klaas ziet dan niet van welke pagina een vraag komt.

**Oplossing.** Geef elke mailto een onderwerp via dezelfde hulpfunctie als in de log-posts: 'Vraag via de log' / 'Question via the log', 'Vraag bij Oudenaarde 1550', en voor footer en 404 het algemene 'Vraag via je website'.

**Bestanden.** `components/log/LogIndexRoute.tsx`, `content/oudenaarde1550.ts`, `components/SiteFooter.tsx`, `components/SiteNotFound.tsx`

#### ux-slot-15 (polish) · / en /en (CV-kaartje)

**Probleem.** De huidige job staat op drie manieren genoteerd: '2026–nu' in het korte overzicht, 'sinds okt 2026' in de Markdown-versie en 'okt 2026 - heden' in de PDF. De vorige job staat overal voluit als 'juni 2022–sep 2026'. Het korte '2026–nu' naast 'juni 2022–sep 2026' oogt alsof er iets weggelaten is.

**Oplossing.** Schrijf in het korte overzicht 'okt 2026–nu' / 'Oct 2026–now', en gebruik dezelfde vorm in de Markdown en de volledige CV.

**Bestanden.** `content/placeholderContent.ts`, `components/home/dorp/Loopbaan.tsx`, `lib/markdownPages.ts`

#### ux-slot-16 (polish) · Mobiel menu (alle pagina's)

**Probleem.** Op 390 breed staat 'CV' twee keer vlak onder elkaar: als vaste link naast de menuknop en opnieuw in het open menu, terwijl 'Log' ontbreekt. Bewijs: /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-ux/m-menu-en.png.

**Oplossing.** Vervang de tweede 'CV' in het open menu door 'Log' (sluit aan bij ux-slot-02). De vaste 'CV' naast de menuknop blijft, want recruiters moeten de CV met een klik vinden.

**Bestanden.** `components/SiteHeader.tsx`, `content/siteChrome.ts`

#### ux-slot-17 (polish) · Foutpagina (app/global-error.tsx)

**Probleem.** Het laatste vangnet biedt 'Opnieuw proberen' en het mailadres, maar geen link naar de start. Als opnieuw proberen niet helpt, zit de bezoeker vast. De gewone foutpagina (RouteError) heeft die link wel. Niet visueel getest: deze pagina verschijnt enkel bij een fout in de root layout; beoordeeld op de broncode.

**Oplossing.** Voeg onder de knop een gewone link toe: <a href="/">Naar de start</a> met daarnaast <a href="/en" lang="en">Back to start</a>, met inline stijl zoals de rest van het bestand.

**Bestanden.** `app/global-error.tsx`

**Wat al sterk is en zo moet blijven**

- De hero van de home slaagt voor de 5-secondentest op desktop en mobiel: rol, naam, kernzin, portret en twee duidelijke acties staan boven de vouw, in NL en EN.
- Het contactpad is overal kort en eerlijk: mailknop met ingevuld onderwerp, adres kopiëren, reactietijd ('meestal binnen twee werkdagen'), LinkedIn, en de zin over In The Pocket die verwachtingen juist zet.
- De CV is echt overal een klik ver: in de kop, naast de mobiele menuknop, in de hero, in het aanbodkaartje, in de footer, op de 404 en in het antwoord van Jarvis.
- De log-posts zijn modelpagina's: kruimelpad, leestijd, korte secties, een slot dat terugkoppelt naar klantwerk, en drie wegwijzers aan het einde. Geen dode eindes.
- NL en EN lopen structureel gelijk (zelfde aantal koppen per pagina, hreflang en canonicals kloppen, de taalknop bewaart de pagina).
- Jarvis valt zonder backend netjes terug op het mailadres en links naar CV en Nidus.
- Het agent-oppervlak is uitzonderlijk: llms.txt zegt wanneer een agent naar Klaas moet verwijzen en hoe, alle Markdown-aliassen werken, en de gesloten post blijft consequent buiten sitemap, llms.txt en Markdown.
- Geloofwaardigheid door eerlijkheid: 'In productie, persoonlijk gebruik', 'Wat nog niet klopt', 'geen live screenshot om privacyredenen', 'Vereenvoudigde overgang, geen biologisch exacte simulatie'.

### Performance en robuustheid: 8,3

**Minimaal nodig voor 9/10**

Minimaal deze drie bundelproblemen oplossen en meten tegen een nieuwe build. (1) slot-01: leesposts mogen geen kerst- of procesmodules en geen kersttekst meer laden. Splits LogPostRoute, haal de log-metadata los van kerstcase.ts, en mik op een tekstpost onder 150K br JS. (2) slot-03: de home als servercomponent met alleen interactieve client-bladeren, zodat de home onder 170K br JS zit en er hooguit 1 long task valt tijdens de mobiele scroll op 4x. (3) slot-02: de gedeelde render-blocking CSS-chunk van 114 KB opsplitsen, met op leespagina's minder dan 40 KB render-blocking CSS en meer dan 50% coverage. Daarnaast: de print van LOWI afwerken (slot-07), Caveat terugbrengen naar één statisch gewicht (slot-04) en één echte-toesteltest van de drie scenes op een oudere iPhone en een middenklasse-Android (slot-06), om te bevestigen dat de 60 fps uit headless ook met echte GPU-raster en geheugen standhouden. Kanttekening bij de meting: de frametijden komen uit headless Chromium op de dev-server (React dev-build) en zijn dus relatief. Het compositorwerk op de GPU is niet gemeten. Scripts en screenshots staan in /private/tmp/claude-502/s/564922825017/scratchpad/tools/ en /private/tmp/claude-502/s/564922825017/scratchpad/shots/slot-performance/.

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / en /en (home) | 8,3 | Gemeten op de dev-server met 4x CPU-throttle en een automatische scroll van 8 s. Desktop haalt 60 fps (p95 16,7 ms, 0 frames boven 33 ms). Mobiel heeft 1 frame van 83 ms bij 6 long tasks (423 ms in totaal). CLS 0. Het LCP-element is de h1 op desktop en het geprefetchte portret (fetchPriority high, w=384) op mobiel. Zonder JS is de pagina volledig, er is geen themaflits en de printversie van de CV is uitstekend (2 strakke A4's). Minpunten: de JS-weging is 205K br (modern), waarvan 80K enkel voor de home, want HomePage.tsx is in zijn geheel 'use client' en stuurt alle tweetalige content mee. Caveat (73 KB) staat boven de vouw. |
| /lowi en /en/lowi | 8,0 | Scrollt aan 60 fps op 4x, ook mobiel. Wel 60-66 layouts en ongeveer 500 ms style recalc tijdens 8 s scroll. Zonder JS volledig. De print is zwak: 11 A4's met halflege pagina's, de cel overlapt de introkaart en de tekst 'Scroll om de cel te openen' wordt mee afgedrukt. Hoogste geschatte laagbudget op mobiel: ongeveer 196 MB backing (27 lagen). |
| /lowi/oudenaarde-1550 en EN | 8,4 | 60 fps en CLS 0. De beelden zijn lazy en juist gedimensioneerd (w=1200 op 390@3x). De HTML is zwaar (242 KB raw, 29 KB br), wat aanvaardbaar is. De route stuurt de gedeelde chunk 21wa8 mee, met de kerst- en logtekst die hier niet nodig is. |
| /nidus en /en/nidus | 8,1 | 60 fps bij 4x en 6x en geen layouts tijdens de scroll: de camera schrijft enkel transforms. Print is goed. Minpunten: 7 fontbestanden (204 KB) door Fraunces, DM Sans en DM Mono voor het mockupvenster. Zonder JS is de pagina 64 px korter dan met JS, en er is ongeveer 148 MB geschatte laagbacking op mobiel. |
| /log en /en/log | 8,6 | Licht (152K br JS), rustig en CLS 0. Toch staat dezelfde gedeelde CSS-chunk van 114 KB render-blocking in de head, terwijl maar 27% van de CSS gebruikt wordt. |
| /log/agents-in-het-lab en /log/tweede-corrector (NL/EN) | 7,8 | Pure leespagina's, toch 53K br JS specifiek voor de route. Daarin zitten de kerstkamer-scene, de proces-modules en de volledige tweetalige kersttekst (chunks 21wa8iz5ogw1s.js en 1mcsh6l8jbuy3.js). Van de CSS is 80% ongebruikt (20% gebruikt van 85 KB). Verder is alles in orde: CLS 0, 60 fps, een goede print. |
| /log/een-kerst-in-wol en EN | 8,4 | De kleine scene bovenaan scrollt aan 60 fps. 13 beelden laden lazy (489 KB mobiel na volledige scroll, 10 KB bij laden). CLS 0. De print telt 12 pagina's, wat aanvaardbaar is. |
| /log/proces-in-kaart | 8,5 | Lokaal zonder sleutel een 404, zoals verwacht. De proxy-headers zijn correct: X-Robots-Tag streng, Cache-Control private no-store en Vary User-Agent. |
| 404 (/bestaat-niet, /en/bestaat-niet) | 8,6 | Correct 404, taal en titel juist onder /en, thema zonder flits en geen console-fouten. Er laden nog altijd 135K br JS voor een statische pagina. |
| Foutpagina's (error.tsx, global-error.tsx) | 7,8 | Niet live te triggeren. De geprerenderde .next/server/app/_global-error.html bevat de standaardtekst van Next ('500: This page couldn't load'), niet de eigen app/global-error.tsx. Verifiëren welke variant een bezoeker te zien krijgt. |
| Agent-oppervlak (llms.txt, llms-full.txt, cv.json, cv.pdf, robots, sitemap, markdown, headers) | 8,7 | Goede cache-headers: s-maxage=86400 op de tekstbestanden, Vary: Accept op Markdown, cv.pdf met s-maxage 3600 en stale-while-revalidate, met terugval op 300. Verder nosniff, XFO DENY, COOP, Permissions-Policy, HSTS alleen in productie en poweredBy uit. De CSP heeft geen script-src of default-src en beschermt dus nauwelijks tegen script-injectie. |

**Open bevindingen**

#### performance-slot-01 (major) · /log/tweede-corrector, /log/agents-in-het-lab (NL/EN), /lowi/oudenaarde-1550

**Probleem.** Gewone leesposts laden 53K br JS specifiek voor de route, terwijl ze bijna niets interactiefs hebben. Bewijs, berekend met de build-HTML in .next/server/app/log/tweede-corrector.html en brotli: 178K br in totaal tegenover 152K op /log. De extra chunks zijn 21wa8iz5ogw1s.js (22,7K br: siteChrome, Scene en de volledige tweetalige kerstcase-tekst, zoek op 'Wolleke') en 1mcsh6l8jbuy3.js (10,4K br: Kerstkamer, KerstkamerScene, Proces, Hoofdstukken). Oorzaak: components/log/LogPostRoute.tsx importeert KerstkamerScene en Hoofdstukken (client) statisch voor elke slug. Daarnaast importeert content/logPosts.ts KERSTCASE (38 KB bron), en LogKop.tsx, dat ook door clientcomponenten (KerstkamerScene, ProcesScene) gebruikt wordt, importeert logPosts.

**Oplossing.** 1) Splits LogPostRoute: maak een TekstPostRoute zonder scene-imports en laat app/(nl|en)/log/een-kerst-in-wol/page.tsx en de procespagina hun eigen route met KerstkamerScene of ProcesScene gebruiken. 2) Haal LOG_INDEX, LOG_LABELS, leestijdMinuten en logPeriode uit content/logPosts.ts naar een licht bestand (bv. content/logMeta.ts) zonder import van kerstcase.ts. 3) Geef clientcomponenten enkel de strings van de huidige taal als props mee. Controle: herbouw, tel per HTML de chunks met het script in de scratchpad (tools/diff.mjs). Doel: een tekstpost onder 150K br in totaal, en geen 'Wolleke' in chunks die tweede-corrector.html laadt.

**Bestanden.** `components/log/LogPostRoute.tsx`, `components/log/LogKop.tsx`, `content/logPosts.ts`, `content/kerstcase.ts`, `components/log/kerst/KerstkamerScene.tsx`, `app/(nl)/log/een-kerst-in-wol/page.tsx`, `app/(en)/en/log/een-kerst-in-wol/page.tsx`

#### performance-slot-02 (major) · alle routes (vooral log-posts en /log)

**Probleem.** Elke pagina laadt dezelfde render-blocking CSS-chunk .next/static/chunks/3qwb6g60xvu5-.css (114 KB raw, 18,6 KB gzip). Daarin zitten de modules van Figuren, Proces, DorpScene, Loopbaan, Poppenhuis, Stad, Kerstkamer, Diorama en JarvisAsk. CSS-coverage na een volledige scroll: tweede-corrector gebruikt 17 van 85 KB (20%), /log 27%, home 32%, nidus 36%. Op trage mobiele verbindingen schuift dat de FCP en de LCP van een leespagina op.

**Oplossing.** Eerst slot-01 en slot-03 uitvoeren: de statische imports van scene-componenten en hun CSS-modules in gedeelde routecomponenten zijn de oorzaak dat Turbopack alles in één chunk samenvoegt. Daarna per HTML de stylesheets tellen. Blijft er een grote gedeelde chunk over, test dan experimental.cssChunking ('strict') in next.config.ts en vergelijk de grootte per route. Doel: op een tekstpost minder dan 40 KB raw render-blocking CSS en meer dan 50% coverage.

**Bestanden.** `components/log/LogPostRoute.tsx`, `components/log/proces/Proces.module.css`, `components/diorama/Scene.module.css`, `next.config.ts`

#### performance-slot-03 (major) · / en /en

**Probleem.** components/HomePage.tsx staat in zijn geheel op 'use client' en importeert content/placeholderContent.ts (41 KB tweetalige bron). Daardoor hydrateert de hele home (832 nodes) en laadt ze 80K br JS specifiek voor de route, 205K br in totaal (zonder de noModule-polyfill). Chunk 0240a67m6yp6k.js (26K br) bevat Nidus- en Oudenaarde-teksten in beide talen, het Poppenhuis en JarvisAsk. Tijdens een mobiele scroll op 4x: 6 long tasks (423 ms) en 1 frame van 83 ms, het hoogste van alle gemeten pagina's.

**Oplossing.** Maak HomePage een servercomponent die per taal enkel de nodige strings doorgeeft. Hou alleen de interactieve bladeren client-side: DorpPodium en de camera (useScrollCamera), KopieerAdres, JarvisAsk, ThemeToggle en BewegingKnop. Zet het tekstgedeelte van de kaartjes (CV, aanbod, loopbaan) als server-HTML. De providers (ThemeProvider, SessionInsightProvider, JarvisExplainProvider) blijven mogelijk als client-wrapper rond server-children. Doel: home onder 170K br totaal en hooguit 1 long task tijdens de scroll op mobiel bij 4x.

**Bestanden.** `components/HomePage.tsx`, `components/home/dorp/DorpScene.tsx`, `components/home/dorp/LogLinks.tsx`, `content/placeholderContent.ts`

#### performance-slot-04 (minor) · alle pagina's, zichtbaar boven de vouw op /

**Probleem.** Caveat wordt als variabel font met gewichten 400 tot 700 geladen: a85fe84266768609-s.*.woff2, 73 KB, het grootste fontbestand van de site. Het wordt gebruikt voor de handgeschreven regel 'Eerst begrijpen. Dan bouwen.' in de hero en voor kantlijnnotities. Zonder preload volgt er een zichtbare wissel van de fallback naar Caveat in de hero (FOUT), en het kost bandbreedte op elke pagina.

**Oplossing.** Ga na welk gewicht echt gebruikt wordt (grep font-caveat en font-weight in styles/ en components/) en zet in components/RootDocument.tsx Caveat({ weight: '700', ... }) of het ene gebruikte gewicht. Dat levert een statisch bestand van ongeveer 25-30 KB. Overweeg een preload enkel op de home, of de regel als SVG of tekst in Karla italic.

**Bestanden.** `components/RootDocument.tsx`, `styles/sketchbook.module.css`

#### performance-slot-05 (minor) · /nidus en /en/nidus

**Probleem.** Nidus laadt 7 fontbestanden, samen 204 KB. Andere pagina's laden er 2, samen 43 KB. Fraunces (36 KB), DM Sans (36 KB) en DM Mono (2 bestanden, 17 KB) worden enkel gebruikt in het mockupvenster van de Nidus-app.

**Oplossing.** Teken de mockup met de fonts die de site al laadt (Karla en Alfa Slab), of beperk Fraunces en DM Sans tot één gewicht met een subset. Een alternatief: laad de mockupfonts lazy via een aparte CSS-module die pas in beeld komt (de mockup staat onder de vouw). Doel: Nidus onder 100 KB fonts.

**Bestanden.** `components/RootDocument.tsx`, `styles/nidusMockup.module.css`, `components/nidus/`

#### performance-slot-06 (minor) · /lowi, /nidus, /, /lowi/oudenaarde-1550 (mobiel)

**Probleem.** Een hoog compositing-budget op mobiel. Geschat met CDP LayerTree (390x844, DPR 3, lagen met drawsContent zonder de documentlaag; bovengrens): /lowi 27 lagen en ongeveer 196 MB, /nidus 51 lagen en ongeveer 148 MB, /lowi/oudenaarde-1550 67 lagen en ongeveer 136 MB, home 73 lagen en ongeveer 103 MB. In headless Chromium blijft alles op 60 fps, maar GPU-raster en geheugen zijn daar niet realistisch gemeten. Op oudere iPhones en goedkope Android-toestellen is er risico op checkerboarding of een tab-reload.

**Oplossing.** Test eerst op een echt toestel: iPhone SE of 11 met de Layers-tab van Safari Web Inspector, en een Android uit de middenklasse met chrome://inspect en Rendering > Layer borders. Is de laagteller of het geheugen te hoog, voeg dan statische SVG-bladeren per vlak samen tot één SVG. Vermijd extra 3D-bladeren die alleen versiering zijn. Hou de zoom van de camera zo dat lagen niet op een veel hogere schaal rasteren. De regel 'geen filter/opacity/overflow op .camera/.rig/.groep' blijft gelden.

**Bestanden.** `components/lowi-cel/PapierCel.tsx`, `components/nidus/NidusHuisScene.tsx`, `components/home/dorp/`, `components/diorama/Scene.module.css`

#### performance-slot-07 (minor) · /lowi en /en/lowi (print)

**Probleem.** De printversie van LOWI is niet afgewerkt. Met page.pdf op A4 komen er 11 pagina's uit, telkens met grote lege stukken omdat de min-height van de scrollhaltes behouden blijft. Op pagina 1 overlapt de cel-tekening de introkaart, en de link 'Scroll om de cel te openen ↓' en de hoofdstukchips worden mee afgedrukt. Home (2 pagina's, CV) en Nidus printen wel strak. Screenshot: scratchpad/shots/slot-performance/lowi-print-small.png.

**Oplossing.** Voeg in de CSS-modules van LowiCelPagina een @media print-blok toe. Verberg de podium- en scenelaag, de hoofdstuknavigatie en de scroll-hint. Zet min-height en de sticky-positie van de haltes op auto of static. Geef de kaartjes break-inside: avoid en een volle breedte, net zoals components/diorama/Scene.module.css:537 dat voor de andere scenes doet.

**Bestanden.** `components/lowi-cel/LowiCelPagina.module.css`, `components/lowi-cel/LowiCelPagina.tsx`

#### performance-slot-08 (polish) · alle pagina's

**Probleem.** CSP zonder script-src of default-src. De huidige policy zet enkel frame-ancestors, object-src, base-uri en form-action, zodat een geïnjecteerde <script src=https://elders> gewoon zou laden. Dat is in next.config.ts bewust zo gedocumenteerd (inline scripts), maar een deel van de bescherming kan zonder nonce.

**Oplossing.** Voeg toe: script-src 'self' 'unsafe-inline' (blokkeert externe scriptbronnen en laat de inline bootstrap- en themascripts werken), connect-src 'self', img-src 'self' data: blob:, font-src 'self' en style-src 'self' 'unsafe-inline'. Test eerst een week als Content-Security-Policy-Report-Only op productie en controleer /beheer, Jarvis en de kerstroutes. Een nonce-CSP via proxy.ts zou alle pagina's dynamisch maken en is het niet waard.

**Bestanden.** `next.config.ts`

#### performance-slot-09 (polish) · alle pagina's (mobiel)

**Probleem.** Er staan geen <meta name=theme-color> en geen color-scheme-meta in de head (lib/rootMetadata.ts ROOT_VIEWPORT zet enkel width, initialScale en viewportFit). De browserbalk van Safari en Chrome op mobiel past daardoor niet bij het papier (licht) of de nachtscene (donker), en vóór de eerste paint is het canvas van de browser wit of zwart.

**Oplossing.** Voeg in lib/rootMetadata.ts ROOT_VIEWPORT themeColor toe: [{ media: '(prefers-color-scheme: light)', color: '<--paper licht>' }, { media: '(prefers-color-scheme: dark)', color: '<--paper donker>' }] en colorScheme: 'light dark'. Werk bij een manuele themakeuze (hooks/useTheme.ts) de meta theme-color bij, zodat ze overeenkomt met data-cv-theme.

**Bestanden.** `lib/rootMetadata.ts`, `hooks/useTheme.ts`

#### performance-slot-10 (polish) · /, /lowi, /nidus, /log/een-kerst-in-wol

**Probleem.** De scrollhandlers meten bij elk scroll-event alle haltes opnieuw met getBoundingClientRect, en meet() maakt telkens een nieuwe MediaQueryList met window.matchMedia(MOBIEL) (hooks/useScrollCamera.ts r. 87-107). useScrollVoortgang meet dezelfde elementen apart nog eens. CPU-profiel tijdens 8 s scroll op mobiel bij 4x: meetOpKaartjes 105 ms self-time op de home, en op LOWI meet plus opScroll samen 168 ms. Het blijft binnen 60 fps, maar het is onnodig werk op trage toestellen.

**Oplossing.** Cache de MediaQueryList één keer per effect en luister naar 'change'. Bereken de documentoffsets van de haltes op resize en via de ResizeObserver (top + scrollY), en leid de fractie per scroll af uit window.scrollY zonder layout te lezen. Deel één meting tussen useScrollCamera en useScrollVoortgang, bijvoorbeeld via een kleine gedeelde store.

**Bestanden.** `hooks/useScrollCamera.ts`, `hooks/useScrollVoortgang.ts`

#### performance-slot-11 (polish) · foutpagina's

**Probleem.** De geprerenderde .next/server/app/_global-error.html bevat de standaardpagina van Next ('500: This page couldn't load', Engels, zwart-wit), niet de eigen tweetalige app/global-error.tsx ('Er ging iets mis'). Daarvoor zocht ik op 'Er ging iets mis' in het bestand: 0 treffers. Onduidelijk is of Vercel deze statische variant ooit serveert. Lukt dat, dan ziet een bezoeker een niet-merkeigen, Engelstalige foutpagina.

**Oplossing.** Verifieer met een preview-deploy: forceer tijdelijk een throw in een rootlayout (achter een env-vlag) en bekijk wat er geserveerd wordt. Toont Vercel de standaardpagina, controleer dan of app/global-error.tsx correct herkend wordt (Next 16-conventie, html/body en metadata) en volg de Next 16-documentatie over _global-error op.

**Bestanden.** `app/global-error.tsx`

#### performance-slot-12 (polish) · code-hygiëne

**Probleem.** components/lowi-cel/useCelInterpolatie.ts en celGeometrie.ts zijn resten van de vroegere react-three-fiber-cel (useFrame, three Vector3). Alleen useCelInterpolatie.test.ts gebruikt ze nog. Ze komen niet in de bundel terecht, maar ze houden @react-three/* en three in de afhankelijkheden van het portfoliogedeelte en misleiden wie de LOWI-code leest.

**Oplossing.** Verwijder beide bestanden met hun test. Controleer daarna met grep of three en @react-three/* enkel nog door app/(kerstspel) en components/prototype-wereld gebruikt worden, en documenteer dat in AGENTS.md.

**Bestanden.** `components/lowi-cel/useCelInterpolatie.ts`, `components/lowi-cel/useCelInterpolatie.test.ts`, `components/lowi-cel/celGeometrie.ts`

**Wat al sterk is en zo moet blijven**

- De CSS-3D-camera presteert: 60 fps met p95 16,7-16,8 ms op home, LOWI, Nidus, Oudenaarde en de kerstcase bij 4x CPU-throttle, op desktop en mobiel. Op Nidus vallen er 0 layouts tijdens de scroll (enkel transforms) en will-change staat nergens permanent.
- CLS 0 op alle pagina's. De LCP komt vroeg: tekst-LCP of het geprefetchte portret met fetchPriority high en een juiste sizes (w=384 op 390@3x).
- Zonder JavaScript is elke pagina volledig leesbaar, met dezelfde scrollhoogte (op Nidus 64 px verschil na hydratie).
- Geen themaflits. Getest via screencast bij 6x throttle met OS donker en keuze licht, en omgekeerd: het eerste document-frame is meteen juist. De terugval :not([data-cv-theme]) met prefers-color-scheme werkt ook zonder JS.
- Geen console-fouten, hydratiewaarschuwingen of 4xx op 20 URL's, licht en donker, desktop en mobiel.
- De printstijl van de CV op de home is referentiewerk: 2 strakke A4's met foto, contact, ervaring, opleiding, talen en vaardigheden. De scenes zijn verborgen.
- Doordachte fontstrategie: enkel Alfa Slab en Karla krijgen een preload, met adjustFontFallback. Afbeeldingen gaan via next/image met AVIF/WebP en laden lazy onder de vouw.
- Alle publieke pagina's zijn statisch geprerenderd. De headers zijn solide: nosniff, XFO, COOP, Permissions-Policy, HSTS met preload enkel in productie, poweredBy uit, Vary: Accept op Markdown en zinnige s-maxage op het agent-oppervlak en cv.pdf, met stale-while-revalidate en een terugval.

### Agent experience: 8,2

**Minimaal nodig voor 9/10**

At minimum: (1) make /cv.pdf machine-readable and consistent: no ligature loss, Title/Author/Lang, tagged, hello@ as the contact, and labelled 'in Dutch' on EN pages and in llms.txt (ax-slot-01, 02). (2) Remove the Dutch leaks from the EN output and guard against them with a test (ax-slot-03). (3) In llms.txt, put the client-relevant test cases out of Optional and use EN URLs as the main links (ax-slot-04). (4) Label the closed card on /log and make the bot 404 truly identical in its headers (ax-slot-05, 06). With those five, the site's agent experience is at 9 level. ax-slot-07 to 13 (measurement, CORS, JSON-LD consistency, Markdown parity, EN 404, doc hygiene, live smoke check) take it toward reference work.

**Scores per pagina**

| Pagina | Score | Toelichting |
|---|---|---|
| / (NL home) | 8,5 | Without JS: the full content is there (124 text elements in main, 1 hidden), with CV and mail links. Valid JSON-LD: WebSite, ProfilePage and Person (image, email, contactPoint, sameAs), plus rel=alternate text/markdown. The Markdown leaves out the experience intro and the line 'CV bijgewerkt in december 2026'. |
| /en | 8,0 | Same strong base as NL. 'Switchfully (onderdeel van Cegeka)' is Dutch text in the HTML, the Markdown and cv.json. 'Download my CV (PDF)' gives a Dutch PDF and does not say so. |
| /lowi + /en/lowi | 8,5 | WebPage, BreadcrumbList, Organization (LOWI, with disambiguatingDescription against lowi.nl) and CreativeWork. Readable without JS. The Markdown follows the 7 cell stages. No dateModified on the WebPage. |
| /lowi/oudenaarde-1550 + EN | 8,5 | Rich Markdown, about 2,500 words and in line with the HTML. Every image in llms-full returns 200. The CreativeWork '#oudenaarde-1550' has no url, and its isPartOf points to an Organization, which is outside the schema.org range. |
| /nidus + /en/nidus | 8,0 | The architecture is a clear Markdown table and the house rules are numbered. The EN table says 'Thuisnetwerk'. The Markdown drops the floor-by-floor story (963 vs 643 words) and the decision log is in no date order. |
| /log + /en/log | 8,0 | CollectionPage with an ItemList and a BreadcrumbList. The HTML shows the closed post as a normal card (rel=nofollow, no label), so an agent that follows it lands on a generic 'page does not exist'. |
| /log/tweede-corrector + EN | 8,7 | Correct BlogPosting: author @id, datePublished/dateModified, OG image returns 200, inLanguage set, BreadcrumbList. The Markdown is complete. The NL/EN translation link is missing (workTranslation). llms.txt puts the post under Optional. |
| /log/agents-in-het-lab + EN | 8,7 | Same as tweede-corrector: technically clean, but placed under '## Optional' in llms.txt. |
| /log/een-kerst-in-wol + EN | 8,7 | Complete BlogPosting. The Markdown has good alt texts with absolute image URLs, and all of them return 200. |
| /log/proces-in-kaart (closed) | 8,0 | A 404 for every UA locally (expected). Absent from the sitemap, llms, Markdown and JSON-LD, and .md and /markdown both give a 404. But a bot's 404 carries an X-Robots-Tag with 'noai' (with Accept: text/markdown also private/no-store and Vary: User-Agent), so it can be told apart from an ordinary 404. |
| 404 (/bestaat-niet, /en/...) | 8,0 | Status 404, noindex, links to the sitemap and llms.txt, and a Markdown 404 with Accept: text/markdown. Without JS, /en/bestaat-niet has lang=nl and the title 'Pagina niet gevonden', with both languages in the body. |
| /llms.txt | 8,0 | Follows the llmstxt.org form (H1, blockquote, sections, Optional), and every link returns 200. The two test cases most relevant to clients sit under Optional. The main links point to Dutch URLs although the file is in English. The reply time is missing. |
| /llms-full.txt | 8,5 | 53 KB, one Source line per page, links and images 200. Has the same Dutch leaks as the EN pages. |
| /cv.json | 8,0 | Valid JSON Resume v1 with $schema, meta.pdf and the pages per language. Problems: Dutch institution text, knowsLanguage does not match the JSON-LD, only one project has a start date, and that date is the publication date. No CORS. |
| /cv.pdf | 5,5 | The PDF is the weak link. Extracted text loses the fi/fl ligatures ('Soundfeld NV', 'specifcaties', 'Offce'). There is no Title, Author or Lang, no tags and no links. The contact is a gmail address instead of hello@. It is Dutch only and has different content from cv.json, while llms.txt calls it 'the same CV'. |
| /robots.txt + /sitemap.xml | 9,0 | Explicit groups for 18 AI and search bots, closed path excluded, Sitemap line present. The sitemap has hreflang nl-BE/en/x-default and 18 URLs that all return 200. Kerst paths are absent, as they should be. |
| Markdown routes + content negotiation | 8,5 | /markdown/<taal>/<slug>, .md aliases and Accept: text/markdown all work. The responses carry a canonical Link, noindex and Vary: Accept. q-values are ignored ('text/markdown;q=0.9, text/html' still gets Markdown). The Markdown requests are not measured (see proxy). |
| Repo AX (AGENTS.md, CLAUDE.md, README, ARCHITECTURE) | 8,5 | AGENTS.md is strong: commands, folder map, fixed decisions, sync rule, closed-post rules and the CV-PDF refresh. CLAUDE.md is a clean @AGENTS.md pointer. The 368 agent-surface tests pass. Weak spots: the stale docs/redesign/HANDOFF.md says 'lees eerst' (read first), the docs folders are not marked current or historical, ADR-0001 claims the full CV is in llms.txt, and there is no live smoke check. |

**Open bevindingen**

#### ax-slot-01 (major) · /cv.pdf

**Probleem.** Machines cannot read the CV PDF reliably. Text extraction (via the Read tool on the PDF fetched from localhost:3410/cv.pdf) drops the fi/fl ligatures: 'Soundfeld NV' (shown as 'Soundfield'), 'specifcaties', 'businessworkfows', 'frma's', 'MS Offce', 'satisfed'. An agent or ATS therefore reads a wrong company name. The PDF also has no /Title, /Author or /Lang in its Info or catalog (Info only holds Producer/Creator/CreationDate), no StructTreeRoot (untagged), and no clickable links to the site, LinkedIn or cv.json. DisplayDocTitle=true is set, but there is no title to display.

**Oplossing.** Fix it in the generator in nidus-api (/api/portfolio/cv-pdf). Turn off ligatures (CSS `font-variant-ligatures: none` or `font-feature-settings: 'liga' 0, 'clig' 0` when it renders HTML to PDF), or embed the font with a full ToUnicode CMap. Set Title 'Klaas Vanslambrouck · CV', Author, Subject, Lang nl-BE, make it a tagged PDF, and add link annotations to klaasvanslambrouck.dev, LinkedIn and /cv.json. Then refresh the copy as AGENTS.md describes. Add a test in app/cv.pdf/route.test.ts that checks the copy contains '/Title' and '/Lang'.

**Bestanden.** `public/cv/Klaas-Vanslambrouck-CV.pdf`, `app/cv.pdf/route.test.ts`, `(extern) nidus-api cv-pdf generator`

#### ax-slot-02 (major) · /cv.pdf, /en, /llms.txt

**Probleem.** The task 'contact Klaas / get his CV' gives agents conflicting facts. The PDF lists klaas.d.g.vanslambrouck@gmail.com, while llms.txt, the JSON-LD, cv.json and every page use hello@klaasvanslambrouck.dev ('the fastest way to reach Klaas'). The PDF is Dutch only, yet /en ('Download my CV (PDF)', twice, plus 'CV (PDF)'), /markdown/en/home and llms.txt ('the same CV as a downloadable document') present it without any language note. The content also differs from cv.json: the PDF has recommendations, the secondary school, extra clients (Barry Callebaut, ALDE) and a 'Methoden & tools' block that cv.json lacks.

**Oplossing.** Use hello@klaasvanslambrouck.dev in the PDF (nidus-api) and refresh the copy. On EN pages, change the link text to 'Download my CV (PDF, in Dutch)' and add hreflang="nl" to the anchor. In llms.txt write: 'CV as PDF (Dutch); cv.json is the English structured version with the same career facts'. Stop calling it 'the same CV' until the content matches, or add the missing facts to cv.json (education Annuntiata, 'Methoden & tools' as a skill) without inventing new facts.

**Bestanden.** `lib/llmsTxt.ts`, `lib/markdownPages.ts`, `components/home (CV-links, copy)`, `components/home/rondleidingCopy.ts`, `lib/cvResume.ts`, `(extern) nidus-api`

#### ax-slot-03 (major) · /en, /en/nidus, /cv.json, /llms-full.txt, /markdown/en/*

**Probleem.** Dutch text leaks into the English machine output and the EN pages. 'Switchfully (onderdeel van Cegeka)' appears in /en (HTML), /markdown/en/home, llms-full.txt line 110 and cv.json education[0].institution. 'Thuisnetwerk' appears in the /en/nidus table (HTML), /markdown/en/nidus and llms-full.txt line 185. The cause is plain strings instead of Bilingual values: content/placeholderContent.ts:129 and content/nidusCaseStudy.ts:104.

**Oplossing.** Make both fields Bilingual: { nl: 'Switchfully (onderdeel van Cegeka)', en: 'Switchfully (part of Cegeka)' } and { nl: 'Thuisnetwerk', en: 'Home network' }, and read the right language in the renderers, cvResume and markdownPages. Add a test to lib/markdownPages.test.ts and lib/cvResume.test.ts that runs llmsFullText(), the EN Markdown and cv.json through a small list of Dutch function words (' van ', ' het ', 'onderdeel', 'thuis'). Exclude slugs and URLs from the check.

**Bestanden.** `content/placeholderContent.ts`, `content/nidusCaseStudy.ts`, `lib/cvResume.ts`, `lib/markdownPages.ts`, `lib/markdownPages.test.ts`

#### ax-slot-04 (major) · /llms.txt

**Probleem.** The priorities do not match the main audience (clients). The two test cases that show how Klaas works for organisations (tweede-corrector, agents-in-het-lab) sit under '## Optional', which llmstxt.org says may be skipped when context is short. The personal Christmas project is the only item under '## Log'. Every main link also points to the Dutch URL (e.g. [Nidus: case study](https://klaasvanslambrouck.dev/nidus)) even though the file is English 'for machine readers', so agents cite Dutch pages to English-speaking users. The reply time shown on the site ('I usually reply within two working days') is missing from 'How to engage'.

**Oplossing.** In lib/llmsTxt.ts, add a section '## Test cases' (or put them first under '## Log') with tweede-corrector and agents-in-het-lab, and move the Christmas case to Log or Optional. Make the EN URL the main link and give the Dutch one as '(Dutch: …)'. Add the reply time from the same source the contact block reads, without retyping it. Update lib/llmsTxt.test.ts so the test cases may not appear under Optional.

**Bestanden.** `lib/llmsTxt.ts`, `lib/llmsTxt.test.ts`

#### ax-slot-05 (minor) · /log, /en/log

**Probleem.** The log overview shows the closed post 'Mapping a commercial process with AI as a working partner' as a normal card with a link (rel=nofollow). It has no label and no meta line, unlike the other cards that show type, date and reading time. Agents and readers without a browser session who follow the link get the generic 404 'This page does not exist', so the link looks broken to them. Only llms.txt explains the closed posts.

**Oplossing.** Give the closed card a visible label from content/gesloten/openbaar.ts, e.g. nl 'Gesloten post · enkel te lezen in de browser' / en 'Closed post · readable in a browser only', in the same meta line as the other cards. The 404 itself stays unchanged and unrecognisable. Extend the GeslotenTeaser type with that Bilingual label.

**Bestanden.** `content/gesloten/openbaar.ts`, `components/log (overzicht)`

#### ax-slot-06 (minor) · /log/proces-in-kaart

**Probleem.** AGENTS.md requires bots to get 'exactly the same 404 as an unknown URL'. A bot's 404 (curl -A 'ClaudeBot/1.0') differs in its headers: x-robots-tag 'noindex, nofollow, noarchive, nosnippet, noimageindex, notranslate, noai, noimageai', while /log/bestaat-niet has no such header. With Accept: text/markdown it also gets cache-control: private, no-store and Vary: User-Agent. proxy.ts wraps the bot rewrite in geslotenPost(), which causes this.

**Oplossing.** In proxy.ts, return the bare `NextResponse.rewrite(new URL(NIET_GEVONDEN, request.url))` in the bot branch without geslotenPost(). Keep the strict headers only on the human branch. Add a test that compares the header set of a bot request to /log/proces-in-kaart with that of /log/bestaat-niet, ignoring the dynamic headers.

**Bestanden.** `proxy.ts`, `content/gesloten/openbaar.ts (test)`

#### ax-slot-07 (minor) · proxy.ts / observability

**Probleem.** The agent surface is barely measured. The proxy matcher does not include /markdown/:path*, the .md aliases on top-level routes (/index.md, /en.md, /nidus.md, /lowi.md) or /.well-known. /llms-full.txt is in the matcher, but publicPath() drops it because EXTRA_PATHS only has robots, sitemap and llms.txt. A request with Accept: text/markdown is logged as an ordinary page view of the HTML path. The 'Human & Agent Observatory' therefore cannot see which agents read the Markdown or the full file.

**Oplossing.** Add '/markdown/:path*', '/index.md', '/en.md', '/nidus.md', '/lowi.md' and '/.well-known/:path*' to the matcher in proxy.ts. Add '/llms-full.txt' and the Markdown paths (pattern /^\/markdown\/(nl|en)\/[a-z0-9-]+$/) to the allowed paths in lib/analytics/session.ts. Log a negotiated request as path + '.md' so the existing column carries the format without a schema change (supabase/** stays untouched).

**Bestanden.** `proxy.ts`, `lib/analytics/session.ts`, `lib/analytics/requestObservation.ts`

#### ax-slot-08 (minor) · /llms.txt, /cv.json, /markdown/*

**Probleem.** The machine files send no Access-Control-Allow-Origin. Browser-based agents, extensions and demo tools on another origin cannot fetch /llms.txt, /cv.json or /markdown/* (curl -I shows no access-control header).

**Oplossing.** Add a headers() rule in next.config.ts with `Access-Control-Allow-Origin: *` for /llms.txt, /llms-full.txt, /cv.json and /markdown/:path*. Not for HTML pages and never for the closed post. Add a case to lib/nextConfig.test.ts.

**Bestanden.** `next.config.ts`, `lib/nextConfig.test.ts`

#### ax-slot-09 (minor) · JSON-LD (alle pagina's)

**Probleem.** The JSON-LD is valid but inconsistent and incomplete. (a) Person.knowsLanguage lists only Dutch and English, while cv.json and the CV also list French (Good) and Russian (Basic). (b) CreativeWork '#oudenaarde-1550' has no url although /lowi/oudenaarde-1550 exists. (c) Nidus, Oudenaarde 1550 and CRISPR & CHICKN use isPartOf → Organization (#lowi), but schema.org only allows a CreativeWork there, so validators warn. (d) The WebPage nodes on /lowi, /nidus and the posts have no dateModified, while ProfilePage and the sitemap do. (e) A BlogPosting does not link its NL and EN versions (workTranslation/translationOfWork).

**Oplossing.** In lib/structuredData.ts: derive knowsLanguage from the same languages list as cv.json. Set url on the Oudenaarde CreativeWork to the page (and point mainEntityOfPage to it). Replace isPartOf with `sourceOrganization` or `producer` → #lowi. Add dateModified from PUBLIC_ROUTES to every WebPage. Add `workTranslation`/`translationOfWork` with the @id of the other language's BlogPosting. Extend lib/structuredData.test.ts.

**Bestanden.** `lib/structuredData.ts`, `lib/structuredData.test.ts`, `lib/cvResume.ts`

#### ax-slot-10 (minor) · /markdown/en/home, /markdown/*/nidus

**Probleem.** The Markdown does not fully match the HTML. Home: the intro to the experience section ('This is my work as AI Transformation Expert at In The Pocket. Before that I worked as a fun…') and the freshness line 'CV updated in December 2026' are missing. The 'What you can come to me for' items have no separator ('**Ready for AI?** Finding out…'). Nidus: the floor-to-layer story is missing (ridge = Claude Haiku/Jarvis, attic = screens, first floor = nidus-api 'one door', ground floor = data); HTML has 963 words in main, Markdown 643. The decision log in the Markdown is in no date order (07-08, 06-30, 07-08, 07-08, 06-30).

**Oplossing.** In lib/markdownPages.ts: add the experience intro and the 'CV bijgewerkt' line from the same copy as the HTML. Render the help items as '**Ready for AI?**: …'. For Nidus, add a short section 'Walking through the house' with one line per floor that links to the table, and sort the decisions newest first. Extend lib/markdownPages.test.ts: besides the headings, check that every <p> of at least 8 words in the main content (except related posts and the CTA) appears in the Markdown.

**Bestanden.** `lib/markdownPages.ts`, `lib/markdownPages.test.ts`, `content/nidusCaseStudy.ts`

#### ax-slot-11 (minor) · 404 (/en/...)

**Probleem.** Without JS (which is how agents and crawlers read), /en/bestaat-niet returns `<html lang="nl">`, the title 'Pagina niet gevonden | Klaas Vanslambrouck' and both languages one after the other in the body. The EN version only appears after hydration (screenshot shots/slot-ax/en404-s0.png shows lang=en with JS on). The Markdown 404 is fine (English).

**Oplossing.** Render unknown /en/* paths in the EN root layout. For example, add app/(en)/en/[...onbekend]/page.tsx that calls notFound(), together with an app/(en)/en/not-found.tsx in English with lang=en and title 'Page not found'. Check first that this catch-all does not block the rewrite to /en/lowi/oudenaarde-1550/wereld or the .md aliases (the next.config rewrites run before the filesystem routes) and that the kerst paths are untouched. Add a test for the status, lang and title.

**Bestanden.** `app/(en)/en/not-found.tsx`, `app/(en)/en/[...onbekend]/page.tsx`, `next.config.ts`

#### ax-slot-12 (minor) · Repo AX (docs)

**Probleem.** Coding agents find competing or outdated entry points. docs/redesign/HANDOFF.md opens with 'overdracht voor Claude Code / Codex … lees eerst' (handoff for Claude Code / Codex, read first) and is not marked historical. docs/lowi-correcties, docs/lowi-fase3 and docs/lowi-instrument (last commit 2026-09-07, from before the redesign) have no status; AGENTS.md only calls docs/archive outdated. ADR-0001 says the full CV is in /llms.txt, which is no longer true (that is cv.json and llms-full). The folder map in AGENTS.md leaves out public/, scripts/, types/, context/ and assets/.

**Oplossing.** Put a status line at the top of HANDOFF.md: 'Historisch (vóór 12/2026). De bron is docs/redesign-3d/DIORAMA.md en AGENTS.md.' (Historical, from before 12/2026; the source is DIORAMA.md and AGENTS.md.) Add a short docs index (in AGENTS.md or docs/README.md) that marks each folder current or historical. Correct the ADR line to '/cv.json, /llms-full.txt and the Markdown routes'. Add the missing folders to the folder map.

**Bestanden.** `docs/redesign/HANDOFF.md`, `docs/adr/0001-html-eerst-wereld-als-laag.md`, `AGENTS.md`

#### ax-slot-13 (minor) · Repo AX (verificatie)

**Probleem.** No check runs against the live server. The 368 unit tests on the agent surface pass, yet the Dutch leaks, the PDF problems and the closed-post headers were only visible with curl against the running site. AGENTS.md asks for screenshots before delivery, but gives no command to check the agent surface end to end.

**Oplossing.** Add scripts/agent-smoke.ts as `npm run check:agents -- --base http://localhost:3400`. It should check: every link in llms.txt, llms-full.txt and the sitemap returns 200; content types are right; Accept: text/markdown and .md give Markdown; each page's rel=alternate exists; the JSON-LD parses and has the expected @types; bot UA vs unknown URL on the closed post give identical status and headers; and there are no Dutch function words in the EN output. Add it to the 'Voor je iets oplevert' list in AGENTS.md.

**Bestanden.** `scripts/agent-smoke.ts`, `package.json`, `AGENTS.md`

#### ax-slot-14 (polish) · Markdown content negotiation

**Probleem.** The Accept rewrite ignores order and q-values: 'text/markdown;q=0.9, text/html' and 'text/html, text/markdown' both get Markdown, although the client prefers HTML. Browsers never send this, so the risk is small, but it is not correct HTTP negotiation.

**Oplossing.** Add a small helper `prefersMarkdown(accept)` in lib/markdownRoutes.ts (no @/ imports) that parses the q-values and only picks Markdown when text/markdown scores strictly higher than text/html. Use it in proxy.ts for the rewrite, or tighten the regex in the `has` condition in next.config.ts to cases without text/html. Add test cases for the variants above.

**Bestanden.** `lib/markdownRoutes.ts`, `next.config.ts`, `proxy.ts`

#### ax-slot-15 (polish) · /cv.json

**Probleem.** In cv.json, only one of the four projects has a startDate. For 'A Christmas in wool and paper' that date is the publication date (2026-12-17), while the text says the project took eleven days. The work entries have no highlights, while the PDF has several bullets per role.

**Oplossing.** Ask Klaas for the real start dates (do not invent them). Until then, use releaseDate/endDate for the publication or leave the date out. Fill the work highlights from the same bullets the PDF uses, as one shared source in content/placeholderContent.ts, so the PDF, cv.json and the CV section stay in step.

**Bestanden.** `lib/cvResume.ts`, `content/placeholderContent.ts`, `content/kerstcase.ts`

**Wat al sterk is en zo moet blijven**

- Full agent surface that works: llms.txt (llmstxt.org form), llms-full.txt, /markdown/<taal>/<slug>, .md aliases, Accept: text/markdown with a canonical Link, noindex and Vary: Accept, plus cv.json (JSON Resume v1) and a well-formed security.txt.
- Every link in llms.txt, llms-full.txt (including 25 images) and the sitemap returns 200. The Markdown 404 for unknown paths is well thought out.
- The JSON-LD parses on every page and uses one consistent @id graph (#person, #website, #lowi). It has ProfilePage, CollectionPage with an ItemList, BlogPosting with author/publisher @id, and a BreadcrumbList on every subpage.
- Fully readable without JavaScript: the scenes are decorative and all text, CV links and mailto links are in the SSR HTML (checked with Playwright, JS off).
- robots.txt names 18 AI and search bots explicitly, and the kerst paths appear nowhere. The closed post stays out of the sitemap, llms, Markdown and JSON-LD.
- Strong repo AX: AGENTS.md has fixed decisions, a sync rule, the CV-PDF refresh steps, HSTS notes and git rules. CLAUDE.md is a clean pointer. 368 agent-surface tests pass.

