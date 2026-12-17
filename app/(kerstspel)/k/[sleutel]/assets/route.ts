import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { TOEGESTANE_NAMEN, lokaleMap } from "@/lib/kerstspel/lokaleAssets";
import { COOKIE_NAAM, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";

export const dynamic = "force-dynamic";

const URL_GELDIGHEID_S = 600;
const MAX_BESTANDEN = 64;
const GELDIGE_NAAM = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

// Het manifest is een lijst bestandsnamen: ["a.glb", ...] of { "bestanden": [...] }.
function leesNamen(manifest: unknown): string[] {
  const lijst = Array.isArray(manifest)
    ? manifest
    : (manifest as { bestanden?: unknown } | null)?.bestanden;
  if (!Array.isArray(lijst)) return [];
  return lijst
    .filter((n): n is string => typeof n === "string" && GELDIGE_NAAM.test(n) && n !== "manifest.json")
    .slice(0, MAX_BESTANDEN);
}

// GET /k/<sleutel>/assets: signed URL's voor de assets in de privé-bucket.
// Zonder KERSTSPEL_BUCKET (placeholdermodus) is het manifest leeg.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sleutel: string }> },
) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel)) notFound();
  if (!heeftToegang(request.cookies.get(COOKIE_NAAM)?.value)) notFound();

  // Lokale assetmodus (enkel ontwikkelen): URL's naar de bestandsroute, voor de
  // bestanden die echt in de map staan.
  const map = lokaleMap();
  if (map) {
    const bestanden: Record<string, string> = {};
    for (const naam of TOEGESTANE_NAMEN) {
      if (existsSync(path.join(map, naam))) bestanden[naam] = `/k/${sleutel}/lokaal/${naam}`;
    }
    return NextResponse.json({ bestanden });
  }

  const bucket = process.env.KERSTSPEL_BUCKET;
  if (!bucket) return NextResponse.json({ bestanden: {} });

  try {
    const opslag = createServiceRoleSupabaseClient().storage.from(bucket);
    const { data: blob, error } = await opslag.download("manifest.json");
    if (error || !blob) return NextResponse.json({ bestanden: {} }, { status: 502 });

    const namen = leesNamen(JSON.parse(await blob.text()));
    if (namen.length === 0) return NextResponse.json({ bestanden: {} });

    const { data, error: urlFout } = await opslag.createSignedUrls(namen, URL_GELDIGHEID_S);
    if (urlFout || !data) return NextResponse.json({ bestanden: {} }, { status: 502 });

    const bestanden: Record<string, string> = {};
    for (const item of data) {
      if (item.path && item.signedUrl) bestanden[item.path] = item.signedUrl;
    }
    return NextResponse.json({ bestanden });
  } catch {
    return NextResponse.json({ bestanden: {} }, { status: 502 });
  }
}
