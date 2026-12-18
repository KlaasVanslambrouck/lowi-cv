import type { Metadata } from "next";
import { FONT_CLASS_NAMES } from "@/components/RootDocument";
import SiteNotFound, { NOT_FOUND_TITLE } from "@/components/SiteNotFound";
import "./globals.css";

// 404 voor URL's die op geen enkele route passen. Nodig omdat er twee root
// layouts zijn (app/(nl) en app/(en)/en) en dus geen gedeelde layout om een
// not-found in te renderen. Rendert buiten de layouts: fonts en globale CSS
// worden hier zelf geladen. De taal en het thema zet het inline script in
// SiteNotFound (suppressHydrationWarning: het past <html> aan). Vereist experimental.globalNotFound in next.config.ts.
// Agents die text/markdown vragen, krijgen in de plaats app/markdown/missing
// (fallback-rewrite in next.config.ts).
export const metadata: Metadata = {
  // Geen robots-veld: Next zet zelf noindex op een 404.
  title: NOT_FOUND_TITLE,
};

export default function GlobalNotFound() {
  return (
    <html lang="nl" className={FONT_CLASS_NAMES} suppressHydrationWarning>
      <body>
        <SiteNotFound />
      </body>
    </html>
  );
}
