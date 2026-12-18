import type { NextConfig } from "next";
import {
  MARKDOWN_ACCEPT_CONDITION,
  MARKDOWN_KNOWN_PATHS,
  MARKDOWN_NOT_FOUND_PATH,
  MARKDOWN_ROUTES,
  markdownAlias,
  markdownDestination,
} from "./lib/markdownRoutes";
import { OUDENAARDE_WERELD_PAD, oudenaardeWereldRewrites } from "./lib/oudenaardeWereld";

// Zelfde voorwaarde voor HSTS en upgrade-insecure-requests: enkel waar de site
// zeker over https loopt. Op http://localhost zou upgrade-insecure-requests
// elke subresource naar https sturen en de dev-server breken.
const isHttpsOnly =
  process.env.VERCEL_ENV === "production" || process.env.ENABLE_HSTS === "true";

// Bewust geen script-src: de statische pagina's hebben inline scripts (thema,
// JSON-LD) en Next zet zelf inline bootstrap-scripts.
const contentSecurityPolicy = [
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  // Alle formulieren (beheer, kerstwensen, scorelijst) posten naar de site zelf.
  "form-action 'self'",
  ...(isHttpsOnly ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(self), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
  {
    // Een venster dat de site opent (of door de site geopend wordt) op een
    // andere origin krijgt geen verwijzing naar dit venster.
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
];

// Twee jaar, met subdomeinen en "preload" (beslissing van Klaas, 18/12): dat
// zijn de voorwaarden van hstspreload.org. De header alleen zet de site niet
// op de preload-lijst; aanmelden is een handmatige stap van Klaas (AGENTS.md).
if (isHttpsOnly) {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

// Voor het hele kerstproject: niet indexeren, niet tonen, niet bewaren, niet gebruiken voor AI.
const KERST_ROBOTS = "noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai";

const nextConfig: NextConfig = {
  // Drie.js-gerelateerde packages worden getranspileerd door Next zelf,
  // verdere configuratie is voor deze fase niet nodig.
  reactStrictMode: true,
  // Geen "X-Powered-By: Next.js" in de antwoorden.
  poweredByHeader: false,
  // AVIF eerst, WebP als terugval, voor alles wat via next/image loopt.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Geen dev-badge linksonder tijdens ontwikkelen/screenshots;
  // heeft geen effect op de productie-build.
  devIndicators: false,
  // Enkel voor `next dev`: laat een ander toestel op het lokale netwerk (bv. je
  // gsm via http://<ip-laptop>:3000) de dev-scripts laden. Standaard de private
  // netwerken; extra hostnamen komma-gescheiden in DEV_ORIGINS (.env.local).
  allowedDevOrigins: [
    "192.168.*.*",
    "10.*.*.*",
    ...(process.env.DEV_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? []),
  ],
  // De terugval van /cv.pdf (lib/cvPdf.ts) leest de statische kopie met
  // readFile. Het pad wordt tijdens het draaien samengesteld, dus de tracing
  // van Next ziet het niet: zonder deze regel zit het bestand op Vercel niet
  // bij de functie en valt de terugval stil door naar de 503.
  outputFileTracingIncludes: {
    "/cv.pdf": ["./public/cv/*.pdf"],
  },
  experimental: {
    // Twee root layouts (app/(nl) en app/(en)/en): de 404 voor onbekende URL's
    // komt uit app/global-not-found.tsx, want er is geen gedeelde layout.
    globalNotFound: true,
  },
  async rewrites() {
    // Content negotiation (lib/markdownRoutes.ts). beforeFiles, want de
    // HTML-pagina's zijn statische routes: een gewone (afterFiles) rewrite
    // komt pas aan bod nadat die al gematcht zijn, en zou dus nooit lopen.
    const markdownPages = MARKDOWN_ROUTES.map((route) => ({
      source: route.path,
      destination: markdownDestination(route),
      has: [MARKDOWN_ACCEPT_CONDITION],
    }));

    // De leesbare alias <pagina>.md, zonder Accept-header. Enkel voor de
    // routes uit de tabel; elk ander .md-adres blijft een gewone 404.
    const markdownAliases = MARKDOWN_ROUTES.map((route) => ({
      source: markdownAlias(route),
      destination: markdownDestination(route),
    }));

    // Een rechtstreeks opgevraagd Markdown-adres dat niet bestaat
    // (/markdown/de/home, /markdown/nl/bestaat-niet) krijgt de Markdown-404 in
    // plaats van de HTML-404. Als rewrite en niet in de route zelf, zodat een
    // willekeurig pad geen nieuwe statische pagina in de cache zet.
    const markdownUnknown = {
      source: `/markdown/:rest((?!${MARKDOWN_KNOWN_PATHS}).*)`,
      destination: MARKDOWN_NOT_FOUND_PATH,
    };

    // fallback loopt pas als geen enkele route of bestand past: precies de
    // URL's die anders de HTML-404 van app/global-not-found.tsx krijgen.
    const markdownNotFound = {
      source: "/:path*",
      destination: MARKDOWN_NOT_FOUND_PATH,
      has: [MARKDOWN_ACCEPT_CONDITION],
    };

    // /cv.pdf is geen rewrite meer maar een route handler (app/cv.pdf/route.ts):
    // die haalt het bestand op bij nidus-api en valt terug als die dienst
    // uitvalt.

    // Oudenaarde 1550 (LOWI): de wereld draait als apart Vercel-project (lib/oudenaardeWereld.ts).
    // Zonder OUDENAARDE_WERELD_URL bestaat het pad niet (404).
    const oudenaardeWereld = oudenaardeWereldRewrites(process.env.OUDENAARDE_WERELD_URL);

    return {
      beforeFiles: [...markdownPages, ...markdownAliases, markdownUnknown],
      afterFiles: oudenaardeWereld,
      fallback: [markdownNotFound],
    };
  },
  async redirects() {
    return [
      {
        // /cv was vroeger een duplicate van de homepage; redirect vangt
        // eventueel al gedeelde links op.
        source: "/cv",
        destination: "/",
        permanent: false,
      },
      // De oude proefcases onder /cases zijn nu log-posts. Eerst de
      // life-sciences-case, daarna vangt de algemene regel de rest op.
      {
        source: "/cases/biotech-case/:pad*",
        destination: "/log/agents-in-het-lab",
        permanent: true,
      },
      {
        source: "/cases/:pad*",
        destination: "/log/tweede-corrector",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Verborgen kerstspel-route: niet indexeren, geen referrer, nooit cachen.
      // Bots krijgen hier sowieso een 404 (proxy.ts, lib/kerstspel/bots.ts); de header is een
      // tweede slot voor wie zich als browser voordoet.
      {
        source: "/k/:path*",
        headers: [
          { key: "X-Robots-Tag", value: KERST_ROBOTS },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      // Verborgen kerstpagina (app/(kerst)): nooit indexeren, ook niet de
      // OG-afbeelding. Bewust NIET in robots.txt: een disallow-regel zou het
      // pad publiek maken. /kerst zelf bestaat niet (404).
      {
        source: "/kerst/:path*",
        headers: [{ key: "X-Robots-Tag", value: KERST_ROBOTS }],
      },
      // De wereld zelf is een canvas zonder leesbare inhoud: niet indexeren. De uitleg komt op een
      // gewone LOWI-pagina. Het project van de wereld stuurt dezelfde header; dit is een tweede slot.
      {
        source: `${OUDENAARDE_WERELD_PAD}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      // De statische kopie van de CV (public/cv) is ook rechtstreeks
      // opvraagbaar. Het adres voor mensen en machines blijft /cv.pdf.
      {
        source: "/cv/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      // Geen Vary: Accept voor de HTML-pagina's: Next overschrijft de Vary van
      // een app-pagina met zijn eigen RSC-waarden (build/templates/app-page.js,
      // res.setHeader). De Markdown-respons zet zelf Vary: Accept, en dat is de
      // richting die telt: een cache geeft Markdown dan nooit aan een browser.
    ];
  },
};

export default nextConfig;
