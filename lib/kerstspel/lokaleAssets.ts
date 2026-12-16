import path from "node:path";

// Lokale assetmodus (enkel voor ontwikkelen): bestanden uit een map op schijf in
// plaats van de privé-bucket. Nooit op Vercel, en enkel namen uit een allowlist.

/** De bestanden van de runner. Dezelfde namen staan in de bucket (manifest.json). */
export const ASSETS = {
  wereld: "wereld_v05.glb",
  wereldInfo: "wereld_v05.json",
  routes: "routes_v01.json",
} as const;

export const TOEGESTANE_NAMEN: ReadonlySet<string> = new Set([
  ...Object.values(ASSETS),
  "wereld_v05_lightmap_zithoek.webp",
  "wereld_v05_lightmap_rest.webp",
  ...["wolleke", "rudy", "marcel", "maurice"].map((f) => `${f}.glb`),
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

const SOORTEN: Record<string, string> = {
  ".json": "application/json",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
};

export function contentType(naam: string): string {
  return SOORTEN[path.extname(naam)] ?? "application/octet-stream";
}
