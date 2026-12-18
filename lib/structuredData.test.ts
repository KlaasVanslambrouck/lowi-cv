import { describe, expect, it } from "vitest";
import { rondleiding } from "@/components/home/rondleidingCopy";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { LOG_INDEX, LOG_POSTS } from "@/content/logPosts";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { placeholderContent } from "@/content/placeholderContent";
import { schemaRole, siteDescriptionFor } from "@/content/role";
import { ogImagePath } from "@/lib/ogImagePath";
import { PUBLIC_ROUTES, SITE_URL, absoluteUrl, localizedPath } from "@/lib/site";
import {
  ENGAGEMENT_MODEL,
  LOWI_ID,
  PERSON_ID,
  PERSON_THESIS,
  SOCIAL_PROFILES,
  WEBSITE_ID,
  homeGraph,
  logIndexGraph,
  logPostGraph,
  lowiGraph,
  nidusGraph,
  oudenaardeGraph,
  profilePageId,
  webPageId,
  type StructuredDataNode,
} from "@/lib/structuredData";
import type { Language } from "@/types/content";

const LANGUAGES = ["nl", "en"] as const;

const PAGES = [
  { basePath: "/", graph: homeGraph },
  { basePath: "/nidus", graph: nidusGraph },
  { basePath: "/lowi", graph: lowiGraph },
  { basePath: "/lowi/oudenaarde-1550", graph: oudenaardeGraph },
  { basePath: "/log", graph: logIndexGraph },
  ...LOG_POSTS.map((post) => ({
    basePath: post.basePath,
    graph: (language: Language) => logPostGraph(post.basePath, language, post.titel[language]),
  })),
] as const satisfies readonly {
  basePath: `/${string}`;
  graph: (language: Language) => readonly StructuredDataNode[];
}[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Elk object met een @type, ook genest (de Person zit in ProfilePage.mainEntity).
function typedNodes(graph: readonly StructuredDataNode[]): Record<string, unknown>[] {
  const nodes: Record<string, unknown>[] = [];

  function walk(value: unknown): void {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (!isRecord(value)) return;
    if (typeof value["@type"] === "string") nodes.push(value);
    for (const child of Object.values(value)) walk(child);
  }

  walk(graph);
  return nodes;
}

// Elke @id die de graaf zelf definieert: een node met een @type.
function definedIds(graph: readonly StructuredDataNode[]): Set<string> {
  const ids = new Set<string>();
  for (const node of typedNodes(graph)) {
    const id = node["@id"];
    if (typeof id === "string") ids.add(id);
  }
  return ids;
}

// Elke @id waarnaar binnen een node verwezen wordt ({ "@id": … } zonder @type).
function referencedIds(graph: readonly StructuredDataNode[]): string[] {
  const references: string[] = [];

  function walk(value: unknown, isNodeRoot: boolean): void {
    if (Array.isArray(value)) {
      for (const item of value) walk(item, false);
      return;
    }
    if (!isRecord(value)) return;

    const id = value["@id"];
    if (!isNodeRoot && typeof id === "string" && value["@type"] === undefined) {
      references.push(id);
    }

    for (const [key, child] of Object.entries(value)) {
      if (key === "@id" || key === "@type") continue;
      walk(child, false);
    }
  }

  for (const node of graph) walk(node, true);
  return references;
}

// De nodes zijn smalle interfaces; voor generieke controles lezen we ze als
// een gewone record (via unknown, want ze hebben geen index-signature).
function asRecords(
  graph: readonly StructuredDataNode[],
): Record<string, unknown>[] {
  return graph as unknown as Record<string, unknown>[];
}

// De paginanode zelf. BlogPosting en BreadcrumbList horen ook bij één
// taalversie (eigen @id, gelokaliseerde namen), maar zijn niet "de pagina".
const PAGE_TYPES = ["WebPage", "ProfilePage", "CollectionPage"];
const PER_LANGUAGE_TYPES = [...PAGE_TYPES, "BlogPosting", "BreadcrumbList"];

function isPerLanguageNode(node: Record<string, unknown>): boolean {
  return typeof node["@type"] === "string" && PER_LANGUAGE_TYPES.includes(node["@type"]);
}

function nodeOfType(
  graph: readonly StructuredDataNode[],
  type: string,
): Record<string, unknown> {
  const node = asRecords(graph).find((entry) => entry["@type"] === type);
  if (!node) throw new Error(`geen ${type}-node in deze graaf`);
  return node;
}

function isPageNode(node: Record<string, unknown>): boolean {
  return typeof node["@type"] === "string" && PAGE_TYPES.includes(node["@type"]);
}

function nodesWithLanguage(
  graph: readonly StructuredDataNode[],
  language: Language,
): Record<string, unknown>[] {
  return asRecords(graph).filter((node) => node.inLanguage === language);
}

function personNode(
  graph: readonly StructuredDataNode[],
): Record<string, unknown> {
  const node = typedNodes(graph).find((entry) => entry["@type"] === "Person");
  if (!node) throw new Error("geen Person-node in deze graaf");
  return node;
}

function pageNode(
  graph: readonly StructuredDataNode[],
): Record<string, unknown> {
  const node = asRecords(graph).find(isPageNode);
  if (!node) throw new Error("geen paginanode in deze graaf");
  return node;
}

describe.each(PAGES)("JSON-LD van $basePath", ({ basePath, graph }) => {
  it.each(LANGUAGES)("%s: precies één paginanode, met inLanguage van deze taal", (language) => {
    const matching = nodesWithLanguage(graph(language), language).filter(isPageNode);
    expect(matching).toHaveLength(1);
    // De NL-home is de site zelf: "<site>/#profilepage", zoals "/#person".
    const pageUrl = absoluteUrl(localizedPath(basePath, language));
    expect(matching[0]["@id"]).toBe(
      basePath === "/"
        ? `${language === "nl" ? `${SITE_URL}/` : pageUrl}#profilepage`
        : `${pageUrl}#webpage`,
    );
  });

  it.each(LANGUAGES)("%s: geen enkele node draagt de andere taal", (language) => {
    const other = language === "nl" ? "en" : "nl";
    expect(nodesWithLanguage(graph(language), other)).toEqual([]);
  });

  it.each(LANGUAGES)("%s: de paginanode wijst naar zichzelf", (language) => {
    expect(pageNode(graph(language)).url).toBe(
      absoluteUrl(localizedPath(basePath, language)),
    );
  });

  it("de paginanodes van NL en EN hebben een verschillende @id", () => {
    expect(pageNode(graph("nl"))["@id"]).not.toBe(pageNode(graph("en"))["@id"]);
  });

  it("de Person-@id is in beide talen identiek", () => {
    expect(personNode(graph("nl"))["@id"]).toBe(PERSON_ID);
    expect(personNode(graph("en"))["@id"]).toBe(PERSON_ID);
  });

  it.each(LANGUAGES)("%s: elke verwijzing bestaat in dezelfde graaf", (language) => {
    const nodes = graph(language);
    const defined = definedIds(nodes);
    const missing = referencedIds(nodes).filter((id) => !defined.has(id));
    expect(missing).toEqual([]);
  });

  it("alles behalve de paginanode is in beide talen identiek", () => {
    const withoutPage = (language: Language) =>
      asRecords(graph(language)).filter((node) => !isPerLanguageNode(node));
    // De entiteiten (Person, LOWI, Nidus) beschrijven dezelfde dingen, dus
    // hun Engelse teksten mogen niet per taalversie verschillen.
    expect(JSON.stringify(withoutPage("nl"))).toBe(
      JSON.stringify(withoutPage("en")),
    );
  });
});

describe("Person en WebSite", () => {
  it("Person houdt de Engelse velden uit de content", () => {
    const person = personNode(homeGraph("nl"));
    expect(person.jobTitle).toBe(schemaRole.jobTitle);
    expect(person.knowsAbout).toEqual(personNode(homeGraph("en")).knowsAbout);
    // Steekproef: de knowsAbout-termen zijn Engels, niet vertaald.
    expect(person.knowsAbout).toContain("functional analysis");
  });

  it("WebSite is één node voor beide talen", () => {
    const website = asRecords(homeGraph("nl")).find(
      (node) => node["@type"] === "WebSite",
    );
    expect(website?.inLanguage).toEqual(["nl", "en"]);
    expect(nodesWithLanguage(homeGraph("nl"), "nl")).toHaveLength(1);
  });
});

describe("ProfilePage", () => {
  it.each(LANGUAGES)("%s: heeft de meta description van die taalversie", (language) => {
    expect(pageNode(homeGraph(language)).description).toBe(
      siteDescriptionFor(language),
    );
  });

  it.each(LANGUAGES)("%s: mainEntity is de volledige Person", (language) => {
    const mainEntity = pageNode(homeGraph(language)).mainEntity as Record<
      string,
      unknown
    >;

    expect(mainEntity["@type"]).toBe("Person");
    expect(mainEntity["@id"]).toBe(PERSON_ID);
    expect(mainEntity.jobTitle).toBe(schemaRole.jobTitle);
    expect(mainEntity.worksFor).toMatchObject({
      "@type": "Organization",
      name: schemaRole.employer.name,
    });
    expect(mainEntity.sameAs).toEqual(
      Object.values(SOCIAL_PROFILES).filter((url) => url !== ""),
    );
    expect(typeof mainEntity.description).toBe("string");
  });

  it("de homepage definieert Person precies één keer", () => {
    const persons = typedNodes(homeGraph("nl")).filter(
      (node) => node["@type"] === "Person",
    );
    expect(persons).toHaveLength(1);
  });
});

describe("LOWI", () => {
  const lowi = () =>
    asRecords(homeGraph("nl")).find((node) => node["@id"] === LOWI_ID);

  it("heeft een contactpunt met het publieke e-mailadres", () => {
    expect(lowi()?.contactPoint).toMatchObject({
      "@type": "ContactPoint",
      email: placeholderContent.contact.email,
    });
  });

  it("heeft enkel gemeente en land als adres, geen straat", () => {
    expect(lowi()?.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Oudenaarde",
      addressCountry: "BE",
    });
  });
});

