import {
  lowiCelHoofdstukken,
  lowiCelIntro,
  lowiCelMeta,
  lowiCelSlot,
} from "@/content/lowiCellContent";
import { rondleiding } from "@/components/home/rondleidingCopy";
import { nidusRedesignCopy, nidusSceneCopy } from "@/components/nidus/nidusRedesignCopy";
import {
  LOG_INDEX,
  LOG_LIJST,
  LOG_POSTS,
  logPost,
  type LogBeeld,
  type LogBlok,
  type LogSlug,
} from "@/content/logPosts";
import { nidusCaseStudy } from "@/content/nidusCaseStudy";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { SITEFILM, SITEFILM_REGELS } from "@/content/sitefilm";
import { placeholderContent } from "@/content/placeholderContent";
import { ROLE, ROLE_PHASE } from "@/content/role";
import { experienceFor } from "@/lib/experience";
import { sitefilmBronnen } from "@/lib/sitefilm";
import {
  MARKDOWN_ROUTES,
  markdownDestination,
  markdownRouteFor,
  type MarkdownPageSlug,
} from "@/lib/markdownRoutes";
import { absoluteUrl, localizedPath, otherLanguage } from "@/lib/site";
import { SOCIAL_PROFILES } from "@/lib/structuredData";
import type { Bilingual, Language, RolePhase } from "@/types/content";

// Markdown-versies van de inhoudelijke pagina's, voor agents: rechtstreeks
// op /markdown/<taal>/<slug> of via "Accept: text/markdown" op de URL van de
// pagina (zie lib/markdownRoutes.ts).
//
// PARITEIT: de Markdown volgt de zichtbare pagina, kop per kop en in dezelfde
// volgorde, en leest dezelfde bronnen (rondleidingCopy.ts voor de home,
// content/* voor de rest). lib/markdownPages.test.ts bewaakt dat elke kop van
// de pagina ook hier staat. Geen em-dashes in de uitvoer.
//
// Zelfde taal en zelfde inhoud als de HTML-pagina op die URL: een Markdown-
// versie van /nidus is Nederlands, die van /en/nidus Engels. Alles komt uit de
// bestaande content, zodat de twee formaten niet uit elkaar kunnen lopen.
// Interactieve en placeholder-onderdelen (Jarvis, live-statistieken, de
// nagebouwde schermen) staan er niet in: die hebben geen tekstinhoud die een
// agent iets leert.
//
// Links zijn absoluut: een agent kan de Markdown los van de site bewaren.

const LABELS = {
  otherFormats: { nl: "Andere formaten", en: "Other formats" },
  thisPageHtml: { nl: "Deze pagina als HTML", en: "This page as HTML" },
  thisPageMarkdown: { nl: "Deze pagina als Markdown", en: "This page as Markdown" },
  allMarkdown: {
    nl: "Alle pagina's in een bestand (llms-full.txt, Engels)",
    en: "Every page in one file (llms-full.txt)",
  },
  otherLanguage: { nl: "English version", en: "Nederlandse versie" },
  cvJson: { nl: "CV als JSON Resume", en: "CV as JSON Resume" },
  cvPdf: { nl: "CV als PDF", en: "CV as PDF" },
  llmsTxt: {
    nl: "Overzicht voor AI-agents (llms.txt, Engels)",
    en: "Overview for AI agents (llms.txt)",
  },
  sitemap: { nl: "Sitemap", en: "Sitemap" },
  email: { nl: "E-mail", en: "Email" },
  location: { nl: "Locatie", en: "Location" },
  status: { nl: "Status", en: "Status" },
  inTheCell: { nl: "In de cel", en: "In the cell" },
  inLowi: { nl: "Binnen LOWI", en: "Within LOWI" },
  year: { nl: "Jaar", en: "Year" },
  principles: { nl: "Architectuurprincipes", en: "Architecture principles" },
  component: { nl: "Component", en: "Component" },
  technology: { nl: "Technologie", en: "Technology" },
  hosting: { nl: "Hosting", en: "Hosting" },
  role: { nl: "Rol", en: "Role" },
  lowiVisualNote: {
    nl: "Op de HTML-pagina wordt dit verteld als scroll-gedreven verhaal over één cel, met een 3D-visualisatie (artistiek, niet op schaal).",
    en: "The HTML page tells this as a scroll-driven story about a single cell, with a 3D visualisation (artistic, not to scale).",
  },
  screenshotsNote: {
    nl: "De HTML-pagina toont nagebouwde schermen van de web-app.",
    en: "The HTML page shows rebuilt screens of the web app.",
  },
} satisfies Record<string, Bilingual>;

