# Content leeft in HTML; de 3D-wereld is enkel navigatie en presentatie

De site wordt een 3D pop-up-wereld (zie `CONTEXT.md`), maar alle content blijft server-gerenderde HTML in de DOM. De wereld toont en navigeert die content; ze is er nooit de enige drager van. Elke plek heeft een eigen URL of anker, het paneel van een plek is HTML, en de CV-samenvatting staat in beeld voordat de wereld laadt. We kozen dit boven content in de scène zelf (in-world schermen en textures, zoals bij Graffico of Jonatan Robin), omdat de site in de eerste plaats leesbaar moet zijn voor agents, zoekmachines, screenreaders en recruiters, en dus ook zonder WebGL of JavaScript moet werken.

## Gevolgen

- Content in een texture, canvas of 3D-tekst die nergens in de DOM staat, is niet toegelaten. Decoratieve tekst mag, maar alleen als kopie van tekst die al in de DOM staat.
- De fallback (en de rustige weergave) is een volwaardige weergave en wordt mee getest.
- De zichtbare copy mag korter worden. De volledige CV blijft uitklapbaar in de DOM en volledig in `/llms.txt`, `/cv.json`, de markdown-routes en de JSON-LD.
