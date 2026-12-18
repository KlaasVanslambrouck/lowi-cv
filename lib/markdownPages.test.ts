import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { rondleiding } from "@/components/home/rondleidingCopy";
import { nidusRedesignCopy, nidusSceneCopy } from "@/components/nidus/nidusRedesignCopy";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { LOG_INDEX, LOG_POSTS } from "@/content/logPosts";
import { lowiCelHoofdstukken, lowiCelSlot } from "@/content/lowiCellContent";
import { nidusCaseStudy } from "@/content/nidusCaseStudy";
import { placeholderContent } from "@/content/placeholderContent";
import { ROLE } from "@/content/role";
import {
  llmsFullText,
  markdownFor,
  notFoundMarkdown,
} from "./markdownPages";
import { MARKDOWN_ROUTES, markdownDestination } from "./markdownRoutes";
import { SITE_URL, absoluteUrl } from "./site";
import type { Bilingual } from "@/types/content";

const LANGUAGES = ["nl", "en"] as const;
const EM_DASH = "\u2014";

function headings(markdown: string, level: number): string[] {
  const prefix = `${"#".repeat(level)} `;
  return markdown
    .split("\n")
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length));
}

function links(markdown: string): string[] {
  return [...markdown.matchAll(/\]\(([^)]+)\)/g)].map(([, href]) => href);
}