function link(label: string, path: string): string {
  return `[${label}](${absoluteUrl(path)})`;
}

// Een "|" in een cel zou de tabel breken.
function tableCell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

function profileLinks(): string[] {
  const names: Record<keyof typeof SOCIAL_PROFILES, string> = {
    linkedin: "LinkedIn",
    github: "GitHub",
    x: "X",
  };

  return Object.entries(SOCIAL_PROFILES)
    .filter(([, profileUrl]) => profileUrl.trim() !== "")
    .map(
      ([network, profileUrl]) =>
        `- ${names[network as keyof typeof SOCIAL_PROFILES]}: ${profileUrl}`,
    );
}

// Vaste voet onder elke pagina: waar de HTML, de vertaling en de
// machineleesbare bestanden staan.
function footer(basePath: `/${string}`, language: Language): string[] {
  const htmlPath = localizedPath(basePath, language);
  const translatedPath = localizedPath(basePath, otherLanguage(language));
  const markdownRoute = markdownRouteFor(basePath, language);

  return [
    "---",
    "",
    `## ${LABELS.otherFormats[language]}`,
    "",
    `- ${link(LABELS.thisPageHtml[language], htmlPath)}`,
    ...(markdownRoute
      ? [`- ${link(LABELS.thisPageMarkdown[language], markdownDestination(markdownRoute))}`]
      : []),
    `- ${link(LABELS.otherLanguage[language], translatedPath)}`,
    `- ${link(LABELS.cvJson[language], "/cv.json")}`,
    `- ${link(LABELS.cvPdf[language], "/cv.pdf")}`,
    `- ${link(LABELS.llmsTxt[language], "/llms.txt")}`,
    `- ${link(LABELS.allMarkdown[language], "/llms-full.txt")}`,
    `- ${link(LABELS.sitemap[language], "/sitemap.xml")}`,
  ];
}

// De sitefilm uit het eerste kaartje van de home, enkel als hij online staat
// (lib/sitefilm.ts): een link naar het bestand, wat erin gebeurt en wat de
// stem zegt. Geen eigen kop: op de pagina is het een knopje in de hero.
export function sitefilmMarkdown(language: Language, bronnen = sitefilmBronnen()): string[] {
  if (!bronnen) return [];
  const duur = language === "nl" ? "1 min, Engels gesproken" : "1 min";
  return [
    `**${SITEFILM.titel[language]}** (${duur}): [${bronnen.groot.split("/").pop()}](${bronnen.groot})`,
    "",
    SITEFILM.beschrijving[language],
    "",
    ...SITEFILM_REGELS.map((regel) => `> ${regel.en}`).flatMap((regel, index) => (index ? [">", regel] : [regel])),
    "",
  ];
}

