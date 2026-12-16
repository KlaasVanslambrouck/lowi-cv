import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { notFound } from "next/navigation";
import { NextRequest } from "next/server";
import { contentType, isToegestaneNaam, lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { COOKIE_NAAM, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

// Enkel ontwikkelen: streamt een bestand uit KERSTSPEL_LOKALE_ASSETS. Achter
// dezelfde sleutel en cookie als de rest; enkel namen uit de allowlist, dus
// geen pad-traversal. Zonder die env (of op Vercel) bestaat de route niet.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sleutel: string; naam: string }> },
) {
  const { sleutel, naam } = await params;
  const map = lokaleMap();
  if (!map || !sleutelKlopt(sleutel)) notFound();
  if (!heeftToegang(request.cookies.get(COOKIE_NAAM)?.value)) notFound();
  if (!isToegestaneNaam(naam)) notFound();

  const bestand = path.join(map, naam);
  const info = await stat(bestand).catch(() => null);
  if (!info?.isFile()) notFound();

  return new Response(Readable.toWeb(createReadStream(bestand)) as ReadableStream, {
    headers: {
      "Content-Type": contentType(naam),
      "Content-Length": String(info.size),
      "Cache-Control": "private, no-store",
    },
  });
}
