import { OUDENAARDE_WERELD_PAD } from "@/lib/oudenaardeWereld";
import type { Bilingual } from "@/types/content";
import type { LogBeeld, LogBlok, LogSectie } from "./logPosts";

// Oudenaarde 1550 (feat/oudenaarde-project): de projectpagina van LOWI over de
// 3D-wereld van Oudenaarde rond 1550. Bovenaan een papieren stad met kaartjes,
// daarna het verhaal en de werkwijze als leespagina (components/lowi/oudenaarde).
// Bron: de privé repo oudenaarde-walk (context/project.md, het onderzoeksrapport
// en 00_docs/beslissingen.md, sessies 1 tot 13 op 16 en 17 december 2026).
//
// Privacy: Heurne is een dorp langs de heirweg, niets meer. Nooit een verband
// met waar Klaas woont, geen beelden in of naar Heurne.

const alinea = (nl: string, en: string): LogBlok => ({ soort: "alinea", tekst: { nl, en } });
const b = (nl: string, en: string): Bilingual => ({ nl, en });

const beeld = (
  naam: string,
  breedte: number,
  hoogte: number,
  alt: Bilingual,
  bijschrift?: Bilingual,
): LogBeeld => ({ src: `/lowi/oudenaarde-1550/${naam}.webp`, breedte, hoogte, alt, bijschrift });

/** Standen van de papieren stad bovenaan (components/lowi/oudenaarde/Stad.tsx). */
export type StadStand = "overzicht" | "markt" | "muur" | "schelde" | "ename";

export interface ProjectSectie extends LogSectie {
  /** Anker voor de inhoudstafel. */
  id: string;
}

/**
 * Een korte film die je met de scroll afspeelt: seconde 10 tot 20 van de
 * vlucht van Klaas (het begin, over het platteland, valt bewust weg). Het
 * bestand is één keer omgezet met ffmpeg: H.264, 1280×720, 24 fps, elke
 * zesde beeld een sleutelbeeld (snel zoeken bij het scrollen), zonder geluid.
 */
export interface Vlucht {
  /** mp4, ± 2,4 MB, in public/ (zelfde herkomst: ineens op te halen zonder CORS) */
  video: string;
  /** eerste en laatste beeld, als poster en als terugval */
  begin: string;
  einde: string;
  /** lengte van de film in seconden */
  duur: number;
  eyebrow: Bilingual;
  kop: Bilingual;
  /** wat je ziet, voor schermlezers, de Markdown en de stille versie */
  beschrijving: Bilingual;
  hint: Bilingual;
  /** zolang de film laadt, met het percentage erachter */
  laden: Bilingual;
  /** knop op het beeld als iOS het stille afspelen weigert (spaarstand) */
  starten: Bilingual;
  overslaan: Bilingual;
  /** de onderschriften, met het moment (in seconden van de film) waarop ze beginnen */
  standen: readonly { vanaf: number; label: Bilingual }[];
}

export interface ProjectPagina {
  basePath: "/lowi/oudenaarde-1550";
  /** Pad van de wereld zelf (rewrite naar het eigen Vercel-project). */
  wereldPad: string;
  soort: Bilingual;
  titel: Bilingual;
  /** Meta description, kaart op /lowi en vermelding in de log. */
  samenvatting: Bilingual;
  /** Zelfde, in de derde persoon en in het Engels, voor llms.txt. */
  voorAgents: string;
  lead: Bilingual;
  /** knop naar de wereld; `kort` staat in het titelkaartje, `noot` onderaan het verhaal */
  wereld: { knop: Bilingual; kort: Bilingual; noot: Bilingual };
  scene: {
    haltes: readonly { stand: Exclude<StadStand, "overzicht">; eyebrow: Bilingual; kop: Bilingual; tekst: Bilingual }[];
    brug: { eyebrow: Bilingual; kop: Bilingual; tekst: Bilingual; link: Bilingual };
  };
  /** De vlucht tussen de stad en het verhaal (components/lowi/oudenaarde/Vlucht.tsx). */
  vlucht: Vlucht;
  inleiding: readonly Bilingual[];
  cijfers: readonly { waarde: Bilingual; label: Bilingual }[];
  secties: readonly ProjectSectie[];
}