// De home als rondleiding, in de volgorde van de pagina: stelling, aanbod,
// werk, werkwijze, CV en contact. Bron: components/home/rondleidingCopy.ts,
// lib/experience.ts en (voor opleiding, talen en vaardigheden)
// content/placeholderContent.ts. De gesloten log-post staat hier bewust niet:
// die is enkel voor menselijke lezers (content/gesloten).
export function homeMarkdown(
  language: Language,
  phase: RolePhase = ROLE_PHASE,
): string {
  const { hero, education, languageSkills, skillsSection, contact } =
    placeholderContent;
  const copy = rondleiding;
  const kerstcase = logPost("een-kerst-in-wol");

  // Nieuwste functie eerst, zoals op de pagina en in /cv.json.
  const experience = [...experienceFor(phase)].reverse().flatMap((entry) => {
    const note = entry.companyNote ? ` (${entry.companyNote[language]})` : "";
    const period = entry.periodLabel?.[language] ?? entry.period;
    return [
      `#### ${entry.role[language]} · ${entry.company}${note}`,
      "",
      period,
      "",
      entry.description[language],
      "",
    ];
  });

  const rolePrefix = phase === "incoming" ? (language === "nl" ? "Aankomend " : "Incoming ") : "";

  const lines = [
    `# ${hero.name}`,
    "",
    `> ${rolePrefix}${ROLE.role} · ${ROLE.employer.name} · ${contact.location[language]}`,
    "",
    `**${copy.stelling[language]}**`,
    "",
    copy.handtekening[language],
    "",
    ...sitefilmMarkdown(language),
    `## ${copy.aanbodKop[language]}`,
    "",
    ...copy.aanbod.map((punt) => `- **${punt.kop[language]}** ${punt.tekst[language]}`),
    "",
    copy.contactBureau[language],
    "",
    `## ${copy.werkKop[language]}`,
    "",
    "### Nidus",
    "",
    copy.nidusTagline[language],
    "",
    link(copy.nidusLink[language], localizedPath("/nidus", language)),
    "",
    `### ${copy.kerstNaam[language]}`,
    "",
    copy.kerstTagline[language],
    "",
    link(copy.kerstLink[language], localizedPath(kerstcase.basePath, language)),
    "",
    `### ${copy.logKop[language]}`,
    "",
    ...LOG_LIJST.filter((post) => post.slug !== kerstcase.slug).map(
      (post) =>
        `- ${link(post.titel[language], localizedPath(post.href, language))}: ${post.samenvatting[language]}`,
    ),
    "",
    `## ${copy.werkwijzeKop[language]}`,
    "",
    copy.werkwijze[language],
    "",
    copy.lowiZin[language],
    "",
    link(copy.lowiLink[language], localizedPath("/lowi", language)),
    "",
    `### ${copy.oudenaardeNaam[language]}`,
    "",
    copy.oudenaardeTagline[language],
    "",
    link(copy.oudenaardeLink[language], localizedPath(OUDENAARDE_1550.basePath, language)),
    "",
    `## ${copy.cvKop[language]}`,
    "",
    copy.cvIntro[language],
    "",
    `### ${copy.ervaring[language]}`,
    "",
    ...experience,
    `### ${copy.opleiding[language]}`,
    "",
    ...education.map(
      (entry) =>
        `- **${entry.degree[language]}**, ${entry.institution} (${entry.period})`,
    ),
    "",
    `### ${copy.talen[language]}`,
    "",
    ...languageSkills.map(
      (skill) => `- ${skill.language[language]}: ${skill.level[language]}`,
    ),
    "",
    `### ${copy.watIkBouw[language]}`,
    "",
    ...skillsSection.clusters.flatMap((cluster) => [
      `#### ${cluster.title[language]}`,
      "",
      cluster.context[language],
      "",
      cluster.items.map((item) => item[language]).join(", "),
      "",
    ]),
    `- ${link(copy.cvPdf[language], "/cv.pdf")}`,
    `- ${link(LABELS.cvJson[language], "/cv.json")}`,
    "",
    `## ${copy.contactKop[language]}`,
    "",
    copy.contactTekst[language],
    "",
    copy.contactBureau[language],
    "",
    copy.contactAntwoord[language],
    "",
    `- ${LABELS.email[language]}: [${contact.email}](mailto:${contact.email})`,
    ...profileLinks(),
    `- ${LABELS.location[language]}: ${contact.location[language]}`,
    "",
    ...footer("/", language),
  ];

  return `${lines.join("\n")}\n`;
}

