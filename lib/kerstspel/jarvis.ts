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

/**
 * Het verhaaltje, of waarom er geen is. De reden is een kort label zonder geheimen of inhoud
 * (bv. "geen-config", "nidus-404", "time-out", "budget"), voor de logs en om te kunnen zoeken.
 */
export interface Uitkomst {
  verhaal: string | null;
  reden: string | null;
}

const zonder = (reden: string): Uitkomst => ({ verhaal: null, reden });

/** Enkel een kort label van nidus-api doorlaten. */
function label(x: unknown): string {
  return typeof x === "string" && /^[a-z-]{1,20}$/.test(x) ? x : "leeg";
}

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

/** Vraagt nidus-api om een verhaaltje bij een uitgespeeld potje. Nooit een fout: dan een reden. */
export async function vraagVerhaal(potje: PotjeRij, env: JarvisEnv, haal: typeof fetch = fetch): Promise<Uitkomst> {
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
    if (!antwoord.ok) return zonder(`nidus-${antwoord.status}`);
    const json = (await antwoord.json().catch(() => null)) as { verhaal?: unknown; reden?: unknown } | null;
    const verhaal = geldigVerhaal(json?.verhaal);
    return verhaal ? { verhaal, reden: null } : zonder(label(json?.reden));
  } catch (fout) {
    return zonder(fout instanceof DOMException && fout.name === "TimeoutError" ? "time-out" : "netwerk");
  }
}

export interface VerhaalAfhankelijkheden {
  opslag: TellingOpslag;
  /** Vraagt het verhaaltje (aan nidus-api, of lokaal een vaste tekst). */
  vraag: (potje: PotjeRij) => Promise<Uitkomst>;
  wacht?: (ms: number) => Promise<void>;
}

const slaap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Het verhaaltje bij een potje: het bewaarde als dat er al is, anders een nieuw (één keer per
 * potje). Enkel voor een uitgespeeld potje. De melding "einde" (sendBeacon) kan net na deze vraag
 * aankomen: dan nog één keer kijken na een seconde.
 */
export async function verhaalVoorPotje(id: string, deps: VerhaalAfhankelijkheden): Promise<Uitkomst> {
  const { opslag, vraag, wacht = slaap } = deps;
  let potje = await opslag.potje(id);
  if (!potje?.uitgespeeld) {
    await wacht(1000);
    potje = await opslag.potje(id);
  }
  if (!potje) return zonder("geen-potje");
  if (!potje.uitgespeeld) return zonder("niet-uitgespeeld");
  if (potje.verhaal) return { verhaal: potje.verhaal, reden: null };

  const uitkomst = await vraag(potje);
  const verhaal = geldigVerhaal(uitkomst.verhaal);
  if (!verhaal) return zonder(uitkomst.reden ?? "leeg");
  try {
    await opslag.bewaarVerhaal(id, verhaal);
  } catch {
    // Niet bewaard: de speler ziet het toch.
    return { verhaal, reden: "niet-bewaard" };
  }
  return { verhaal, reden: null };
}
