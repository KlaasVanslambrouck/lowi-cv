import { notFound } from "next/navigation";
import { NextRequest } from "next/server";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { kenmerk, leesMelding } from "@/lib/kerstspel/telling";
import { tellingOpslag, toestelVan } from "@/lib/kerstspel/tellingOpslag";
import { COOKIE_NAAM, clientIp, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ sleutel: string }> };

// Een potje is ±6 meldingen; een gezin op één wifi speelt er ruim genoeg mee.
const magMelden = maakLimiet(150, 10 * 60 * 1000);
const MAX_BYTES = 1024;

const leeg = () => new Response(null, { status: 204 });

// POST /k/<sleutel>/tel: een melding van het spel (navigator.sendBeacon).
// Antwoordt altijd snel en zonder inhoud: het spel wacht er niet op en kijkt niet naar het antwoord.
export async function POST(request: NextRequest, { params }: Params) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel) || !heeftToegang(request.cookies.get(COOKIE_NAAM)?.value)) notFound();

  const opslag = tellingOpslag();
  const ip = clientIp(request.headers);
  if (!opslag || !magMelden(ip)) return leeg();

  const tekst = await request.text().catch(() => "");
  if (tekst.length > MAX_BYTES) return leeg();
  let json: unknown = null;
  try {
    json = JSON.parse(tekst);
  } catch {
    return leeg();
  }
  const melding = leesMelding(json);
  if (!melding) return leeg();

  try {
    const { dag, toestel } = await toestelVan(Date.now(), kenmerk(ip, request.headers.get("user-agent")));
    await opslag.meld(melding, dag, toestel);
  } catch {
    console.warn("Kerstteller niet beschikbaar");
  }
  return leeg();
}