// Huisregels en de brug komen uit nidusSceneCopy: dezelfde bron als de
// kaartjes in components/nidus/huis/NidusHuisScene.tsx.
export function nidusMarkdown(language: Language): string {
  const { intro, architecture, principles, decisionLog, sectionTitles } =
    nidusCaseStudy;

  const lines = [
    `# ${intro.title[language]}`,
    "",
    `> ${intro.subtitle[language]}`,
    "",
    intro.pitch[language],
    "",
    `## ${sectionTitles.architecture[language]}`,
    "",
    `| ${LABELS.component[language]} | ${LABELS.technology[language]} | ${LABELS.hosting[language]} | ${LABELS.role[language]} |`,
    "| --- | --- | --- | --- |",
    ...architecture.map(
      (component) =>
        `| ${[
          component.name,
          component.tech,
          component.hosting,
          component.role[language],
        ]
          .map(tableCell)
          .join(" | ")} |`,
    ),
    "",
    `## ${nidusSceneCopy.principes[language]}`,
    "",
    nidusSceneCopy.principesZin[language],
    "",
    ...principles.map((principle, index) => `${index + 1}. ${principle[language]}`),
    "",
    `## ${nidusSceneCopy.brugKop[language]}`,
    "",
    nidusSceneCopy.brugZin[language],
    "",
    `## ${sectionTitles.screenshots[language]}`,
    "",
    `${LABELS.screenshotsNote[language]} ${nidusCaseStudy.mockupNote[language]}`,
    "",
    `## ${sectionTitles.decisionLog[language]}`,
    "",
    ...decisionLog.flatMap((entry) => [
      `### ${entry.title[language]}`,
      "",
      entry.date,
      "",
      entry.description[language],
      "",
    ]),
    `## ${nidusRedesignCopy.slotTitel[language]}`,
    "",
    nidusRedesignCopy.slotTekst[language],
    "",
    `[${nidusRedesignCopy.slotMail[language]}](mailto:${placeholderContent.contact.email})`,
    "",
    ...footer("/nidus", language),
  ];

  return `${lines.join("\n")}\n`;
}

export function lowiMarkdown(language: Language): string {
  const chapters = lowiCelHoofdstukken.flatMap((chapter, index) => [
    `## ${String(index + 1).padStart(2, "0")} · ${chapter.titel[language]}`,
    "",
    `**${chapter.kernzin[language]}**`,
    "",
    `${LABELS.inTheCell[language]}: ${chapter.biologie[language]}`,
    "",
    `${LABELS.inLowi[language]}: ${chapter.lowi[language]}`,
    "",
  ]);

  // De drie projectkaarten onder het slot: naam, status, een regel en de link
  // naar de projectpagina als die bestaat.
  const projects = placeholderContent.lowi.projects.flatMap((project) => [
    `### ${project.name}`,
    "",
    `${project.tagline[language]}. ${LABELS.status[language]}: ${project.status[language]}.`,
    "",
    ...(project.caseStudyPath
      ? [
          link(
            project.caseStudyLinkLabel?.[language] ?? project.name,
            localizedPath(project.caseStudyPath, language),
          ),
          "",
        ]
      : []),
  ]);

  const lines = [
    `# ${lowiCelMeta.title[language]}`,
    "",
    `> ${lowiCelIntro.ondertitel[language]}`,
    "",
    lowiCelMeta.description[language],
    "",
    LABELS.lowiVisualNote[language],
    "",
    ...chapters,
    `## ${lowiCelSlot.titel[language]}`,
    "",
    lowiCelSlot.tekst[language],
    "",
    ...projects,
    ...footer("/lowi", language),
  ];

  return `${lines.join("\n")}\n`;
}

