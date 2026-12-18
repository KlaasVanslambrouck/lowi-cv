import type { Bilingual } from "@/types/content";

// De sitefilm (Personal_branding, export v01 van 18/12/2026): een film van een
// minuut in papier en wol, Engels gesproken, met de tekst ook in beeld. De
// regels hieronder zijn de gesproken tekst, met de tijden uit de mix
// (Personal_branding/08_audio/_scripts/mix.py). Ze voeden de ondertitels
// (/sitefilm/<taal>.vtt), de uitgeschreven tekst in de speler, de Markdown
// van de home en de VideoObject in de JSON-LD. De film zelf staat niet in
// deze repo (lib/sitefilm.ts).

export interface FilmRegel {
  /** seconden vanaf het begin */
  start: number;
  einde: number;
  /** wat de stem zegt (Engels, zoals in de film) */
  en: string;
  /** de Nederlandse ondertitel */
  nl: string;
  /** wat er op dat moment in beeld gebeurt (voor wie de film niet ziet) */
  beeld?: Bilingual;
}

const b = (nl: string, en: string): Bilingual => ({ nl, en });

export const SITEFILM_REGELS: readonly FilmRegel[] = [
  { start: 0.5, einde: 3.8, en: "I didn't take the normal path.", nl: "Ik nam niet de gewone weg.", beeld: b("Een rode draad wol op een gelijnd schriftblad.", "A red thread of wool on a lined notebook page.") },
  { start: 4.1, einde: 7.8, en: "Sound guy.", nl: "Geluidsman.", beeld: b("Een bolletje vilt met een gloeiende kern, op een schijfje papier.", "A small felt ball with a glowing core, on a paper disc.") },
  { start: 8.1, einde: 12.5, en: "Today: AI transformation expert.", nl: "Vandaag: AI transformation expert." },
  { start: 16.1, einde: 19.8, en: "People expect a straight line.", nl: "Mensen verwachten een rechte lijn.", beeld: b("De draad kronkelt in lussen over het papier.", "The thread winds in loops across the paper.") },
  { start: 20.1, einde: 23.8, en: "Not a straight line.", nl: "Geen rechte lijn.", beeld: b("De draad ligt even kaarsrecht.", "For a moment the thread lies perfectly straight.") },
  { start: 26.1, einde: 30.5, en: "That's where the ideas come from.", nl: "Daar komen de ideeën vandaan.", beeld: b("Aan de draad groeit een stukje breiwerk; stippellijnen tekenen plekken op het papier.", "A small piece of knitting grows on the thread; dotted lines mark spots on the paper.") },
  { start: 32.4, einde: 33.9, en: "What if?", nl: "Wat als?" },
  { start: 34.1, einde: 37.8, en: "Wonder.", nl: "Verwondering.", beeld: b("Het papier scheurt open en een pop-up vouwt zich uit.", "The paper tears open and a pop-up unfolds.") },
  { start: 38.1, einde: 41.8, en: "Creativity.", nl: "Creativiteit." },
  { start: 42.1, einde: 45.8, en: "Out of the box.", nl: "Out of the box." },
  { start: 46.1, einde: 49.8, en: "AI helps me build what I couldn't before.", nl: "AI helpt me bouwen wat ik vroeger niet kon.", beeld: b("Een open schetsboek met papieren huisjes en bolletjes wol, verbonden door de draad.", "An open sketchbook with paper houses and balls of wool, connected by the thread.") },
  { start: 50.0, einde: 53.8, en: "Heart. Soul. Personality.", nl: "Hart. Ziel. Persoonlijkheid.", beeld: b("Een geel hart in rood breiwerk, daarna papieren huisjes, confetti en wol.", "A yellow heart in red knitting, then paper houses, confetti and wool.") },
  { start: 54.2, einde: 58.6, en: "AI is a tool. What I make with it is me.", nl: "AI is gereedschap. Wat ik ermee maak, dat ben ik.", beeld: b("De gebreide Klaas in een papieren dorp, naast de slottekst.", "The knitted Klaas in a paper village, next to the closing words.") },
  { start: 58.8, einde: 61.9, en: "Built with AI. Made with heart.", nl: "Gebouwd met AI. Gemaakt met hart.", beeld: b("Zijn naam, het adres van de site en een stempel.", "His name, the site address and a stamp.") },
];

export const SITEFILM = {
  /** de duur van de film, in seconden (beide webversies) */
  duur: 62,
  /** moment van de export v01 (Personal_branding/10_export) */
  uploadDatum: "2026-12-18T17:43:00+01:00",
  /** posterbeeld in de repo (1280×720): de pop-up met de LOWI-cel */
  poster: "/film/sitefilm-poster.webp",
  titel: { nl: "Mijn film", en: "My film" } satisfies Bilingual,
  /** de naam van de film voor machines: de slotzin van de film zelf */
  naam: "Built with AI. Made with heart.",
  /** het knopje in het eerste kaartje van de home */
  knop: { nl: "Bekijk mijn film", en: "Watch my film" } satisfies Bilingual,
  knopMeta: { nl: "1 min · Engels · met geluid", en: "1 min · with sound" } satisfies Bilingual,
  sluiten: { nl: "Sluiten", en: "Close" } satisfies Bilingual,
  tekstVanDeFilm: { nl: "Lees wat er gezegd en getoond wordt", en: "Read what is said and shown" } satisfies Bilingual,
  ondertitels: {
    nl: "Ondertitels in het Nederlands en het Engels zet je aan in de speler.",
    en: "Subtitles in English and Dutch can be switched on in the player.",
  } satisfies Bilingual,
  fout: {
    nl: "De film laadt nu niet. Probeer het later opnieuw; wat er gezegd en getoond wordt, lees je hieronder.",
    en: "The film won't load right now. Please try again later; what is said and shown is written out below.",
  } satisfies Bilingual,
  /** na de laatste beelden: de volgende stap */
  naDeFilm: { nl: "Zin in een gesprek?", en: "Fancy a conversation?" } satisfies Bilingual,
  /** voor de JSON-LD en de Markdown: enkel wat in de film zelf staat */
  beschrijving: {
    nl: "Een film van een minuut in papier en wol: van geluidsman naar AI transformation expert, over verwondering, creativiteit en out-of-the-box denken. AI is gereedschap; wat ik ermee maak, dat ben ik.",
    en: "A one-minute film in paper and wool: from sound guy to AI transformation expert, about wonder, creativity and thinking out of the box. AI is a tool; what I make with it is me.",
  } satisfies Bilingual,
  /** derde persoon, Engels: de JSON-LD en llms.txt */
  voorMachines:
    "A one-minute film by Klaas Vanslambrouck, in paper and wool: from sound guy to AI transformation expert, about wonder, creativity and thinking out of the box. Spoken in English.",
} as const;