describe("@id's hebben één vorm", () => {
  it("de NL-home volgt de entiteiten: <site>/#profilepage", () => {
    expect(profilePageId("nl")).toBe(`${SITE_URL}/#profilepage`);
    expect(PERSON_ID).toBe(`${SITE_URL}/#person`);
    expect(WEBSITE_ID).toBe(`${SITE_URL}/#website`);
  });

  it("elke andere pagina: de eigen URL plus een fragment", () => {
    expect(profilePageId("en")).toBe(`${SITE_URL}/en#profilepage`);
    expect(webPageId("/nidus", "nl")).toBe(`${SITE_URL}/nidus#webpage`);
    expect(webPageId("/nidus", "en")).toBe(`${SITE_URL}/en/nidus#webpage`);
  });

  it.each(PAGES)("$basePath: elke @id is absoluut en bevat geen '//#' of dubbele slash", ({ graph }) => {
    for (const language of LANGUAGES) {
      for (const id of definedIds(graph(language))) {
        expect(id.startsWith(`${SITE_URL}/`), id).toBe(true);
        expect(id.slice(SITE_URL.length), id).not.toContain("//");
      }
    }
  });
});

describe("Person: positionering en contact", () => {
  it("de beschrijving bevat de kernzin van de site en het samenwerkingsmodel", () => {
    const person = personNode(homeGraph("nl"));

    expect(PERSON_THESIS).toBe(
      "Klaas helps organisations go from AI ambition to something that actually works.",
    );
    // Afgeleid uit de stelling in de hero: wijzigt die, dan volgt deze zin.
    expect(PERSON_THESIS).toBe(rondleiding.stelling.en.replace("I help", "Klaas helps"));
    expect(person.description).toContain(PERSON_THESIS);
    expect(person.description).toContain(ENGAGEMENT_MODEL);
    expect(person.description).not.toContain("\u2014");
  });

  it("heeft een contactpunt voor een eerste gesprek", () => {
    expect(personNode(homeGraph("en")).contactPoint).toEqual({
      "@type": "ContactPoint",
      contactType: "first conversation",
      email: placeholderContent.contact.email,
      availableLanguage: ["Dutch", "English"],
    });
  });

  const SUBPAGES = PAGES.filter((page) => page.basePath !== "/");

  it.each(SUBPAGES)("$basePath: de Person-node is op zich een volledige entiteit", ({ graph }) => {
    for (const language of LANGUAGES) {
      const person = personNode(graph(language));
      expect(person.name).toBe("Klaas Vanslambrouck");
      expect(person.url).toBe(SITE_URL);
      expect(person.jobTitle).toBe(schemaRole.jobTitle);
      expect(person.worksFor).toMatchObject({
        "@type": "Organization",
        name: schemaRole.employer.name,
      });
      expect(person.sameAs).toEqual(
        Object.values(SOCIAL_PROFILES).filter((url) => url !== ""),
      );
    }
  });
});