// Eén blok uit een log-post of projectpagina, als Markdown.
function blokMarkdown(blok: LogBlok, language: Language): string[] {
  const beeld = (b: LogBeeld) => `![${b.alt[language]}](${absoluteUrl(b.src)})`;
  switch (blok.soort) {
    case "alinea":
      return [blok.tekst[language], ""];
    case "lijst":
      return [
        ...blok.items.map((item, index) => (blok.genummerd ? `${index + 1}. ${item[language]}` : `- ${item[language]}`)),
        "",
      ];
    case "beeld":
      return [beeld(blok.beeld), ...(blok.beeld.bijschrift ? ["", `*${blok.beeld.bijschrift[language]}*`] : []), ""];
    case "beelden":
      return [...blok.beelden.map(beeld), ...(blok.bijschrift ? ["", `*${blok.bijschrift[language]}*`] : []), ""];
    case "citaat":
      return [`> ${blok.tekst[language]}`, ">", `> ${blok.bron[language]}`, ""];
    case "cijfers":
      return [...blok.items.map((item) => `- **${item.waarde[language]}**: ${item.label[language]}`), ""];
  }
}

// Een log-post (content/logPosts.ts): dezelfde tekst als de HTML-pagina.
export function logPostMarkdown(slug: LogSlug, language: Language): string {
  const post = logPost(slug);
  // De kaartjes van de scène bovenaan, als een korte rondleiding.
  const rondleiding = post.rondleiding
    ? [
        `## ${language === "nl" ? "In het kort" : "In short"}`,
        "",
        ...post.rondleiding.haltes.flatMap((halte) => [`### ${halte.kop[language]}`, "", halte.tekst[language], ""]),
        post.rondleiding.brug.tekst[language],
        "",
      ]
    : [];
  const body = [
    ...rondleiding,
    ...post.secties.flatMap((sectie) => [`## ${sectie.kop[language]}`, "", ...sectie.blokken.flatMap((blok) => blokMarkdown(blok, language))]),
  ];

  const lines = [
    `# ${post.titel[language]}`,
    "",
    `${post.soort[language]}`,
    "",
    post.lead[language],
    "",
    ...body,
    ...footer(post.basePath, language),
  ];

  return `${lines.join("\n")}\n`;
}

// De projectpagina Oudenaarde 1550 (content/oudenaarde1550.ts): de kaartjes
// van de scène als korte rondleiding, daarna het verhaal.
export function oudenaardeMarkdown(language: Language): string {
  const pagina = OUDENAARDE_1550;
  const lines = [
    `# ${pagina.titel[language]}`,
    "",
    pagina.soort[language],
    "",
    pagina.lead[language],
    "",
    link(pagina.wereld.knop[language], pagina.wereldPad),
    "",
    pagina.wereld.noot[language],
    "",
    `## ${language === "nl" ? "In het kort" : "In short"}`,
    "",
    ...pagina.scene.haltes.flatMap((halte) => [`### ${halte.kop[language]}`, "", halte.tekst[language], ""]),
    // de vlucht tussen de stad en het verhaal (een film die met de scroll meeloopt)
    `### ${pagina.vlucht.kop[language]}`,
    "",
    pagina.vlucht.beschrijving[language],
    "",
    ...pagina.inleiding.flatMap((alinea) => [alinea[language], ""]),
    ...pagina.cijfers.map((cijfer) => `- **${cijfer.waarde[language]}**: ${cijfer.label[language]}`),
    "",
    ...pagina.secties.flatMap((sectie) => [`## ${sectie.kop[language]}`, "", ...sectie.blokken.flatMap((blok) => blokMarkdown(blok, language))]),
    ...footer(pagina.basePath, language),
  ];

  return `${lines.join("\n")}\n`;
}

