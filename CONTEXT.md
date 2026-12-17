# Context — klaasvanslambrouck.dev

Woordenlijst van de portfolio-site. Enkel begrippen, geen implementatie.

## Begrippen

**Schetsboek**
De visuele laag van handgetekende accenten over de content: fluo (*Highlight*), onderlijning, doorhaling, annotatie in de marge (*MarginNote*), pijl en stempel. Het schetsboek blijft in elke weergave bestaan, ook zonder 3D.
_Niet:_ scratchboek, kladboek.

**Fluo**
Een accent uit het schetsboek dat een stuk tekst markeert alsof er een markeerstift over gaat.

**Annotatie**
Een korte notitie in de marge van het schetsboek die commentaar geeft bij de content. Het is echte, leesbare tekst, geen decoratie.

**Wereld**
De 3D-scène die de site vormt. Je navigeert door de wereld, maar de wereld is nooit de enige plek waar content staat.

**Plek**
Een herkenbaar deel van de wereld dat bij één onderwerp hoort (bv. LOWI, Nidus). Elke plek staat op een eigen plateau en heeft een eigen URL of anker.

**Held-object**
Het herkenbare model dat een plek voorstelt (bv. het huisje met het nest voor Nidus).

**Pop-up-wereld**
De vorm van de wereld: het schetsboek slaat open, de camera duikt erin en de pagina wordt een miniatuurlandschap met de plekken op gloeiende plateaus. Na de opening is het boek zelf niet meer te zien. De bezoeker kan de wereld ronddraaien en plekken aantikken.

**Paneel**
De korte versie van een plek. Het opent in de wereld wanneer je de plek aantikt en linkt door naar de volledige pagina van die plek.

**Fallback**
De weergave zonder live 3D (geen WebGL, reduced motion, zuinig toestel). Die toont dezelfde content als een vlak schetsboek. Het is een volwaardige weergave, geen foutmelding.

**Rustige weergave**
De fallback die de bezoeker zelf kiest: het vlakke schetsboek met de volledige CV, zonder 3D. Bedoeld voor wie snel wil lezen of afdrukken.

**CV-samenvatting**
De eerste opengeslagen pagina van het schetsboek: wie, rol, werkgever, kernvaardigheden, contact en de PDF. Ze is altijd meteen zichtbaar, voordat de wereld openvouwt.

**Blauwdrukmodus**
Wat de X-ray-knop met de wereld doet: alles wordt blauwdruk, en per plek tonen annotaties hoe het gebouwd is.

**Jarvis**
Het AI-personage dat in de wereld met de bezoeker meebeweegt en vragen over Klaas beantwoordt.

## Relaties

- De **wereld** bevat **plekken**. Elke plek verwijst naar content die ook zonder de wereld te lezen is.
- Het **schetsboek** ligt over de content, zowel in de wereld als in de **fallback**.
