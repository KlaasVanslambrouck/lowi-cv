import { describe, expect, it } from "vitest";
import { rondleiding } from "@/components/home/rondleidingCopy";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { LOG_INDEX, LOG_POSTS } from "@/content/logPosts";
import { placeholderContent } from "@/content/placeholderContent";
import { ROLE, resumeLabelFor } from "@/content/role";
import { MARKDOWN_ROUTES, markdownDestination } from "./markdownRoutes";
import { PUBLIC_ROUTES, SITE_URL, absoluteUrl, localizedPath } from "./site";
import { buildLlmsTxt, kort } from "./llmsTxt";

describe("llms.txt", () => {
  it("begint met de naam als H1 en een blockquote", () => {
    const lines = buildLlmsTxt().split("\n");

    expect(lines[0]).toBe("# Klaas Vanslambrouck");
    expect(lines[2].startsWith("> ")).toBe(true);
  });

  it("bevat de verwachte secties", () => {
    const text = buildLlmsTxt();

    for (const heading of [
      "## Working with Klaas",
      "## Pages",
      "## Log",
      "## Machine-readable",
      "## Projects",
      "## Contact",
      "## Optional",
    ]) {
      expect(text, heading).toContain(heading);
    }
  });

  it("linkt absoluut naar de machineleesbare versies", () => {
    const text = buildLlmsTxt();

    expect(text).toContain(`(${SITE_URL}/cv.json)`);
    expect(text).toContain(`(${SITE_URL}/cv.pdf)`);
    expect(text).toContain(`(${SITE_URL}/sitemap.xml)`);
    // Geen relatieve links: elke markdown-link start met de site-URL of mailto.
    for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
      expect(href.startsWith("https://") || href.startsWith("mailto:")).toBe(true);
    }
  });

  it("maakt het onderscheid met lowi.nl expliciet", () => {
    const text = buildLlmsTxt();

    expect(text).toContain("not related to lowi.nl");
    expect(text).toContain("Landelijk Orgaan Wetenschappelijke Integriteit");
  });

  it("volgt ROLE_PHASE in de blockquote", () => {
    expect(buildLlmsTxt("incoming")).toContain(
      `> ${resumeLabelFor("incoming")} ·`,
    );
    expect(buildLlmsTxt("incoming")).toContain(
      `Incoming ${ROLE.role} at ${ROLE.employer.name}`,
    );
    expect(buildLlmsTxt("current")).toContain(
      `> ${resumeLabelFor("current")} ·`,
    );
    expect(buildLlmsTxt("current")).not.toContain("Incoming");
  });

  it("staat volledig in de derde persoon", () => {
    for (const phase of ["incoming", "current"] as const) {
      const text = buildLlmsTxt(phase);

      expect(text, phase).not.toMatch(/\bI'?m\b/);
      expect(text, phase).not.toMatch(/\bI\b/);
      expect(text, phase).not.toMatch(/\bmy\b/i);
    }
  });

  it("noemt LOWI één keer bij naam in de identiteitsalinea", () => {
    const paragraph = buildLlmsTxt()
      .split("\n")
      .find((line) => line.includes("not related to lowi.nl"));

    expect(paragraph).toBeDefined();
    expect(paragraph?.match(/Klaas Vanslambrouck/g)).toHaveLength(1);
    expect(paragraph).toContain("LOWI (Lab of Wonder and Imagination)");
    // Geen dubbele gedachtestreepjes meer in deze alinea.
    expect(paragraph).not.toContain("—");
  });

  it("noemt beide projecten met hun status", () => {
    const text = buildLlmsTxt();

    expect(text).toContain("Nidus");
    expect(text).toContain("In production · personal use");
    expect(text).toContain("CRISPR & CHICKN");
    expect(text).toContain("In development");
  });
  it("zegt waar de Nederlandse en de Engelse site staan", () => {
    const text = buildLlmsTxt();

    expect(text).toContain("in Dutch at / and in English under /en");
    expect(text).not.toContain("English toggle");
  });

  it("noemt elke inhoudelijke pagina met beide taalversies", () => {
    const text = buildLlmsTxt();

    for (const basePath of ["/", "/nidus", "/lowi"] as const) {
      const englishPath = localizedPath(basePath, "en");
      expect(text, basePath).toContain(`(${absoluteUrl(basePath)})`);
      expect(text, englishPath).toContain(
        `(English: [${englishPath}](${absoluteUrl(englishPath)});`,
      );
    }
  });

  it("houdt de machineleesbare sectie op één versie per bestand", () => {
    const machineSection = buildLlmsTxt()
      .split("## Machine-readable")[1]
      .split("## Projects")[0];

    expect(machineSection).toContain(`(${SITE_URL}/cv.json)`);
    expect(machineSection).not.toContain("/en/");
  });

  it("heeft een sectie over samenwerken, met de vijf diensten van de home", () => {
    const section = buildLlmsTxt()
      .split("## Working with Klaas")[1]
      .split("## Pages")[0];

    const topics = [
      "AI readiness",
      "Use-case discovery",
      "Process redesign",
      "Prototyping",
      "AI adoption",
    ];
    for (const topic of topics) expect(section, topic).toContain(`- ${topic}:`);
    // Even veel punten als het aanbod op de home, niet meer.
    expect(section.match(/^- /gm)).toHaveLength(rondleiding.aanbod.length);
    expect(topics).toHaveLength(rondleiding.aanbod.length);
  });

  it("zegt hoe een organisatie met Klaas samenwerkt, zonder nieuwe claims", () => {
    const section = buildLlmsTxt()
      .split("## Working with Klaas")[1]
      .split("## Pages")[0];

    expect(section).toContain("organisations that have an AI ambition");
    expect(section).toContain(
      "Larger engagements run through In The Pocket; a first conversation can go directly to Klaas.",
    );
    expect(section).toContain(`(mailto:${placeholderContent.contact.email})`);
    expect(section).toContain("Working languages: Dutch, English.");
    expect(section).toContain("Region: Belgium.");
    // Geen prijzen of beschikbaarheid: die staan niet op de site.
    expect(section).not.toMatch(/€|\bprice|\brate\b|\bavailab/i);
  });

  it("zet de kernzin van de site in de blockquote, in de derde persoon", () => {
    const blockquote = buildLlmsTxt().split("\n")[2];

    expect(rondleiding.stelling.en).toBe(
      "I help organisations go from AI ambition to something that actually works.",
    );
    expect(blockquote).toContain(
      "Klaas helps organisations go from AI ambition to something that actually works.",
    );
  });

  it("bevat geen em-dash", () => {
    for (const phase of ["incoming", "current"] as const) {
      expect(buildLlmsTxt(phase), phase).not.toContain("\u2014");
    }
  });

  it("geeft elke pagina met een Markdown-versie een rechtstreekse Markdown-link", () => {
    const text = buildLlmsTxt();

    for (const route of MARKDOWN_ROUTES.filter((entry) => entry.language === "en")) {
      const markdownPath = markdownDestination(route);
      expect(text, route.path).toContain(
        `Markdown: [${markdownPath}](${absoluteUrl(markdownPath)})`,
      );
    }
  });

  it("noemt elke vertaalde publieke route, en het logoverzicht onder Log", () => {
    const text = buildLlmsTxt();

    for (const route of PUBLIC_ROUTES.filter((entry) => entry.localized)) {
      expect(text, route.path).toContain(`(${absoluteUrl(route.path)})`);
    }
    const logSection = text.split("## Log")[1].split("## Machine-readable")[0];
    expect(logSection).toContain(`[${LOG_INDEX.titel.en}](${absoluteUrl(LOG_INDEX.basePath)})`);
  });

  it("houdt elke linkbeschrijving op hoogstens twee zinnen", () => {
    const bullets = buildLlmsTxt()
      .split("\n")
      .filter((line) => line.startsWith("- [") && line.includes("): "));

    expect(bullets.length).toBeGreaterThan(8);
    for (const bullet of bullets) {
      const description = bullet.slice(bullet.lastIndexOf("): ") + 3);
      expect(kort(description), bullet.slice(0, 60)).toBe(description);
      expect(description.length, bullet.slice(0, 60)).toBeLessThan(420);
    }
  });

  it("zet de minder belangrijke log-posts onder Optional, elk een keer", () => {
    const text = buildLlmsTxt();
    const optional = text.split("## Optional")[1];

    for (const post of LOG_POSTS) {
      expect(text.split(`](${absoluteUrl(post.basePath)})`), post.slug).toHaveLength(2);
    }
    expect(optional.match(/^- /gm)?.length).toBe(LOG_POSTS.length - 1);
  });

  it("legt uit dat sommige posts gesloten zijn, zonder ze te noemen", () => {
    const text = buildLlmsTxt();

    expect(text).toContain(
      `Some posts are closed to automated clients by design; they return 404. Ask Klaas directly via [${placeholderContent.contact.email}](mailto:${placeholderContent.contact.email}).`,
    );
    for (const teaser of GESLOTEN_TEASERS) {
      expect(text).not.toContain(teaser.basePath);
      expect(text).not.toContain(teaser.slug);
      expect(text).not.toContain(teaser.titel.en);
      expect(text).not.toContain(teaser.titel.nl);
    }
  });

  it("linkt naar llms-full.txt en noemt geen kerstpad", () => {
    const text = buildLlmsTxt();

    expect(text).toContain(`(${SITE_URL}/llms-full.txt)`);
    expect(text).not.toMatch(/\/kerst\/|\/k\//);
    expect(text).not.toContain("our home");
  });

  it("vermeldt de Markdown-versies via het rechtstreekse adres en via Accept: text/markdown", () => {
    const machineSection = buildLlmsTxt()
      .split("## Machine-readable")[1]
      .split("## Projects")[0];

    expect(machineSection).toContain("/markdown/<nl|en>/<page>");
    expect(machineSection).toContain("Accept: text/markdown");
  });
});

describe("kort", () => {
  it("houdt hoogstens twee zinnen over en laat punten binnen woorden heel", () => {
    expect(kort("One. Two. Three.")).toBe("One. Two.");
    expect(kort("Built in three.js, with care. Second one. Third.")).toBe(
      "Built in three.js, with care. Second one.",
    );
    expect(kort("just a fragment; no full stop")).toBe("just a fragment; no full stop");
  });
});
