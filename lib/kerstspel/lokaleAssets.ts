import path from "node:path";
import { FIGUREN } from "./navGraaf";

// Lokale assetmodus (enkel voor ontwikkelen): bestanden uit een map op schijf in
// plaats van de privé-bucket. Nooit op Vercel, en enkel namen uit een allowlist.

export const TOEGESTANE_NAMEN: ReadonlySet<string> = new Set([
  "wereld.glb",
  "navgraaf.json",
  "cameras.json",
  "cameras_v2.json",
  ...FIGUREN.map((f) => `${f}.glb`),
]);

export function isToegestaneNaam(naam: unknown): naam is string {
  return typeof naam === "string" && TOEGESTANE_NAMEN.has(naam);
}

// De map uit KERSTSPEL_LOKALE_ASSETS, of null (niet gezet, niet absoluut, of op Vercel).
export function lokaleMap(env: Record<string, string | undefined> = process.env): string | null {
  const map = env.KERSTSPEL_LOKALE_ASSETS;
  if (!map || env.VERCEL === "1" || !path.isAbsolute(map)) return null;
  return map;
}

export function contentType(naam: string): string {
  return naam.endsWith(".json") ? "application/json" : "model/gltf-binary";
}
