# AGENTS.md

Werkafspraken voor coding agents in deze repo. Kort en feitelijk; de uitleg
staat in `ARCHITECTURE.md`, de woordenschat in `CONTEXT.md` en de
ontwerpkeuzes in `docs/redesign-3d/DIORAMA.md`.

## Wat dit is

De persoonlijke site van Klaas Vanslambrouck (AI Transformation Expert bij In
The Pocket): Nederlands op `/`, Engels onder `/en`. Publieke repo.

## Stack en commando's

Next.js 16 (App Router), React 19, TypeScript, CSS Modules (geen Tailwind),
vitest. Supabase voor het beheer en de analytics.

```bash
npm install
npm run dev -- -p 3400   # kies een vrije poort; draait er al een server, start er geen tweede
npm run lint             # eslint
npm run typecheck        # tsc --noEmit
npm test                 # vitest run
npm run build            # next build
```

Voor je iets oplevert: `lint`, `typecheck` en `test` moeten slagen. Zichtbare
wijzigingen controleer je met screenshots: licht en donker, desktop en mobiel
(390 breed, DPR 3).

## Mappenkaart

| Map | Inhoud |
|---|---|
| `app/(nl)/` | Nederlandse pagina's: `/`, `/nidus`, `/lowi`, `/lowi/oudenaarde-1550`, `/log`, `/log/*` |
| `app/(en)/en/` | Dezelfde pagina's in het Engels |
| `app/llms.txt`, `app/llms-full.txt`, `app/cv.json`, `app/cv.pdf`, `app/markdown`, `app/robots.ts`, `app/sitemap.ts`, `app/.well-known` | Het agent-oppervlak: bestanden voor machines, een versie per bestand |
| `components/home`, `components/nidus`, `components/lowi-cel`, `components/lowi`, `components/log` | De componenten per pagina |
| `components/diorama`, `components/sketch` | Gedeelde bouwstenen van de scenes en het schetsboek |
| `content/` | Alle tekst, tweetalig (`{ nl, en }`). `content/gesloten/` is versleuteld |
| `lib/` | Logica zonder JSX: paden en routes (`site.ts`), metadata, JSON-LD, Markdown, llms.txt, cv.json |
| `hooks/` | Client-hooks: scroll-camera, beweging, taal, thema |
| `styles/` | Gedeelde CSS Modules; tokens staan in `app/globals.css` |
| `docs/` | Ontwerpkeuzes en historiek; `docs/archive/` is verouderd |

De paginabestanden onder `app/` zijn dun: metadata uit `lib/localizedPages.ts`,
JSON-LD uit `lib/structuredData.ts`, en een route-component uit `components/`.

## Vaste beslissingen

Niet opnieuw in vraag stellen en niet stil terugdraaien.

**Ontwerp**
- Scene = pagina. Elke hoofdpagina is een papieren CSS-3D-diorama: het dorp op
  de home, de papieren cel op LOWI, het poppenhuis op Nidus. De scenes zijn
  CSS-3D en SVG.
- De camera volgt de scroll, met lichte inertie. Een plek tegelijk is scherp.
  Rustig en premium: geen eindeloze animaties.
- De knop "Beweging" zet alle beweging uit; zonder eigen keuze volgt hij
  `prefers-reduced-motion`.
- Op `.camera`, `.rig` en `.groep` staat geen `filter`, `opacity` of
  `overflow`: dat maakt `preserve-3d` plat. Die eigenschappen horen enkel op
  de bladeren (SVG's).
- Geen X-ray-modus. Geen "Aanbod" in de navigatie.
- Log-posts zijn rustige leespagina's, zonder eigen diorama (de kerstcase
  heeft een kleine scene bovenaan).
- Alle inhoud is gewone HTML in de kaartjes. De scenes zijn decoratief
  (`aria-hidden`).

**Merk en doelgroep**
- De wollen (gebreide) Klaas is bewust het logo en het merkbeeld. De echte
  foto staat groot in de hero en bij het contact, als vertrouwensbewijs.
- Klanten (organisaties met een AI-ambitie) zijn de hoofddoelgroep. Recruiters
  vinden de CV overal met een klik.
- De kernzin: "Ik help organisaties van AI-ambitie naar iets dat echt werkt."
  De bron is `rondleiding.stelling` in `components/home/rondleidingCopy.ts`;
  llms.txt, cv.json en de JSON-LD leiden hun versie daaruit af.

