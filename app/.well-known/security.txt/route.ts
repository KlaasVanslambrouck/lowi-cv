import { placeholderContent } from "@/content/placeholderContent";
import { absoluteUrl } from "@/lib/site";

// security.txt (RFC 9116): waar iemand een beveiligingsprobleem kan melden.
// Zelfde adres als het contact op de site; geen beloftes over reactietijd of
// beloningen (zie SECURITY.md voor de grenzen van de app zelf).
//
// Statisch: het bestand wordt bij elke build opnieuw gemaakt. Expires ligt
// een half jaar na de build, dus ruim binnen het jaar dat de RFC vraagt, en
// schuift bij elke deploy vanzelf op.
export const dynamic = "force-static";

const GELDIG_IN_DAGEN = 180;

export function GET() {
  const expires = new Date(Date.now() + GELDIG_IN_DAGEN * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);

  const body = [
    `Contact: mailto:${placeholderContent.contact.email}`,
    `Expires: ${expires.toISOString()}`,
    "Preferred-Languages: nl, en",
    `Canonical: ${absoluteUrl("/.well-known/security.txt")}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400",
    },
  });
}
