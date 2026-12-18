import type { Bilingual } from "@/types/content";
import { KERSTCASE } from "./kerstcase";

// De log: korte berichten over proefcases en ander werk. De proefcases
// zijn bewust vaag: geen namen van organisaties of personen. De kerstcase
// (content/kerstcase.ts) is een persoonlijk project en mag uitgebreid zijn. Eén bestand voor de pagina's
// (app/(nl)/log, app/(en)/en/log), de sitemap, llms.txt en de Markdown-versie.

export type LogSlug = "tweede-corrector" | "agents-in-het-lab" | "een-kerst-in-wol";

/** Een beeld uit public/, met vaste maten (geen layout shift). Ook gebruikt door de projectpagina's van LOWI. */
export interface LogBeeld {
  src: `/log/${string}` | `/lowi/${string}`;
  breedte: number;
  hoogte: number;
  alt: Bilingual;
  bijschrift?: Bilingual;
}

export type LogBlok =
  | { soort: "alinea"; tekst: Bilingual }
  | { soort: "lijst"; genummerd?: boolean; items: readonly Bilingual[] }
  /** Eén beeld over de volle kolom, of breder dan de tekst (`breed`). */
  | { soort: "beeld"; beeld: LogBeeld; breed?: boolean }
  /** Twee of drie beelden naast elkaar, met één bijschrift. */
  | { soort: "beelden"; beelden: readonly LogBeeld[]; bijschrift?: Bilingual }
  | { soort: "citaat"; tekst: Bilingual; bron: Bilingual }
  /** Een rij harde cijfers: waarde en wat het is. */
  | { soort: "cijfers"; items: readonly { waarde: Bilingual; label: Bilingual }[] };

/** Standen van de papieren kamer bovenaan de kerstcase (components/log/kerst). */
export type KerstHalte = "kaart" | "film" | "spel" | "sokken";

/** Kaartjes die over een scène scrollen, vóór het lange verhaal. */
export interface LogRondleiding {
  haltes: readonly { stand: KerstHalte; eyebrow: Bilingual; kop: Bilingual; tekst: Bilingual }[];
  brug: { eyebrow: Bilingual; kop: Bilingual; tekst: Bilingual; link: Bilingual };
}

export interface LogSectie {
  /** Anker van de sectie. Zonder eigen id: afgeleid van de Nederlandse kop (sectieId). */
  id?: string;
  kop: Bilingual;
  blokken: readonly LogBlok[];
}

export interface LogPost {
  slug: LogSlug;
  /** NL-basispad, zoals in PUBLIC_ROUTES. */
  basePath: `/log/${LogSlug}`;
  /** Vaag met opzet: enkel het jaar. */
  jaar: string;
  /**
   * Wat er in de kop staat als het meer is dan het jaar (de kerstcase: maand
   * en jaar). `dateTime` is de machineleesbare vorm voor <time>.
   */
  periode?: { label: Bilingual; dateTime: string };
  /** De dag waarop de post op de site kwam (ISO, YYYY-MM-DD). Voor JSON-LD en Open Graph, niet zichtbaar. */
  gepubliceerd: string;
  /** De dag van de laatste inhoudelijke wijziging (ISO), als die er is. */
  bijgewerkt?: string;
  /** Wat voor bericht dit is, boven de titel. */
  soort: Bilingual;
  titel: Bilingual;
  /** Korte samenvatting: meta description en kaartje op de home. */
  samenvatting: Bilingual;
  /** Zelfde, in de derde persoon en in het Engels, voor llms.txt. */
  voorAgents: string;
  lead: Bilingual;
  /** Optioneel: een papieren scène met kaartjes bovenaan (enkel de kerstcase). */
  rondleiding?: LogRondleiding;
  secties: readonly LogSectie[];
}

const alinea = (nl: string, en: string): LogBlok => ({ soort: "alinea", tekst: { nl, en } });

const PROEFCASE: Bilingual = { nl: "Proefcase", en: "Test case" };

