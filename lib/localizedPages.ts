import type { Metadata } from "next";
import { LOG_INDEX, LOG_POSTS, logPost, type LogSlug } from "@/content/logPosts";
import { lowiCelMeta } from "@/content/lowiCellContent";
import { nidusCaseStudy } from "@/content/nidusCaseStudy";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { siteDescriptionFor } from "@/content/role";
import { logDatums } from "@/lib/logDatums";
import { pageMetadata } from "@/lib/pageMetadata";
import type { PageLocation } from "@/lib/site";
import type { Language, PageMetaCopy } from "@/types/content";

// Definitie van elke pagina die in twee talen bestaat: waar ze staat en welke
// metadata ze krijgt. Los van de route-componenten (geen JSX, geen CSS), zodat
// de tests dit kunnen importeren en de paginabestanden, de route-componenten
// en de tests dezelfde bron gebruiken.

export function homePage(language: Language): PageLocation {
  return { basePath: "/", language };
}

export function nidusPage(language: Language): PageLocation {
  return { basePath: "/nidus", language };
}

export function lowiPage(language: Language): PageLocation {
  return { basePath: "/lowi", language };
}

// De titel komt van de root layout (siteTitleFor), zodat de titeltemplate
// "%s | Klaas Vanslambrouck" hem niet nog eens aanvult.
export function homeMetadata(language: Language): Metadata {
  return pageMetadata({
    ...homePage(language),
    description: siteDescriptionFor(language),
    ogType: "profile",
  });
}

function caseStudyMetadata(page: PageLocation, copy: PageMetaCopy): Metadata {
  return pageMetadata({
    ...page,
    // Titel zonder naam: de template uit de root layout vult die aan.
    title: copy.title[page.language],
    description: copy.description[page.language],
    ogType: "article",
  });
}

export function nidusMetadata(language: Language): Metadata {
  return caseStudyMetadata(nidusPage(language), nidusCaseStudy.meta);
}

export function lowiMetadata(language: Language): Metadata {
  return caseStudyMetadata(lowiPage(language), lowiCelMeta);
}

export function oudenaardePage(language: Language): PageLocation {
  return { basePath: OUDENAARDE_1550.basePath, language };
}

export function oudenaardeMetadata(language: Language): Metadata {
  return caseStudyMetadata(oudenaardePage(language), {
    title: { nl: "Oudenaarde 1550, een wandelbare 3D-wereld", en: "Oudenaarde 1550, a walkable 3D world" },
    description: OUDENAARDE_1550.samenvatting,
  });
}

export function logPostPage(slug: LogSlug, language: Language): PageLocation {
  return { basePath: logPost(slug).basePath, language };
}

// Een log-post: titel en description uit content/logPosts.ts. Zodra de post
// een volledige datum heeft, komen article:published_time en
// article:modified_time erbij (zelfde datums als de BlogPosting in de JSON-LD).
export function logPostMetadata(slug: LogSlug, language: Language): Metadata {
  const post = logPost(slug);
  const metadata = caseStudyMetadata(logPostPage(slug, language), {
    title: post.titel,
    description: post.samenvatting,
  });
  const datums = logDatums(post);
  if (!datums.exact) return metadata;

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: datums.gepubliceerd,
      ...(datums.bijgewerkt ? { modifiedTime: datums.bijgewerkt } : {}),
    },
  };
}

// Het logoverzicht (/log): titel en description uit LOG_INDEX.
export function logIndexPage(language: Language): PageLocation {
  return { basePath: LOG_INDEX.basePath, language };
}

export function logIndexMetadata(language: Language): Metadata {
  return caseStudyMetadata(logIndexPage(language), {
    title: LOG_INDEX.titel,
    description: LOG_INDEX.samenvatting,
  });
}

// Alle tweetalige pagina's, voor de tests. PUBLIC_ROUTES (sitemap) en deze
// lijst moeten dezelfde paden bevatten; lib/localizedPages.test.ts bewaakt dat.
export const LOCALIZED_PAGES = [
  { basePath: "/", metadata: homeMetadata },
  { basePath: "/nidus", metadata: nidusMetadata },
  { basePath: "/lowi", metadata: lowiMetadata },
  { basePath: OUDENAARDE_1550.basePath, metadata: oudenaardeMetadata },
  { basePath: LOG_INDEX.basePath, metadata: logIndexMetadata },
  ...LOG_POSTS.map((post) => ({
    basePath: post.basePath,
    metadata: (language: Language) => logPostMetadata(post.slug, language),
  })),
] as const satisfies readonly {
  basePath: `/${string}`;
  metadata: (language: Language) => Metadata;
}[];
