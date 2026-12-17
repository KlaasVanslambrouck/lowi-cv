import { notFound } from "next/navigation";
import { kerstCode } from "@/lib/kerst";
import { isKaartBeeld, KAART_BEELDEN } from "@/lib/kerstKaart";
import { haalKaartBeeld } from "@/lib/kerstKaartOpslag";

export const dynamic = "force-dynamic";

// /kerst/<code>/kaart/<beeld>: de voor- en binnenkant van de digitale kaart (webp of jpg). Ze
// tonen het gezin en staan daarom in de privébucket, niet in de repo: enkel wie de code heeft,
// krijgt ze. Klein genoeg (±170 kB) om zelf door te geven, zodat de browser ze kan bewaren
// (de URL draagt de versie, ?v01). Bots krijgen al een 404 in proxy.ts. Elke fout geeft dezelfde 404.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string; beeld: string }> }) {
  const { code, beeld } = await params;
  if (code !== kerstCode() || !isKaartBeeld(beeld)) notFound();

  const bytes = await haalKaartBeeld(beeld);
  if (!bytes) notFound();

  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": KAART_BEELDEN[beeld],
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "private, max-age=86400",
    },
  });
}