**Tekst**
- Vlaams Nederlands, helder en concreet. Geen em-dashes: gebruik een
  dubbelpunt, een komma of " · ". Tests weigeren ze in de machinebestanden.
- NL en EN lopen inhoudelijk gelijk. Pas altijd beide aan.
- Verzin geen feiten over Klaas: geen nieuwe klanten, cijfers of claims.
- De naam van het bureau achter de vroegere proefcases komt nergens voor: niet
  in tekst, URL's, metadata, llms.txt of docs. Wat wel genoemd mag worden,
  staat in de werkgeverslijst in `content/role.ts` en
  `content/placeholderContent.ts`. Een test in `content/logPosts.test.ts`
  bewaakt dit.

**Stabiele adressen**
- Ankers en sectie-id's blijven gelijk: `#about`, `#experience`, `#cv`,
  `#nidus-intro`, `#nidus-architectuur`, `#lowi-cel-*`. De analytics en
  gedeelde links hangen eraan.

## Buiten scope: niet wijzigen zonder expliciete vraag

- `app/(kerst)/**`, `app/(kerstspel)/**`, `components/kerst/**`, `lib/kerst*`,
  `lib/kerstspel/**`: de kerstpagina en het kerstspel. Die URL's mogen nooit
  wijzigen en nooit ergens opduiken: niet in de sitemap, `robots.txt`,
  llms.txt, cv.json, de JSON-LD of de Markdown. Een disallow-regel zou het pad
  net publiek maken. De code en de namen staan enkel in env.
- `app/(nl)/beheer/**`, `app/(nl)/prototype/**`,
  `components/prototype-wereld/**`, `supabase/**`.
- `/lowi/oudenaarde-1550/wereld`: een apart project achter een rewrite
  (`lib/oudenaardeWereld.ts`).

## De gesloten log-post

`/log/proces-in-kaart` is enkel voor menselijke lezers.

- De tekst staat versleuteld in `content/gesloten/*.versleuteld.ts`. Raak dat
  bestand niet aan en zet de inhoud nergens in klare tekst.
- Bots, crawlers en linkvoorbeelden krijgen in `proxy.ts` exact dezelfde 404
  als bij een onbekende URL. Maak die 404 niet herkenbaar.
- De post staat niet in de sitemap, llms.txt, llms-full.txt, de Markdown of de
  JSON-LD, en heeft geen `.md`-alias. llms.txt zegt enkel dat sommige posts
  gesloten zijn. `robots.txt` sluit het pad wel uit: het is geen geheim adres
  (het logoverzicht linkt ernaar), enkel de inhoud is afgeschermd.
- De `<head>` bevat enkel de publieke teaser uit `content/gesloten/openbaar.ts`
  en de algemene opengraph-kaart van de log. Geef de post geen eigen
  `opengraph-image`.
- Lokaal zonder sleutel geeft de pagina een 404. Dat is geen bug.

## Synchronisatieregel

Wie inhoud wijzigt, werkt in dezelfde wijziging ook dit bij:

1. **NL en EN** in het contentbestand.
2. **De Markdown-versie** (`lib/markdownPages.ts`). Ze leest dezelfde
   contentbestanden, dus meestal volgt ze vanzelf. Komt er een sectie bij op
   de pagina, voeg ze dan ook daar toe; `lib/markdownPages.test.ts` vergelijkt
   de koppen.
3. **llms.txt** (`lib/llmsTxt.ts`): een a twee zinnen per pagina, derde
   persoon, Engels.
4. **cv.json** (`lib/cvResume.ts`) als het over de loopbaan, de vaardigheden
   of de projecten gaat. Eerste persoon, Engels.
5. **De JSON-LD** (`lib/structuredData.ts`) als een entiteit, een titel of een
   datum wijzigt.
6. **`lastModified`** van de route in `PUBLIC_ROUTES` (`lib/site.ts`), en
   `CV_LAST_MODIFIED` als de CV-gegevens zelf wijzigen. De sitemap en
   `dateModified` lezen die tabel. `lib/site.test.ts` faalt wanneer een
   bronbestand recenter gecommit is dan de datum van zijn route.
