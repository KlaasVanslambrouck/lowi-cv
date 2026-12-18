import { markdownFor, notFoundMarkdown } from "@/lib/markdownPages";
import { MARKDOWN_ROUTES } from "@/lib/markdownRoutes";
import { absoluteUrl } from "@/lib/site";

// Markdown-versie van een pagina, op twee manieren bereikbaar: rechtstreeks
// op dit adres (elke HTML-pagina linkt ernaar met rel="alternate", en llms.txt
// ook), of via next.config.ts, dat de pagina's uit MARKDOWN_ROUTES hierheen
// herschrijft wanneer de Accept-header text/markdown noemt. Statisch: de
// inhoud komt volledig uit de content, dus alle varianten worden tijdens de
// build gegenereerd.
export const dynamic = "force-static";
// Enkel de pagina's uit MARKDOWN_ROUTES bestaan. Een ander pad onder
// /markdown/ stuurt next.config.ts naar app/markdown/missing (Markdown-404).
export const dynamicParams = false;

export function generateStaticParams() {
  return MARKDOWN_ROUTES.map(({ language, slug }) => ({ language, page: slug }));
}

interface MarkdownRouteContext {
  params: Promise<{ language: string; page: string }>;
}

export async function GET(_request: Request, { params }: MarkdownRouteContext) {
  const { language, page } = await params;
  const route = MARKDOWN_ROUTES.find(
    (candidate) => candidate.language === language && candidate.slug === page,
  );

  if (!route) {
    // Vangnet: normaal komt een onbekend pad hier niet (zie dynamicParams).
    // Zelfde antwoord als app/markdown/missing: wie Markdown vraagt, krijgt
    // ook de 404 als Markdown, met de weg naar wat wel bestaat.
    return new Response(notFoundMarkdown(), {
      status: 404,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  return new Response(markdownFor(route.slug, route.language), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // De body hangt af van de Accept-header: een gedeelde cache mag deze
      // Markdown niet aan een browser geven (of omgekeerd).
      Vary: "Accept",
      // De HTML-pagina blijft de canonieke versie; zoekmachines indexeren de
      // Markdown niet als dubbele inhoud.
      Link: `<${absoluteUrl(route.path)}>; rel="canonical"`,
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, s-maxage=86400",
    },
  });
}
