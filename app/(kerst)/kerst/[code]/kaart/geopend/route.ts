import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { kerstCode } from "@/lib/kerst";
import { kerstKaartVersie, leesKaartSoort } from "@/lib/kerstKaart";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { kenmerk } from "@/lib/kerstspel/telling";
import { telKaart } from "@/lib/kerstspel/tellingOpslag";
import { clientIp } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

// POST /kerst/<code>/kaart/geopend: de kaart meldt een tik op "Open de kaart"
// (navigator.sendBeacon), voor de cijferpagina. Het bezoek zelf telt proxy.ts. Antwoordt altijd 204
// zonder inhoud: de kaart wacht er niet op. De limiet houdt enkel overspoelen tegen.
const magTellen = maakLimiet(60, 10 * 60 * 1000);

export async function POST(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!kerstKaartVersie() || code !== kerstCode()) notFound();

  const ip = clientIp(request.headers);
  const tekst = await request.text().catch(() => "");
  const soort = tekst.length <= 16 ? leesKaartSoort(tekst) : null;
  if (soort && magTellen(ip)) await telKaart(kenmerk(ip, request.headers.get("user-agent")), soort);
  return new Response(null, { status: 204 });
}
