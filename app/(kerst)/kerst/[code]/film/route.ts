import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { notFound } from "next/navigation";
import { type NextRequest, NextResponse } from "next/server";
import { kerstCode } from "@/lib/kerst";
import { kerstFilmBeeldNaam, kerstFilmLichtNaam, kerstFilmNaam, leesBereik } from "@/lib/kerstFilm";
import { lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { kenmerk, leesFilmSoort } from "@/lib/kerstspel/telling";
import { telFilm } from "@/lib/kerstspel/tellingOpslag";
import { clientIp } from "@/lib/kerstspel/toegang";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// /kerst/<code>/film: de kerstfilm voor de <video> op de kerstpagina. Wie de code van de QR-kaart
// heeft, krijgt een signed URL naar de privébucket (302); de browser streamt daarna rechtstreeks
// van Supabase, met range requests. Lokaal (KERSTSPEL_LOKALE_ASSETS) streamt deze route het bestand
// zelf, ook met range requests, want Safari speelt niets af zonder 206. Bots krijgen al een 404 in
// proxy.ts. Elke fout geeft dezelfde 404. Met ?licht komt de lichte versie (KERST_FILM_LICHT) voor
// een trage verbinding; zonder lichte versie gewoon de film. Met ?beeld de poster (KERST_FILM_BEELD),
// of een 404 zonder poster.
const GELDIGHEID_S = 6 * 60 * 60;

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const gewoon = kerstFilmNaam();
  if (!gewoon || code !== kerstCode()) notFound();
  const vraag = new URL(request.url).searchParams;
  const beeld = vraag.has("beeld") ? kerstFilmBeeldNaam() : null;
  if (vraag.has("beeld") && !beeld) notFound();
  const naam = beeld ?? ((vraag.has("licht") && kerstFilmLichtNaam()) || gewoon);

  const map = lokaleMap();
  if (map) {
    const type = beeld ? (beeld.endsWith(".webp") ? "image/webp" : "image/jpeg") : "video/mp4";
    return streamLokaal(path.join(map, naam), request.headers.get("range"), type);
  }

  const bucket = process.env.KERSTSPEL_BUCKET;
  if (!bucket) notFound();

  let url: string | undefined;
  try {
    const { data } = await createServiceRoleSupabaseClient().storage.from(bucket).createSignedUrl(naam, GELDIGHEID_S);
    url = data?.signedUrl;
  } catch {
    url = undefined;
  }
  if (!url) notFound();

  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
}

// POST /kerst/<code>/film: de bioscoop meldt "start" of "einde" (navigator.sendBeacon), voor de
// cijferpagina. Antwoordt altijd 204 zonder inhoud: de bioscoop wacht er niet op. Een gezin op één
// wifi start de film hoogstens een paar keer per uur; de limiet houdt enkel overspoelen tegen.
const magTellen = maakLimiet(60, 10 * 60 * 1000);

export async function POST(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!kerstFilmNaam() || code !== kerstCode()) notFound();

  const ip = clientIp(request.headers);
  const tekst = await request.text().catch(() => "");
  const soort = tekst.length <= 16 ? leesFilmSoort(tekst) : null;
  if (soort && magTellen(ip)) await telFilm(kenmerk(ip, request.headers.get("user-agent")), soort);
  return new Response(null, { status: 204 });
}

async function streamLokaal(bestand: string, range: string | null, type = "video/mp4") {
  const info = await stat(bestand).catch(() => null);
  if (!info?.isFile()) notFound();

  const basis = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" };
  const bereik = leesBereik(range, info.size);
  if (bereik === "ongeldig") {
    return new Response(null, { status: 416, headers: { ...basis, "Content-Range": `bytes */${info.size}` } });
  }

  const { start, einde } = bereik ?? { start: 0, einde: info.size - 1 };
  const stroom = Readable.toWeb(createReadStream(bestand, { start, end: einde })) as ReadableStream;
  return new Response(stroom, {
    status: bereik ? 206 : 200,
    headers: {
      ...basis,
      "Content-Length": String(einde - start + 1),
      ...(bereik ? { "Content-Range": `bytes ${start}-${einde}/${info.size}` } : {}),
    },
  });
}