7. Na de deploy: `npm run indexnow` (droge run), en `npm run indexnow --
   --send` om zoekmachines te verwittigen. Enkel bij een echte inhoudelijke
   wijziging; het script pingt externe diensten.

Een nieuwe pagina hoort in `PUBLIC_ROUTES` en `ROUTE_SOURCES` (`lib/site.ts`),
`LOCALIZED_PAGES` (`lib/localizedPages.ts`), `MARKDOWN_ROUTES`
(`lib/markdownRoutes.ts`, zonder `@/`-imports: `next.config.ts` laadt dat
bestand) en llms.txt. De tests wijzen aan wat ontbreekt.

## Het agent-oppervlak

| Adres | Wat | Bron |
|---|---|---|
| `/llms.txt` | Overzicht voor agents, Engels, derde persoon | `lib/llmsTxt.ts` |
| `/llms-full.txt` | Alle Engelse pagina's als Markdown in een bestand | `lib/markdownPages.ts` |
| `/markdown/<nl\|en>/<pagina>` | De Markdown-versie van een pagina | `lib/markdownPages.ts` |
| dezelfde URL met `Accept: text/markdown` | Idem, via content negotiation | `next.config.ts` |
| dezelfde URL plus `.md` (`/nidus.md`, `/en.md`, home: `/index.md`) | Idem, als leesbare alias | `lib/markdownRoutes.ts`, `next.config.ts` |
| `/cv.json` | De CV als JSON Resume v1 | `lib/cvResume.ts` |
| `/cv.pdf` | De CV als PDF | `lib/cvPdf.ts` |
| JSON-LD in elke pagina | Person, ProfilePage, BlogPosting, BreadcrumbList | `lib/structuredData.ts` |
| `/sitemap.xml`, `/robots.txt`, `/.well-known/security.txt` | | `app/` |

Elke HTML-pagina noemt haar Markdown-versie in
`<link rel="alternate" type="text/markdown">` (`lib/pageMetadata.ts`). Zet geen
`Vary: Accept` op de HTML-pagina's: Next overschrijft die header.

## /cv.pdf: externe dienst met een kopie in de repo

`/cv.pdf` wordt gegenereerd door nidus-api (`NIDUS_API_URL`, server-side env
var). De route handler `app/cv.pdf/route.ts` haalt het bestand op met een
timeout van drie seconden. Lukt dat niet, dan geeft hij de statische kopie
`public/cv/Klaas-Vanslambrouck-CV.pdf` (Nederlands, toegevoegd op 18/12/2026
op vraag van Klaas). Ontbreekt ook die, dan volgt een 503 met uitleg in het
Nederlands en het Engels. Lokaal zonder `NIDUS_API_URL` krijg je dus de kopie.

De kopie verouderd laten is erger dan geen kopie. Ververs ze telkens de
CV-gegevens wijzigen (stap 4 en 6 van de synchronisatieregel):

```bash
# NIDUS_API_URL staat in .env.local; haal het bestand bij de bron, niet via
# de site zelf (die kan net de oude kopie teruggeven).
curl -fsS "$NIDUS_API_URL/api/portfolio/cv-pdf" -o public/cv/Klaas-Vanslambrouck-CV.pdf
file public/cv/Klaas-Vanslambrouck-CV.pdf   # moet "PDF document" zeggen
npx vitest run lib/nextConfig.test.ts app/cv.pdf
```

Open het bestand en lees het na voor je het commit: het gaat publiek.
`next.config.ts` neemt de map mee in de functie van `/cv.pdf`
(`outputFileTracingIncludes`); hernoem het bestand of de map dus niet zonder
ook `lib/cvPdf.ts` en die regel aan te passen. Het publieke adres blijft
`/cv.pdf`; link nooit naar `/cv/...`.

## HSTS en de preload-lijst

Op Vercel production (of met `ENABLE_HSTS=true`) stuurt de site
`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
De header alleen zet het domein niet op de preload-lijst van de browsers:
aanmelden op hstspreload.org is een handmatige stap die Klaas zelf doet. Doe
dat niet in zijn plaats en verlaag de waarden niet: eens aangemeld, geldt de
regel voor elk subdomein en is hij traag terug te draaien.

## Git

Niets committen of pushen zonder vraag. Stage enkel je eigen bestanden, met
expliciete paden: er lopen vaak meerdere sessies tegelijk in deze repo.
