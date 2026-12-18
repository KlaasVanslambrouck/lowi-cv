import { localizedPath } from "@/lib/site";
import type { Language } from "@/types/content";

// Het publieke pad van een opengraph-image.tsx onder app/(nl) of app/(en)/en.
//
// Next plakt bij een metadatabestand in een route group een korte hash achter
// de bestandsnaam ("/nidus/opengraph-image-12uw6b"), zodat twee groups met
// hetzelfde pad niet botsen. Die hash is een djb2 van het mappad boven het
// bestand (next/dist/lib/metadata/get-metadata-route.js, getMetadataRouteSuffix).
// We rekenen hem hier na, zodat de JSON-LD naar dezelfde afbeelding kan wijzen
// als og:image. lib/ogImagePath.test.ts vergelijkt de uitkomst met de functie
// van Next zelf: wijzigt Next het algoritme, dan faalt die test.

const ROUTE_GROUP: Record<Language, string> = {
  nl: "/(nl)",
  en: "/(en)/en",
};

function djb2(text: string): number {
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(index)) & 0xffffffff;
  }
  return hash >>> 0;
}

// Het mappad zoals Next het ziet: "/(nl)/nidus", "/(en)/en/log/tweede-corrector".
export function ogImageAppDir(basePath: `/${string}`, language: Language): string {
  return `${ROUTE_GROUP[language]}${basePath === "/" ? "" : basePath}`;
}

export function ogImagePath(basePath: `/${string}`, language: Language): string {
  const suffix = djb2(ogImageAppDir(basePath, language)).toString(36).slice(0, 6);
  const pagePath = localizedPath(basePath, language);
  return `${pagePath === "/" ? "" : pagePath}/opengraph-image-${suffix}`;
}
