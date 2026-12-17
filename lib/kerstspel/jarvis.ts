// Jarvis in het kerstspel: het eindverhaaltje. De server van de kerstsite vraagt het aan nidus-api
// (privé), met een gedeeld geheim; de browser praat nooit rechtstreeks met nidus-api. De prompts,
// de familiecontext en het taalmodel zitten daar, niet in deze (publieke) repo.
// Alles is optioneel: lukt het niet, dan blijft de eindkaart gewoon zoals ze is.

import type { PotjeRij, TellingOpslag } from "./telling";

export const MAX_VERHAAL = 1000;
const TIMEOUT_MS = 8000;
const MIN_GEHEIM = 24;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Enkel bij lokaal ontwikkelen zonder nidus-api, om de eindkaart te kunnen zien. */
export const LOKAAL_VERHAAL =
  "Lokaal testverhaaltje: hier komt na het spel een kort verhaaltje van Jarvis, met je bijnaam, je ballen en je bonken erin.";

export interface JarvisEnv {
  url: string;
  geheim: string;
}

export function jarvisEnv(env: Record<string, string | undefined> = process.env): JarvisEnv | null {
  const url = env.KERST_NIDUS_URL?.trim().replace(/\/+$/, "");
  const geheim = env.KERST_NIDUS_GEHEIM?.trim();
  if (!url || !/^https?:\/\//.test(url) || !geheim || geheim.length < MIN_GEHEIM) return null;
  return { url, geheim };
}

/** Het spel-ID uit de vraag van de browser; null als het geen UUID is. */
export function leesSpelId(json: unknown): string | null {
  const spel = (json as { spel?: unknown } | null)?.spel;
  if (typeof spel !== "string") return null;
  const id = spel.toLowerCase();
  return UUID.test(id) ? id : null;
}

function geldigVerhaal(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const t = x.trim();
  return t.length > 0 && t.length <= MAX_VERHAAL ? t : null;
}

/** Vraagt nidus-api om een verhaaltje bij een uitgespeeld potje. Nooit een fout: dan null. */
export async function vraagVerhaal(potje: PotjeRij, env: JarvisEnv, haal: typeof fetch = fetch): Promise<string | null> {
  try {
    const antwoord = await haal(`${env.url}/kerst/verhaal`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-kerst-geheim": env.geheim },
      body: JSON.stringify({
        bijnaam: potje.bijnaam,
        niveau: potje.niveau,
        oei: potje.oei,
        punten: potje.punten ?? 0,
        tellers: potje.tellers,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!antwoord.ok) return null;
    const json = (await antwoord.json()) as { verhaal?: unknown };
    return geldigVerhaal(json?.verhaal);
  } catch {
    return null;
  }
}

export interface VerhaalAfhankelijkheden {
  opslag: TellingOpslag;
  /** Vraagt het verhaaltje (aan nidus-api, of lokaal een vaste tekst). */
  vraag: (potje: PotjeRij) => Promise<string | null>;
  wacht?: (ms: number) => Promise<void>;
}

const slaap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Het verhaaltje bij een potje: het bewaarde als dat er al is, anders een nieuw (één keer per
 * potje). Enkel voor een uitgespeeld potje. De melding "einde" (sendBeacon) kan net na deze vraag
 * aankomen: dan nog één keer kijken na een seconde.
 */
export async function verhaalVoorPotje(id: string, deps: VerhaalAfhankelijkheden): Promise<string | null> {
  const { opslag, vraag, wacht = slaap } = deps;
  let potje = await opslag.potje(id);
  if (!potje?.uitgespeeld) {
    await wacht(1000);
    potje = await opslag.potje(id);
  }
  if (!potje?.uitgespeeld) return null;
  if (potje.verhaal) return potje.verhaal;

  const verhaal = geldigVerhaal(await vraag(potje));
  if (!verhaal) return null;
  try {
    await opslag.bewaarVerhaal(id, verhaal);
  } catch {
    // Niet bewaard: de speler ziet het toch.
  }
  return verhaal;
}
