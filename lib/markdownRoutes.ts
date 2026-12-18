// Elke inhoudelijke pagina heeft een Markdown-versie, op twee manieren te
// bereiken:
//   1. rechtstreeks, op /markdown/<taal>/<slug> (markdownDestination). Dat is
//      een officieel adres: elke HTML-pagina noemt het in
//      <link rel="alternate" type="text/markdown"> (lib/pageMetadata.ts) en
//      llms.txt linkt ernaar. De meeste agent-fetchers kunnen geen
//      Accept-header kiezen; zo vinden ze de Markdown toch.
//   2. via content negotiation: een verzoek met "Accept: text/markdown" krijgt
//      op de URL van de pagina zelf de Markdown (rewrites in next.config.ts).
//   3. als leesbare alias: de URL van de pagina plus ".md" (markdownAlias),
//      voor agents die dat adres raden. Een rewrite naar adres 1, enkel voor
//      de routes in MARKDOWN_ROUTES: een pagina die daar niet staat (een
//      gesloten post) heeft dus ook geen alias.
// Browsers en zoekmachines sturen geen text/markdown mee en krijgen de HTML;
// de Markdown-respons draagt X-Robots-Tag: noindex en een canonical naar de
// HTML-pagina, zodat ze niet als dubbele inhoud geindexeerd wordt.
//
// GEEN "@/"-imports in dit bestand: next.config.ts importeert het, en de
// config wordt buiten de gewone padresolutie geladen. De paden staan hier dus
// uitgeschreven; lib/markdownRoutes.test.ts bewaakt dat ze gelijk blijven aan
// PUBLIC_ROUTES en localizedPath() uit lib/site.ts.

export type MarkdownPageSlug =
  | "home"
  | "nidus"
  | "lowi"
  | "lowi-oudenaarde-1550"
  | "log"
  | "log-tweede-corrector"
  | "log-agents-in-het-lab"
  | "log-een-kerst-in-wol";
export type MarkdownLanguage = "nl" | "en";

export interface MarkdownRoute {
  /** Publieke URL van de HTML-pagina. */
  path: `/${string}`;
  /** NL-basispad, zoals in PUBLIC_ROUTES. */
  basePath: `/${string}`;
  language: MarkdownLanguage;
  slug: MarkdownPageSlug;
}

export const MARKDOWN_ROUTES: readonly MarkdownRoute[] = [
  { path: "/", basePath: "/", language: "nl", slug: "home" },
  { path: "/en", basePath: "/", language: "en", slug: "home" },
  { path: "/nidus", basePath: "/nidus", language: "nl", slug: "nidus" },
  { path: "/en/nidus", basePath: "/nidus", language: "en", slug: "nidus" },
  { path: "/lowi", basePath: "/lowi", language: "nl", slug: "lowi" },
  { path: "/en/lowi", basePath: "/lowi", language: "en", slug: "lowi" },
  { path: "/lowi/oudenaarde-1550", basePath: "/lowi/oudenaarde-1550", language: "nl", slug: "lowi-oudenaarde-1550" },
  { path: "/en/lowi/oudenaarde-1550", basePath: "/lowi/oudenaarde-1550", language: "en", slug: "lowi-oudenaarde-1550" },
  { path: "/log", basePath: "/log", language: "nl", slug: "log" },
  { path: "/en/log", basePath: "/log", language: "en", slug: "log" },
  { path: "/log/tweede-corrector", basePath: "/log/tweede-corrector", language: "nl", slug: "log-tweede-corrector" },
  { path: "/en/log/tweede-corrector", basePath: "/log/tweede-corrector", language: "en", slug: "log-tweede-corrector" },
  { path: "/log/agents-in-het-lab", basePath: "/log/agents-in-het-lab", language: "nl", slug: "log-agents-in-het-lab" },
  { path: "/en/log/agents-in-het-lab", basePath: "/log/agents-in-het-lab", language: "en", slug: "log-agents-in-het-lab" },
  { path: "/log/een-kerst-in-wol", basePath: "/log/een-kerst-in-wol", language: "nl", slug: "log-een-kerst-in-wol" },
  { path: "/en/log/een-kerst-in-wol", basePath: "/log/een-kerst-in-wol", language: "en", slug: "log-een-kerst-in-wol" },
];

// Het rechtstreekse adres van de Markdown-versie (route handler onder
// app/markdown). Officieel en gelinkt, zie bovenaan.
export function markdownDestination(route: MarkdownRoute): string {
  return `/markdown/${route.language}/${route.slug}`;
}

// De leesbare alias: /nidus.md, /en/log/tweede-corrector.md, /en.md. De home
// heeft geen bestandsnaam om ".md" achter te zetten en krijgt /index.md.
export function markdownAlias(route: MarkdownRoute): string {
  return route.path === "/" ? "/index.md" : `${route.path}.md`;
}

// De Markdown-route van een pagina, of undefined als ze er geen heeft.
export function markdownRouteFor(
  basePath: string,
  language: MarkdownLanguage,
): MarkdownRoute | undefined {
  return MARKDOWN_ROUTES.find(
    (route) => route.basePath === basePath && route.language === language,
  );
}

export const MARKDOWN_NOT_FOUND_PATH = "/markdown/missing";

// Regex-alternatieven voor alles wat onder /markdown/ wel bestaat:
// "nl/home$|en/home$|…|missing$". next.config.ts stuurt elk ander pad onder
// /markdown/ naar de Markdown-404.
export const MARKDOWN_KNOWN_PATHS = [
  ...MARKDOWN_ROUTES.map((route) => `${route.language}/${route.slug}$`),
  "missing$",
].join("|");

// Zelfde patroon als de content-negotiation-guide in de Next-docs: elke
// Accept-header die text/markdown noemt, ongeacht q-waarden. Een agent die
// Markdown vraagt, wil Markdown; een browser noemt text/markdown nooit.
export const MARKDOWN_ACCEPT_CONDITION = {
  type: "header",
  key: "accept",
  value: "(.*)text/markdown(.*)",
} as const;
