# Context: klaasvanslambrouck.dev

Woordenlijst van de portfolio-site. Enkel begrippen, geen implementatie. De
ontwerpkeuzes staan in `docs/redesign-3d/DIORAMA.md`, de werkafspraken in
`AGENTS.md`.

## Begrippen

**Schetsboek**
De visuele laag van handgetekende accenten over de inhoud: fluo, onderlijning, doorhaling, annotatie, pijl en stempel. Het schetsboek hoort bij elke weergave, ook bij de rustige weergave en de print.
_Niet:_ scratchboek, kladboek.

**Fluo**
Een accent uit het schetsboek dat een stuk tekst markeert alsof er een markeerstift over gaat.

**Annotatie**
Een korte notitie in de marge die commentaar geeft bij de inhoud. Het is echte, leesbare tekst, geen decoratie.

**Diorama**
Een papieren kijkdoos in 3D: vellen papier op verschillende dieptes, met schaduw. Elke hoofdpagina heeft er een: het dorp op de home, de cel op LOWI, het poppenhuis op Nidus.
_Niet:_ wereld, 3D-wereld (dat is Oudenaarde 1550, een apart project).

**Scène**
Het diorama zoals het op een pagina staat. De scène is de pagina: ze vult het scherm, en de inhoud schuift er op kaartjes overheen. De scène zelf is decoratief; alle inhoud staat in de kaartjes.

**Camera**
Het standpunt van waaruit je de scène ziet. De camera volgt de scroll, met lichte inertie, en glijdt van halte naar halte.

**Halte**
Een punt in de scroll waar de camera stilstaat bij één plek. Elke halte hoort bij één kaartje.

**Plek**
Een herkenbaar deel van een scène dat bij één onderwerp hoort, bijvoorbeeld de serre van LOWI in het dorp of de zolder in het poppenhuis. Er is altijd één plek tegelijk scherp; de rest wijkt naar de achtergrond.

**Kaartje**
Een papieren kaart met de inhoud van één halte: een kop, een korte tekst en hoogstens een link. Kaartjes zijn gewone, leesbare tekst.

**Beweging-knop**
De knop waarmee de bezoeker alle beweging uitzet. Zonder eigen keuze volgt hij de instelling van het toestel voor minder beweging. Met beweging uit springt de camera van halte naar halte.

**Rustige weergave / print**
De pagina zonder beweging en zonder scène: dezelfde inhoud als een vlak, leesbaar blad. Bedoeld voor wie snel wil lezen of afdrukken, zoals een recruiter met de CV.

**Log**
De plek voor korte berichten over proefcases en eigen projecten, met een overzicht.

**Log-post**
Eén bericht in de log. Een rustige leespagina zonder eigen diorama.

**Proefcase**
Een log-post over een oefencase, bewust vaag gehouden: zonder klant, werkgever of personen.

**Gesloten post**
Een log-post die enkel voor menselijke lezers open is. Machines krijgen hem niet te zien, en hij staat in geen enkel overzicht voor zoekmachines of agents.

**Wollen Klaas**
De gebreide figuur van Klaas. Het is bewust het logo en het merkbeeld van de site.

**Portret**
De echte foto van Klaas, groot in de hero en bij het contact. Het portret is het vertrouwensbewijs; de wollen Klaas is het merk.

**Kernzin**
De ene zin die een bezoeker moet onthouden: "Ik help organisaties van AI-ambitie naar iets dat echt werkt." Met "Eerst begrijpen. Dan bouwen." als handtekening.

**Jarvis**
De assistent op de site. Hij beantwoordt vragen over Klaas en antwoordt uit de inhoud van de site zelf.

**Agent-oppervlak**
Alles wat de site aan machines aanbiedt in plaats van aan mensen: het overzicht voor agents, de Markdown-versie van elke pagina, de CV als gestructureerde data en de gestructureerde gegevens in elke pagina. Het zegt hetzelfde als de zichtbare pagina's.

## Relaties

- Een **scène** bestaat uit **plekken**. De **camera** bezoekt ze langs **haltes**, en elke halte heeft één **kaartje**.
- De inhoud staat altijd in de **kaartjes**, nooit enkel in de **scène**. Daardoor zeggen de **rustige weergave** en het **agent-oppervlak** hetzelfde als de pagina.
- Het **schetsboek** ligt over de inhoud, in elke weergave.
- De **log** bevat **log-posts**. Een **proefcase** en een **gesloten post** zijn soorten log-posts.
- De **wollen Klaas** is het merk, het **portret** is het bewijs. Ze vervangen elkaar niet.
