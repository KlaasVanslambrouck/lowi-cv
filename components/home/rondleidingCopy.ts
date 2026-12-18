import type { Bilingual } from "@/types/content";

// Tekst van de home als rondleiding door het dorp (bouwronde "de boodschap",
// 2026-12-17). Bron: het UX- en tekstonderzoek van 17/12 en de beslissingen
// van Klaas. Het aanbod komt uit llms.txt (lib/llmsTxt.ts), dus geen nieuwe
// claims.

/** Een punt uit het aanbod, optioneel met een link naar bewijs op de site. */
export interface AanbodPunt {
  kop: Bilingual;
  tekst: Bilingual;
  bewijs?: { naar: "nidus" | "proces"; label: Bilingual };
}

export const rondleiding = {
  // stop 1: overzicht
  fotoVan: { nl: "Foto van", en: "Photo of" },
  stelling: {
    nl: "Ik help organisaties van AI-ambitie naar iets dat echt werkt.",
    en: "I help organisations go from AI ambition to something that actually works.",
  },
  stellingAccent: { nl: "iets dat echt werkt", en: "something that actually works" },
  handtekening: { nl: "Eerst begrijpen. Dan bouwen.", en: "Understand first. Then build." },
  mailMe: { nl: "Mail me", en: "Email me" },
  bekijkCv: { nl: "Bekijk mijn CV", en: "See my CV" },
  // onderwerp van de mail per plek, zodat de bezoeker niet met een leeg
  // venster begint en Klaas ziet waar de vraag vandaan komt
  mailOnderwerpHero: { nl: "Kennismaking via je website", en: "Introduction via your website" },
  mailOnderwerpContact: { nl: "Vraag via je website", en: "Question via your website" },
  mailOnderwerpFilm: { nl: "Na je film", en: "After your film" },

  // stop 2: de studio
  aanbodEyebrow: { nl: "Wat ik doe", en: "What I do" },
  aanbodKop: { nl: "Waarmee je bij mij terecht kunt", en: "What you can come to me for" },
  aanbodVervolg: { nl: "Vertel me waar je staat", en: "Tell me where you stand" },
  aanbod: [
    {
      kop: { nl: "Klaar voor AI?", en: "Ready for AI?" },
      tekst: {
        nl: "Uitzoeken of je processen, data en team klaar zijn, en wat eerst moet.",
        en: "Finding out whether your processes, data and team are ready, and what comes first.",
      },
    },
    {
      kop: { nl: "De juiste use cases", en: "The right use cases" },
      tekst: {
        nl: "Use cases vinden die een echt probleem oplossen, vertrekkend van het proces.",
        en: "Finding use cases that solve a real problem, starting from the process.",
      },
    },
    {
      kop: { nl: "Processen herdenken", en: "Rethinking processes" },
      tekst: {
        nl: "Een proces opnieuw tekenen rond wat AI mogelijk maakt, in plaats van de oude stappen te automatiseren.",
        en: "Redrawing a process around what AI makes possible, instead of automating the old steps.",
      },
      // bewijs op de site: de log-post over het commerciële proces
      bewijs: { naar: "proces", label: { nl: "Voorbeeld: een proces in kaart", en: "Example: mapping a process" } },
    },
    {
      kop: { nl: "Snel een prototype", en: "A prototype, fast" },
      tekst: {
        nl: "Een idee testen met iets dat werkt, voor je groot bouwt.",
        en: "Testing an idea with something that works, before you build big.",
      },
      bewijs: { naar: "nidus", label: { nl: "Voorbeeld: Nidus", en: "Example: Nidus" } },
    },
    {
      kop: { nl: "En dat het gebruikt wordt", en: "And making sure it gets used" },
      tekst: {
        nl: "Van ambitie naar dagelijks gebruik, en het verschil meetbaar maken.",
        en: "From ambition to daily use, and making the difference measurable.",
      },
    },
  ],

  // stop 3: het huis (bewijs)
  werkEyebrow: { nl: "Werk", en: "Work" },
  werkKop: { nl: "Wat ik maakte", en: "What I made" },
  nidusTagline: {
    nl: "Het digitale zenuwstelsel van ons huis: energie, budget, gezondheid en planning op één plek. Ik bouwde het zelf en we gebruiken het elke dag.",
    en: "The digital nervous system of our home: energy, budget, health and planning in one place. I built it myself and we use it every day.",
  },
  nidusLink: { nl: "Bekijk hoe Nidus in elkaar zit", en: "See how Nidus is built" },
  kerstNaam: { nl: "Een kerst in wol en papier", en: "A Christmas in wool and paper" },
  kerstTagline: {
    nl: "Een kaart, een film, een 3D-spel en een AI die het einde schrijft.",
    en: "A card, a film, a 3D game and an AI that writes the ending.",
  },
  kerstLink: { nl: "Lees hoe het gemaakt is", en: "Read how it was made" },
  logKop: { nl: "Uit mijn log", en: "From my log" },
  allePosts: { nl: "Alle posts", en: "All posts" },

  // stop 4: de serre (LOWI)
  werkwijzeEyebrow: { nl: "Hoe ik werk", en: "How I work" },
  werkwijzeKop: { nl: "Eerst het proces, dan de technologie", en: "The process first, then the technology" },
  werkwijze: {
    nl: "Ik begin bij het werk zelf en de mensen die het doen. Pas als ik snap waar het wringt, bouw ik. En een idee telt pas als het draait.",
    en: "I start with the work itself and the people who do it. Only when I understand where it gets stuck do I build. And an idea only counts once it runs.",
  },
  lowiZin: {
    nl: "Die gewoonte oefen ik in LOWI, mijn lab naast mijn werk. Daar onderzoek ik vragen over AI, biologie en technologie, en bouw ik tot er iets werkt.",
    en: "I practise that habit in LOWI, my lab next to my work. There I explore questions about AI, biology and technology, and build until something works.",
  },
  lowiLink: { nl: "Stap binnen in het lab", en: "Step into the lab" },
  // een project dat nu in het lab loopt (de maquette in de serre)
  labNuEyebrow: { nl: "Nu in het lab", en: "Now in the lab" },
  oudenaardeNaam: { nl: "Oudenaarde 1550", en: "Oudenaarde 1550" },
  oudenaardeTagline: {
    nl: "Een 3D-wereld van Oudenaarde in de tijd van Karel V, om te voet door te wandelen. Gebouwd met AI, oude kaarten en archeologie.",
    en: "A 3D world of Oudenaarde in the time of Charles V, to explore on foot. Built with AI, old maps and archaeology.",
  },
  oudenaardeLink: { nl: "Bekijk Oudenaarde 1550", en: "Explore Oudenaarde 1550" },

  // stop 5: het pad (loopbaan)
  cvEyebrow: { nl: "CV", en: "CV" },
  cvKop: { nl: "Van geluid naar systemen", en: "From sound to systems" },
  cvIntro: {
    nl: "Van de mengtafel via functionele analyse naar AI. Nieuwste eerst.",
    en: "From the mixing desk via functional analysis to AI. Newest first.",
  },
  nu: { nl: "nu", en: "now" },
  opleidingKort: { nl: "Opleiding", en: "Education" },
  talenKort: { nl: "Talen", en: "Languages" },
  volledigeCv: { nl: "Volledige CV", en: "Full CV" },
  volledigeCvSluiten: { nl: "Volledige CV verbergen", en: "Hide full CV" },
  cvPdf: { nl: "Download mijn CV (PDF)", en: "Download my CV (PDF)" },
  // gevolgd door maand en jaar uit CV_LAST_MODIFIED (lib/site.ts)
  cvBijgewerkt: { nl: "CV bijgewerkt in", en: "CV updated in" },
  ervaring: { nl: "Ervaring", en: "Experience" },
  opleiding: { nl: "Opleiding", en: "Education" },
  talen: { nl: "Talen", en: "Languages" },
  watIkBouw: { nl: "Wat ik bouw", en: "What I build" },
  watIkBouwNoot: { nl: "niet hoe goed, wel waar echt gebruikt", en: "not how good, but where actually used" },

  // stop 6: de brievenbus
  contactEyebrow: { nl: "Contact", en: "Contact" },
  contactKop: { nl: "Zullen we eens praten?", en: "Shall we talk?" },
  // relatie met het bureau (beslissing Klaas 17/12, aangescherpt 18/12): Klaas
  // is geen zelfstandige; trajecten lopen via In The Pocket, maar een klant
  // mag ook via Klaas binnenkomen
  contactBureau: {
    nl: "Ik ben geen zelfstandige: ik werk als AI Transformation Expert bij In The Pocket. Trajecten lopen dus via In The Pocket, maar een eerste gesprek kan gerust rechtstreeks met mij.",
    en: "I'm not a freelancer: I work as an AI Transformation Expert at In The Pocket. Projects therefore run through In The Pocket, but a first conversation can happen directly with me.",
  },
  // reactietijd (beslissing Klaas 18/12): een belofte, dus enkel hier wijzigen
  contactAntwoord: { nl: "Ik antwoord meestal binnen twee werkdagen.", en: "I usually reply within two working days." },
  kopieerAdres: { nl: "Kopieer adres", en: "Copy address" },
  gekopieerd: { nl: "Gekopieerd", en: "Copied" },
  kopierenMislukt: { nl: "Kopiëren lukte niet. Het adres is geselecteerd.", en: "Copying failed. The address is selected." },
  contactTekst: {
    nl: "Een vraag over AI in je organisatie, of een idee om samen uit te werken? Stuur me gerust een mail.",
    en: "A question about AI in your organisation, or an idea to work out together? Feel free to send me an email.",
  },
} as const satisfies Record<string, Bilingual | readonly AanbodPunt[]>;
