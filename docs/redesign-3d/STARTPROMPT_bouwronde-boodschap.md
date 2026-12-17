# Startprompt: bouwronde "de boodschap"

Volgt op het UX/UI- en tekstonderzoek van 2026-12-17. Plak het blok hieronder in een nieuwe Claude Code-sessie, gestart in `~/Repo/lowi-cv-diorama` (de worktree van `feat/diorama-paginas`).

```text
We bouwen verder aan het redesign van mijn portfolio op branch feat/diorama-paginas,
in de worktree ~/Repo/lowi-cv-diorama. Werk nooit in ~/Repo/lowi-cv (daar loopt het
kerstspel) en raak components/kerst/* niet aan. Niet pushen of mergen zonder akkoord.

Lees eerst:
- het rapport in Obsidian: ~/Algemeen/1 - PROJECTS/Ideeën/Portfolio 3D - 2026/
  "UX- en tekstonderzoek portfolio 2026-12-17" (bevindingen, tekstvoorstellen,
  beslissingen, voorstel home, backlog)
- docs/redesign-3d/DIORAMA.md en docs/adr/0001-html-eerst-wereld-als-laag.md

Beslist door mij (17/12):
- Hoofddoelgroep = klanten. Klanten willen ook mijn CV zien, dus de CV is overal met
  één klik bereikbaar ("CV" vast in de header, ook op mobiel).
- Ene zin in de hero: "Ik help organisaties van AI-ambitie naar iets dat echt werkt."
  met "Eerst begrijpen. Dan bouwen." als handtekening.
- Home = het dorp als rondleiding, zes stops: overzicht (hero met Mail me + Bekijk
  mijn CV) → studio (Waarmee je bij mij terecht kunt, uit llms.txt) → huis (bewijs:
  Nidus + cases) → serre (hoe ik werk, LOWI) → pad (loopbaan in het kort, nieuwste
  eerst, volledige CV uitklapbaar + PDF) → brievenbus (contact). De vlakke sectie na
  de scène verdwijnt.
- Contact: rechtstreeks via hello@klaasvanslambrouck.dev (al in PR #8 naar main).
- Nidus: intro herschrijven, sectie "Code" weg, eindigen met een knop naar contact.
- Linguix en biotech worden publieke cases (context, rol, resultaat), zonder
  presentatornotities, onder "Werk".

Volgorde:
1. Merge main (met PR #8, als die gemerged is) in de branch.
2. Tekst: de voorstellen uit het rapport (em dashes weg, één term voor LOWI = lab,
   één tagline voor Nidus, Nederlandse bedieningsknoppen, Jarvis-label).
3. Home als rondleiding (stops en camera), header met CV, footer met contact en CV
   op elke pagina.
4. Nidus (intro, slot, geen Code-sectie) en LOWI (brugzin, mobiel de tekst vóór de
   cel, het lege kaartrestje onder de hoofdstukbalk).
5. Cases: eerst samen de inhoud bepalen (zie open vragen), dan bouwen.
Werk telkens met screenshots (desktop 1440 en mobiel 390 op DPR 3, licht en donker)
en laat een onafhankelijke reviewer scoren tot minstens 9/10 op rust én op
duidelijkheid van de boodschap per doelgroep.

Open vragen aan mij:
- LOWI-brugzin: "Dezelfde gewoonte neem ik mee naar mijn werk: eerst begrijpen, dan
  bouwen, dan bruikbaar maken." Klopt dat?
- Linguix: wat mag publiek (klant, context, Datashift, resultaat)? [INPUT NODIG]
- Biotech: voor wie en waarom gemaakt, en wat leverde het op? [INPUT NODIG]
- X-ray: weglaten tot de blauwdrukmodus er is?

Tips: start lokaal met ./node_modules/.bin/next dev -p 3300 (npx liep in een
time-out). Playwright zoekt Chromium 1243; geef executablePath mee naar
~/Library/Caches/ms-playwright/chromium_headless_shell-1248/.

Documenteer de sessie in Obsidian volgens de afspraken in de projectnotitie, met een
link vanuit de daily note.
```