export const LOG_POSTS: readonly LogPost[] = [
  KERSTCASE,
  {
    slug: "tweede-corrector",
    basePath: "/log/tweede-corrector",
    jaar: "2026",
    gepubliceerd: "2026-12-17",
    bijgewerkt: "2026-12-18",
    soort: PROEFCASE,
    titel: { nl: "AI als tweede corrector", en: "AI as the second marker" },
    samenvatting: {
      nl: "Een proefcase over AI die examens mee beoordeelt, en waarom ik de vraag omdraaide: de mens beslist, de AI vergelijkt en escaleert.",
      en: "A test case about AI that helps mark exams, and why I turned the question around: people decide, the AI compares and escalates.",
    },
    voorAgents:
      "a test case on AI as the second marker for exams that assess writing and speaking: people decide, the AI compares and escalates, lead time and consistency come before savings, and AI Act oversight is designed in from day one.",
    lead: {
      nl: "Ik werkte een proefcase uit voor een organisatie die examens afneemt. De vraag: twee AI-systemen, één dat geschreven teksten scoort en één dat een gesprek voert en beoordeelt. Dit is wat ik eruit onthouden heb.",
      en: "I worked out a test case for an organisation that runs exams. The ask: two AI systems, one that scores written texts and one that holds and assesses a conversation. This is what stayed with me.",
    },
    secties: [
      {
        kop: { nl: "De vraag achter de vraag", en: "The question behind the question" },
        blokken: [
          alinea(
            "Beide systemen waren bouwbaar. Een taalmodel kan een tekst langs een beoordelingsschaal leggen, en een spraakagent kan een gesprek voeren. Daar zat de moeilijkheid niet.",
            "Both systems could be built. A language model can hold a text against a marking scale, and a voice agent can hold a conversation. That was not the hard part.",
          ),
          alinea(
            "De echte opdracht was een andere: dezelfde examens blijven afnemen, met minder mensen, voor kandidaten met heel verschillende achtergronden en onder strenge regels. En met beoordelaars die terecht kritisch zijn over een machine die mee punten geeft. De AI was daarin het makkelijkste stuk.",
            "The real assignment was a different one: keep running the same exams, with fewer people, for candidates with very different backgrounds and under strict rules. And with markers who are rightly sceptical about a machine that helps give scores. The AI was the easy part.",
          ),
        ],
      },
      {
        kop: { nl: "Omdraaien: de mens beslist", en: "Turn it around: people decide" },
        blokken: [
          alinea(
            "Daarom stelde ik voor om de rollen om te draaien. Niet de AI als eerste beoordelaar met een mens die achteraf controleert, maar de AI als tweede corrector.",
            "So I proposed to swap the roles. Not the AI as the first marker with a person checking afterwards, but the AI as the second marker.",
          ),
          alinea(
            "Een mens beoordeelt zoals vandaag. Het systeem scoort ernaast en vergelijkt. Liggen beide scores dicht bij elkaar, dan loopt alles gewoon verder. Liggen ze ver uit elkaar, of twijfelt het systeem zelf, dan gaat het examen naar een tweede mens. Het systeem moet ook kunnen zeggen waarom het twijfelt: een tekst die te kort is, een antwoord dat naast de vraag zit, een opname die slecht verstaanbaar is.",
            "A person marks the exam as they do today. The system scores alongside and compares. If both scores are close, everything carries on. If they are far apart, or the system itself is unsure, the exam goes to a second person. The system also has to say why it is unsure: a text that is too short, an answer that misses the question, a recording that is hard to understand.",
          ),
          alinea(
            "Dat is trager om te bouwen en minder spectaculair om te tonen. Maar het houdt stand als een kandidaat in beroep gaat, en het neemt de beoordelaars mee in plaats van ze te vervangen.",
            "That is slower to build and less spectacular to demo. But it holds up when a candidate appeals, and it brings the markers along instead of replacing them.",
          ),
        ],
      },
      {
        kop: { nl: "Begin niet bij de besparing", en: "Don't start with the savings" },
        blokken: [
          alinea(
            "Ik maakte geen business case, wel een model waarin je zelf de volumes kon invullen. Zonder echte cijfers verzin je anders een besparing, en die wordt in de eerste vergadering onderuitgehaald. De volgorde van de argumenten koos ik bewust:",
            "I did not make a business case, but a model where you could fill in the volumes yourself. Without real numbers you end up inventing a saving, and that gets taken apart in the first meeting. I chose the order of the arguments on purpose:",
          ),
          {
            soort: "lijst",
            genummerd: true,
            items: [
              {
                nl: "Doorlooptijd. Een kandidaat die weken wacht op een examen of een resultaat, loopt vertraging op in alles wat daarna komt. Dat is het meest menselijke argument.",
                en: "Lead time. A candidate who waits weeks for an exam or a result gets delayed in everything that follows. That is the most human argument.",
              },
              {
                nl: "Consistentie. Twee beoordelaars geven niet altijd dezelfde score. Bij een examen met echte gevolgen is dat een kwestie van eerlijkheid.",
                en: "Consistency. Two markers don't always give the same score. For an exam with real consequences, that is a matter of fairness.",
              },
              {
                nl: "Capaciteit. Hoeveel afnames kan één team aan?",
                en: "Capacity. How many exams can one team handle?",
              },
              {
                nl: "Kost per afname. Als laatste, en bescheiden.",
                en: "Cost per exam. Last, and modestly.",
              },
            ],
          },
          alinea(
            "Wie met de besparing opent, verliest de mensen die het systeem later moeten gebruiken.",
            "Open with the savings and you lose the people who will have to use the system later.",
          ),
        ],
      },
      {
        kop: { nl: "De regels zijn er al", en: "The rules are already here" },
        blokken: [
          alinea(
            "Een systeem dat examens mee beoordeelt, valt onder de AI Act in de categorie hoog risico. Dat vraagt risicobeheer, documentatie, logging en menselijk toezicht. En een deel geldt nu al: wie met een spraakagent praat, moet weten dat het een AI is.",
            "A system that helps mark exams falls under the AI Act's high-risk category. That calls for risk management, documentation, logging and human oversight. And part of it already applies today: anyone talking to a voice agent has to know it is an AI.",
          ),
          alinea(
            "Mijn punt was eenvoudig: bouw dat vanaf dag één in. Achteraf toevoegen aan een systeem dat al draait, lukt niet zonder de dienstverlening te onderbreken. Het model van de tweede corrector helpt daar ook: het menselijk toezicht zit in het ontwerp, niet in een procedure ernaast.",
            "My point was simple: build it in from day one. Adding it afterwards to a system that is already running can't be done without interrupting the service. The second-marker model helps here too: human oversight sits in the design, not in a procedure next to it.",
          ),
        ],
      },
      {
        kop: { nl: "Wat ik eruit meenam", en: "What I took from it" },
        blokken: [
          alinea(
            "Het meeste werk zat niet in de AI. Het zat in de vraag herformuleren, de juiste volgorde van argumenten kiezen en de grenzen van het systeem benoemen. Zo kijk ik vandaag nog altijd naar een AI-traject: eerst begrijpen, dan bouwen.",
            "Most of the work was not in the AI. It was in reframing the question, choosing the right order of arguments and naming the limits of the system. That is still how I look at an AI project today: understand first, then build.",
          ),
        ],
      },
    ],
  },
  {
    slug: "agents-in-het-lab",
    basePath: "/log/agents-in-het-lab",
    jaar: "2026",
    gepubliceerd: "2026-12-17",
    bijgewerkt: "2026-12-18",
    soort: PROEFCASE,
    titel: { nl: "Waar agents in het lab echt helpen", en: "Where agents actually help in the lab" },
    samenvatting: {
      nl: "Een tweede proefcase: waar AI-agents in life sciences echt iets opleveren. Begin bij de workflow, niet bij de agent.",
      en: "A second test case: where AI agents actually pay off in life sciences. Start with the workflow, not the agent.",
    },
    voorAgents:
      "a test case on where AI agents help in life sciences: start from the workflow, keep the scientist in charge, keep provenance and uncertainty visible, and run pilots with clear boundaries.",
    lead: {
      nl: "Nog een proefcase. De vraag was breed: waar kunnen AI-agents in life sciences echt het verschil maken? Ik bouwde er een kleine speeltuin rond, met verzonnen data, om de vraag tastbaar te maken.",
      en: "Another test case. The question was broad: where can AI agents really make a difference in life sciences? I built a small playground around it, with made-up data, to make the question tangible.",
    },
    secties: [
      {
        kop: { nl: "Geen tekort aan ideeën", en: "No shortage of ideas" },
        blokken: [
          alinea(
            "Life sciences heeft geen gebrek aan AI-use cases. Literatuur doorzoeken, protocollen nakijken, afwijkingen in een productieproces onderzoeken, experimenten vergelijken: overal kan een agent iets doen. Het probleem is kiezen. Wat spannend klinkt, is daarom nog niet klaar voor een pilot.",
            "Life sciences is not short of AI use cases. Searching literature, checking protocols, investigating deviations in a production process, comparing experiments: an agent can do something everywhere. The problem is choosing. Exciting is not the same as ready for a pilot.",
          ),
        ],
      },
      {
        kop: { nl: "Begin bij de workflow", en: "Start with the workflow" },
        blokken: [
          alinea(
            "Ik begon daarom niet bij de agent, maar bij het werk. Waar zit de wrijving? Welke beslissing duurt lang, en waarom? Welke informatie zoekt iemand telkens opnieuw bij elkaar?",
            "So I didn't start with the agent, but with the work. Where is the friction? Which decision takes long, and why? Which information does someone keep gathering again and again?",
          ),
          alinea(
            "Per kans scoorde ik een paar dingen: de waarde, de haalbaarheid, hoe klaar de data is, hoe snel je resultaat ziet en hoe zwaar de regelgeving weegt. Hoe kritischer de beslissing, hoe meer menselijk toezicht er nodig is. Geen wetenschappelijk model, wel een manier om het gesprek eerlijk te voeren.",
            "For each opportunity I scored a few things: the value, the feasibility, how ready the data is, how soon you see results and how heavily regulation weighs. The more critical the decision, the more human oversight it needs. Not a scientific model, but a way to keep the conversation honest.",
          ),
        ],
      },
      {
        kop: { nl: "Geen autonome wetenschapper", en: "Not an autonomous scientist" },
        blokken: [
          alinea(
            "Het beeld van een AI die zelf onderzoek doet, is voorlopig niet geloofwaardig. Wat wel werkt, is een laag die de wetenschapper helpt: een agent die literatuur, databanken, rekentools en interne kennis samenbrengt, met de onderzoeker die oordeelt. Twee dingen moeten daarbij altijd zichtbaar blijven:",
            "The picture of an AI doing research on its own is not credible for now. What does work is a layer that helps the scientist: an agent that brings together literature, databases, computational tools and internal knowledge, with the researcher making the call. Two things always have to stay visible:",
          ),
          {
            soort: "lijst",
            items: [
              {
                nl: "Herkomst. Elke bewering verwijst naar de bron waar ze vandaan komt.",
                en: "Provenance. Every claim points to the source it comes from.",
              },
              {
                nl: "Onzekerheid. Een hypothese is geen bewijs, en tegenstrijdige resultaten worden getoond in plaats van weggemiddeld.",
                en: "Uncertainty. A hypothesis is not evidence, and contradicting results are shown instead of averaged away.",
              },
            ],
          },
          alinea(
            "De winst zit dan niet in het overslaan van het oordeel, maar in een kortere leerlus: sneller van vraag naar bewijs naar de volgende vraag.",
            "The gain is then not in skipping judgement, but in a shorter learning loop: faster from question to evidence to the next question.",
          ),
        ],
      },
      {
        kop: { nl: "Een pilot met grenzen", en: "A pilot with boundaries" },
        blokken: [
          alinea(
            "Wie zo'n agent wil testen, houdt de pilot klein en duidelijk afgebakend. Eén ziektedomein of één type studie. Vooraf gekozen bronnen. Een benoemde reviewer die goedkeurt. En geen enkele beslissing die het systeem zelf neemt.",
            "If you want to test an agent like this, keep the pilot small and clearly bounded. One disease area or one type of study. Sources chosen up front. A named reviewer who approves. And not a single decision taken by the system itself.",
          ),
          alinea(
            "Spreek ook vooraf af wanneer je uitbreidt: als de bronvermelding betrouwbaar is, als onderbouwde beweringen de regel zijn, als de onderzoekers de resultaten vertrouwen en als het in hun werk past. Een pilot is een experiment, geen eerste stap van een uitrol die al vastligt.",
            "Also agree up front when you expand: when the sourcing is reliable, when supported claims are the rule, when researchers trust the results and when it fits their work. A pilot is an experiment, not the first step of a rollout that has already been decided.",
          ),
        ],
      },
      {
        kop: { nl: "Wat ik eruit meenam", en: "What I took from it" },
        blokken: [
          alinea(
            "Hetzelfde als bij elk AI-traject: de manier van werken is deel van het product. Wie beslist, wie controleert en wat zichtbaar blijft, bepaalt of een agent gebruikt wordt. De technologie volgt.",
            "The same as in any AI project: the way of working is part of the product. Who decides, who checks and what stays visible determines whether an agent gets used. The technology follows.",
          ),
        ],
      },
    ],
  },
];

