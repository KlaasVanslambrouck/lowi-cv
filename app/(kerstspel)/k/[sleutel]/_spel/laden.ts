import { leesRoutes, type Punt2 } from "@/lib/kerstspel/runner/route";
import { ASSETS } from "@/lib/kerstspel/lokaleAssets";

// Laadpad voor de (privé) assets. Zonder bestanden in het manifest loopt het spel op de
// demoroutes over een lege vloer.

export interface WereldInfo {
  lightmaps: Record<string, { bestand: string; schaal: number }>;
  emissief: string[];
  groepen: Record<string, string[]>;
  /** Meshes met licht per hoekpunt (COLOR_0, lineair, ÷ schaal) in plaats van een lightmap (sinds v05). */
  hoekpuntlicht: Record<string, { schaal: number }>;
}

export interface Bron {
  bestanden: Record<string, string>; // naam -> signed URL (of lokale URL)
  routes: Punt2[][] | null;
  wereldInfo: WereldInfo | null;
}

async function haalJson(url: string | undefined): Promise<unknown> {
  if (!url) return null;
  try {
    const antwoord = await fetch(url);
    return antwoord.ok ? await antwoord.json() : null;
  } catch {
    return null;
  }
}

function leesWereldInfo(json: unknown): WereldInfo | null {
  const j = json as Partial<WereldInfo> | null;
  if (!j || typeof j.lightmaps !== "object" || !Array.isArray(j.emissief)) return null;
  return { lightmaps: j.lightmaps, emissief: j.emissief, groepen: j.groepen ?? {}, hoekpuntlicht: j.hoekpuntlicht ?? {} };
}

export async function haalBron(sleutel: string): Promise<Bron> {
  let bestanden: Record<string, string> = {};
  try {
    const antwoord = await fetch(`/k/${sleutel}/assets`, { cache: "no-store" });
    if (antwoord.ok) bestanden = ((await antwoord.json()) as { bestanden?: Record<string, string> }).bestanden ?? {};
  } catch {
    // Netwerkfout: demoroutes.
  }
  const [routes, info] = await Promise.all([haalJson(bestanden[ASSETS.routes]), haalJson(bestanden[ASSETS.wereldInfo])]);
  const gelezen = leesRoutes(routes);
  return { bestanden, routes: gelezen?.length === 4 ? gelezen : null, wereldInfo: leesWereldInfo(info) };
}
