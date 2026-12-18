# 3D-redesign — overdracht

> **Niet meer actueel.** Dit document beschrijft de three.js-richting van begin december 2026 (pop-up-wereld, panelen, blauwdrukmodus). Die richting is verlaten: de site gebruikt nu papieren CSS-3D-diorama's en heeft geen X-ray meer. Lees `docs/redesign-3d/DIORAMA.md` en `AGENTS.md` voor de huidige keuzes; dit bestand blijft enkel als historiek.

Voor de volgende Claude-sessie (ander account, met Higgsfield). Lees dit volledig voor je iets doet. Dit document staat op zichzelf: je hebt geen toegang tot de vorige sessie of haar geheugen.

Stand: 2026-12-07, branch `feat/3d-redesign` (lokaal, niet gepusht).

## 1. Wat we bouwen

De portfolio-site `klaasvanslambrouck.dev` wordt een 3D-wereld in de geest van [believin.ai](https://believin.ai): een miniatuurlandschap met zes plekken die je kan draaien en aantikken. De site moet tegelijk **agent-ready, SEO/GEO-sterk en duidelijk voor recruiters** blijven, en ze moet werken op **desktop én mobiel**.

Lees in deze volgorde:
1. `CONTEXT.md`: woordenlijst (schetsboek, wereld, plek, paneel, fallback, rustige weergave, CV-samenvatting, blauwdrukmodus, Jarvis). Gebruik deze termen.
2. `docs/adr/0001-html-eerst-wereld-als-laag.md`: **alle content blijft HTML in de DOM; de 3D-wereld is enkel een laag.** Nooit content die alleen in 3D bestaat.
3. `ARCHITECTURE.md` en `docs/redesign/HANDOFF.md`: de bestaande site en haar harde grenzen (o.a. `NidusMockups` niet aanraken, NL/EN-routes behouden).

## 2. Genomen beslissingen

| Onderwerp | Beslissing |
|---|---|
| Concept | Het schetsboek slaat open, de camera duikt erin, **de pagina wordt een landschap**. Het boek verdwijnt na de opening. |
| Stijl | **D: schemer + inkt.** Zacht belichte low-poly zoals Believin (lavendel/blauwe schemer, sneeuwachtig papier, warme gloed) met een **donkere inktcontour** (inverted hull) en een stippenraster. Dag = warm papier met dezelfde contour. |
| Plekken | Zes: **jij/CV** (midden), **LOWI**, **Nidus**, **Cases** (de twee log-posts), **AI playground**, **Contact**. Elk op een rond plateau met lichtsnoer en gloeiende rand. |
| Navigatie | Scrollen = begeleide tour langs de plekken. Daarnaast vrij draaien (slepen) en een plek aantikken: de camera vliegt erheen en er opent een paneel (HTML) met link naar de volledige pagina. Elke plek heeft een URL/anker. |
| Recruiters | De CV-samenvatting (naam, rol, kernvaardigheden, contact, PDF) staat altijd meteen in beeld als HTML. Vaste CV-knop. Schakelaar "rustige weergave" (geen 3D). |
| Tekst | Drie lagen: kort zichtbaar, volledig uitklapbaar in de DOM, volledig in `/llms.txt`, `/cv.json`, JSON-LD. |
| Mobiel | Volwaardige 3D, lichter: lagere dpr, geen AO, kleinere schaduwmap. Fallback zonder WebGL = vlak schetsboek. |
| Budget | **8 MB** 3D in totaal; tekst en CV meteen, de wereld laadt erachter in. |
| Held-objecten | Via **Higgsfield** (image/text-to-3D), daarna opgekuist in Blender. Bomen en details mogen uit een low-poly-bibliotheek. |
| Bronbestanden | `.blend` **buiten git** in `~/Repo/portfolio-3d-bronnen/` (`*.blend` staat in `.gitignore`). Enkel geëxporteerde `.glb` in de repo. |
| Jarvis / X-ray | Jarvis wordt een personage dat meeloopt; X-ray wordt een blauwdrukmodus van de wereld (latere fase). |
| Geluid | Standaard uit, knop om aan te zetten (latere fase). |

Nog open bij Klaas: zijn **"ene zin"** (de zin die een bezoeker moet onthouden).

## 3. Huidige stand

Commits op `feat/3d-redesign` (bovenop `main`):
- `docs: add domain glossary and adr for html-first 3d world`
- `feat: add phase 0 prototype of the pop-up world`: `/prototype/wereld`, grijze blokken, scroll-tour, panelen, rustige weergave
- `chore: ignore blender source files`
- `feat: add look-dev prototype for style d`: `/prototype/lookdev`, één Nidus-diorama
- `build: self-host the draco decoder`: `public/vendor/draco/`
- `feat: add world v2 prototype as an open landscape`: `/prototype/wereld-v2`
- `feat: add world v3 prototype with the nidus hero object`: **`/prototype/wereld-v3`, de huidige referentie** (v2 + Nidus uit Higgsfield)

Alle `/prototype/*`-routes zijn wegwerpcode: `noindex`, niet in sitemap of analytics. Code in `components/prototype-wereld/`.

Wereld v2:
- Bron: `~/Repo/portfolio-3d-bronnen/blender/wereld_v02.blend` (collectie `wereld`). Objecten: `terrein`, `water`, `bomen`, `paden`, `brug`, `plateau_<plek>`, `gloedrand_<plek>`, `gebouw_<plek>`, camera `CAM_overzicht`.
- Export: `public/prototype/wereld-v2.glb` (Draco, 531 KB, ± 104k driehoeken).
- Plekposities in Blender (x, y): jij (0, 0) r 1.7 · lowi (-5.0, 2.8) · nidus (4.6, 3.0) · cases (-5.6, -4.2) · ai (5.4, -2.6) · contact (0.8, -5.8) r 1.2; plateaubovenkant op z = 0.22. In three.js: `(x, 0, -y)`.
- Materiaalnamen waar de browser op rekent: `contour` (wordt onverlichte inkt), `sneeuw`, `water`, en de gloeiende: `lamp`, `gloedrand`, `raam`, `lampkap`, `glas`.
- Referentiebeelden: `~/Repo/portfolio-3d-bronnen/referentie/` (Believin-screenshots, stijl-D-render, wereld v2).

## 4. Volgende taak: de zes held-objecten via Higgsfield

Doel: de zes simpele gebouwtjes (`gebouw_<plek>`) vervangen door herkenbare, gedetailleerde modellen op het niveau van Believin (carrousel, reuzenrad…), in stijl D.

**Specificaties per model**
- Gestileerde low-poly, platte vlakken, geen fotorealisme, **geen tekst of logo's** op het model.
- Moet passen op een rond plateau: footprint ± 2.2 m (jij: 2.8 m), hoogte 1–2 m. Het plateau zelf hoort niet bij het model.
- Doel ≤ 15k driehoeken per object (ruim binnen 8 MB in totaal).
- Kleuren uit het palet: papier `#f4ecda`, inkt `#1d3f4e`, teal `#256f7b`, oranjerood `#c9461f`, fluogeel `#f0b233`, bladgroen `#5f9a6e`, koraal `#e08e79`, postblauw `#5b7fb8`. Ramen en lampjes als aparte, warm-gele vlakken (worden gloeiend).

**Promptvoorstellen** (Engels; voeg `stijl-D-lookdev.png` en `believin-3-overzicht.png` toe als stijlreferentie waar Higgsfield dat toelaat):

| Plek | Prompt |
|---|---|
| jij (CV) | *A cozy stylized low-poly writer's desk scene: wooden desk with an open sketchbook, a glowing desk lamp, a laptop, stacked papers with a yellow highlighter, and a small round stool, miniature diorama, flat shaded, soft pastel colors, no text* |
| LOWI | *A stylized low-poly glass greenhouse laboratory with a large translucent green biological cell model inside, small potted plants and a microscope outside, miniature diorama, flat shaded, soft green and cream palette, no text* |
| Nidus | *A stylized low-poly small red cottage with a dark teal roof, a big bird's nest with eggs on the roof ridge, glowing warm windows, a chimney, tiny antennas and cables suggesting a smart home, miniature diorama, flat shaded, no text* |
| Cases | *A stylized low-poly artist's atelier with a sawtooth roof and skylights, an easel and a large blueprint board outside, coral walls, miniature diorama, flat shaded, no text* |
| AI playground | *A stylized low-poly whimsical workshop machine house in teal, with gears, pipes, a small chimney and a glowing yellow core, a little robot arm outside, miniature diorama, flat shaded, no text* |
| Contact | *A stylized low-poly oversized blue mailbox on a wooden post with a raised yellow flag, paper letters flying around it, a small signpost, miniature diorama, flat shaded, no text* |

**Pijplijn per model**
1. Genereren in Higgsfield → GLB downloaden naar `~/Repo/portfolio-3d-bronnen/higgsfield/<plek>/` (buiten git).
2. In Blender (`wereld_v02.blend` als basis, bewaar als `wereld_v03.blend`): importeren, schalen tot de footprint, op z = 0.22 op het juiste plateau zetten, oriënteren naar de camera (`CAM_overzicht` kijkt vanuit −y).
3. Opkuisen: decimeren tot ≤ 15k driehoeken, materialen herleiden naar vlakke kleuren uit het palet (textures enkel als ze echt iets toevoegen; dan KTX2 overwegen), ramen/lampjes het materiaal `raam` of `lamp` geven.
4. Inktcontour: `SOLIDIFY`-modifier `contour` (thickness −0.02, offset 1, flip normals, geen rim, `material_offset` naar het materiaal `contour` met backface culling). Zie de bestaande `gebouw_*`-objecten.
5. Het oude `gebouw_<plek>` verbergen/verwijderen en het nieuwe object **`gebouw_<plek>`** noemen (de browser herkent tikken op die naam).
6. Exporteren zoals v2: Principled rechtstreeks op de output, decimate op het terrein (ratio 0.35), Draco level 7, naar `public/prototype/wereld-v3.glb`, en de route aanpassen of een `/prototype/wereld-v3` maken.
7. Testen op een **productiebuild** (zie §5), desktop én telefoon.

Geen betaalde generaties in serie zonder akkoord: toon Klaas eerst het eerste model (bv. Nidus) in de wereld.

**Stand 2026-12-07 (avond):** Nidus is klaar en staat in `/prototype/wereld-v3` (`wereld_v03.blend`, GLB 632 KB). De werkwijze die werkte, met prompts en job-id's: `~/Repo/portfolio-3d-bronnen/higgsfield/nidus/LEESMIJ.md`. Kort:
- Niet rechtstreeks tekst-naar-3D, maar eerst een **conceptbeeld** (GPT Image 2.6 via `model: auto`, quality high, 1:1, de twee stijlreferenties mee, object vrijstaand op een lichtgrijze achtergrond, driekwartzicht), dan **`meshy_v7_image_to_3d`** met `target_polycount: 15000`, `should_texture: true`, `symmetry_mode: off` (± 38 credits).
- In Blender de texture **omzetten naar paletmaterialen per vlak** (kleur per vlak samplen, k-means, groepen toewijzen) en de texture weggooien. Zo gloeien ramen via `raam` en blijft het bestand klein.
- Vertices samenvoegen en het model **smooth** exporteren: de browser rendert met `flatShading`, maar Draco comprimeert gedeelde vertices veel beter (± 100 KB per model in plaats van 560 KB).

## 5. Werkwijze

- **Telefoontest altijd op een productiebuild:** `npm run build && npx next start -p 3200 -H 0.0.0.0`, dan `http://<lan-ip>:3200/prototype/...`. De Next 16 dev-server blokkeert JavaScript naar andere toestellen (`allowedDevOrigins`).
- Screenshots headless kunnen met Playwright via de geïnstalleerde Chrome (`channel: "chrome"`, args `--use-angle=swiftshader --enable-unsafe-swiftshader`). Fps in die screenshots is betekenisloos (software-rendering).
- Lint (React Compiler-regels) faalt op het muteren van three-objecten uit props of hooks: zet ze in een ref met een naam die op `Ref` eindigt, gebruik `get()` uit `useThree` in effects, of `material.setValues(...)`.
- Na elke wijziging: `npm run typecheck`, `npm run lint`, `npm test`. Bekende bestaande lintfouten die niet uit dit werk komen: de git-genegeerde werkmap `.kerstspel/` van de kerstspel-branch. Lint gericht met `npx eslint components/prototype-wereld app`.
- Commits: Conventional Commits, één logische wijziging per commit, niet pushen zonder vraag.
- Blender: werk nooit over een bestand dat Klaas open heeft zonder te checken of het niet-bewaarde wijzigingen heeft (`bpy.data.is_dirty`).

## 6. Documentatie in Obsidian (verplicht)

Map: `~/Algemeen/1 - PROJECTS/Ideeën/Portfolio 3D - 2026/`
- Hoofdnotitie `Portfolio 3D - 2026.md`: doel, concept, stijl, fasering, open punten, lijst van sessies. Werk bij na elke sessie.
- Per sessie een notitie `Sessie YYYY-MM-DD — <onderwerp>.md` met frontmatter (`tags: [portfolio, sessie]`, `project: "[[Portfolio 3D - 2026]]"`, `datum:`), een regel `Onderdeel van [[Portfolio 3D - 2026]] · [[YYYY-MM-DD]]`, en de secties **Wat is er gedaan / Waarom zo / Open**. Beelden in `bijlagen/`, ingesloten met `![[bestand.png]]`.
- In de daily note `~/Algemeen/YYYY-MM-DD.md`: een sectie `## 🧊 [[Portfolio 3D - 2026]]` met links naar de sessies van die dag (aanmaken als ze nog niet bestaat).
- Schrijf in het Nederlands (Vlaams), helder en zonder jargon waar het kan.

Bestaande sessies: grill-sessie (alle beslissingen), fase 0 prototype, look-dev (vier stijlen, keuze D), wereld v2 (van boek naar landschap), overdracht naar ander account.

## 7. Fasering

| Fase | Wat | Status |
|---|---|---|
| 0 | Prototype en kleurstudie | ✅ |
| 0b | Look-dev, stijlkeuze | ✅ D |
| 0c | Wereld v2: landschap | ✅ in de browser |
| **0d** | **Held-objecten via Higgsfield** | 🔄 Nidus klaar, vijf te gaan |
| 1 | Copy en informatiearchitectuur (drie lagen, korte copy NL/EN, CV-samenvatting) | |
| 2 | Kader zonder 3D (header, CV-knop, rustige weergave, panelen, fallback, routes) | |
| 3 | De echte wereld in de site (opening met boek, tour, plekken, dag/nacht gekoppeld aan het thema, budget) | |
| 4 | Jarvis-personage en blauwdrukmodus | |
| 5 | Afwerking (geluid, audits: Lighthouse, agent-audit, mobiel) | |

## 8. Startprompt voor het nieuwe account

Plak dit in een nieuwe Claude Code-sessie in `~/Repo/lowi-cv`:

```text
We werken verder aan de 3D-redesign van mijn portfolio op branch feat/3d-redesign.
Lees eerst docs/redesign-3d/OVERDRACHT.md volledig, daarna CONTEXT.md en
docs/adr/0001-html-eerst-wereld-als-laag.md. Bekijk de referentiebeelden in
~/Repo/portfolio-3d-bronnen/referentie/ en de laatste sessienotitie in
~/Algemeen/1 - PROJECTS/Ideeën/Portfolio 3D - 2026/.

Volgende taak: fase 0d, de zes held-objecten via Higgsfield (zie §4).
Begin met één model (Nidus), zet het in de wereld en toon het me op desktop
en mobiel voordat je de andere vijf genereert. Documenteer alles in Obsidian
volgens §6, met een link vanuit de daily note van vandaag.
```
