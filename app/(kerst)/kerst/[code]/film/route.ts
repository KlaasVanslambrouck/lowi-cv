import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import { kerstCode } from "@/lib/kerst";
import { kerstFilmNaam, leesBereik } from "@/lib/kerstFilm";
import { lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// /kerst/<code>/film: de kerstfilm voor de <video> op de kerstpagina. Wie de code van de QR-kaart
// heeft, krijgt een signed URL naar de privébucket (302); de browser streamt daarna rechtstreeks
// van Supabase, met range requests. Lokaal (KERSTSPEL_LOKALE_ASSETS) streamt deze route het bestand
// zelf, ook met range requests, want Safari speelt niets af zonder 206. Bots krijgen al een 404 in
// proxy.ts. Elke fout geeft dezelfde 404.
const GELDIGHEID_S = 6 * 60 * 60;

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const naam = kerstFilmNaam();
  if (!naam || code !== kerstCode()) notFound();

  const map = lokaleMap();
  if (map) return streamLokaal(path.join(map, naam), request.headers.get("range"));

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

async function streamLokaal(bestand: string, range: string | null) {
  const info = await stat(bestand).catch(() => null);
  if (!info?.isFile()) notFound();

  const basis = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" };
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
