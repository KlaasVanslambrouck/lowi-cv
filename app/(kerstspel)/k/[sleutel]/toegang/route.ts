import { notFound } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAAM,
  clientIp,
  cookieOpties,
  klaptMetEnv,
  maakToken,
  registreerPoging,
  sleutelKlopt,
} from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

// QR-ingang: GET /k/<sleutel>/toegang?t=<token>. Klopt het token, dan zetten we
// de cookie en gaan we (303) naar het spel. Elke fout geeft dezelfde 404.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sleutel: string }> },
) {
  const { sleutel } = await params;
  const geheim = process.env.KERSTSPEL_GEHEIM;
  if (!sleutelKlopt(sleutel) || !geheim) notFound();
  if (!registreerPoging(clientIp(request.headers))) notFound();
  if (!klaptMetEnv(request.nextUrl.searchParams.get("t"), process.env.KERSTSPEL_QR_TOKEN)) {
    notFound();
  }

  const response = new NextResponse(null, {
    status: 303,
    // Relatief: request.url bevat achter `next start -H 0.0.0.0` (of een proxy)
    // niet de host die de browser gebruikte.
    headers: { Location: `/k/${sleutel}` },
  });
  response.cookies.set(COOKIE_NAAM, maakToken(geheim), cookieOpties(sleutel));
  return response;
}
