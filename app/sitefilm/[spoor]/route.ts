import { notFound } from "next/navigation";
import { sitefilmVtt } from "@/lib/sitefilm";
import type { Language } from "@/types/content";

// /sitefilm/en.vtt en /sitefilm/nl.vtt: de ondertitels van de sitefilm, uit
// content/sitefilm.ts. Op de eigen origin, want een <track> van een andere
// origin vraagt CORS. Statisch: één keer gegenereerd tijdens de build.
export const dynamic = "force-static";
export const dynamicParams = false;

const SPOREN: Record<string, Language> = { "en.vtt": "en", "nl.vtt": "nl" };

export function generateStaticParams() {
  return Object.keys(SPOREN).map((spoor) => ({ spoor }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ spoor: string }> }) {
  const taal = SPOREN[(await params).spoor];
  if (!taal) notFound();

  return new Response(sitefilmVtt(taal), {
    headers: {
      "Content-Type": "text/vtt; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400",
      // hulpbestand bij de film, geen pagina om te vinden
      "X-Robots-Tag": "noindex",
    },
  });
}
