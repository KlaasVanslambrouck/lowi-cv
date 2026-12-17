# Startprompt: UX/UI- en tekstonderzoek van de portfolio

Volgende sessie na 2026-12-17. Plak het blok hieronder in een nieuwe Claude Code-sessie, gestart in `~/Repo/lowi-cv-diorama` (de worktree van `feat/diorama-paginas`).

```text
We werken verder aan het redesign van mijn portfolio op branch feat/diorama-paginas,
in de worktree ~/Repo/lowi-cv-diorama. Werk nooit in ~/Repo/lowi-cv, want daar loopt
het kerstspel, en raak components/kerst/* niet aan.

Lees eerst:
- docs/redesign-3d/DIORAMA.md: wat er gebouwd is, de keuzes en de open punten
- CONTEXT.md en docs/adr/0001-html-eerst-wereld-als-laag.md
- de laatste Obsidian-sessie: ~/Algemeen/1 - PROJECTS/Ideeën/Portfolio 3D - 2026/
  "Sessie 2026-12-17 — Diorama-pagina's"

Opdracht: doe eerst een grondig UX/UI-onderzoek van de portfolio. Bouw nog niets.
Het is mijn portfolio, dus de kernvraag is: hoe duidelijk is de boodschap?
- Wie ben ik, wat doe ik, waarom zou je mij contacteren, en wat moet je onthouden
  ("mijn ene zin" staat nog open)?
- Doelgroepen: recruiters, (potentiële) klanten en vakgenoten. Wat zoekt elk van
  hen, en vinden ze het binnen 10 seconden?
- Per pagina (home, LOWI, Nidus, plus de twee proefcases die nu log-posts zijn): de boodschap,
  de hiërarchie, de navigatie, de CTA's, en hoe de papieren scènes de boodschap
  helpen of in de weg zitten. Desktop en mobiel, licht en donker.
- Toegankelijkheid en de basis van SEO/GEO/agent-readiness: blijft de boodschap
  overeind zonder de scènes?

Doe ook een tekstueel onderzoek met de skill schrijf-als-klaas: lees alle zichtbare
tekst per pagina, beoordeel helderheid, toon, lengte en consistentie (NL/EN), en
markeer wat onaf of vaag leest (bv. "Inhoud volgt binnenkort" op Nidus). Stel
herschrijvingen voor in mijn stem, maar pas nog niets aan.

Werkwijze:
- Start de site met `npx next dev -p 3300` in de worktree en maak screenshots
  (desktop 1440, mobiel 390 op DPR 3).
- Gebruik waar zinvol de ITP-skills: itp-strategy:5-second-test,
  itp-strategy:ux-audit, itp-design:design-critique-open,
  itp-design:accessibility-auditor, itp-strategy:top-task-analysis.
- Laat een onafhankelijke reviewer meekijken (een subagent zonder jouw conclusies).

Lever op:
1. Een onderzoeksrapport als Obsidian-notitie in de projectmap, met bevindingen per
   doelgroep en per pagina, geprioriteerd (impact × moeite).
2. Een tekstvoorstel per pagina in mijn stem (huidig → voorstel → waarom).
3. Een voorstel voor "mijn ene zin" (2–3 opties).
4. Een geprioriteerde backlog voor de volgende bouwronde.
Leg de keuzes daarna aan mij voor (grill), en bouw pas na mijn akkoord.
Documenteer de sessie in Obsidian volgens de afspraken in de projectnotitie, met een
link vanuit de daily note.
```
