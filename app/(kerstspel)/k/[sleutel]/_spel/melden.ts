// De telling vanuit het spel: start, etappe gehaald, "Oei!" en einde, naar /k/<sleutel>/tel.
// Met navigator.sendBeacon: het spel wacht nooit, kijkt niet naar het antwoord, en speelt gewoon
// verder als het melden mislukt. Het spel-ID is willekeurig en leeft enkel in het geheugen.

export interface SpelMelding {
  spel: string;
  soort: "start" | "etappe" | "oei" | "einde";
  /** Hoeveel etappes er gehaald zijn. */
  gehaald: number;
  niveau: number;
  punten?: number;
  /** Enkel bij "einde": voor het verhaaltje van Jarvis. */
  tellers?: { ballen: number; goud: number; harten: number; bonken: number };
}

/** Een UUID v4. crypto.randomUUID bestaat enkel op https; getRandomValues ook op http (lokaal over wifi). */
export function nieuweSpelId(rnd: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const b = rnd(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function maakMelder(sleutel: string, bijnaam: () => string) {
  const url = `/k/${sleutel}/tel`;
  return (m: SpelMelding) => {
    try {
      const tekst = JSON.stringify({ ...m, bijnaam: bijnaam().trim() || null });
      // text/plain: geen preflight, en sendBeacon stuurt de cookie van het spel mee.
      const verstuurd = navigator.sendBeacon?.(url, new Blob([tekst], { type: "text/plain" }));
      if (!verstuurd) void fetch(url, { method: "POST", body: tekst, keepalive: true }).catch(() => {});
    } catch {
      // Geen telling: niet erg.
    }
  };
}

/**
 * Het eindverhaaltje van Jarvis, via de server van de kerstsite. Nooit een fout en nooit langer
 * dan VERHAAL_TIMEOUT_MS: dan null, en de eindkaart blijft zoals ze is.
 */
export const VERHAAL_TIMEOUT_MS = 12_000;

export function maakVerhaler(sleutel: string, haal: typeof fetch = (...a) => fetch(...a)) {
  const url = `/k/${sleutel}/verhaal`;
  return async (spel: string): Promise<string | null> => {
    try {
      const antwoord = await haal(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ spel }),
        signal: AbortSignal.timeout(VERHAAL_TIMEOUT_MS),
      });
      if (!antwoord.ok) return null;
      const { verhaal } = (await antwoord.json()) as { verhaal?: unknown };
      return typeof verhaal === "string" && verhaal.trim() ? verhaal.trim() : null;
    } catch {
      return null;
    }
  };
}
