import type { Bilingual } from "@/types/content";

// Het enige stuk van een gesloten log-post dat publiek in de repo en in de
// HTML van andere pagina's staat: het pad, de titel en één zin. Bewust
// algemeen: wie de methodiek wil lezen, moet als mens op de pagina komen.
// De rest staat versleuteld in content/gesloten/*.versleuteld.ts.

export type GeslotenSlug = "proces-in-kaart";

export interface GeslotenTeaser {
  slug: GeslotenSlug;
  basePath: `/log/${GeslotenSlug}`;
  titel: Bilingual;
  samenvatting: Bilingual;
}

export const GESLOTEN_TEASERS: readonly GeslotenTeaser[] = [
  {
    slug: "proces-in-kaart",
    basePath: "/log/proces-in-kaart",
    titel: {
      nl: "Een commercieel proces in kaart brengen met AI als werkpartner",
      en: "Mapping a commercial process with AI as a working partner",
    },
    samenvatting: {
      nl: "Zes weken, meerdere business units en één gedeeld proces: hoe we het aanpakten en wat AI daarin deed.",
      en: "Six weeks, several business units and one shared process: how we went about it and what AI did along the way.",
    },
  },
];

export function geslotenTeaser(slug: GeslotenSlug): GeslotenTeaser {
  const teaser = GESLOTEN_TEASERS.find((kandidaat) => kandidaat.slug === slug);
  if (!teaser) throw new Error(`Onbekende gesloten post: ${slug}`);
  return teaser;
}

/**
 * Een pagina van een gesloten post, in beide talen en met alles eronder
 * (RSC-payloads, .md-varianten): /log/<slug>… en /en/log/<slug>….
 * Bots krijgen hier een 404 (proxy.ts).
 */
export function isGeslotenPad(pathname: string): boolean {
  return GESLOTEN_TEASERS.some(({ basePath }) => {
    const pad = pathname.replace(/^\/en(?=\/)/, "");
    return pad === basePath || pad.startsWith(`${basePath}/`) || pad.startsWith(`${basePath}.`);
  });
}

/** X-Robots-Tag voor gesloten posts: niet indexeren, niet volgen, niet voor AI. */
export const GESLOTEN_ROBOTS = "noindex, nofollow, noarchive, nosnippet, noimageindex, notranslate, noai, noimageai";
