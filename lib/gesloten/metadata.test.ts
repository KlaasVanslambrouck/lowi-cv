import { describe, expect, it } from "vitest";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { geslotenMetadata } from "@/lib/gesloten/metadata";
import type { Language } from "@/types/content";

// De <head> van een gesloten post mag enkel de publieke teaser bevatten: de
// titel en die ene zin. De opengraph-afbeelding erft ze van het logoverzicht
// (lib/localizedPages.test.ts bewaakt dat ze geen eigen bestand heeft).

const LANGUAGES: Language[] = ["nl", "en"];

describe("geslotenMetadata", () => {
  it.each(GESLOTEN_TEASERS.flatMap((teaser) => LANGUAGES.map((language) => [teaser, language] as const)))(
    "%o in het %s toont enkel de teaser",
    (teaser, language) => {
      const metadata = geslotenMetadata(teaser.slug, language);

      expect(metadata.description).toBe(teaser.samenvatting[language]);
      expect(JSON.stringify(metadata.title)).toContain(teaser.titel[language]);
      // Geen eigen afbeelding en geen trefwoorden: daar zou inhoud in kunnen sluipen.
      expect(metadata.openGraph?.images).toBeUndefined();
      expect(metadata.twitter?.images).toBeUndefined();
      expect(metadata.keywords).toBeUndefined();
    },
  );

  it("verwijst niet naar een Markdown-versie en vraagt nergens om indexering", () => {
    for (const teaser of GESLOTEN_TEASERS) {
      for (const language of LANGUAGES) {
        const metadata = geslotenMetadata(teaser.slug, language);

        expect(metadata.alternates?.types).toBeUndefined();
        expect(metadata.robots).toMatchObject({ index: false, follow: false });
      }
    }
  });
});
