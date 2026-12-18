import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { MARKDOWN_ROUTES } from "./markdownRoutes";
import { ogImageAppDir, ogImagePath } from "./ogImagePath";

const require = createRequire(import.meta.url);

describe("ogImagePath", () => {
  it("geeft het pad dat Next voor /nidus en /en/nidus genereert", () => {
    // Gemeten in de HTML van de pagina's (og:image).
    expect(ogImagePath("/nidus", "nl")).toBe("/nidus/opengraph-image-12uw6b");
    expect(ogImagePath("/", "en")).toMatch(/^\/en\/opengraph-image-[a-z0-9]+$/);
    expect(ogImagePath("/", "nl")).toMatch(/^\/opengraph-image-[a-z0-9]+$/);
  });

  it("rekent dezelfde hash uit als Next zelf", () => {
    const { normalizeMetadataRoute } = require("next/dist/lib/metadata/get-metadata-route") as {
      normalizeMetadataRoute: (page: string) => string;
    };

    for (const route of MARKDOWN_ROUTES) {
      const dir = ogImageAppDir(route.basePath, route.language);
      // "/(nl)/nidus/opengraph-image-12uw6b/route"
      const bestand = normalizeMetadataRoute(`${dir}/opengraph-image`).split("/").at(-2);
      expect(bestand, dir).toMatch(/^opengraph-image-[a-z0-9]+$/);
      expect(ogImagePath(route.basePath, route.language).endsWith(`/${bestand}`), dir).toBe(true);
    }
  });
});
