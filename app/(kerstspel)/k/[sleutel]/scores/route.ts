import { notFound } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { scoreOpslag } from "@/lib/kerstspel/scoreOpslag";
import { leesInzending, maakLimiet, TOP } from "@/lib/kerstspel/scores";
import { COOKIE_NAAM, clientIp, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ sleutel: string }> };

// Hoogstens 10 inzendingen per IP per 10 minuten (los van de limiet op het wachtwoord).
const magInzenden = maakLimiet(10, 10 * 60 * 1000);

async function toegang(request: NextRequest, { params }: Params) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel) || !heeftToegang(request.cookies.get(COOKIE_NAAM)?.value)) notFound();
}

// GET /k/<sleutel>/scores: de top 10. 404 zonder cookie; 503 als er geen lijst is.
export async function GET(request: NextRequest, context: Params) {
  await toegang(request, context);
  const opslag = scoreOpslag();
  if (!opslag) return NextResponse.json({ top: [] }, { status: 503 });
  try {
    return NextResponse.json({ top: await opslag.top(TOP) });
  } catch {
    return NextResponse.json({ top: [] }, { status: 502 });
  }
}

// POST /k/<sleutel>/scores: { bijnaam, punten, ballen, goud, niveau } -> { id, plaats, top }.
export async function POST(request: NextRequest, context: Params) {
  await toegang(request, context);
  const opslag = scoreOpslag();
  if (!opslag) return NextResponse.json({ fout: "geen lijst" }, { status: 503 });
  if (!magInzenden(clientIp(request.headers))) return NextResponse.json({ fout: "te vaak" }, { status: 429 });

  const inzending = leesInzending(await request.json().catch(() => null));
  if (!inzending) return NextResponse.json({ fout: "ongeldig" }, { status: 400 });
  try {
    const { score, plaats } = await opslag.voegToe(inzending);
    return NextResponse.json({ id: score.id, plaats, top: await opslag.top(TOP) });
  } catch {
    return NextResponse.json({ fout: "opslag" }, { status: 502 });
  }
}
