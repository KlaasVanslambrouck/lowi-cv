import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CV_LAST_MODIFIED,
  PUBLIC_ROUTES,
  ROUTE_SOURCES,
  SITE_URL,
  absoluteUrl,
  basePathOf,
  isLocalizedPath,
  languageOfPath,
  localizedPath,
} from "@/lib/site";

describe("localizedPath", () => {
  it("laat Nederlandse paden ongemoeid", () => {
    expect(localizedPath("/", "nl")).toBe("/");
    expect(localizedPath("/nidus", "nl")).toBe("/nidus");
    expect(localizedPath("/#projects", "nl")).toBe("/#projects");
  });

  it("zet Engelse paden onder /en", () => {
    expect(localizedPath("/nidus", "en")).toBe("/en/nidus");
    expect(localizedPath("/lowi", "en")).toBe("/en/lowi");
    expect(localizedPath("/nidus#nidus-architectuur", "en")).toBe(
      "/en/nidus#nidus-architectuur",
    );
  });

  it("geeft de Engelse homepage zonder trailing slash", () => {
    expect(localizedPath("/", "en")).toBe("/en");
    expect(localizedPath("/#projects", "en")).toBe("/en#projects");
  });

  it("weigert externe en al geprefixte paden", () => {
    expect(() => localizedPath("https://example.com", "en")).toThrow();
    expect(() => localizedPath("/en/nidus", "en")).toThrow();
    expect(() => localizedPath("/en", "nl")).toThrow();
  });
});

describe("basePathOf", () => {
  it("haalt het /en-prefix weg", () => {
    expect(basePathOf("/en")).toBe("/");
    expect(basePathOf("/en/nidus")).toBe("/nidus");
    expect(basePathOf("/en/lowi")).toBe("/lowi");
  });

  it("laat Nederlandse paden ongemoeid", () => {
    expect(basePathOf("/")).toBe("/");
    expect(basePathOf("/nidus")).toBe("/nidus");
    expect(basePathOf("/beheer/dashboard")).toBe("/beheer/dashboard");
  });

  it("ziet een pad dat alleen met 'en' begint niet als Engels", () => {
    expect(basePathOf("/energie")).toBe("/energie");
  });

  it("vormt met localizedPath een heen-en-terug voor elke vertaalde route", () => {
    for (const route of PUBLIC_ROUTES.filter((entry) => entry.localized)) {
      for (const language of ["nl", "en"] as const) {
        expect(basePathOf(localizedPath(route.path, language))).toBe(route.path);
      }
    }
  });
});

describe("isLocalizedPath", () => {
  it("is waar voor de pagina's met een Engelse versie", () => {
    expect(isLocalizedPath("/")).toBe(true);
    expect(isLocalizedPath("/nidus")).toBe(true);
    expect(isLocalizedPath("/lowi")).toBe(true);
    expect(isLocalizedPath("/log")).toBe(true);
  });

  it("is onwaar voor NL-only routes en machinebestanden", () => {
    expect(isLocalizedPath("/beheer/dashboard")).toBe(false);
    expect(isLocalizedPath("/beheer")).toBe(false);
    expect(isLocalizedPath("/cv.json")).toBe(false);
    expect(isLocalizedPath("/cv.pdf")).toBe(false);
  });
});

describe("absoluteUrl", () => {
  it("geeft de homepage zonder trailing slash", () => {
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl(localizedPath("/", "en"))).toBe(`${SITE_URL}/en`);
  });

  it("plakt andere paden achter de basis-URL", () => {
    expect(absoluteUrl("/nidus")).toBe(`${SITE_URL}/nidus`);
    expect(absoluteUrl("nidus")).toBe(`${SITE_URL}/nidus`);
  });
});

describe("languageOfPath", () => {
  it("leidt de taal af uit het pad", () => {
    expect(languageOfPath("/")).toBe("nl");
    expect(languageOfPath("/nidus")).toBe("nl");
    expect(languageOfPath("/beheer/dashboard")).toBe("nl");
    expect(languageOfPath("/en")).toBe("en");
    expect(languageOfPath("/en/nidus")).toBe("en");
  });

  it("ziet een pad dat toevallig met 'en' begint als Nederlands", () => {
    expect(languageOfPath("/energie")).toBe("nl");
  });

  it("klopt voor elke gelokaliseerde route in beide talen", () => {
    for (const route of PUBLIC_ROUTES.filter((entry) => entry.localized)) {
      for (const language of ["nl", "en"] as const) {
        expect(languageOfPath(localizedPath(route.path, language))).toBe(language);
      }
    }
  });
});

describe("PUBLIC_ROUTES", () => {
  it("bevat het logoverzicht als vertaalde, maandelijkse route", () => {
    expect(PUBLIC_ROUTES.find((route) => route.path === "/log")).toMatchObject({
      localized: true,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  });

  it("heeft geldige datums die niet in de toekomst liggen", () => {
    // Een dag marge voor tijdzones: de datums zijn lokale kalenderdagen.
    const morgen = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    for (const route of PUBLIC_ROUTES) {
      expect(route.lastModified, route.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(route.lastModified <= morgen, route.path).toBe(true);
    }
    expect(CV_LAST_MODIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

// Bewaking van lastModified: een bronbestand van een route mag niet recenter
// gecommit zijn dan de datum in PUBLIC_ROUTES. Zo loopt lastmod in de sitemap
// (en dateModified in de JSON-LD) niet stil achter op de inhoud.
//
// De test slaat zichzelf over waar de git-historie ontbreekt of onvolledig is
// (geen git, geen repo, of een ondiepe clone zoals op Vercel en in CI): daar
// zou de laatste commitdatum niets zeggen.
function git(args: string[]): string | null {
  try {
    return execFileSync("git", args, {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 10_000,
    }).trim();
  } catch {
    return null;
  }
}

const historyAvailable =
  git(["rev-parse", "--is-inside-work-tree"]) === "true" &&
  git(["rev-parse", "--is-shallow-repository"]) === "false";

describe("ROUTE_SOURCES", () => {
  it("beschrijft elke vertaalde route en enkel bestaande paden", () => {
    const localized = PUBLIC_ROUTES.filter((route) => route.localized).map((route) => route.path);
    expect(Object.keys(ROUTE_SOURCES).sort()).toEqual([...localized].sort());

    for (const [route, sources] of Object.entries(ROUTE_SOURCES)) {
      expect(sources.length, route).toBeGreaterThan(0);
      for (const source of sources) {
        expect(existsSync(join(process.cwd(), source)), `${route}: ${source}`).toBe(true);
      }
    }
  });

  it.skipIf(!historyAvailable)(
    "geen bronbestand is recenter gecommit dan lastModified van zijn route",
    () => {
      const achter: string[] = [];

      for (const [path, sources] of Object.entries(ROUTE_SOURCES)) {
        const route = PUBLIC_ROUTES.find((entry) => entry.path === path);
        for (const source of sources) {
          // %cs = commitdatum als YYYY-MM-DD; leeg voor een bestand dat nog
          // niet gecommit is.
          const committed = git(["log", "-1", "--format=%cs", "--", source]);
          if (!committed || !route) continue;
          if (committed > route.lastModified) {
            achter.push(
              `${path}: ${source} is gecommit op ${committed}, lastModified staat op ${route.lastModified}`,
            );
          }
        }
      }

      // Faalt dit: werk lastModified in lib/site.ts bij (en draai daarna
      // `npm run indexnow`, zie AGENTS.md).
      expect(achter).toEqual([]);
    },
  );
});
