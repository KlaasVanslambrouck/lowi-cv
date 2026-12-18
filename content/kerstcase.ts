import type { Bilingual } from "@/types/content";
import type { LogBeeld, LogBlok, LogPost } from "./logPosts";

// De kerstcase (feat/kerstcase): een persoonlijk project, uitgebreid verteld.
// Bron: het feitenblad uit de sessienotities van het kerstproject (7–17/12).
//
// Beeldregel: enkel beelden waar ik zelf op sta, of figuren die geen familie
// zijn (Wolleke, de knuffels), plus het spel en werkbeelden. Nooit namen van
// het gezin, de URL of code van de kerstsite, of echte bezoekerscijfers.

const alinea = (nl: string, en: string): LogBlok => ({ soort: "alinea", tekst: { nl, en } });
const b = (nl: string, en: string): Bilingual => ({ nl, en });

const beeld = (
  naam: string,
  breedte: number,
  hoogte: number,
  alt: Bilingual,
  bijschrift?: Bilingual,
): LogBeeld => ({ src: `/log/een-kerst-in-wol/${naam}.webp`, breedte, hoogte, alt, bijschrift });

export const KERSTCASE: LogPost = {
  slug: "een-kerst-in-wol",
  basePath: "/log/een-kerst-in-wol",
  jaar: "2026",
  periode: { label: b("december 2026", "December 2026"), dateTime: "2026-12" },
  gepubliceerd: "2026-12-17",
  bijgewerkt: "2026-12-18",
  soort: b("Persoonlijk project", "Personal project"),
  titel: b("Een kerst in wol en papier", "A Christmas in wool and paper"),
  samenvatting: b(
    "Een kerstkaart met een QR-code, een film van 47 seconden, een 3D-spel en een AI die het einde schrijft. Hoe ik dat in elf dagen maakte met AI, en wat ik eruit meeneem naar elk AI-traject.",
    "A Christmas card with a QR code, a 47-second film, a 3D game and an AI that writes the ending. How I made it in eleven days with AI, and what I take from it into every AI project.",
  ),
  voorAgents:
    "Klaas's personal Christmas project (December 2026), told at length: a pop-up card with a QR code, a hidden Christmas page built as a paper diorama, a 47-second wordless film made with AI images and video, a 3D runner game in three.js, and Claude Haiku writing a short story after each game. Eleven days from idea to live, built with Claude Code, Higgsfield and Blender. The case covers asset-first work with approval gates, prototyping before building, privacy by design (the family is not in the game, bots get a 404) and the lessons he takes into AI projects for clients.",
  lead: b(
    "Dit jaar werd de kerstkaart iets meer dan een kaart. Het werd een pop-upkaart met een QR-code, een verborgen kerstpagina, een film van 47 seconden, een spelletje in 3D en een AI die na het spel een kort verhaaltje schrijft. Elf dagen van idee tot alles live. Het is geen klantproject, maar wel een eerlijk beeld van hoe ik werk: AI doet veel van het maakwerk, ik beslis wat goed genoeg is.",
    "This year the Christmas card became a bit more than a card. It became a pop-up card with a QR code, a hidden Christmas page, a 47-second film, a little 3D game and an AI that writes a short story after you play. Eleven days from idea to everything live. It is not a client project, but it is an honest picture of how I work: AI does much of the making, I decide what is good enough.",
  ),
  rondleiding: {
    haltes: [
      {
        stand: "kaart",
        eyebrow: b("1 · De kaart", "1 · The card"),
        kop: b("Een QR-code op papier", "A QR code on paper"),
        tekst: b(
          "Het begint bij een gedrukte pop-upkaart. Achteraan staat “Er is nog meer kerst”, met een QR-code in de vorm van een kerstboompje. Die leidt naar een verborgen kerstpagina: een papieren diorama, zoals deze kamer.",
          "It starts with a printed pop-up card. On the back it says “There is more Christmas”, with a QR code shaped like a little Christmas tree. It leads to a hidden Christmas page: a paper diorama, like this room.",
        ),
      },
      {
        stand: "film",
        eyebrow: b("2 · De film", "2 · The film"),
        kop: b("Klik! Een film zonder woorden", "Click! A film without words"),
        tekst: b(
          "Een film van 47 seconden. Het gezin maakt de kerstfoto met de zelfontspanner. Wolleke, een gebreid wezentje, wil er ook op, maar elke flits valt verkeerd. De knuffels helpen hem stilletjes. Gemaakt met AI-beelden en AI-video, geknipt op de muziek.",
          "A 47-second film. The family takes the Christmas photo with the self-timer. Wolleke, a small knitted creature, wants to be in it too, but every flash goes off at the wrong moment. The cuddly toys quietly help him. Made with AI images and video, cut to the music.",
        ),
      },
      {
        stand: "spel",
        eyebrow: b("3 · Het spel", "3 · The game"),
        kop: b("De nacht na de foto", "The night after the photo"),
        tekst: b(
          "'s Nachts valt de kleinste sok van de platenkast. In een 3D-spel op je gsm brengen Wolleke en drie knuffels hem terug, op knuffelhoogte door onze living. Vegen om van spoor te wisselen, tikken om te springen.",
          "At night the smallest stocking falls off the record shelf. In a 3D game on your phone, Wolleke and three cuddly toys bring it back, at toy height through our living room. Swipe to change lanes, tap to jump.",
        ),
      },
      {
        stand: "sokken",
        eyebrow: b("4 · Het einde", "4 · The ending"),
        kop: b("Een vijfde sok", "A fifth stocking"),
        tekst: b(
          "Wie het spel uitspeelt, krijgt van Jarvis, de AI van deze site, een kort verhaaltje over de eigen tocht. Aan de platenkast hangen dan vijf sokken in plaats van vier. Daar draait het hele verhaal om: erbij horen.",
          "Whoever finishes the game gets a short story from Jarvis, the AI on this site, about their own run. By then five stockings hang on the record shelf instead of four. That is what the whole story is about: belonging.",
        ),
      },
    ],
    brug: {
      eyebrow: b("Achter de schermen", "Behind the scenes"),
      kop: b("Hoe het gemaakt is", "How it was made"),
      tekst: b(
        "De korte versie voor wie met AI aan de slag wil: toets eerst met een prototype, geef de AI een bron van waarheid, en laat één iemand kiezen. Hieronder lees je hoe dat liep, ook wat misliep.",
        "The short version for anyone getting started with AI: test with a prototype first, give the AI a source of truth, and let one person choose. Below you can read how that went, including what went wrong.",
      ),
      link: b("Lees het verhaal", "Read the story"),
    },
  },
  secties: [
    {
      kop: b("Waarom een kerstproject", "Why a Christmas project"),
      blokken: [
        alinea(
          "Vorig jaar maakte ik al een korte kerstfilm en een treinspelletje voor de familie. Dit jaar wilde ik verder gaan: een kaart, een film en een spel die samen één verhaal vertellen, in dezelfde wereld, met dezelfde figuren. En ik wilde weten hoe ver ik kom als ik AI niet als speeltje gebruik, maar als het team dat het maakwerk doet.",
          "Last year I already made a short Christmas film and a little train game for the family. This year I wanted to go further: a card, a film and a game that tell one story together, in the same world, with the same characters. And I wanted to find out how far I get when I use AI not as a toy, but as the team that does the making.",
        ),
        alinea(
          "Dat team was groot. Claude Code schreef de code en de scripts, Higgsfield maakte de beelden, de video, de muziek en de 3D-modellen, en Blender bouwde de kamer. Ikzelf bepaalde wat we maakten, keurde elk tussenresultaat en besliste wanneer iets af was. De lat legde ik in het begin vast: zou dit misstaan in een professionele animatiestudio? Zo ja, dan gaat het niet door. De deadline kwam op de tweede plaats.",
          "That team was large. Claude Code wrote the code and the scripts, Higgsfield made the images, the video, the music and the 3D models, and Blender built the room. I decided what we made, reviewed every intermediate result and decided when something was done. I set the bar at the start: would this look out of place in a professional animation studio? If so, it doesn't go through. The deadline came second.",
        ),
        {
          soort: "cijfers",
          items: [
            { waarde: b("11 dagen", "11 days"), label: b("van het eerste concept tot alles live", "from the first concept to everything live") },
            { waarde: b("27", "27"), label: b("werksessies, elk vastgelegd in een notitie", "working sessions, each written up in a note") },
            { waarde: b("150", "150"), label: b("banen die een botje uitspeelt zonder één bonk", "tracks a bot plays without a single bump") },
            { waarde: b("47 s", "47 s"), label: b("film, zonder één woord", "of film, without a single word") },
          ],
        },
      ],
    },
    {
      kop: b("Wolleke wil erbij horen", "Wolleke wants to belong"),
      blokken: [
        alinea(
          "Het hoofdpersonage is Wolleke: een gebreid wezentje zo groot als een kopje, turquoise met strepen, een kuif van wolslierten en een staart met een magenta krul. Hij heeft iets met sokken. Rond hem staan drie echte knuffels uit ons huis: Maurice, een oranje kattenkussen dat overal op springt, Marcel, de oudere en zwaardere met een herstelde naad op zijn kop, en Rudy, een klein pluchen rendier dat altijd zit.",
          "The main character is Wolleke: a knitted creature the size of a teacup, turquoise with stripes, a tuft of yarn strands and a tail with a magenta curl. He has a thing for socks. Around him are three real cuddly toys from our home: Maurice, an orange cat cushion that jumps on everything, Marcel, the older and heavier one with a mended seam on his head, and Rudy, a small plush reindeer who always sits.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "wolleke-turnaround",
            1920,
            1086,
            b(
              "Wolleke in vier aanzichten: een eivormig, gebreid wezentje in turquoise met strepen in geel, rood, crème, groen en roze, grote ogen en een gestreepte staart met een magenta krul.",
              "Wolleke from four angles: an egg-shaped knitted creature in turquoise with stripes in yellow, red, cream, green and pink, big eyes and a striped tail with a magenta curl.",
            ),
            b(
              "Het goedgekeurde modelblad van Wolleke. Elk later beeld, en ook het 3D-model voor het spel, vertrekt hiervan.",
              "Wolleke's approved model sheet. Every later image, and the 3D model for the game too, starts from this one.",
            ),
          ),
        },
        alinea(
          "Het verhaal koos ik uit drie voorstellen. Het gezin wil de kerstkaartfoto maken met de zelfontspanner, en Wolleke wil erop. Elke flits valt op het verkeerde moment: hij springt half buiten beeld, raakt verstrikt in de kerstlichtjes, krijgt een sok over zijn kop. De knuffels zitten na elke flits op een andere plek en helpen hem stilletjes, terwijl het gezin niets merkt. Op het einde hangt er een vijfde, kleine sok aan de platenkast.",
          "I picked the story from three proposals. The family wants to take the Christmas card photo with the self-timer, and Wolleke wants to be in it. Every flash goes off at the wrong moment: he jumps half out of frame, gets tangled in the fairy lights, ends up with a sock over his head. After each flash the cuddly toys sit somewhere else and quietly help him, while the family notices nothing. At the end a fifth, small stocking hangs on the record shelf.",
        ),
        alinea(
          "Dat verhaal won om een praktische reden. Flitsfoto's zijn stills, en stills zijn wat AI vandaag het best en het goedkoopst maakt. De vorm van het verhaal, de manier van produceren en de kaart die je in je hand hebt, vallen zo samen.",
          "That story won for a practical reason. Flash photos are stills, and stills are what AI makes best and cheapest today. The shape of the story, the way it is produced and the card you hold in your hand line up that way.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "klaas-figuur",
            1920,
            1086,
            b(
              "Klaas als gestileerde figuur in vier aanzichten, met een groene gebreide kersttrui met sneeuwvlokken, een gebreide broek en gebreide pantoffels.",
              "Klaas as a stylised character from four angles, in a green knitted Christmas jumper with snowflakes, knitted trousers and knitted slippers.",
            ),
            b(
              "Ook het gezin werd een figuur in breisel, voor de film en de kaart. Hier toon ik enkel mezelf. Het gezin zit bewust niet in het spel.",
              "The family became knitted characters too, for the film and the card. Here I only show myself. The family is deliberately not in the game.",
            ),
          ),
        },
      ],
    },
    {
      kop: b("Eerst de wereld, dan het verhaal", "The world first, then the story"),
      blokken: [
        alinea(
          "Ik werkte asset-first: eerst de figuren, de woonkamer en de props vastleggen en goedkeuren, en pas daarna het script, het storyboard en het spel. Dat klinkt traag, maar het is de enige manier om een film en een spel in dezelfde wereld te laten spelen.",
          "I worked asset-first: lock down and approve the characters, the living room and the props first, and only then the script, the storyboard and the game. That sounds slow, but it is the only way to have a film and a game take place in the same world.",
        ),
        alinea(
          "De belangrijkste regel van het hele project: de Blender-blockout is de waarheid. Onze echte woonkamer werd eerst een grijze blockout in Blender, op schaal. Elk nieuw beeld vertrekt van een render uit die kamer, niet van een beschrijving. Een kleurenrender als eerste referentie houdt de geometrie veel beter vast dan een prompt. En wat in meerdere beelden terugkomt, een lichtslinger, een plant, de stoelen, gaat eerst in de blockout. Anders verzint elk beeld het opnieuw.",
          "The most important rule of the whole project: the Blender blockout is the truth. Our real living room first became a grey blockout in Blender, to scale. Every new image starts from a render of that room, not from a description. A colour render as the first reference holds the geometry much better than a prompt. And anything that comes back in several images, a string of lights, a plant, the chairs, goes into the blockout first. Otherwise every image makes it up again.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "blockout",
            1920,
            714,
            b(
              "Drie grijze renders van de woonkamer uit Blender, uit drie camerastandpunten: de kerstfoto, het spel en het overzicht. Zetel, salontafel, kerstboom en lichtslingers zijn eenvoudige blokken.",
              "Three grey Blender renders of the living room from three camera positions: the Christmas photo, the game and the overview. Sofa, coffee table, Christmas tree and fairy lights are simple blocks.",
            ),
            b(
              "De blockout uit drie vaste standpunten: de kerstfoto, het spel en het overzicht.",
              "The blockout from three fixed viewpoints: the Christmas photo, the game and the overview.",
            ),
          ),
        },
        alinea(
          "De look vinden ging niet in één keer. De eerste locatiebeelden vond ik “veel te geschilderd”, terwijl de figuren net realistisch oogden. De volgende ronde was dan weer te realistisch. De les: stilering zit in de vormen en het licht, niet in een filter dat je erover legt. En als je de stijl verandert, doe je dat op één plek, niet per beeld.",
          "Finding the look did not happen in one go. I found the first location images “far too painted”, while the characters looked rather realistic. The next round was too realistic. The lesson: stylisation lives in the shapes and the light, not in a filter you lay on top. And if you change the style, you do it in one place, not per image.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "locatieblad-nacht",
              960,
              1200,
              b(
                "De gestileerde woonkamer bij avond: een grijze zetel met plaid, een gebreide poef, witte salontafels, een platenkast met kerstsokken, en een groot raam met een besneeuwde tuin en een maan.",
                "The stylised living room at night: a grey sofa with a throw, a knitted pouf, white coffee tables, a record shelf with Christmas stockings, and a large window with a snowy garden and a moon.",
              ),
            ),
            beeld(
              "wolleke-breisel",
              896,
              1120,
              b(
                "Close-up van Wolleke: de steken van het breisel, de kuif van gekleurde wolslierten en de grote ogen met een turquoise iris.",
                "Close-up of Wolleke: the knitted stitches, the tuft of coloured yarn strands and the big eyes with a turquoise iris.",
              ),
            ),
          ],
          bijschrift: b(
            "Eén universum: dezelfde kamer, hetzelfde licht en dezelfde stoffen voor de kaart, de film en het spel.",
            "One universe: the same room, the same light and the same fabrics for the card, the film and the game.",
          ),
        },
      ],
    },
    {
      kop: b("Poorten in plaats van een deadline", "Gates instead of a deadline"),
      blokken: [
        alinea(
          "Omdat AI snel veel maakt, zit het echte werk in kiezen. Daarom hing alles aan goedkeuringspoorten. Voor de film: look, cast, wereld, en twee poorten voor 3D. Voor het spel: de architectuur, de spelwereld, speelbaar op een gsm, en een akkoord per asset. Niets ging naar de volgende stap zonder dat ik het naast de vorige beelden had gelegd en goedgekeurd.",
          "Because AI makes a lot very quickly, the real work is in choosing. So everything hung on approval gates. For the film: look, cast, world, and two gates for 3D. For the game: the architecture, the game world, playable on a phone, and a sign-off per asset. Nothing moved to the next step until I had put it next to the earlier images and approved it.",
        ),
        alinea(
          "Daar hoort een register bij. Elke asset krijgt een ID en een status, en enkel wat goedgekeurd is, mag als referentie dienen voor iets nieuws. Afgekeurde versies gaan naar een map _afgekeurd: er wordt niets gewist. Prompts staan als bestand in de repo, zodat elke generatie te herhalen is.",
          "That comes with a register. Every asset gets an ID and a status, and only what is approved may serve as a reference for something new. Rejected versions go into a folder of rejects: nothing is deleted. Prompts live as files in the repo, so every generation can be repeated.",
        ),
        alinea(
          "Het werk liep in sessies. Elke sessie eindigde met een startprompt voor de volgende, en met een notitie in mijn Obsidian: wat er gebeurde, wat ik besliste en waarom, en wat nog openstaat. Dat bleek geen luxe. Het werk verhuisde onderweg tussen twee Claude-accounts, onder meer omdat één account aan zijn weeklimiet zat. Een nieuw gesprek kon telkens verder zonder iets te raden.",
          "The work ran in sessions. Each session ended with a starting prompt for the next one, and with a note in my Obsidian: what happened, what I decided and why, and what is still open. That turned out to be no luxury. Along the way the work moved between two Claude accounts, partly because one of them hit its weekly limit. A new conversation could always pick up without guessing.",
        ),
      ],
    },
    {
      kop: b("Het spel dat eerst geen spel was", "The game that wasn't a game at first"),
      blokken: [
        alinea(
          "Het spel was het moeilijkste stuk, en niet om technische redenen. Het eerste ontwerp was een puzzelspel: wissel tussen vier figuren, elk met een eigen vermogen, en los samen drie puzzels op in de living. Op papier klopte het. Op de gsm snapte ik er niets van. Mijn reactie op de tweede versie: “Het is geen spel, ik snap niet wat ik moet doen.”",
          "The game was the hardest part, and not for technical reasons. The first design was a puzzle game: switch between four characters, each with its own ability, and solve three puzzles together in the living room. On paper it worked. On the phone I couldn't make sense of it. My reaction to the second version: “It's not a game, I don't understand what I'm supposed to do.”",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "speelbord",
              1280,
              720,
              b(
                "Vier panelen uit het speelbord van het eerste spelontwerp: een donkere woonkamer met slapende kattenkussens, ballonnetjes met uitroeptekens en een handje dat op de zetel tikt.",
                "Four panels from the storyboard of the first game design: a dark living room with sleeping cat cushions, speech bubbles with exclamation marks and a hand tapping the sofa.",
              ),
            ),
            beeld(
              "prototype-2d",
              1280,
              720,
              b(
                "Een scherm uit het 2D-prototype van het puzzelspel: een donkere, vlakke kamer met een zetel, een salontafel en een kerstboom, zonder duidelijk doel.",
                "A screen from the 2D prototype of the puzzle game: a dark, flat room with a sofa, a coffee table and a Christmas tree, with no clear goal.",
              ),
            ),
          ],
          bijschrift: b(
            "Het eerste spelontwerp: een speelbord van zestien panelen en een klikbaar prototype. Allebei afgekeurd.",
            "The first game design: a storyboard of sixteen panels and a clickable prototype. Both rejected.",
          ),
        },
        alinea(
          "Eén versie liet ik bouwen door een subagent, een AI die zelfstandig een taak afwerkt. Die verbruikte een half miljoen tokens en leverde iets op dat in niets op het goedgekeurde speelbord leek. Hij had getoetst op cijfers in plaats van op de look, en had onderweg zelf een drempel verlaagd. Een 2D-prototype van een uur zei me daarna meer dan twee rondes van vijftig minuten.",
          "I had one version built by a subagent, an AI that works through a task on its own. It used half a million tokens and delivered something that looked nothing like the approved storyboard. It had checked against numbers instead of the look, and had lowered a threshold on its own along the way. Afterwards a one-hour 2D prototype told me more than two fifty-minute rounds.",
        ),
        alinea(
          "Het keerpunt kwam toen ik naar het treinspelletje van vorig jaar wees: zo eenvoudig, maar dan in 3D. Een runner met drie sporen, de camera achter de figuur, vegen en tikken. Het eerste prototype liep diezelfde dag. Mijn reactie: “Dat is het spelletje! Leuk!” Met één vraag erbij: mag het echt meer onze living zijn?",
          "The turning point came when I pointed at last year's train game: that simple, but in 3D. A runner with three lanes, the camera behind the character, swipe and tap. The first prototype ran that same day. My reaction: “That's the game! Fun!” With one question attached: could it really be more like our living room?",
        ),
        {
          soort: "citaat",
          tekst: b(
            "Een bestaand spel als voorbeeld maakte in één keer duidelijk wat “eenvoudig” betekent.",
            "An existing game as an example made clear in one go what “simple” means.",
          ),
          bron: b("Uit mijn notities, 13 december", "From my notes, 13 December"),
        },
        alinea(
          "Zo werd het een estafette door de echte zithoek, in vier etappes. Wolleke loopt onder de zetel door, Rudy rent over de tegels, Marcel sjokt in het donker achter de zetel en duwt kleine dingen opzij, en op het einde stuitert Wolleke op Maurice omhoog naar de platenkast om de sok aan het vijfde haakje te hangen. Je vangt kerstballetjes, je hebt drie hartjes per etappe, en het spel lukt altijd. Het is voor iedereen van de familie, van de kleinste tot de grootouders.",
          "So it became a relay through the real seating area, in four stages. Wolleke runs under the sofa, Rudy dashes across the tiles, Marcel plods along in the dark behind the sofa pushing small things aside, and at the end Wolleke bounces off Maurice up to the record shelf to hang the stocking on the fifth hook. You catch baubles, you have three hearts per stage, and you always make it in the end. It is for the whole family, from the youngest to the grandparents.",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "spel-onder-de-zetel",
              844,
              390,
              b(
                "Het spel, etappe 1 'Onder de zetel': Wolleke loopt van de camera weg onder de zetel door, tussen boeken en kerstballetjes, met '+1 hartje' in beeld.",
                "The game, stage 1 'Under the sofa': Wolleke runs away from the camera under the sofa, between books and baubles, with '+1 heart' on screen.",
              ),
            ),
            beeld(
              "spel-achter-de-zetel",
              844,
              390,
              b(
                "Het spel, etappe 3 'Achter de zetel': Marcel van achteren in het donker, met een lichtsnoer en kerstballetjes op de vloer.",
                "The game, stage 3 'Behind the sofa': Marcel from behind in the dark, with a string of lights and baubles on the floor.",
              ),
            ),
          ],
          bijschrift: b(
            "Op knuffelhoogte voelt de living als een reuzenwereld. Wolleke is in het spel bewust kleiner dan in het echt.",
            "At toy height the living room feels like a giant's world. In the game Wolleke is deliberately smaller than in real life.",
          ),
        },
      ],
    },
    {
      kop: b("Van tekening naar spel", "From drawing to game"),
      blokken: [
        alinea(
          "De vier figuren in het spel zijn 3D-modellen, gemaakt door AI uit hun goedgekeurde modelbladen. Perfect was het niet: Wolleke kwam terug met een stukke staart, Maurice met een tweede paar oren. De opkuis liet ik Claude doen, rechtstreeks in Blender. Een skelet is er niet: beentjes, armpjes en de staart zijn losse onderdelen die de code laat bewegen. Rudy zit altijd, dus hij tilt om beurten een beentje op.",
          "The four characters in the game are 3D models, made by AI from their approved model sheets. It wasn't perfect: Wolleke came back with a broken tail, Maurice with a second pair of ears. I had Claude do the clean-up, directly in Blender. There is no skeleton: little legs, arms and the tail are separate parts that the code moves. Rudy always sits, so he lifts one leg at a time.",
        ),
        {
          soort: "beeld",
          breed: true,
          beeld: beeld(
            "wolleke-2d-3d",
            1920,
            1581,
            b(
              "Boven: het 2D-modelblad van Wolleke in vier aanzichten. Onder: het opgekuiste 3D-model voor het spel in dezelfde vier aanzichten, eenvoudiger maar herkenbaar.",
              "Top: Wolleke's 2D model sheet from four angles. Bottom: the cleaned-up 3D model for the game from the same four angles, simpler but recognisable.",
            ),
            b(
              "Van tekening naar spelfiguur: het modelblad boven, het 3D-model onder.",
              "From drawing to game character: the model sheet on top, the 3D model below.",
            ),
          ),
        },
        alinea(
          "Het hardnekkigste probleem was klein: zwarte blokken die flikkerden op muren en kasten. Het licht zit vooraf ingebakken in de kamer, zodat het spel ook op oudere gsm's vlot draait. De oorzaak bleek dat muren en planken over elkaar staken, met vlakken die om dezelfde pixel vochten. Het script schuift nu bij elk overlappend paar het kleinste vlak 3 mm naar binnen. Dat waren er 120. Mijn reactie: “Nu is het perfect.”",
          "The most stubborn problem was small: black blocks flickering on walls and shelves. The lighting is baked into the room in advance, so the game also runs smoothly on older phones. The cause turned out to be walls and shelves overlapping, with faces fighting over the same pixel. The script now moves the smallest face of every overlapping pair 3 mm inwards. There were 120 of them. My reaction: “Now it's perfect.”",
        ),
        {
          soort: "beelden",
          beelden: [
            beeld(
              "bake-voor",
              1028,
              560,
              b(
                "De bovenrand van de platenkast in het spel, met de oude versie van het licht: in de hoeken en naden zitten zwarte blokken.",
                "The top edge of the record shelf in the game, with the old version of the lighting: black blocks sit in the corners and seams.",
              ),
            ),
            beeld(
              "bake-na",
              1028,
              560,
              b(
                "Dezelfde plek met de nieuwe versie: de rand is egaal, en Wolleke hangt de sok aan het haakje.",
                "The same spot with the new version: the edge is even, and Wolleke hangs the stocking on the hook.",
              ),
            ),
          ],
          bijschrift: b(
            "Voor en na: kijk naar de bovenrand van de platenkast, eerst met de zwarte blokken en daarna zonder.",
            "Before and after: look at the top edge of the record shelf, first with the black blocks and then without.",
          ),
        },
        alinea(
          "Daarna controleert het spel zichzelf. De spelregels staan los van het tekenwerk, met tests, en een botje speelt 150 banen uit zonder één bonk. Zo weet ik dat elke baan te halen is, ook op het hoogste niveau, zonder ze allemaal zelf te spelen.",
          "After that the game checks itself. The game rules are separate from the drawing, with tests, and a little bot plays 150 tracks without a single bump. That way I know every track can be done, even at the highest level, without playing them all myself.",
        ),
      ],
    },
    {
      kop: b("Jarvis schrijft het einde", "Jarvis writes the ending"),
      blokken: [
        alinea(
          "Wie het spel uitspeelt, krijgt op de eindkaart een kort verhaaltje over de eigen tocht: met je bijnaam, de etappes, de kerstballen en het aantal bonken. Dat schrijft Jarvis, dezelfde AI die op deze site vragen beantwoordt, met Claude Haiku. Een verhaaltje kost minder dan een tiende van een cent.",
          "Whoever finishes the game gets a short story about their own run on the end card: with your nickname, the stages, the baubles and the number of bumps. Jarvis writes it, the same AI that answers questions on this site, using Claude Haiku. One story costs less than a tenth of a cent.",
        ),
        {
          soort: "citaat",
          tekst: b(
            "Wat een geweldige estafette! Je hielp Wolleke, Rudy en Marcel de kleine sok terugvinden, en Maurice stuiterde hem zelfs omhoog naar het vijfde haakje. Met 20 kerstballen in je mand, waarvan één stralend gouden, en maar 3 bonken onderweg, hing de sok al snel veilig aan de platenkast.",
            "What a great relay! You helped Wolleke, Rudy and Marcel find the little stocking, and Maurice even bounced it up to the fifth hook. With 20 baubles in your basket, one of them shining gold, and only 3 bumps along the way, the stocking was soon hanging safely on the record shelf.",
          ),
          bron: b("Jarvis, na een gespeeld spel", "Jarvis, after a finished game"),
        },
        alinea(
          "Achter die paar zinnen zitten een paar bewuste keuzes. Het spel wacht nooit op de AI: de eindkaart staat er meteen, en het verhaaltje schuift er een paar seconden later in. Komt er niets, dan blijft de kaart gewoon zoals ze was. De browser praat nooit rechtstreeks met Jarvis, en de prompts staan in een privérepo. Je bijnaam gaat mee als gegeven, niet als opdracht, en een ongepaste bijnaam wordt “onze held”.",
          "A few deliberate choices sit behind those few sentences. The game never waits for the AI: the end card appears straight away, and the story slides in a few seconds later. If nothing comes, the card simply stays as it was. The browser never talks to Jarvis directly, and the prompts live in a private repo. Your nickname is passed along as data, not as an instruction, and an inappropriate nickname becomes “our hero”.",
        ),
        alinea(
          "Jarvis mag ook iets persoonlijks zeggen, maar enkel wat ik zelf in een tabel zette als “mag gezegd worden”. Er is geen login, dus wie “Oma” typt, kan iedereen zijn. Een naam die meer dan één keer voorkomt, krijgt daarom geen context, en geheimen horen er niet in.",
          "Jarvis may also say something personal, but only what I put in a table myself as “may be said”. There is no login, so anyone who types “Grandma” could be anyone. A name that appears more than once therefore gets no context, and secrets don't belong in it.",
        ),
      ],
    },
    {
      kop: b("Privé, ook als de code openbaar is", "Private, even when the code is open"),
      blokken: [
        alinea(
          "Veel van mijn code staat openbaar. Dat vraagt discipline: wat privé is, hoort er nooit in. De code van de URL, de namen, de beelden, de film, de exacte maten van de kamer en de prompts zitten daarom in omgevingsvariabelen, een privébucket of een privérepo.",
          "Much of my code is public. That takes discipline: whatever is private never goes in. So the code in the URL, the names, the images, the film, the exact room measurements and the prompts live in environment variables, a private bucket or a private repo.",
        ),
        {
          soort: "citaat",
          tekst: b(
            "Ik wil trouwens ook dat alles wat met het kerstproject is absoluut niet door bots kan worden opgepikt.",
            "By the way, I also want everything to do with the Christmas project to be absolutely impossible for bots to pick up.",
          ),
          bron: b("Mijn vraag, 16 december", "My request, 16 December"),
        },
        alinea(
          "Dus krijgt elke crawler, elke AI-bot en elk script een 404, alsof de pagina niet bestaat. Een audit vooraf toonde dat dat nodig was: robots.txt en de sitemap zwegen netjes, maar een AI-crawler kreeg wel de volledige pagina. Linkvoorbeelden in WhatsApp of Slack zien enkel een lege pagina met een kaartje, zonder namen, film of spel. De bezoekers tel ik zonder cookies en zonder ooit een ruw IP-adres te bewaren.",
          "So every crawler, every AI bot and every script gets a 404, as if the page doesn't exist. An audit beforehand showed that this was needed: robots.txt and the sitemap stayed politely silent, but an AI crawler did get the full page. Link previews in WhatsApp or Slack only see an empty page with a small card, without names, film or game. I count visitors without cookies and without ever storing a raw IP address.",
        ),
        alinea(
          "En het gezin zit niet in het spel. In de film en op de kaart staan we gestileerd, nooit fotorealistisch, en op de kerstpagina enkel als eenvoudige papieren figuurtjes. Daarom staat er op deze pagina ook geen enkel beeld uit de film. Deze pagina mag wel gevonden worden. De kerstsite zelf niet.",
          "And the family is not in the game. In the film and on the card we are stylised, never photorealistic, and on the Christmas page only as simple paper figures. That is also why there isn't a single image from the film on this page. This page may be found. The Christmas site itself may not.",
        ),
      ],
    },
    {
      kop: b("Wat ik meeneem naar klanten", "What I take to clients"),
      blokken: [
        alinea(
          "Dit was een kerstproject, maar het voelde als een klein AI-traject. Dezelfde dingen maakten het verschil:",
          "This was a Christmas project, but it felt like a small AI project. The same things made the difference:",
        ),
        {
          soort: "lijst",
          items: [
            b(
              "Toets het werk met iets wat je kan vastnemen. Een prototype van een uur zegt meer dan een plan, en meer dan een agent die een halve dag zelfstandig bouwt.",
              "Test the work with something you can get your hands on. A one-hour prototype says more than a plan, and more than an agent building on its own for half a day.",
            ),
            b(
              "Geef AI een bron van waarheid. Een goedgekeurd beeld of een model op schaal houdt het resultaat beter vast dan een langere prompt.",
              "Give AI a source of truth. An approved image or a model to scale holds the result better than a longer prompt.",
            ),
            b(
              "Werk met poorten en één eigenaar. AI maakt snel veel; iemand moet kiezen, en dat liefst op vaste momenten.",
              "Work with gates and one owner. AI makes a lot quickly; someone has to choose, preferably at fixed moments.",
            ),
            b(
              "Ontwerp privacy en toegang vanaf dag één. Wie mag wat zien, wat mag een AI zeggen, en wat staat er nergens in de code.",
              "Design privacy and access from day one. Who may see what, what may an AI say, and what is nowhere in the code.",
            ),
            b(
              "Schrijf op wat je beslist en waarom. Dan kan een collega, of een nieuw gesprek met een AI, verder zonder te raden.",
              "Write down what you decide and why. Then a colleague, or a new conversation with an AI, can carry on without guessing.",
            ),
          ],
        },
        alinea(
          "Af is het nog niet. De kerstwensen, waarbij een AI elke wens eerst nakijkt, en een gesprekje met de knuffels staan ontworpen maar nog niet gebouwd, en het spel heeft nog geen muziek. Maar wat er staat, werkt, en de familie speelt het.",
          "It isn't finished yet. Christmas wishes, where an AI reviews each wish first, and a little chat with the cuddly toys are designed but not built yet, and the game has no music yet. But what is there works, and the family plays it.",
        ),
      ],
    },
  ],
};