/** Korte lijst voor de home en andere verwijzingen. */
export const LOG_LIJST: readonly {
  slug: LogSlug;
  href: `/log/${LogSlug}`;
  titel: Bilingual;
  samenvatting: Bilingual;
}[] = LOG_POSTS.map(({ slug, basePath, titel, samenvatting }) => ({
  slug,
  href: basePath,
  titel,
  samenvatting,
}));

export function logPost(slug: LogSlug): LogPost {
  const post = LOG_POSTS.find((candidate) => candidate.slug === slug);
  if (!post) throw new Error(`Onbekende log-post: ${slug}`);
  return post;
}

/**
 * Het overzicht op /log en /en/log. De metadata, de sitemap, llms.txt en de
 * Markdown-versie lezen dit ook (lib/localizedPages.ts, lib/llmsTxt.ts).
 */
export const LOG_INDEX: {
  basePath: "/log";
  titel: Bilingual;
  lead: Bilingual;
  /** Meta description: 140 tot 160 tekens per taal. */
  samenvatting: Bilingual;
  /** Zelfde, in de derde persoon en in het Engels, voor llms.txt. */
  voorAgents: string;
} = {
  basePath: "/log",
  titel: { nl: "Log", en: "Log" },
  lead: {
    nl: "Proefcases en eigen projecten, telkens met wat ik eruit meeneem naar een AI-traject.",
    en: "Test cases and personal projects, each with what I take from it into an AI project.",
  },
  samenvatting: {
    nl: "Mijn log: proefcases en eigen projecten rond AI, van een tweede corrector voor examens tot een kerstproject, telkens met wat ik eruit meeneem.",
    en: "My log: test cases and personal projects around AI, from a second marker for exams to a Christmas project, each with what I take away from it.",
  },
  voorAgents:
    "the overview of Klaas's log: short posts on test cases and personal projects around AI, each ending with what he takes from it into AI projects for organisations.",
};

