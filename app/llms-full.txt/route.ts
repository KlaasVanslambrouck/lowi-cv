import { llmsFullText } from "@/lib/markdownPages";
import { absoluteUrl } from "@/lib/site";

// Alle Engelse pagina's als Markdown in een bestand (conventie llms-full.txt),
// voor agents die de hele site in een keer willen lezen. Statisch, zoals
// /llms.txt: de inhoud komt volledig uit de content.
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullText(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400",
      // De pagina's zelf zijn de canonieke versie; dit bestand is een kopie.
      Link: `<${absoluteUrl("/llms.txt")}>; rel="describedby"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