describe("BreadcrumbList", () => {
  function crumbs(graph: readonly StructuredDataNode[]): { name: string; item: string; position: number }[] {
    return nodeOfType(graph, "BreadcrumbList").itemListElement as {
      name: string;
      item: string;
      position: number;
    }[];
  }

  it("de home heeft geen kruimelpad", () => {
    expect(asRecords(homeGraph("nl")).some((node) => node["@type"] === "BreadcrumbList")).toBe(false);
  });

  it.each(LANGUAGES)("%s: Home > LOWI > Oudenaarde 1550, met URL's van die taal", (language) => {
    const list = crumbs(oudenaardeGraph(language));

    expect(list.map((crumb) => crumb.position)).toEqual([1, 2, 3]);
    expect(list.map((crumb) => crumb.name)).toEqual(["Home", "LOWI", OUDENAARDE_1550.titel[language]]);
    expect(list.map((crumb) => crumb.item)).toEqual([
      absoluteUrl(localizedPath("/", language)),
      absoluteUrl(localizedPath("/lowi", language)),
      absoluteUrl(localizedPath("/lowi/oudenaarde-1550", language)),
    ]);
  });

  it.each(LANGUAGES)("%s: Home > Nidus en Home > LOWI", (language) => {
    expect(crumbs(nidusGraph(language)).map((crumb) => crumb.name)).toEqual(["Home", "Nidus"]);
    expect(crumbs(lowiGraph(language)).map((crumb) => crumb.name)).toEqual(["Home", "LOWI"]);
  });

  it.each(LANGUAGES)("%s: Home > Log > titel voor elke log-post", (language) => {
    for (const post of LOG_POSTS) {
      const list = crumbs(logPostGraph(post.basePath, language, post.titel[language]));
      expect(list.map((crumb) => crumb.name), post.slug).toEqual([
        "Home",
        LOG_INDEX.titel[language],
        post.titel[language],
      ]);
      expect(list[1].item).toBe(absoluteUrl(localizedPath("/log", language)));
      expect(list[2].item).toBe(absoluteUrl(localizedPath(post.basePath, language)));
    }
  });

  it.each(PAGES.filter((page) => page.basePath !== "/"))(
    "$basePath: de paginanode verwijst naar haar kruimelpad",
    ({ graph }) => {
      for (const language of LANGUAGES) {
        const nodes = graph(language);
        expect(pageNode(nodes).breadcrumb).toEqual({
          "@id": nodeOfType(nodes, "BreadcrumbList")["@id"],
        });
      }
    },
  );
});

