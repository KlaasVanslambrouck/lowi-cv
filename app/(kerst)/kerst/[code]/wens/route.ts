import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { kerstCode } from "@/lib/kerst";
import { jarvisEnv } from "@/lib/kerstspel/jarvis";
import { lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { kenmerk } from "@/lib/kerstspel/telling";
import { tellingOpslag, toestelVan } from "@/lib/kerstspel/tellingOpslag";
import { clientIp } from "@/lib/kerstspel/toegang";
import { wensOpslag } from "@/lib/kerstspel/wensOpslag";
import { type Invoer, type Keuring, kerstWensenAan, keurWens, leesInvoer, MUUR, stuurWens } from "@/lib/kerstspel/wensen";

export const dynamic = "force-dynamic";

// /kerst/<code>/wens: de muur met kerstwensen (GET) en een nieuwe wens (POST). Enkel met de juiste
// code en met KERST_WENSEN=aan; bots komen hier nooit (proxy.ts). Er is geen spelcookie op de
// kerstpagina: de code in het pad, de limiet per IP, de limiet per toestel en het dagbudget van
// de keuring (in nidus-api) houden misbruik tegen. De bezoeker ziet nooit "geweigerd".

type Params = { params: Promise<{ code: string }> };

const magLezen = maakLimiet(120, 10 * 60 * 1000);
const magSturen = maakLimiet(8, 10 * 60 * 1000);
const MAX_BYTES = 2048;
const GEEN_CACHE = { "Cache-Control": "no-store" };

function controleer(code: string) {
  if (!kerstWensenAan() || code !== kerstCode()) notFound();
  const opslag = wensOpslag();
  if (!opslag) notFound();
  return opslag;
}

export async function GET(request: NextRequest, { params }: Params) {
  const opslag = controleer((await params).code);
  if (!magLezen(clientIp(request.headers))) return Response.json({ wensen: null }, { status: 429, headers: GEEN_CACHE });
  try {
    return Response.json({ wensen: await opslag.muur(MUUR) }, { headers: GEEN_CACHE });
  } catch {
    console.warn("[kerstwens] muur niet beschikbaar");
    return Response.json({ wensen: null }, { status: 503, headers: GEEN_CACHE });
  }
}

/** Lokaal zonder nidus-api: alles komt op de muur, behalve een wens met "twijfel" erin. */
const lokaleKeuring = async (invoer: Invoer): Promise<Keuring> =>
  /twijfel/i.test(invoer.tekst) ? { status: "wacht", reden: "lokaal: twijfel" } : { status: "getoond", reden: "lokaal" };

const antwoord = (body: object, status = 200) => Response.json(body, { status, headers: GEEN_CACHE });

export async function POST(request: NextRequest, { params }: Params) {
  const opslag = controleer((await params).code);
  // Enkel vanaf de kerstpagina zelf, niet vanuit een formulier op een andere site.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return antwoord({ status: "fout" }, 403);

  const ip = clientIp(request.headers);
  if (!magSturen(ip)) return antwoord({ status: "even-wachten" }, 429);

  const tekst = await request.text().catch(() => "");
  let invoer: Invoer | null = null;
  if (tekst.length <= MAX_BYTES) {
    try {
      invoer = leesInvoer(JSON.parse(tekst));
    } catch {
      // Geen JSON.
    }
  }
  if (!invoer) return antwoord({ status: "ongeldig" }, 400);

  if (!tellingOpslag()) return antwoord({ status: "fout" }, 503);
  const env = jarvisEnv();
  const keur = env
    ? async (i: Invoer) => {
        const k = await keurWens(i, env);
        if (k.status === "wacht" && /^(nidus-\d+|time-out|netwerk|budget|fout|geweigerd)$/.test(k.reden)) console.warn(`[kerstwens] keuring: ${k.reden}`);
        return k;
      }
    : lokaleMap()
      ? lokaleKeuring
      : async (): Promise<Keuring> => ({ status: "wacht", reden: "geen-config" });

  try {
    const { dag, toestel } = await toestelVan(Date.now(), kenmerk(ip, request.headers.get("user-agent")));
    return antwoord(await stuurWens(invoer, { opslag, keur, dag, toestel }));
  } catch {
    console.warn("[kerstwens] bewaren mislukt");
    return antwoord({ status: "fout" }, 503);
  }
}
