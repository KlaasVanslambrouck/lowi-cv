# LOWI CV

De persoonlijke site van Klaas Vanslambrouck: een tweetalige Next.js-site met
papieren diorama's als pagina's, een log, een volledig agent-oppervlak,
privacyvriendelijke analytics en een klein beheerdashboard.

- Werkafspraken voor coding agents: [AGENTS.md](AGENTS.md)
- Woordenlijst: [CONTEXT.md](CONTEXT.md)
- Opbouw in detail: [ARCHITECTURE.md](ARCHITECTURE.md)
- Ontwerpkeuzes van de diorama's: [docs/redesign-3d/DIORAMA.md](docs/redesign-3d/DIORAMA.md)
- Analytics, database en testscenario's: [Human & Agent Observatory](docs/observatory.md)

## Pagina's

Elke pagina bestaat in het Nederlands (op `/`) en in het Engels (onder `/en`).

| Pagina | Wat |
|---|---|
| `/` | De home als rondleiding door een papieren dorp: wat Klaas doet, wat hij maakte, hoe hij werkt, de CV en contact |
| `/nidus` | Case study van Nidus, verteld langs een opengewerkt poppenhuis |
| `/lowi` | Het lab LOWI, verteld als een papieren cel die opengaat |
| `/lowi/oudenaarde-1550` | Projectpagina van Oudenaarde 1550; de 3D-wereld zelf is een apart project achter een rewrite |
| `/log` en `/log/*` | De log: een overzicht en rustige leespagina's |

## Tech stack

- Next.js 16 (App Router) met React 19 en TypeScript
- CSS Modules, geen Tailwind. De diorama's zijn CSS-3D en SVG
- vitest voor de tests
- Supabase SSR-auth voor `/beheer` en `portfolio_analytics` voor de analytics
- Fonts via `next/font`: Fraunces, DM Sans en DM Mono
- three.js is nog een dependency voor het kerstspel, het prototype en enkele
  oudere scènes; de diorama's gebruiken het niet

## Lokaal draaien

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Vul voor auth en analytics minimaal `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY` en `SUPABASE_SERVICE_ROLE_KEY` in. Zonder die
waarden blijft de publieke site bruikbaar, maar beheer en analytics werken
niet. Zonder `NIDUS_API_URL` geeft `/cv.pdf` lokaal de statische kopie uit
`public/cv/`; hoe je die ververst, staat in AGENTS.md.

## Opbouw in het kort

- **Pagina's**: `app/(nl)/` en `app/(en)/en/` zijn twee route groups met elk
  een eigen root layout. De taal zit in de URL, niet in client-state. De
  paginabestanden zijn dun; de componenten per pagina staan in
  `components/home`, `components/nidus`, `components/lowi-cel` en
  `components/log`.
- **Inhoud**: alle tekst staat tweetalig in `content/` en in de copy-bestanden
  naast de componenten. Thema, taal, beweging en Jarvis zijn client-side
  contexten.
- **Scènes**: de camera volgt de scroll (`hooks/useScrollCamera.ts`). De knop
  "Beweging" en `prefers-reduced-motion` zetten alle beweging uit
  (`hooks/useBeweging.ts`). De scènes zijn decoratief; alle inhoud is HTML.
- **Agent-oppervlak**: `/llms.txt`, `/llms-full.txt`, een Markdown-versie van
  elke pagina (`/markdown/<taal>/<pagina>`, de pagina-URL plus `.md` of `Accept: text/markdown`),
  `/cv.json`, `/cv.pdf`, JSON-LD in elke pagina, de sitemap en `robots.txt`.
  Alles wordt afgeleid uit dezelfde inhoud als de pagina's.
- **Public boundary**: bezoekers krijgen geen service-role key en schrijven
  nooit direct naar Supabase. Analytics gaan uitsluitend via `POST /api/track`.
- **Admin boundary**: `/beheer/dashboard` is beschermd door `proxy.ts` en
  nogmaals in de server component. Beide gebruiken `lib/auth/admin.ts`, dat
  Supabase server-side met `auth.getUser()` verifieert en daarna expliciet de
  admin-id autoriseert.
- **Service-role boundary**: `SUPABASE_SERVICE_ROLE_KEY` wordt alleen gebruikt
  in server-only code onder `lib/supabase/server.ts` en API-routes.

Meer detail staat in [ARCHITECTURE.md](ARCHITECTURE.md),
[SECURITY.md](SECURITY.md) en
[docs/database-security.md](docs/database-security.md).

## Validatie

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Na een inhoudelijke wijziging: werk `lastModified` bij in `lib/site.ts` en
draai na de deploy `npm run indexnow` (zie de synchronisatieregel in
AGENTS.md).