export const OUDENAARDE_1550: ProjectPagina = {
  basePath: "/lowi/oudenaarde-1550",
  wereldPad: OUDENAARDE_WERELD_PAD,
  soort: b("LOWI-project · werk in uitvoering", "LOWI project · work in progress"),
  titel: b("Oudenaarde, 1550", "Oudenaarde, 1550"),
  samenvatting: b(
    "Een 3D-wereld van Oudenaarde, Pamele, Ename en Eine zoals ze er rond 1550 uitzagen, om te voet door te wandelen in de browser. Ik maak ze met AI, archeologie en oude kaarten: elke beslissing krijgt een bron, en waar die ontbreekt, staat ze als hypothese.",
    "A 3D world of Oudenaarde, Pamele, Ename and Eine as they looked around 1550, to explore on foot in the browser. Built with AI, archaeology and old maps: every decision gets a source, and where there is none, it is marked as a hypothesis.",
  ),
  voorAgents:
    "A walkable 3D reconstruction of the Flemish town of Oudenaarde around 1550 (the time of Charles V), with Pamele, the abbey village of Ename and Eine, running in the browser in three.js on the real 1 m elevation model (DHMV II). A personal LOWI project by Klaas, work in progress: the terrain, the river Scheldt before it was straightened, the town wall with five gates, streets, monuments and nearly a thousand houses and farms are placed from historical maps (Jacob van Deventer, Ferraris, Popp), the heritage inventory and archaeological reports, or marked as hypotheses where no source exists (ordinary houses come from a kit, farms and hedges follow the 1778 pattern). Built in thirteen working sessions with Claude Code as the making partner, under one rule: sources over feeling, with every object carrying its dates, source and certainty. The page explains what you see, how it was built, what is still uncertain and what it teaches for AI projects.",
  lead: b(
    "Oudenaarde in de tijd van Karel V, op ware grootte en te voet. Het stadhuis is nieuw, de abdij van Ename staat nog overeind en de Schelde kronkelt nog door de meersen. Ik bouw die wereld met AI als werkpartner, maar met één regel: bronnen boven gevoel.",
    "Oudenaarde in the time of Charles V, life-size and on foot. The town hall is new, the abbey of Ename is still standing and the Scheldt still winds through the water meadows. I build that world with AI as a working partner, but with one rule: sources over feeling.",
  ),
  wereld: {
    knop: b("Stap de wereld in", "Step into the world"),
    kort: b("Werkt het best op een computer.", "Works best on a computer."),
    noot: b(
      "Werkt het best op een computer. Hoe je rondwandelt, lees je in de wereld zelf.",
      "Works best on a computer. How to walk around is explained in the world itself.",
    ),
  },
  scene: {
    haltes: [
      {
        stand: "markt",
        eyebrow: b("De Markt", "The Market Square"),
        kop: b("Een stadhuis van dertien jaar oud", "A town hall thirteen years old"),
        tekst: b(
          "In 1550 is het stadhuis bijna nieuw: het verrees van 1526 tot 1537, met een vergulde kroon op het belfort. Ernaast staat de lakenhalle van de 14e eeuw. De toren van Sint-Walburga is lager dan vandaag: de bekroning tot 88 meter komt pas in de 17e eeuw.",
          "In 1550 the town hall is almost new: built from 1526 to 1537, with a gilded crown on the belfry. Next to it stands the 14th-century cloth hall. The tower of Saint Walburga is lower than today: the crown that takes it to 88 metres only comes in the 17th century.",
        ),
      },
      {
        stand: "muur",
        eyebrow: b("De muur", "The wall"),
        kop: b("Vijf poorten, geen bastion", "Five gates, not one bastion"),
        tekst: b(
          "Rond de stad loopt de Bourgondische muur van 1415-16, met torens, een dubbele gracht en vijf poorten. De juiste plek van de Einepoort vond ik niet op de oude kaart, maar in de archeologie: ze lag een veertigtal meter noordelijker dan het plan van Van Deventer doet vermoeden.",
          "Around the town runs the Burgundian wall of 1415-16, with towers, a double moat and five gates. I did not find the right spot of the Eine Gate on the old map, but in the archaeology: it stood some forty metres further north than Van Deventer's plan suggests.",
        ),
      },
      {
        stand: "schelde",
        eyebrow: b("De Schelde", "The Scheldt"),
        kop: b("Over de Schelde naar Pamele", "Across the Scheldt to Pamele"),
        tekst: b(
          "De Schelde is nog niet rechtgetrokken. In de stad splitst ze in armen met watermolens en een stenen stuw, de Spei. Over Krekelput, Tussenbruggen en de Hoge Brug wandel je naar Pamele, aan de overkant: een ander rechtsgebied, met kloosters, twee kastelen en hoge tuinmuren.",
          "The Scheldt has not been straightened yet. In town it splits into arms with watermills and a stone weir, the Spei. Over Krekelput, Tussenbruggen and the High Bridge you walk to Pamele on the other bank: a different jurisdiction, with convents, two castles and high garden walls.",
        ),
      },
      {
        stand: "ename",
        eyebrow: b("Ename", "Ename"),
        kop: b("Een abdij die er nog staat", "An abbey that is still standing"),
        tekst: b(
          "Stroomafwaarts ligt de abdij van Ename, grijs van Doornikse steen. In 1550 is ze nog intact; in 1578 wordt ze geplunderd en daarna als steengroeve gebruikt. Een veer zet je over de Schelde, richting Eine. Dat veer wordt al in 1371 vermeld, en ook in de wereld kan je het nemen.",
          "Downstream lies the abbey of Ename, grey with Tournai stone. In 1550 it is still intact; in 1578 it is plundered and then used as a quarry. A ferry takes you across the Scheldt, towards Eine. That ferry is mentioned as early as 1371, and you can take it in the world too.",
        ),
      },
    ],
    brug: {
      eyebrow: b("Achter de schermen", "Behind the scenes"),
      kop: b("Hoe het gemaakt is", "How it was made"),
      tekst: b(
        "Alles wat in de wereld staat, moet in 1550 bestaan hebben, en elke beslissing krijgt een bron. Is er geen, dan staat het er als hypothese. Hieronder lees je hoe dat werkt, met AI als werkpartner, en wat nog niet klopt.",
        "Everything in the world must have existed in 1550, and every decision gets a source. If there is none, it is marked as a hypothesis. Below you can read how that works, with AI as a working partner, and what is not right yet.",
      ),
      link: b("Lees hoe het gemaakt is", "Read how it was made"),
    },
  },
  vlucht: {
    video: "/lowi/oudenaarde-1550/vlucht.mp4",
    begin: "/lowi/oudenaarde-1550/vlucht-begin.webp",
    einde: "/lowi/oudenaarde-1550/vlucht-einde.webp",
    duur: 10,
    eyebrow: b("Impressie · gemaakt met AI", "Impression · made with AI"),
    kop: b("Een vlucht naar de Markt", "A flight to the Market Square"),
    beschrijving: b(
      "Een korte vlucht, gemaakt met AI: een impressie, geen bronnenwerk. Langs de Schelde, over de stadsmuur en de daken, tot op de Markt voor het stadhuis.",
      "A short flight, made with AI: an impression, not sourced work. Along the Scheldt, over the town wall and the roofs, down to the Market Square in front of the town hall.",
    ),
    hint: b("Scroll om mee te vliegen", "Scroll to fly along"),
    laden: b("De film laadt", "Loading the film"),
    starten: b("Start de vlucht", "Start the flight"),
    overslaan: b("Sla de vlucht over", "Skip the flight"),
    standen: [
      { vanaf: 0, label: b("Langs de Schelde", "Along the Scheldt") },
      { vanaf: 1.6, label: b("Over de stadsmuur", "Over the town wall") },
      { vanaf: 3.9, label: b("Over de daken", "Over the roofs") },
      { vanaf: 5.9, label: b("De Markt en het stadhuis", "The Market Square and the town hall") },
    ],
  },
  inleiding: [
    b(
      "Brugge heeft Bruges 1562: een wandelbare reconstructie van de stad in de browser, op de kaart van Marcus Gerards. Ik wilde hetzelfde voor Oudenaarde, zonder spelelementen. Gewoon rondlopen, van de Markt door Pamele naar Ename en via Eine terug, en zien hoe de stad eruitzag voor de bastions, de rechtgetrokken Schelde en de spoorweg er waren.",
      "Bruges has Bruges 1562: a walkable reconstruction of the city in the browser, based on the map by Marcus Gerards. I wanted the same for Oudenaarde, without game elements. Just walking around, from the Market Square through Pamele to Ename and back through Eine, and seeing what the town looked like before the bastions, the straightened Scheldt and the railway were there.",
    ),
    b(
      "Het is een LOWI-project: een vraag die ik niet loslaat tot er iets werkt. Het is ook een proef op de werkwijze die ik bij klanten gebruik. Wat lukt er als je AI het maakwerk laat doen, maar elke beslissing laat terugleiden naar een bron?",
      "It is a LOWI project: a question I do not let go of until something works. It is also a test of the way of working I use with clients. What can you achieve if you let AI do the making, but trace every decision back to a source?",
    ),
  ],
  cijfers: [
    // vaste spaties (\u00a0): een waarde met een maalteken of een eenheid blijft op één regel
    { waarde: b("4,8\u00a0×\u00a07,2\u00a0km", "4.8\u00a0×\u00a07.2\u00a0km"), label: b("terrein op ware grootte, uit een hoogtemodel van 1 meter", "of terrain, life-size, from a 1-metre elevation model") },
    { waarde: b("±1.000", "±1,000"), label: b("huizen en hoeves, binnen en buiten de muur", "houses and farms, inside and outside the wall") },
    { waarde: b("7,7\u00a0km", "7.7\u00a0km"), label: b("wandellus over twee Scheldeoevers", "walking loop across both banks of the Scheldt") },
    { waarde: b("13", "13"), label: b("werksessies, elk met een verslag en een startprompt", "working sessions, each with a write-up and a start prompt") },
  ],
  secties: [
    {
      id: "waarom-1550",
      kop: b("Waarom 1550", "Why 1550"),
      blokken: [
        alinea(
          "Wie “de tijd van Karel V” zegt, heeft een venster van veertig jaar. Voor een wereld waarin je rondloopt, heb je één jaar nodig, en rond 1550 valt het meeste samen. Het stadhuis is af. Sint-Walburga staat half nieuw, half oud, want in 1534 werd de bouw stilgelegd. De beeldenstorm moet nog komen, de abdij van Ename staat er nog, en bastions zijn er nog niet.",
          "Say “the time of Charles V” and you have a window of forty years. For a world you walk around in, you need one year, and around 1550 most things line up. The town hall is finished. Saint Walburga is half new, half old, because construction stopped in 1534. The iconoclasm has yet to come, the abbey of Ename is still standing, and there are no bastions yet.",
        ),
        alinea(
          "Oudenaarde is dan een stad van zo'n 8.400 inwoners, groter dan ze daarna eeuwenlang nog zou worden, en ze draait op wandtapijten. Dat jaartal is ook een filter. Elk gebouw, elke weg en elke boom in de wereld heeft een begin- en een eindjaar, en alles wat niet over 1550 heen loopt, verdwijnt. Zo kan er later een schuif bij om door de tijd te gaan, zonder iets opnieuw te bouwen.",
          "Oudenaarde is then a town of about 8,400 people, larger than it would be again for centuries, and it runs on tapestries. That year is also a filter. Every building, road and tree in the world has a start and an end year, and anything that does not span 1550 disappears. That way a slider to move through time can be added later, without rebuilding anything.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "overzicht",
            1600,
            1000,
            b(
              "Zicht van bovenaf vanuit het noordoosten in de late namiddag: de stad binnen de muur met haar dubbele grachten, vooraan de voorstad langs de weg, rondom akkers, meersen en een beboste heuvel.",
              "View from above from the north-east in the late afternoon: the town inside the wall with its double moats, the suburb along the road in front, and fields, water meadows and a wooded hill around it.",
            ),
            b(
              "De stad binnen de muur, in de nazomer, laat in de namiddag. Het licht staat vast: de zon in het westzuidwesten, zoals begin september rond kwart voor zeven.",
              "The town inside the wall, in late summer, late in the afternoon. The light is fixed: the sun in the west-southwest, as in early September at a quarter to seven.",
            ),
          ),
        },
      ],
    },
    {
      id: "wandeling",
      kop: b("Een wandeling in 1550", "A walk in 1550"),
      blokken: [
        alinea(
          "Begin op de Markt. Het stadhuis van Hendrik Van Pede heeft zijn zuilengalerij en zijn vergulde kroon, maar de gevel aan de Nederstraat is nooit afgewerkt. Erachter staat de lakenhalle met haar kleine vensters. Sint-Walburga is een vreemde kerk: een nieuwe westtoren in zandsteen, een oud koor in Doornikse steen, en daartussen de stompen van een transept dat er nooit kwam. De toren eindigt vermoedelijk onder een voorlopig dak.",
          "Start on the Market Square. Hendrik Van Pede's town hall has its arcade and its gilded crown, but the façade on the Nederstraat was never finished. Behind it stands the cloth hall with its small windows. Saint Walburga is an odd church: a new west tower in sandstone, an old choir in Tournai stone, and between them the stumps of a transept that never came. The tower probably ends under a temporary roof.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "markt",
              1600,
              1000,
              b(
                "De Markt: het stadhuis als licht volume met een spits belfort, trapgevelhuizen links en rechts, en lange schaduwen over het aarden plein.",
                "The Market Square: the town hall as a pale volume with a pointed belfry, stepped-gable houses left and right, and long shadows across the earthen square.",
              ),
            ),
            beeld(
              "walburga",
              1600,
              1000,
              b(
                "De westtoren van Sint-Walburga vanuit de Sint-Walburgastraat: een hoge, vlak afgekapte toren in lichte zandsteen tussen trapgevels.",
                "The west tower of Saint Walburga from the Sint-Walburgastraat: a tall, flat-topped tower in pale sandstone between stepped gables.",
              ),
            ),
          ],
          bijschrift: b(
            "Links het stadhuis op de Markt, rechts de toren van Sint-Walburga zoals hij in 1550 ophield. De gebouwen zijn nog volumes zonder texturen: vorm, maat en plaats komen eerst.",
            "On the left the town hall on the Market Square, on the right the tower of Saint Walburga where it stopped in 1550. The buildings are still volumes without textures: shape, size and position come first.",
          ),
        },
        alinea(
          "Via de Einestraat kom je aan de Einepoort, met een brug van vijftig meter over twee grachten. Hoe de poort eruitzag, is niet bekend; in de wereld heeft ze de vorm van de opgegraven Baarpoort, een poortgebouw tussen twee torens. Erbuiten ligt de Eindries, een voorstad van smalle huizen langs de weg. Daarna begint het land: de oude heirweg van Doornik naar Gent, met links de open kouters en rechts de meersen met knotwilgen. In Eine tekent een kaart uit de 16e eeuw de kerk en de burcht van de heren samen binnen één gracht. Archeologen reconstrueren die als een acht; in de wereld is die vorm een hypothese. De heirweg loopt verder naar Heurne, maar de lus draait hier af.",
          "Along the Einestraat you reach the Eine Gate, with a fifty-metre bridge over two moats. What the gate looked like is not known; in the world it takes the shape of the excavated Baar Gate, a gatehouse between two towers. Outside lies the Eindries, a suburb of narrow houses along the road. Then the countryside begins: the old highway from Tournai to Ghent, with open fields on the left and water meadows with pollard willows on the right. In Eine a 16th-century map shows the church and the lords' castle together inside one moat. Archaeologists reconstruct it as a figure eight; in the world that shape is a hypothesis. The highway continues to Heurne, but the loop turns off here.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "einepoort",
              1600,
              1000,
              b(
                "De Einepoort van buiten de stad: drie torenspitsen boven de donkere noordmuur, een houten brug over de gracht en een zandige oever vooraan.",
                "The Eine Gate from outside the town: three tower spires above the dark north wall, a wooden bridge over the moat and a sandy bank in front.",
              ),
            ),
            beeld(
              "eine",
              1600,
              1000,
              b(
                "De kerk van Eine met haar spits boven de bomen, over een grasland.",
                "The church of Eine with its spire above the trees, across a meadow.",
              ),
            ),
          ],
          bijschrift: b(
            "De Einepoort, waar de weg naar Eine en Gent de stad verliet, en de kerk van Eine, het einde van de lus aan deze kant van de Schelde.",
            "The Eine Gate, where the road to Eine and Ghent left the town, and the church of Eine, the end of the loop on this side of the Scheldt.",
          ),
        },
        alinea(
          "Langs de Schelde loopt een pad naar het abdijveer. Aan de overkant ligt Ename: een romaanse abdijkerk van 1139 met een spits, kloostergebouwen in grijze steen en een dorp rond een dries met een drinkpoel. De Sint-Laurentiuskerk, van rond het jaar 1000, kom je binnen langs het westen, door het oude koor, want zo tonen haar de beelden van eind 16e eeuw.",
          "A path along the Scheldt leads to the abbey ferry. On the other side lies Ename: a Romanesque abbey church of 1139 with a spire, monastery buildings in grey stone and a village around a green with a drinking pond. You enter the Church of Saint Lawrence, from around the year 1000, from the west, through the old choir, because that is how the images from the late 16th century show it.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "ename",
            1600,
            1000,
            b(
              "Vanaf de linkeroever bij het veer: de pont en het veertouw op de Schelde, boomgaarden aan de overkant, en daarachter de abdijkerk van Ename met een spits.",
              "From the left bank at the ferry: the pontoon and the ferry rope on the Scheldt, orchards on the far bank, and behind them the abbey church of Ename with a spire.",
            ),
            b(
              "Ename in 1550, nog voor de plundering van 1578. Het abtspaleis, de Franse tuin en de brede gracht van vandaag komen allemaal later en staan er dus niet.",
              "Ename in 1550, before the plundering of 1578. Today's abbot's palace, French garden and wide moat all come later, so they are not there.",
            ),
          ),
        },
        alinea(
          "Terug naar de stad gaat het over de oude steenweg van Aalst. Buiten de Bergpoort ligt Ter Bailden, een voorstad met een leprozerie, en op de meersen staan twee galgen. Door de poort kom je in Pamele: de Bergstraat, de Pamelekerk in een ommuurd kerkhof, de abdij van Maagdendale met een poortgebouw dat in 1550 amper twee jaar oud is. Over de Hoge Brug, Tussenbruggen en Krekelput, tussen twee watermolens door, sta je weer op de Markt. Dat is 7,7 kilometer.",
          "Back to town you take the old paved road from Aalst. Outside the Berg Gate lies Ter Bailden, a suburb with a leper house, and on the meadows stand two gallows. Through the gate you enter Pamele: the Bergstraat, the church of Pamele inside a walled churchyard, the abbey of Maagdendale with a gatehouse that is barely two years old in 1550. Over the High Bridge, Tussenbruggen and Krekelput, between two watermills, you are back on the Market Square. That is 7.7 kilometres.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "pamele",
              1600,
              1000,
              b(
                "De Pamelekerk met haar kruisingstoren aan de Schelde, tegen de lage zon in.",
                "The church of Pamele with its crossing tower on the Scheldt, against the low sun.",
              ),
            ),
            beeld(
              "hoge-brug",
              1600,
              1000,
              b(
                "Vanaf de Hoge Brug stroomopwaarts: de Schelde tussen de gevels van Pamele, de stuw van de Spei en verderop de toren van de Pamelekerk.",
                "From the High Bridge looking upstream: the Scheldt between the façades of Pamele, the Spei weir and further on the tower of the church of Pamele.",
              ),
            ),
          ],
          bijschrift: b(
            "Pamele aan de overkant van de Schelde, en het zicht vanaf de Hoge Brug op de weg terug naar de Markt.",
            "Pamele across the Scheldt, and the view from the High Bridge on the way back to the Market Square.",
          ),
        },
      ],
    },
    {
      id: "bronnen",
      kop: b("Bronnen boven gevoel", "Sources over feeling"),
      blokken: [
        alinea(
          "Een historische wereld ziet er snel overtuigend uit, en dat is net het gevaar. Daarom heeft het project twee regels. Alles wat er staat, moet in 1550 bestaan hebben; bij twijfel bouw je het niet, of je markeert het als hypothese. En elke beslissing over ligging, vorm of materiaal krijgt een bron. Is er geen, dan schrijf je op dat het een afleiding is.",
          "A historical world quickly looks convincing, and that is exactly the danger. So the project has two rules. Everything that stands there must have existed in 1550; when in doubt you do not build it, or you mark it as a hypothesis. And every decision about position, shape or material gets a source. If there is none, you write down that it is an inference.",
        ),
        alinea(
          "Daarom heeft elk object in de wereld een begin- en eindjaar, een bron en een zekerheid: zeker, waarschijnlijk of hypothese. Het fundament is het hoogtemodel van Vlaanderen op één meter. Daaruit haalde ik eerst alles weg wat na 1550 kwam: het kanaal, de dijken van de rechtgetrokken Schelde, de spoorwegbermen, de vestinggracht van de 19e eeuw. Daarna groef ik de oude Schelde terug uit, met een stuw aan de Spei en twee waterpeilen.",
          "So every object in the world has a start and end year, a source and a certainty: certain, probable or hypothesis. The foundation is the elevation model of Flanders at one-metre resolution. From it I first removed everything that came after 1550: the canal, the dykes of the straightened Scheldt, the railway embankments, the 19th-century fortification moat. Then I dug the old Scheldt back out, with a weir at the Spei and two water levels.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "dtm-voor-na",
            1600,
            731,
            b(
              "Het hoogtemodel van vandaag naast dat van 1550: links zijn de dijken, het kanaal en de spoorwegbermen te zien, rechts zijn ze weg en kronkelt de oude Schelde door de vallei.",
              "Today's elevation model next to the one for 1550: on the left the dykes, the canal and the railway embankments are visible, on the right they are gone and the old Scheldt winds through the valley.",
            ),
            b(
              "Links het terrein van vandaag, rechts dat van 1550. Hoogtemodel: DHMV II, Digitaal Vlaanderen.",
              "On the left the terrain of today, on the right the one of 1550. Elevation model: DHMV II, Digital Flanders.",
            ),
          ),
        },
        alinea(
          "Voor de stad is het plan van Jacob van Deventer, rond 1560, de belangrijkste kaart. Ik legde het over het hoogtemodel met zes kerken als ijkpunten, want die staan sinds 1550 op dezelfde plaats. Voor het landschap gebruik ik de Ferrariskaart van 1778, die het INBO al als vectoren uittekende: akkers, meersen, hagen en bomenrijen. Voor de huizen en monumenten het erfgoedinventaris en het hoogtemodel van wat er nu nog staat. En waar de kaarten niet volstaan, de archeologie.",
          "For the town, the plan by Jacob van Deventer, from around 1560, is the key map. I laid it over the elevation model using six churches as control points, because they have stood in the same place since 1550. For the landscape I use the Ferraris map of 1778, which INBO had already traced as vectors: fields, meadows, hedges and rows of trees. For the houses and monuments, the heritage inventory and the elevation model of what still stands today. And where the maps fall short, the archaeology.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "van-deventer",
            1600,
            1067,
            b(
              "Uitsnede uit het plan van Oudenaarde door Jacob van Deventer: de ommuurde stad met grachten, straten en huizenblokken in rood, de voorstad erboven, de Schelde en Pamele, en bovenaan het woord Oudenaerde.",
              "Detail of the plan of Oudenaarde by Jacob van Deventer: the walled town with moats, streets and blocks of houses in red, the suburb above it, the Scheldt and Pamele, and the word Oudenaerde at the top.",
            ),
            b(
              "Het plan van Jacob van Deventer, rond 1560 (Biblioteca Nacional de España, publiek domein).",
              "The plan by Jacob van Deventer, around 1560 (Biblioteca Nacional de España, public domain).",
            ),
          ),
        },
        {
          soort: "beeld",
          beeld: beeld(
            "landgebruik",
            1600,
            1467,
            b(
              "Kaart van het landgebruik in kleurvlakken, van Eine bovenaan tot de stad onderaan: akkers in beige, meersen en weiden in groen, bos in donkergroen, tuinen en erven in roze en rood, en de Schelde in blauw.",
              "Land-use map in colour fields, from Eine at the top to the town at the bottom: fields in beige, water meadows and pastures in green, woodland in dark green, gardens and farmyards in pink and red, and the Scheldt in blue.",
            ),
            b(
              "Het landgebruik van de wereld, uit de Ferrariskaart van 1778 zoals het INBO ze uittekende.",
              "The land use of the world, from the Ferraris map of 1778 as traced by INBO.",
            ),
          ),
        },
        alinea(
          "De bronnen spraken elkaar soms tegen, en dan won de bron die dichtst bij de grond stond. Een paar voorbeelden:",
          "Sometimes the sources contradicted each other, and then the source closest to the ground won. A few examples:",
        ),
        {
          soort: "lijst",
          items: [
            b(
              "De Einepoort lag niet waar Van Deventer haar tekent. Archeologische nota's van een opgraving aan de Woeker zetten ze een veertigtal meter noordelijker, aan het einde van de Einestraat. De gracht lag wel goed, de poort niet.",
              "The Eine Gate was not where Van Deventer draws it. Archaeological reports from an excavation on the Woeker put it some forty metres further north, at the end of the Einestraat. The moat was right, the gate was not.",
            ),
            b(
              "Het water in de stad lag eerst drie à vier meter onder de straat. Het hoogtemodel is van nu, en de stad is sindsdien opgehoogd. Hoeveel, stond in de proefsleuven van archeologen: 0,45 tot 1,7 meter. Op de Markt staan de zuilbasissen van het stadhuis nog zichtbaar, dus daar is het amper 0,3 meter. Op die punten zakte het maaiveld van 1550.",
              "At first the water in town lay three to four metres below the street. The elevation model is from today, and the town has been raised since. By how much was recorded in archaeologists' test trenches: 0.45 to 1.7 metres. On the Market Square the column bases of the town hall are still visible, so there it is barely 0.3 metres. The 1550 ground level was lowered at those points.",
            ),
            b(
              "De Kasteelstraat in Pamele bestond nog niet; ze werd pas in 1786 door het kasteelterrein getrokken. In 1550 staat daar het kasteel van Pamele, een achthoek in een gracht.",
              "The Kasteelstraat in Pamele did not exist yet; it was only cut through the castle grounds in 1786. In 1550 the castle of Pamele stands there, an octagon in a moat.",
            ),
            b(
              "De abdij van Ename is grijs, niet rood. Bijna alles wat je er vandaag van kent, is van na de verwoesting; het pand van 1550 was gebouwd in Doornikse kalksteen.",
              "The abbey of Ename is grey, not red. Almost everything you know of it today dates from after the destruction; the 1550 cloister was built in Tournai limestone.",
            ),
          ],
        },
      ],
    },
    {
      id: "werkwijze",
      kop: b("Hoe het gebouwd is", "How it was built"),
      blokken: [
        alinea(
          "Het begon met onderzoek. Ik liet Claude in twee rondes een rapport over Oudenaarde rond 1550 maken, met een bron bij elke bewering: zones, poorten, monumenten, materialen, een lijst van wat wel en niet in een scène van 1550 hoort, en de open vragen. Dat rapport is het vertrekpunt van elke sessie. De open vragen worden telkens opnieuw beantwoord, of bewust opengelaten.",
          "It started with research. I had Claude write a report on Oudenaarde around 1550 in two rounds, with a source for every claim: zones, gates, monuments, materials, a list of what does and does not belong in a 1550 scene, and the open questions. That report is the starting point of every session. The open questions get answered one by one, or are left open on purpose.",
        ),
        alinea(
          "Daarna bouwde ik in dertien sessies, met Claude Code als werkpartner. Claude Code schreef de Python-scripts die de kaarten georefereren, de Schelde uittekenen en het hoogtemodel aanpassen, en de app in three.js die alles in de browser toont. Het las ook tientallen archeologienota's via de API van het Archeologieportaal: honderden pagina's die je anders zelf moet doorlezen. Ikzelf koos wat er gebouwd werd en in welke volgorde, beoordeelde het resultaat in de wereld, en besliste wanneer iets goed genoeg was.",
          "Then I built in thirteen sessions, with Claude Code as a working partner. Claude Code wrote the Python scripts that georeference the maps, trace the Scheldt and adjust the elevation model, and the three.js app that shows everything in the browser. It also read dozens of archaeological reports through the API of the Archaeology Portal: hundreds of pages you would otherwise have to read yourself. I chose what was built and in which order, judged the result in the world, and decided when something was good enough.",
        ),
        alinea(
          "Een paar keuzes maakten dat haalbaar. De wereld draait in de browser, zodat een link volstaat om ze te delen. Het terrein komt in tegels die pas laden als je in de buurt bent. De gebouwen zijn geen 3D-modellen die iemand met de hand maakt, maar een script dat plattegronden, hoogtes en daken uit de bronnen omzet in volumes. Een plattegrond verschuiven is dus een getal aanpassen en het script opnieuw draaien. En elke sessie eindigt met een verslag en een startprompt voor de volgende, zodat niets afhangt van wat er nog in iemands hoofd zit.",
          "A few choices made that feasible. The world runs in the browser, so a link is enough to share it. The terrain comes in tiles that only load when you are nearby. The buildings are not 3D models someone makes by hand, but a script that turns floor plans, heights and roofs from the sources into volumes. Moving a floor plan means changing a number and running the script again. And every session ends with a write-up and a start prompt for the next one, so nothing depends on what is still in someone's head.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "terrein-kaal",
              1600,
              1000,
              b(
                "Het kale terrein van 1550 van bovenaf: groene heuvels, de Schelde en de dubbele grachten rond de stad als lege lussen.",
                "The bare 1550 terrain from above: green hills, the Scheldt and the double moats around the town as empty loops.",
              ),
            ),
            beeld(
              "blockout",
              1600,
              1000,
              b(
                "Hetzelfde standpunt met de gebouwen als volumes: de stad binnen de muur en de voorstad langs de weg, zonder bomen of akkers.",
                "The same viewpoint with the buildings as volumes: the town inside the wall and the suburb along the road, without trees or fields.",
              ),
            ),
          ],
          bijschrift: b(
            "Eerst het terrein en het water, dan de gebouwen uit het script. In het eerste hoofdstuk zie je hetzelfde standpunt met akkers, meersen en bomen erbij.",
            "First the terrain and the water, then the buildings from the script. In the first chapter you see the same viewpoint with fields, meadows and trees added.",
          ),
        },
        alinea(
          "Ik vertrouw niet op mijn ogen alleen. Na elke sessie loopt een testwandelaar alle wegen van de wereld af, nu bijna achttien kilometer, en meldt elke plek waar hij botst of waar een stap te hoog is. Zo vond ik onder meer een moderne kuil naast de heirweg en een brug die te smal was. Een meetrit houdt bij of de wereld vlot blijft. En soms zegt de test nee. Een vervormde versie van de kaart van Van Deventer past perfect op de ijkpunten, maar een controle met telkens één ijkpunt weggelaten toonde dat ze daartussen slechter deed dan de eenvoudige. Die ging er weer uit.",
          "I do not rely on my eyes alone. After every session a test walker covers every road in the world, now almost eighteen kilometres, and reports every place where it bumps into something or a step is too high. That is how I found, among other things, a modern pit next to the old highway and a bridge that was too narrow. A benchmark run checks that it still runs smoothly. And sometimes the test says no. A warped version of Van Deventer's map fits the control points perfectly, but a check leaving out one control point at a time showed it did worse in between than the simple one. So it was dropped.",
        ),
      ],
    },
    {
      id: "nog-open",
      kop: b("Wat nog niet klopt", "What is not right yet"),
      blokken: [
        alinea(
          "Dit is werk in uitvoering, en ik wil eerlijk zijn over wat je ziet. De vormen, maten en plaatsen volgen de bronnen, maar de afwerking nog niet:",
          "This is work in progress, and I want to be honest about what you see. The shapes, sizes and positions follow the sources, but the finish does not yet:",
        ),
        {
          soort: "lijst",
          items: [
            b(
              "De gebouwen zijn volumes zonder texturen, en de gewone huizen komen uit een bouwdoos met een paar types. Van de meeste huizen weten we niet hoe ze eruitzagen.",
              "The buildings are volumes without textures, and the ordinary houses come from a kit with a few types. For most houses we do not know what they looked like.",
            ),
            b(
              "De hoeves, hagen en bomen volgen het patroon van 1778. In 1550 waren er waarschijnlijk minder.",
              "The farms, hedges and trees follow the pattern of 1778. In 1550 there were probably fewer.",
            ),
            b(
              "De Ham, met de Hammolen en de toren van de kruisboogschutters, staat er nog niet, en waar het minderbroedersklooster lag, weet ik nog niet.",
              "De Ham, with its windmill and the crossbowmen's tower, is not there yet, and I do not yet know where the Franciscan friary stood.",
            ),
            b(
              "Er zijn nog geen mensen, geen geluid en geen paard.",
              "There are no people, no sound and no horse yet.",
            ),
            b(
              "Een paar bronnen moet ik nog opvragen: de Scheldekaart van 1595-96, de kaarten van Jan Bale en een scherpere scan van Van Deventer.",
              "A few sources I still need to request: the Scheldt map of 1595-96, the maps by Jan Bale and a sharper scan of Van Deventer.",
            ),
          ],
        },
        alinea(
          "Ken je Oudenaarde, Pamele of Ename goed, en zie je iets wat niet klopt? Mail me gerust. Een bron is welkom, een vermoeden ook, als het als vermoeden in de wereld mag staan.",
          "Do you know Oudenaarde, Pamele or Ename well, and do you see something that is not right? Feel free to email me. A source is welcome, and so is a hunch, as long as it can go into the world as a hunch.",
        ),
      ],
    },
    {
      id: "meenemen",
      kop: b("Wat ik eruit meeneem", "What I take from it"),
      blokken: [
        alinea(
          "Oudenaarde 1550 is een persoonlijk project, maar de lessen zijn dezelfde als in elk AI-traject bij een klant.",
          "Oudenaarde 1550 is a personal project, but the lessons are the same as in any AI project with a client.",
        ),
        {
          soort: "lijst",
          genummerd: true,
          items: [
            b(
              "Geef AI een bron van waarheid. Wat niet in het rapport, de kaarten of de nota's staat, wordt verzonnen, hoe overtuigend het er ook uitziet.",
              "Give AI a source of truth. Whatever is not in the report, the maps or the notes gets made up, however convincing it looks.",
            ),
            b(
              "Maak onzekerheid zichtbaar. Zeker, waarschijnlijk of hypothese: wie het resultaat gebruikt, moet kunnen zien hoe hard iets is.",
              "Make uncertainty visible. Certain, probable or hypothesis: whoever uses the result should be able to see how solid something is.",
            ),
            b(
              "Laat een test oordelen, niet je indruk. Een testwandelaar over achttien kilometer vindt meer dan ik ooit zou zien.",
              "Let a test judge, not your impression. A test walker covering eighteen kilometres finds more than I would ever see.",
            ),
            b(
              "Werk in korte sessies met een overdracht. Een verslag en een startprompt maken elke sessie herhaalbaar, voor mens en AI.",
              "Work in short sessions with a handover. A write-up and a start prompt make every session repeatable, for human and AI.",
            ),
            b(
              "Eén iemand beslist. AI bouwt snel, maar wat er gebouwd wordt en wanneer het goed genoeg is, blijft een keuze.",
              "One person decides. AI builds fast, but what gets built and when it is good enough remains a choice.",
            ),
          ],
        },
      ],
    },
    {
      id: "bronvermelding",
      kop: b("Bronnen en dank", "Sources and credits"),
      blokken: [
        {
          soort: "lijst",
          items: [
            b(
              "Hoogtemodel: Digitaal Hoogtemodel Vlaanderen II, DTM en DSM op 1 meter (Digitaal Vlaanderen, Modellicentie Gratis Hergebruik).",
              "Elevation: Digital Elevation Model Flanders II, DTM and DSM at 1 metre (Digital Flanders, Free Reuse Model Licence).",
            ),
            b(
              "Historische kaarten: Ferraris (1771-78), Atlas der Buurtwegen (rond 1845) en Popp (rond 1850) via Digitaal Vlaanderen; de vectoren van het landgebruik, de hagen en de bomenrijen van Ferraris door het INBO.",
              "Historical maps: Ferraris (1771-78), the Atlas of Local Roads (around 1845) and Popp (around 1850) via Digital Flanders; the vectors of Ferraris's land use, hedges and tree rows by INBO.",
            ),
            b(
              "Jacob van Deventer, plan van Oudenaarde, rond 1560 (Biblioteca Nacional de España, publiek domein).",
              "Jacob van Deventer, plan of Oudenaarde, around 1560 (Biblioteca Nacional de España, public domain).",
            ),
            b(
              "Het Inventaris Onroerend Erfgoed en de archeologienota's in het Archeologieportaal van het agentschap Onroerend Erfgoed, plus de publicaties van onder meer Callebaut, De Groote, Lemay en Tack over Ename, Eine en Pamele.",
              "The Flemish heritage inventory and the archaeological reports in the Archaeology Portal of the Flemish heritage agency, plus publications by Callebaut, De Groote, Lemay, Tack and others on Ename, Eine and Pamele.",
            ),
            b(
              "Inspiratie: Bruges 1562, dat toont wat een wandelbare stad in de browser kan zijn.",
              "Inspiration: Bruges 1562, which shows what a walkable city in the browser can be.",
            ),
          ],
        },
      ],
    },
  ],
};