describe("BlogPosting voor log-posts", () => {
  const ISO_DATE = /^\d{4}(-\d{2}-\d{2})?$/;

  describe.each(LOG_POSTS.map((post) => ({ slug: post.slug, post })))("$slug", ({ post }) => {
    it.each(LANGUAGES)("%s: kop, samenvatting, taal en URL van die taalversie", (language) => {
      const posting = nodeOfType(
        logPostGraph(post.basePath, language, post.titel[language]),
        "BlogPosting",
      );
      const url = absoluteUrl(localizedPath(post.basePath, language));

      expect(posting.headline).toBe(post.titel[language]);
      expect(posting.description).toBe(post.samenvatting[language]);
      expect(posting.inLanguage).toBe(language);
      expect(posting.url).toBe(url);
      expect(posting["@id"]).toBe(`${url}#blogposting`);
      expect(posting.mainEntityOfPage).toEqual({ "@id": `${url}#webpage` });
      expect(posting.isPartOf).toEqual({ "@id": WEBSITE_ID });
      expect(posting.author).toEqual({ "@id": PERSON_ID });
      expect(posting.publisher).toEqual({ "@id": PERSON_ID });
    });

    it("heeft datums: gepubliceerd niet later dan gewijzigd, gewijzigd gelijk aan de sitemap", () => {
      const posting = nodeOfType(logPostGraph(post.basePath, "nl", post.titel.nl), "BlogPosting");
      const route = PUBLIC_ROUTES.find((entry) => entry.path === post.basePath);

      expect(posting.datePublished).toMatch(ISO_DATE);
      expect(posting.dateModified).toBe(route?.lastModified);
      expect(String(posting.datePublished) <= String(posting.dateModified)).toBe(true);
      // Kent de post zelf een bijwerkdatum, dan loopt de sitemap niet achter.
      const bijgewerkt = (post as unknown as Record<string, unknown>).bijgewerkt;
      if (typeof bijgewerkt === "string") {
        expect(bijgewerkt <= String(route?.lastModified), "lastModified in lib/site.ts loopt achter").toBe(true);
      }
    });

    it.each(LANGUAGES)("%s: de afbeelding is de opengraph-afbeelding van de post", (language) => {
      const posting = nodeOfType(
        logPostGraph(post.basePath, language, post.titel[language]),
        "BlogPosting",
      );
      expect(posting.image).toBe(absoluteUrl(ogImagePath(post.basePath, language)));
      expect(String(posting.image)).toContain(`${localizedPath(post.basePath, language)}/opengraph-image-`);
    });
  });

  it("de kerstcase zegt niets over de verborgen kerstpagina", () => {
    for (const language of LANGUAGES) {
      const json = JSON.stringify(logPostGraph("/log/een-kerst-in-wol", language, "x"));
      expect(json).not.toMatch(/\/kerst\/|\/k\//);
    }
  });

  it("een gesloten post krijgt geen BlogPosting", () => {
    for (const teaser of GESLOTEN_TEASERS) {
      const graph = logPostGraph(teaser.basePath, "nl", teaser.titel.nl);
      expect(asRecords(graph).some((node) => node["@type"] === "BlogPosting")).toBe(false);
    }
  });
});

describe("het logoverzicht", () => {
  it.each(LANGUAGES)("%s: een CollectionPage met de open posts als ItemList", (language) => {
    const page = nodeOfType(logIndexGraph(language), "CollectionPage");
    const list = page.mainEntity as { "@type": string; itemListElement: { name: string; url: string; position: number }[] };

    expect(page.name).toBe(LOG_INDEX.titel[language]);
    expect(page.description).toBe(LOG_INDEX.samenvatting[language]);
    expect(page.url).toBe(absoluteUrl(localizedPath("/log", language)));
    expect(list["@type"]).toBe("ItemList");
    expect(list.itemListElement.map((item) => item.url)).toEqual(
      LOG_POSTS.map((post) => absoluteUrl(localizedPath(post.basePath, language))),
    );
    expect(list.itemListElement.map((item) => item.position)).toEqual(
      LOG_POSTS.map((_, index) => index + 1),
    );
  });

  it("noemt de gesloten post nergens", () => {
    for (const language of LANGUAGES) {
      const json = JSON.stringify(logIndexGraph(language));
      for (const teaser of GESLOTEN_TEASERS) {
        expect(json).not.toContain(teaser.basePath);
        expect(json).not.toContain(teaser.titel[language]);
      }
    }
  });
});

describe("dateModified volgt de sitemap", () => {
  it("de ProfilePage neemt lastModified van de home over", () => {
    const home = PUBLIC_ROUTES.find((route) => route.path === "/");
    expect(pageNode(homeGraph("nl")).dateModified).toBe(home?.lastModified);
    expect(pageNode(homeGraph("en")).dateModified).toBe(home?.lastModified);
  });
});