// Het logoverzicht (/log): titel, lead en de open posts. Gesloten posts
// (content/gesloten) staan niet in LOG_POSTS en dus ook niet hier.
export function logIndexMarkdown(language: Language): string {
  const lines = [
    `# ${LOG_INDEX.titel[language]}`,
    "",
    LOG_INDEX.lead[language],
    "",
    ...LOG_POSTS.flatMap((post) => [
      `## ${link(post.titel[language], localizedPath(post.basePath, language))}`,
      "",
      `${post.soort[language]} · ${LABELS.year[language]}: ${post.jaar}`,
      "",
      post.samenvatting[language],
      "",
    ]),
    ...footer(LOG_INDEX.basePath, language),
  ];

  return `${lines.join("\n")}\n`;
}

// Alle Engelse pagina's achter elkaar, voor /llms-full.txt: een agent die
// alles in een keer wil lezen, hoeft dan geen pagina's af te lopen.
export function llmsFullText(): string {
  const pages = MARKDOWN_ROUTES.filter((route) => route.language === "en");
  const intro = [
    "# Klaas Vanslambrouck: full site content",
    "",
    `Every English page of ${absoluteUrl("/")} as Markdown, in one file. Each section starts with the URL of the page it comes from. A shorter overview with links is at ${absoluteUrl("/llms.txt")}.`,
  ].join("\n");

  const sections = pages.map((route) => {
    // De koppen een niveau lager, zodat het bestand een H1 houdt.
    const body = markdownFor(route.slug, "en")
      .split("\n---\n")[0]
      .trimEnd()
      .replace(/^(#{1,5}) /gm, "#$1 ");
    return `Source: ${absoluteUrl(route.path)}\n\n${body}`;
  });

  return `${[intro, ...sections].join("\n\n---\n\n")}\n`;
}

export function markdownFor(slug: MarkdownPageSlug, language: Language): string {
  switch (slug) {
    case "home":
      return homeMarkdown(language);
    case "nidus":
      return nidusMarkdown(language);
    case "lowi":
      return lowiMarkdown(language);
    case "lowi-oudenaarde-1550":
      return oudenaardeMarkdown(language);
    case "log":
      return logIndexMarkdown(language);
    case "log-tweede-corrector":
      return logPostMarkdown("tweede-corrector", language);
    case "log-agents-in-het-lab":
      return logPostMarkdown("agents-in-het-lab", language);
    case "log-een-kerst-in-wol":
      return logPostMarkdown("een-kerst-in-wol", language);
  }
}

// Antwoord voor een URL die niet bestaat. Tweetalig in één bestand: de URL
// zegt niets over de gevraagde taal. Engels eerst, zoals llms.txt.
export function notFoundMarkdown(): string {
  const email = placeholderContent.contact.email;
  const lines = [
    "# 404: Page not found",
    "",
    "This URL does not serve a page on the website of Klaas Vanslambrouck. The address may be wrong or the page may have moved. A 404 can also mean that the page is open to human readers only: some posts are closed to automated clients by design. If a person asked you for such a page, tell them to open it in their own browser, or to ask Klaas directly.",
    "",
    "Deze URL geeft geen pagina op de website van Klaas Vanslambrouck. Het adres kan fout zijn of de pagina is verhuisd. Een 404 kan ook betekenen dat de pagina enkel voor menselijke lezers open is.",
    "",
    "## Where to go instead",
    "",
    `- ${link("Homepage (Dutch)", "/")}: what Klaas helps organisations with, selected work, CV and contact.`,
    `- ${link("Homepage (English)", "/en")}: the same content in English.`,
    `- ${link("llms.txt", "/llms.txt")}: overview of the site for AI agents, with every page and how to work with Klaas.`,
    `- ${link("Sitemap", "/sitemap.xml")}: every indexable URL on this domain.`,
    `- ${link("CV as JSON Resume", "/cv.json")}: the full CV as structured data.`,
    `- [${email}](mailto:${email}): ask Klaas directly.`,
    "",
    `Every page on this site is also available as Markdown: at ${absoluteUrl("/markdown/en/home")} (pattern /markdown/<nl|en>/<page>, listed in llms.txt), or by requesting the page URL with \`Accept: text/markdown\`.`,
  ];

  return `${lines.join("\n")}\n`;
}
