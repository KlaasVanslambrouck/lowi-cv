import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { kaartBestand, kerstKaartVersie, type KaartBeeld } from "./kerstKaart";
import { lokaleMap } from "./kerstspel/lokaleAssets";
import { createServiceRoleSupabaseClient } from "./supabase/server";

/**
 * De bytes van een kaartbeeld: uit de lokale map (ontwikkelen) of de privébucket. Null als de
 * kaart hier niet ingesteld is of het bestand ontbreekt. Gooit nooit: wie dit vraagt, toont dan
 * een 404 of de getekende terugval.
 */
export async function haalKaartBeeld(beeld: KaartBeeld | "voorbeeld.jpg"): Promise<Uint8Array | null> {
  const versie = kerstKaartVersie();
  if (!versie) return null;
  const naam = kaartBestand(beeld, versie);

  const map = lokaleMap();
  if (map) return readFile(path.join(map, naam)).catch(() => null);

  const bucket = process.env.KERSTSPEL_BUCKET;
  if (!bucket) return null;
  try {
    const { data, error } = await createServiceRoleSupabaseClient().storage.from(bucket).download(naam);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  } catch {
    return null;
  }
}
