import type { MetadataRoute } from "next";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { SITE_URL } from "@/lib/site";

// Interne routes: beheer-login + dashboard en de API-route handlers. Plus de
// gesloten log-posts (content/gesloten): enkel voor mensen, in geen enkele
// index of AI. Bots krijgen er ook een 404 (proxy.ts); dit is de beleefde vraag.
const DISALLOWED_PATHS = [
  "/beheer",
  "/api/",
  ...GESLOTEN_TEASERS.flatMap(({ basePath }) => [basePath, `/en${basePath}`]),
];

// Zoekmachines en AI-crawlers die expliciet toegelaten worden.
const EXPLICITLY_ALLOWED_BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Amazonbot",
  "DuckAssistBot",
  "MistralAI-User",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOWED_PATHS },
      // Een crawler volgt enkel de meest specifieke groep die op hem past en
      // negeert dan "*". Daarom herhaalt elke groep de disallow-regels.
      ...EXPLICITLY_ALLOWED_BOTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: DISALLOWED_PATHS,
      })),
    ],
    // Geen "host": dat is geen standaard-directive (enkel Yandex las ze ooit).
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
