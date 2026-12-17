import type { Metadata } from "next";
import { geslotenTeaser, type GeslotenSlug } from "@/content/gesloten/openbaar";
import { pageMetadata } from "@/lib/pageMetadata";
import type { Language } from "@/types/content";

// Metadata van een gesloten log-post: titel en zin uit de publieke teaser,
// en nergens indexeren of volgen. De proxy zet dezelfde regel als
// X-Robots-Tag (ook voor de RSC-payloads) en houdt bots helemaal buiten.
export function geslotenMetadata(slug: GeslotenSlug, language: Language): Metadata {
  const teaser = geslotenTeaser(slug);
  return {
    ...pageMetadata({
      basePath: teaser.basePath,
      language,
      title: teaser.titel[language],
      description: teaser.samenvatting[language],
      ogType: "article",
    }),
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
    },
  };
}
