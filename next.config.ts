import type { NextConfig } from "next";
import {
  MARKDOWN_ACCEPT_CONDITION,
  MARKDOWN_NOT_FOUND_PATH,
  MARKDOWN_ROUTES,
  markdownDestination,
} from "./lib/markdownRoutes";
import { OUDENAARDE_WERELD_PAD, oudenaardeWereldRewrites } from "./lib/oudenaardeWereld";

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
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  },
];

if (
  process.env.VERCEL_ENV === "production" ||
  process.env.ENABLE_HSTS === "true"
) {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  });
}

// Server-side env var (géén NEXT_PUBLIC): de basis-URL van nidus-api wordt
// enkel in de rewrite gebruikt, dus ze hoeft niet in de browserbundel.
const nidusApiUrl = process.env.NIDUS_API_URL?.trim().replace(/\/+$/, "");

// Voor het hele kerstproject: niet indexeren, niet tonen, niet bewaren, niet gebruiken voor AI.
const KERST_ROBOTS = "noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai";

const nextConfig: NextConfig = {
  // Drie.js-gerelateerde packages worden getranspileerd door Next zelf,
  // verdere configuratie is voor deze fase niet nodig.
  reactStrictMode: true,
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

    // fallback loopt pas als geen enkele route of bestand past: precies de
    // URL's die anders de HTML-404 van app/global-not-found.tsx krijgen.
    const markdownNotFound = {
      source: "/:path*",
      destination: MARKDOWN_NOT_FOUND_PATH,
      has: [MARKDOWN_ACCEPT_CONDITION],
    };

    // /cv.pdf hoort bij het eigen domein; nidus-api genereert het bestand.
    // De upstream zet zelf Content-Type: application/pdf en
    // Content-Disposition: attachment; filename="Klaas-Vanslambrouck-CV.pdf".
    if (!nidusApiUrl) {
      console.warn(
        "NIDUS_API_URL ontbreekt — /cv.pdf wordt niet doorgestuurd en geeft 404.",
      );
    }
    const cvPdf = nidusApiUrl
      ? [
          {
            source: "/cv.pdf",
            destination: `${nidusApiUrl}/api/portfolio/cv-pdf`,
          },
        ]
      : [];

    // Oudenaarde 1550 (LOWI): de wereld draait als apart Vercel-project (lib/oudenaardeWereld.ts).
    // Zonder OUDENAARDE_WERELD_URL bestaat het pad niet (404).
    const oudenaardeWereld = oudenaardeWereldRewrites(process.env.OUDENAARDE_WERELD_URL);

    return {
      beforeFiles: markdownPages,
      afterFiles: [...cvPdf, ...oudenaardeWereld],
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
      // Geen Vary: Accept voor de HTML-pagina's: Next overschrijft de Vary van
      // een app-pagina met zijn eigen RSC-waarden (build/templates/app-page.js,
      // res.setHeader). De Markdown-respons zet zelf Vary: Accept, en dat is de
      // richting die telt: een cache geeft Markdown dan nooit aan een browser.
    ];
  },
};

export default nextConfig;
