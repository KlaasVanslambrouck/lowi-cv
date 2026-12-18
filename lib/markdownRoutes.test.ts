import { describe, expect, it } from "vitest";
import { isGeslotenPad } from "@/content/gesloten/openbaar";
import {
  MARKDOWN_KNOWN_PATHS,
  MARKDOWN_NOT_FOUND_PATH,
  MARKDOWN_ROUTES,
  markdownAlias,
  markdownDestination,
  markdownRouteFor,
} from "./markdownRoutes";
import { PUBLIC_ROUTES, localizedPath } from "./site";

// lib/markdownRoutes.ts schrijft de paden uit (next.config.ts mag geen
// "@/"-imports volgen); deze tests houden ze gelijk aan lib/site.ts.
describe("MARKDOWN_ROUTES", () => {
  it("dekt elke vertaalde publieke pagina in beide talen", () => {
    const expected = PUBLIC_ROUTES.filter((route) => route.localized).flatMap(
      (route) => [localizedPath(route.path, "nl"), localizedPath(route.path, "en")],
    );

    expect(MARKDOWN_ROUTES.map((route) => route.path).sort()).toEqual(
      [...expected].sort(),
    );
  });

  it("path is localizedPath(basePath, language)", () => {
    for (const route of MARKDOWN_ROUTES) {
      expect(route.path).toBe(localizedPath(route.basePath, route.language));
    }
  });

  it("geeft elke route een eigen interne bestemming", () => {
    const destinations = MARKDOWN_ROUTES.map(markdownDestination);
    expect(new Set(destinations).size).toBe(destinations.length);
  });

  it("bevat het logoverzicht in beide talen, met slug 'log'", () => {
    expect(markdownRouteFor("/log", "nl")).toMatchObject({ path: "/log", slug: "log" });
    expect(markdownRouteFor("/log", "en")).toMatchObject({ path: "/en/log", slug: "log" });
    expect(markdownDestination(markdownRouteFor("/log", "en")!)).toBe("/markdown/en/log");
  });

  it("geen enkele route is een gesloten pad, ook het logoverzicht niet", () => {
    for (const route of MARKDOWN_ROUTES) {
      expect(isGeslotenPad(route.path), route.path).toBe(false);
      expect(isGeslotenPad(markdownDestination(route)), route.path).toBe(false);
    }
    expect(isGeslotenPad("/log")).toBe(false);
    expect(isGeslotenPad("/en/log")).toBe(false);
  });

  it("elke route heeft een eigen .md-alias, en geen enkele raakt een gesloten pad", () => {
    const aliassen = MARKDOWN_ROUTES.map(markdownAlias);

    expect(new Set(aliassen).size).toBe(MARKDOWN_ROUTES.length);
    expect(aliassen).toContain("/index.md");
    expect(aliassen).toContain("/en.md");
    expect(aliassen).toContain("/en/log/tweede-corrector.md");
    for (const alias of aliassen) {
      expect(alias.endsWith(".md"), alias).toBe(true);
      expect(isGeslotenPad(alias), alias).toBe(false);
    }
    // Het omgekeerde slot: het .md-adres van een gesloten post is een gesloten
    // pad (bots krijgen de 404 van proxy.ts) en staat niet bij de aliassen.
    expect(isGeslotenPad("/log/proces-in-kaart.md")).toBe(true);
    expect(aliassen).not.toContain("/log/proces-in-kaart.md");
    expect(aliassen).not.toContain("/en/log/proces-in-kaart.md");
  });

  it("markdownRouteFor geeft undefined voor een pagina zonder Markdown-versie", () => {
    expect(markdownRouteFor("/beheer", "nl")).toBeUndefined();
    expect(markdownRouteFor("/log/proces-in-kaart", "nl")).toBeUndefined();
  });
});

// next.config.ts stuurt elk pad onder /markdown/ dat niet bestaat naar de
// Markdown-404, met een negatieve lookahead op MARKDOWN_KNOWN_PATHS.
describe("MARKDOWN_KNOWN_PATHS", () => {
  const onbekend = new RegExp(`^/markdown/((?!${MARKDOWN_KNOWN_PATHS}).*)$`);

  it("laat elke bestaande Markdown-route en de 404-route zelf met rust", () => {
    for (const route of MARKDOWN_ROUTES) {
      expect(onbekend.test(markdownDestination(route)), markdownDestination(route)).toBe(false);
    }
    expect(onbekend.test(MARKDOWN_NOT_FOUND_PATH)).toBe(false);
  });

  it("vangt een onbekende taal, een onbekende pagina en diepere paden", () => {
    for (const pad of [
      "/markdown/de/home",
      "/markdown/nl/bestaat-niet",
      "/markdown/nl/home/extra",
      "/markdown/nl/homepage",
      "/markdown/nl",
      "/markdown/missing/x",
    ]) {
      expect(onbekend.test(pad), pad).toBe(true);
    }
  });
});
