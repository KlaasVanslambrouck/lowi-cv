import type { Bilingual } from "@/types/content";

// Tekst van de /nidus-pagina die niet in de case study zelf zit: navigatie,
// bovenlabels en het slot. De inhoud staat in content/nidusCaseStudy.ts.
export const nidusRedesignCopy = {
  pageNav: { nl: "Op deze pagina", en: "On this page" },
  interface: { nl: "Interface", en: "Interface" },
  decisions: { nl: "Beslissingen", en: "Decisions" },
  // bovenlabels: zeggen iets anders dan de kop eronder
  interfaceEyebrow: { nl: "Zo ziet het eruit", en: "What it looks like" },
  decisionsEyebrow: { nl: "De keuzes erachter", en: "The choices behind it" },
  slotEyebrow: { nl: "Volgende stap", en: "Next step" },
  slotTitel: { nl: "En in jouw organisatie?", en: "And in your organisation?" },
  slotTekst: {
    nl: "Benieuwd hoe zo'n aanpak er in jouw organisatie uitziet? Stuur me een mail.",
    en: "Curious what an approach like this would look like in your organisation? Send me an email.",
  },
  slotMail: { nl: "Mail me", en: "Email me" },
  slotOnderwerp: { nl: "Vraag naar aanleiding van Nidus", en: "Question after reading about Nidus" },
} satisfies Record<string, Bilingual>;

// De haltes van de scene (components/nidus/huis/NidusHuisScene.tsx): een
// verdieping van het poppenhuis per laag van de architectuur. Ze staan hier
// en niet in de component, zodat de Markdown-versie (lib/markdownPages.ts)
// dezelfde tekst leest.
export type NidusLaag = "ai" | "client" | "api" | "data" | "edge";

export const NIDUS_STOPS: { laag: NidusLaag; titel: Bilingual; zin: Bilingual }[] = [
  {
    laag: "ai",
    titel: { nl: "Op de nok: het nest", en: "On the ridge: the nest" },
    zin: { nl: "Nidus is Latijn voor nest. De AI broedt bovenop het huis.", en: "Nidus is Latin for nest. The AI sits on top of the house." },
  },
  {
    laag: "client",
    titel: { nl: "Zolder: de schermen", en: "Attic: the screens" },
    zin: { nl: "Twee ramen op hetzelfde huis: het webdashboard en de app.", en: "Two windows onto the same house: the web dashboard and the app." },
  },
  {
    laag: "api",
    titel: { nl: "Eerste verdieping: één deur", en: "First floor: one door" },
    zin: { nl: "Alles wat schrijft, gaat langs deze ene deur.", en: "Everything that writes goes through this one door." },
  },
  {
    laag: "data",
    titel: { nl: "Gelijkvloers: de data", en: "Ground floor: the data" },
    zin: { nl: "Hier blijft alles bewaard. De rest van het huis is wegwerpbaar.", en: "Everything is kept here. The rest of the house is disposable." },
  },
  {
    laag: "edge",
    titel: { nl: "Tuinhuis: de Pi", en: "Garden shed: the Pi" },
    zin: { nl: "Een Raspberry Pi in het thuisnetwerk doet het terugkerende werk.", en: "A Raspberry Pi on the home network does the recurring work." },
  },
];

// De vaste kaartjes van de scene: de rondleiding, de huisregels en de brug
// naar de rest van de pagina.
export const nidusSceneCopy = {
  tourKop: { nl: "Loop door het huis", en: "Walk through the house" },
  tourZin: {
    nl: "Elke verdieping is een laag van de architectuur. Scroll, en de camera neemt je mee van het nest naar het tuinhuis.",
    en: "Each floor is a layer of the architecture. Scroll, and the camera takes you from the nest to the garden shed.",
  },
  principes: { nl: "Huisregels", en: "House rules" },
  principesZin: { nl: "Drie regels houden het huis overeind.", en: "Three rules keep the house standing." },
  brugEyebrow: { nl: "Verder", en: "Next" },
  brugKop: { nl: "Van het huis naar het scherm", en: "From the house to the screen" },
  brugZin: {
    nl: "Zo zit Nidus in elkaar. Hieronder zie je hoe het eruitziet voor wie het gebruikt, en welke keuzes erachter zitten.",
    en: "That is how Nidus fits together. Below you can see what it looks like for the people who use it, and which choices sit behind it.",
  },
} satisfies Record<string, Bilingual>;

// Laagnamen zijn taalonafhankelijke systeemtermen.
export const NIDUS_LAYER_EYEBROW: Bilingual = {
  nl: "client / api / data / edge / ai",
  en: "client / api / data / edge / ai",
};

// Markering: een letterlijke passage uit de bestaande copy. Staat ze niet
// (meer) in de tekst, dan blijft die tekst gewoon ongemarkeerd.
export const NIDUS_HIGHLIGHTS = {
  introSubtitle: { nl: "zenuwstelsel van ons huis", en: "nervous system of our home" },
} satisfies Record<string, Bilingual>;

// Doorhalingen bij een echt verworpen keuze, op de NL-titel van de beslissing.
export const NIDUS_DECISION_STRIKES: Record<string, { from: string; to: string }> = {
  "Custom SVG in plaats van een chart-library forceren": {
    from: "Recharts",
    to: "custom SVG",
  },
  "Gespreksgeheugen in de browser, niet de database": {
    from: "database",
    to: "browser",
  },
};
