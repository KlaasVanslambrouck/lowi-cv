import { notFound } from "next/navigation";
import { NextRequest } from "next/server";
import { jarvisEnv, LOKAAL_VERHAAL, leesSpelId, type Uitkomst, vraagVerhaal, verhaalVoorPotje } from "@/lib/kerstspel/jarvis";
import { lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { tellingOpslag } from "@/lib/kerstspel/tellingOpslag";
import { COOKIE_NAAM, clientIp, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ sleutel: string }> };

// Eén verhaaltje per uitgespeeld potje; een gezin op één wifi speelt er ruim genoeg mee.
const magVragen = maakLimiet(12, 10 * 60 * 1000);
const MAX_BYTES = 256;

// De reden is een kort label zonder geheimen of inhoud; ze staat ook in de logs van Vercel.
const antwoord = ({ verhaal, reden }: Uitkomst) => {
  if (reden) console.warn(`[kerstverhaal] ${reden}`);
  return Response.json({ verhaal, reden }, { headers: { "Cache-Control": "no-store" } });
};
const zonder = (reden: string) => antwoord({ verhaal: null, reden });

// POST /k/<sleutel>/verhaal: het eindverhaaltje van Jarvis bij een uitgespeeld potje.
// De eindkaart staat er al; dit is een extraatje. Lukt het niet, dan { verhaal: null }.
export async function POST(request: NextRequest, { params }: Params) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel) || !heeftToegang(request.cookies.get(COOKIE_NAAM)?.value)) notFound();

  const opslag = tellingOpslag();
  if (!opslag) return zonder("geen-opslag");
  if (!magVragen(clientIp(request.headers))) return zonder("te-veel");

  const tekst = await request.text().catch(() => "");
  if (tekst.length > MAX_BYTES) return zonder("te-groot");
  let id: string | null = null;
  try {
    id = leesSpelId(JSON.parse(tekst));
  } catch {
    // Geen JSON.
  }
  if (!id) return zonder("geen-spel");

  const env = jarvisEnv();
  const vraag = env
    ? (potje: Parameters<typeof vraagVerhaal>[0]) => vraagVerhaal(potje, env)
    : async (): Promise<Uitkomst> => (lokaleMap() ? { verhaal: LOKAAL_VERHAAL, reden: null } : { verhaal: null, reden: "geen-config" });

  try {
    return antwoord(await verhaalVoorPotje(id, { opslag, vraag }));
  } catch {
    return zonder("opslag-fout");
  }
}
