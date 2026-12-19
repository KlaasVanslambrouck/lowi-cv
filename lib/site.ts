import type { MetadataRoute } from "next";
import type { Language } from "@/types/content";

// Canonieke basis-URL van de publieke site. Bron is NEXT_PUBLIC_SITE_URL;
// NEXT_PUBLIC_-waarden worden tijdens de build ingelijnd, dus een wijziging
// vraagt een nieuwe build. Zonder waarde valt de site terug op Vercel.
const FALLBACK_SITE_URL = "https://lowiklaasvanslambrouck.vercel.app";

type SitemapEntry = MetadataRoute.Sitemap[number];

export type ChangeFrequency = NonNullable<SitemapEntry["changeFrequency"]>;

// ISO 8601-datum (YYYY-MM-DD), bv. "2026-09-16".
export type IsoDate = `${number}-${number}-${number}`;

export interface PublicRoute {
  path: `/${string}`;
  changeFrequency: ChangeFrequency;
  /** Relatief gewicht tussen 0 en 1. */
  priority: number;
  /**
   * Datum van de laatste inhoudelijke wijziging. Handmatig bijgehouden;
   * lib/site.test.ts faalt wanneer een bronbestand van de route recenter
   * gecommit is dan deze datum (ROUTE_SOURCES hieronder).
   */
  lastModified: IsoDate;
  /** true = er bestaat ook een Engelse versie onder /en (zie localizedPath). */
  localized: boolean;
}

function normalizeSiteUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return FALLBACK_SITE_URL;

  // Protocol is optioneel in de env var: "example.com" → "https://example.com".
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    // Bewust hard falen: een foute canonieke URL mag niet stil in de build belanden.
    throw new Error(`NEXT_PUBLIC_SITE_URL is geen geldige URL: "${trimmed}"`);
  }

  // Query en hash horen niet in een basis-URL; trailing slashes weg.
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const SITE_NAME = "Klaas Vanslambrouck";

// IndexNow-sleutel (32 tekens, [a-f0-9]). Moet identiek zijn aan de
// bestandsnaam én de inhoud van public/<sleutel>.txt: zoekmachines halen dat
// bestand op om te controleren dat een ping van de eigenaar van het domein komt.
// Niet geheim: het bewijst alleen controle over het domein en staat hoe dan ook
// publiek op de site.
export const INDEXNOW_KEY = "167e8c9f936b77cbb623005b267df08e";

// Laatste inhoudelijke wijziging aan de CV-gegevens zelf (loopbaan, opleiding,
// vaardigheden, contact, samenvatting en projecten in /cv.json); gedeeld door
// /cv.json (meta.lastModified) en de sitemap. Handmatig bijhouden, los van de
// datum van de pagina's.
export const CV_LAST_MODIFIED: IsoDate = "2026-12-18";

// Maakt van een pad een absolute URL op SITE_URL: "/nidus" → "https://…/nidus".
// De homepage krijgt geen trailing slash, zodat canonical, JSON-LD en sitemap
// exact dezelfde URL noemen (Next schrijft de canonical ook zonder slash).
export function absoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;
}

// URL-prefix per taal: Nederlands staat op "/", Engels onder "/en".
const LANGUAGE_PREFIX: Record<Language, string> = {
  nl: "",
  en: "/en",
};

