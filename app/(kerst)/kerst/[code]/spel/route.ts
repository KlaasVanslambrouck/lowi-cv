import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import { kerstCode } from "@/lib/kerst";
import { COOKIE_NAAM, cookieOpties, ingangViaKerstCode } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

// /kerst/<code>/spel: de knop "Spelletje" op de kerstpagina. Wie de code van de QR-kaart heeft,
// mag spelen: we zetten de cookie van het spel en gaan (303) naar /k/<sleutel>, zonder wachtwoord.
// Geen IP-limiet zoals bij de QR-ingang: de code is het geheim, net als voor de kerstpagina zelf,
// en een hele familie op hetzelfde wifi moet binnen kunnen. Elke fout geeft dezelfde 404.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ingang = ingangViaKerstCode(code, {
    kerstCode: kerstCode(),
    sleutel: process.env.KERSTSPEL_SLEUTEL,
    geheim: process.env.KERSTSPEL_GEHEIM,
  });
  if (!ingang) notFound();

  const response = new NextResponse(null, { status: 303, headers: { Location: `/k/${ingang.sleutel}` } });
  response.cookies.set(COOKIE_NAAM, ingang.token, cookieOpties(ingang.sleutel));
  return response;
}