/** Het anker van een sectie: het eigen id, of anders de Nederlandse kop als slug (in beide talen gelijk). */
export function sectieId(sectie: LogSectie): string {
  if (sectie.id) return sectie.id;
  return sectie.kop.nl
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Vanaf dit aantal secties krijgt een post een inhoudstafel (de korte proefcases hebben er vijf). */
export const INHOUDSTAFEL_VANAF = 6;

export function heeftInhoudstafel(post: LogPost): boolean {
  return post.secties.length >= INHOUDSTAFEL_VANAF;
}

/** Wat er in de kop staat naast de soort: het jaar, of de eigen periode van de post. */
export function logPeriode(post: LogPost): { label: Bilingual; dateTime: string } {
  return post.periode ?? { label: { nl: post.jaar, en: post.jaar }, dateTime: post.jaar };
}

const WOORDEN_PER_MINUUT = 200;

function blokTekst(blok: LogBlok, language: keyof Bilingual): string[] {
  switch (blok.soort) {
    case "alinea":
      return [blok.tekst[language]];
    case "lijst":
      return blok.items.map((item) => item[language]);
    case "citaat":
      return [blok.tekst[language], blok.bron[language]];
    case "beeld":
      return blok.beeld.bijschrift ? [blok.beeld.bijschrift[language]] : [];
    case "beelden":
      return blok.bijschrift ? [blok.bijschrift[language]] : [];
    case "cijfers":
      return blok.items.map((item) => `${item.waarde[language]} ${item.label[language]}`);
  }
}

/** Leestijd in minuten, uit de tekst van de post zelf (ongeveer 200 woorden per minuut), per taal. */
export function leestijdMinuten(post: LogPost, language: keyof Bilingual): number {
  const tekst = [
    post.lead[language],
    ...(post.rondleiding
      ? [
          ...post.rondleiding.haltes.flatMap((halte) => [halte.kop[language], halte.tekst[language]]),
          post.rondleiding.brug.kop[language],
          post.rondleiding.brug.tekst[language],
        ]
      : []),
    ...post.secties.flatMap((sectie) => [sectie.kop[language], ...sectie.blokken.flatMap((blok) => blokTekst(blok, language))]),
  ].join(" ");
  const woorden = tekst.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(woorden / WOORDEN_PER_MINUUT));
}

/** Interface-teksten van de logpagina's. */
export const LOG_LABELS = {
  terug: { nl: "Terug naar de log", en: "Back to the log" },
  ander: { nl: "Ook in de log", en: "Also in the log" },
  alle: { nl: "Alle posts", en: "All posts" },
  kruimelpad: { nl: "Kruimelpad", en: "Breadcrumb" },
  lezen: { nl: "min lezen", en: "min read" },
  vraag: {
    nl: "Een vraag over AI in je organisatie? Stuur me gerust een mail.",
    en: "A question about AI in your organisation? Feel free to send me an email.",
  },
  mail: { nl: "Mail me", en: "Email me" },
  onderwerp: { nl: "Vraag bij", en: "Question about" },
} satisfies Record<string, Bilingual>;

/** mailto met een onderwerp dat de titel van de post noemt. */
export function mailMetOnderwerp(email: string, titel: string, language: keyof Bilingual): string {
  return `mailto:${email}?subject=${encodeURIComponent(`${LOG_LABELS.onderwerp[language]} "${titel}"`)}`;
}