// Zet een Nederlands (ongeprefixt) intern pad om naar de gevraagde taal:
// "/" → "/en", "/#projects" → "/en#projects", "/nidus#x" → "/en/nidus#x".
// Verwacht altijd het NL-pad; een pad dat al met "/en" begint is een fout.
export function localizedPath(path: string, language: Language): string {
  if (!path.startsWith("/")) {
    throw new Error(`localizedPath verwacht een intern pad, kreeg "${path}"`);
  }
  if (/^\/en(?:[/#?]|$)/.test(path)) {
    throw new Error(`localizedPath verwacht het NL-pad, kreeg "${path}"`);
  }

  const prefix = LANGUAGE_PREFIX[language];
  if (prefix === "") return path;

  // Bij de homepage valt de losse "/" weg: "/en", niet "/en/".
  const rest = path.slice(1);
  const isHomePath = rest === "" || rest.startsWith("#") || rest.startsWith("?");
  return isHomePath ? `${prefix}${rest}` : `${prefix}${path}`;
}

// Omgekeerde richting van localizedPath: maakt van een pathname (zonder hash
// of query, zoals usePathname() hem geeft) het NL-basispad.
// "/en" → "/", "/en/nidus" → "/nidus", "/nidus" → "/nidus".
export function basePathOf(pathname: string): string {
  if (pathname === LANGUAGE_PREFIX.en) return "/";
  if (pathname.startsWith(`${LANGUAGE_PREFIX.en}/`)) {
    return pathname.slice(LANGUAGE_PREFIX.en.length);
  }
  return pathname;
}

// Taal van een pathname, afgeleid uit het pad zelf: "/en/nidus" → "en".
// Zo hoeft de taal nergens apart opgeslagen of gelogd te worden.
export function languageOfPath(pathname: string): Language {
  return basePathOf(pathname) === pathname ? "nl" : "en";
}

export function otherLanguage(language: Language): Language {
  return language === "nl" ? "en" : "nl";
}

// Waar een pagina staat en waar haar vertaling staat. Eén bron voor de
// canonical, de hreflang-links (lib/pageMetadata.ts) en de taalknop.
export interface PageLocation {
  /** NL-basispad van de pagina, bv. "/nidus". */
  basePath: `/${string}`;
  language: Language;
  /**
   * Pad van de vertaling, voor pagina's waar die geen simpele /en-prefix is
   * (bv. een blogpost met een eigen slug per taal).
   * Weggelaten: localizedPath(basePath, andere taal). null: geen vertaling.
   */
  alternateUrl?: string | null;
}

export interface PageLanguageLinks {
  /** Pad van de pagina zelf. */
  canonicalPath: string;
  /** Pad van de vertaling; null als die niet bestaat. */
  alternatePath: string | null;
  /** Pad per bestaande taalversie, inclusief de pagina zelf. */
  paths: Partial<Record<Language, string>>;
}

export function pageLanguageLinks(page: PageLocation): PageLanguageLinks {
  const canonicalPath = localizedPath(page.basePath, page.language);
  const alternatePath =
    page.alternateUrl === undefined
      ? localizedPath(page.basePath, otherLanguage(page.language))
      : page.alternateUrl;

  if (alternatePath !== null && !alternatePath.startsWith("/")) {
    throw new Error(`alternateUrl moet een intern pad zijn, kreeg "${alternatePath}"`);
  }

  const paths: Partial<Record<Language, string>> = {
    [page.language]: canonicalPath,
  };
  if (alternatePath !== null) {
    paths[otherLanguage(page.language)] = alternatePath;
  }

  return { canonicalPath, alternatePath, paths };
}

// Heeft dit NL-basispad een Engelse versie? Bron: PUBLIC_ROUTES.localized;
// bedoeld voor de sitemap. De taalknop leest de vertaling per pagina uit
// pageLanguageLinks. NL-only routes (/beheer/*) → false.
export function isLocalizedPath(basePath: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => route.localized && route.path === basePath,
  );
}

// Publieke, indexeerbare routes. /beheer en /api zijn intern.
//
// lastModified: bij elke inhoudelijke wijziging aan een pagina hier de datum
// bijwerken (en daarna `npm run indexnow` draaien, zie AGENTS.md). De sitemap
// en dateModified in de JSON-LD (lib/structuredData.ts) lezen deze tabel.
export const PUBLIC_ROUTES: readonly PublicRoute[] = [
  {
    path: "/",
    changeFrequency: "monthly",
    priority: 1,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    path: "/nidus",
    changeFrequency: "monthly",
    priority: 0.8,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    path: "/lowi",
    changeFrequency: "monthly",
    priority: 0.8,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    // Projectpagina van LOWI (content/oudenaarde1550.ts). De wereld zelf
    // (/lowi/oudenaarde-1550/wereld) is noindex en staat niet in de sitemap.
    path: "/lowi/oudenaarde-1550",
    changeFrequency: "monthly",
    priority: 0.7,
    lastModified: "2026-12-19",
    localized: true,
  },
  // De log (content/logPosts.ts). Paden uitgeschreven, zoals de rest van
  // deze lijst; lib/localizedPages.test.ts houdt ze gelijk aan LOG_POSTS.
  // Gesloten posts (content/gesloten) staan hier bewust niet.
  {
    // Het overzicht van de open log-posts (LOG_INDEX).
    path: "/log",
    changeFrequency: "monthly",
    priority: 0.6,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    path: "/log/tweede-corrector",
    changeFrequency: "yearly",
    priority: 0.6,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    path: "/log/agents-in-het-lab",
    changeFrequency: "yearly",
    priority: 0.6,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    path: "/log/een-kerst-in-wol",
    changeFrequency: "yearly",
    priority: 0.7,
    lastModified: "2026-12-18",
    localized: true,
  },
  {
    // PDF op het eigen domein. De route handler app/cv.pdf/route.ts haalt het
    // bestand op bij nidus-api (NIDUS_API_URL), die het bij elke aanvraag
    // genereert. Valt die dienst uit, dan geeft de handler de statische kopie
    // public/cv/Klaas-Vanslambrouck-CV.pdf als die bestaat, en anders een 503
    // met uitleg. Lokaal zonder NIDUS_API_URL is die 503 dus geen bug.
    // lastModified handmatig (CV_LAST_MODIFIED).
    path: "/cv.pdf",
    changeFrequency: "yearly",
    priority: 0.5,
    lastModified: CV_LAST_MODIFIED,
    // Machinebestanden hebben één versie, geen /en-variant.
    localized: false,
  },
  {
    // Machineleesbaar CV (JSON Resume) voor agents.
    path: "/cv.json",
    changeFrequency: "yearly",
    priority: 0.5,
    lastModified: CV_LAST_MODIFIED,
    localized: false,
  },
];

// Bronbestanden per route: de content en de componenten die bepalen wat er op
// de pagina staat. lib/site.test.ts vergelijkt de laatste commitdatum van
// elk pad met lastModified van de route, zodat een inhoudelijke wijziging de
// sitemap en dateModified niet stil kan voorbijlopen. Mappen tellen met alles
// eronder. Gedeelde bouwstenen (components/diorama, styles) staan er bewust
// niet in: een stijlwijziging is geen nieuwe inhoud.
export const ROUTE_SOURCES: Readonly<Record<string, readonly string[]>> = {
  "/": [
    "components/home/rondleidingCopy.ts",
    "content/placeholderContent.ts",
    "content/role.ts",
    "content/sitefilm.ts",
    "lib/experience.ts",
  ],
  "/nidus": ["content/nidusCaseStudy.ts", "components/nidus/nidusRedesignCopy.ts"],
  "/lowi": ["content/lowiCellContent.ts", "content/lowiCelTekst.ts"],
  "/lowi/oudenaarde-1550": ["content/oudenaarde1550.ts"],
  "/log": ["content/logPosts.ts", "content/kerstcase.ts"],
  "/log/tweede-corrector": ["content/logPosts.ts"],
  "/log/agents-in-het-lab": ["content/logPosts.ts"],
  "/log/een-kerst-in-wol": ["content/kerstcase.ts"],
};