describe.each(MARKDOWN_ROUTES)("Markdown van $path", (route) => {
  const markdown = markdownFor(route.slug, route.language);

  it("begint met één H1", () => {
    expect(markdown.startsWith("# ")).toBe(true);
    expect(markdown.match(/^# /gm)).toHaveLength(1);
  });

  it("linkt enkel absoluut", () => {
    for (const href of links(markdown)) {
      expect(
        href.startsWith(`${SITE_URL}`) ||
          href.startsWith("https://") ||
          href.startsWith("mailto:"),
        href,
      ).toBe(true);
    }
  });

  it("linkt naar de eigen HTML-versie, llms.txt en de sitemap", () => {
    expect(links(markdown)).toContain(absoluteUrl(route.path));
    expect(links(markdown)).toContain(absoluteUrl("/llms.txt"));
    expect(links(markdown)).toContain(absoluteUrl("/sitemap.xml"));
  });

  it("linkt naar het eigen rechtstreekse Markdown-adres", () => {
    expect(links(markdown)).toContain(absoluteUrl(markdownDestination(route)));
  });

  it("bevat geen ongevulde waarden", () => {
    expect(markdown).not.toContain("undefined");
    expect(markdown).not.toContain("[object Object]");
  });

  it("bevat geen em-dash", () => {
    expect(markdown).not.toContain(EM_DASH);
  });

  it("noemt geen gesloten post en geen kerstpad", () => {
    for (const teaser of GESLOTEN_TEASERS) {
      expect(markdown).not.toContain(teaser.basePath);
      expect(markdown).not.toContain(teaser.titel[route.language]);
    }
    expect(markdown).not.toMatch(/\/kerst\/|\/k\//);
  });
});

// Pariteit met de zichtbare pagina: elke h2 uit de copy-bron van de pagina
// staat ook als "## " in de Markdown, in beide talen. Wijzigt een kop in de
// bron, dan volgt de Markdown vanzelf; komt er een sectie bij op de pagina,
// dan hoort ze hier in de lijst en in lib/markdownPages.ts.
describe("Markdown volgt de koppen van de pagina", () => {
  const HOME_H2: readonly Bilingual[] = [
    rondleiding.aanbodKop,
    rondleiding.werkKop,
    rondleiding.werkwijzeKop,
    rondleiding.cvKop,
    rondleiding.contactKop,
  ];
  const HOME_H3: readonly Bilingual[] = [
    rondleiding.kerstNaam,
    rondleiding.logKop,
    rondleiding.oudenaardeNaam,
    rondleiding.ervaring,
    rondleiding.opleiding,
    rondleiding.talen,
    rondleiding.watIkBouw,
  ];
  const NIDUS_H2: readonly Bilingual[] = [
    nidusCaseStudy.sectionTitles.architecture,
    nidusSceneCopy.principes,
    nidusSceneCopy.brugKop,
    nidusCaseStudy.sectionTitles.screenshots,
    nidusCaseStudy.sectionTitles.decisionLog,
    nidusRedesignCopy.slotTitel,
  ];

  it.each(LANGUAGES)("%s: home heeft de koppen van de rondleiding, in volgorde", (language) => {
    const home = markdownFor("home", language);
    const h2 = headings(home, 2);
    // De vaste voet ("Andere formaten") komt erna.
    expect(h2.slice(0, HOME_H2.length)).toEqual(HOME_H2.map((kop) => kop[language]));
    for (const kop of HOME_H3) expect(headings(home, 3), kop[language]).toContain(kop[language]);
  });

  it.each(LANGUAGES)("%s: home bevat de kernzin, de vijf diensten en het samenwerkingsmodel", (language) => {
    const home = markdownFor("home", language);
    expect(home).toContain(rondleiding.stelling[language]);
    for (const punt of rondleiding.aanbod) {
      expect(home, punt.kop[language]).toContain(punt.kop[language]);
      expect(home, punt.kop[language]).toContain(punt.tekst[language]);
    }
    expect(home).toContain(rondleiding.contactBureau[language]);
  });

  it.each(LANGUAGES)("%s: home toont de oude projectenlijst niet meer", (language) => {
    const home = markdownFor("home", language);
    expect(headings(home, 2)).not.toContain(placeholderContent.sectionTitles.projects[language]);
    for (const project of placeholderContent.projects) {
      expect(home, project.title[language]).not.toContain(project.description[language]);
    }
  });

  it.each(LANGUAGES)("%s: home linkt naar elke open log-post", (language) => {
    const home = markdownFor("home", language);
    for (const post of LOG_POSTS) {
      expect(links(home), post.slug).toContain(
        absoluteUrl(language === "nl" ? post.basePath : `/en${post.basePath}`),
      );
    }
  });

  it.each(LANGUAGES)("%s: Nidus heeft elke sectie van de pagina, in volgorde", (language) => {
    const h2 = headings(markdownFor("nidus", language), 2);
    expect(h2.slice(0, NIDUS_H2.length)).toEqual(NIDUS_H2.map((kop) => kop[language]));
  });

  it.each(LANGUAGES)("%s: Nidus sluit af met de uitnodiging en een mailto", (language) => {
    const nidus = markdownFor("nidus", language);
    expect(nidus).toContain(nidusRedesignCopy.slotTekst[language]);
    expect(links(nidus)).toContain(`mailto:${placeholderContent.contact.email}`);
  });

  // Huisregels en de brug: de Markdown en de scene lezen dezelfde bron
  // (nidusSceneCopy). Toont de component een van die teksten niet meer, dan
  // hoort hij ook uit de Markdown.
  it("de scene toont de Nidus-teksten die de Markdown overneemt", () => {
    const source = readFileSync(
      join(process.cwd(), "components/nidus/huis/NidusHuisScene.tsx"),
      "utf8",
    );
    expect(source).toContain("nidusSceneCopy as TEKST");
    for (const sleutel of ["principes", "principesZin", "brugKop", "brugZin"] as const) {
      expect(nidusSceneCopy[sleutel].nl).toBeTruthy();
      expect(source, sleutel).toContain(`t(TEKST.${sleutel})`);
    }
  });

  it.each(LANGUAGES)("%s: LOWI heeft elk hoofdstuk, het slot en de drie projecten", (language) => {
    const lowi = markdownFor("lowi", language);
    const h2 = headings(lowi, 2);
    for (const chapter of lowiCelHoofdstukken) {
      expect(h2.some((kop) => kop.endsWith(chapter.titel[language])), chapter.id).toBe(true);
    }
    expect(h2).toContain(lowiCelSlot.titel[language]);
    expect(headings(lowi, 3)).toEqual(placeholderContent.lowi.projects.map((project) => project.name));
    for (const project of placeholderContent.lowi.projects) {
      expect(lowi, project.name).toContain(project.tagline[language]);
    }
  });

  it.each(LANGUAGES)("%s: het logoverzicht noemt elke open post met link, soort en samenvatting", (language) => {
    const log = markdownFor("log", language);
    expect(log.startsWith(`# ${LOG_INDEX.titel[language]}\n`)).toBe(true);
    expect(log).toContain(LOG_INDEX.lead[language]);
    for (const post of LOG_POSTS) {
      expect(log, post.slug).toContain(post.titel[language]);
      expect(log, post.slug).toContain(post.soort[language]);
      expect(log, post.slug).toContain(post.samenvatting[language]);
      expect(links(log), post.slug).toContain(
        absoluteUrl(language === "nl" ? post.basePath : `/en${post.basePath}`),
      );
    }
  });
});

describe("Markdown-inhoud", () => {
  it("de homepage volgt de taal van de URL", () => {
    expect(markdownFor("home", "nl")).toContain(rondleiding.stelling.nl);
    expect(markdownFor("home", "en")).toContain(rondleiding.stelling.en);
    expect(markdownFor("home", "en")).not.toContain(rondleiding.stelling.nl);
  });

  it("de homepage zet de huidige functie bovenaan de ervaring, met ' · ' als scheiding", () => {
    const home = markdownFor("home", "en");
    const experience = home.split(`### ${rondleiding.ervaring.en}`)[1];
    expect(experience.trimStart().startsWith(`#### ${ROLE.role} · ${ROLE.employer.name}`)).toBe(true);
  });

  it("Nidus bevat de architectuur en de volledige decision log", () => {
    const nidus = markdownFor("nidus", "en");
    for (const component of nidusCaseStudy.architecture) {
      expect(nidus).toContain(`| ${component.name} |`);
    }
    for (const entry of nidusCaseStudy.decisionLog) {
      expect(nidus).toContain(`### ${entry.title.en}`);
    }
  });

  it("LOWI bevat alle hoofdstukken", () => {
    const lowi = markdownFor("lowi", "nl");
    for (const chapter of lowiCelHoofdstukken) {
      expect(lowi).toContain(chapter.kernzin.nl);
    }
  });
});

describe("404 in Markdown", () => {
  const markdown = notFoundMarkdown();

  it("linkt naar homepage, sitemap en llms.txt", () => {
    expect(links(markdown)).toEqual(
      expect.arrayContaining([
        absoluteUrl("/"),
        absoluteUrl("/en"),
        absoluteUrl("/sitemap.xml"),
        absoluteUrl("/llms.txt"),
      ]),
    );
  });

  it("heeft geen em-dash in de kop of de tekst", () => {
    expect(markdown.startsWith("# 404: Page not found\n")).toBe(true);
    expect(markdown).not.toContain(EM_DASH);
  });

  it("legt uit dat een 404 ook een pagina enkel voor mensen kan zijn", () => {
    expect(markdown).toContain("open to human readers only");
    expect(markdown).toContain(`mailto:${placeholderContent.contact.email}`);
    // Zonder de gesloten post zelf te noemen.
    for (const teaser of GESLOTEN_TEASERS) {
      expect(markdown).not.toContain(teaser.basePath);
      expect(markdown).not.toContain(teaser.titel.en);
      expect(markdown).not.toContain(teaser.titel.nl);
    }
  });

  it("noemt het rechtstreekse Markdown-adres en de Accept-header", () => {
    expect(markdown).toContain(absoluteUrl("/markdown/en/home"));
    expect(markdown).toContain("Accept: text/markdown");
  });
});

describe("llms-full.txt", () => {
  const text = llmsFullText();

  it("bevat elke Engelse pagina een keer, met haar URL", () => {
    for (const route of MARKDOWN_ROUTES.filter((entry) => entry.language === "en")) {
      expect(text.split(`Source: ${absoluteUrl(route.path)}\n`), route.path).toHaveLength(2);
    }
  });

  it("heeft een H1 en geen Nederlandse pagina's", () => {
    expect(text.match(/^# /gm)).toHaveLength(1);
    expect(text).not.toContain(rondleiding.stelling.nl);
    expect(text).toContain(rondleiding.stelling.en);
  });

  it("bevat geen em-dash, geen gesloten post en geen kerstpad", () => {
    expect(text).not.toContain(EM_DASH);
    for (const teaser of GESLOTEN_TEASERS) {
      expect(text).not.toContain(teaser.basePath);
      expect(text).not.toContain(teaser.titel.en);
    }
    expect(text).not.toMatch(/\/kerst\/|\/k\//);
  });
});
