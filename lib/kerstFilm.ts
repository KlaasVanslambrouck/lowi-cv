// De kerstfilm op /kerst/<code>. Het bestand staat nooit in deze publieke repo: op Vercel in de
// privébucket (KERSTSPEL_BUCKET), lokaal in KERSTSPEL_LOKALE_ASSETS. KERST_FILM is de bestandsnaam
// (bv. Klik_v01_site.mp4). Zonder die naam blijft de film "binnenkort", zodat de knop pas
// verschijnt als het bestand er echt staat. Een nieuwe versie = enkel de env aanpassen.

import { lokaleMap } from "./kerstspel/lokaleAssets";

const FILM_NAAM = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.mp4$/;
const BEELD_NAAM = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.(jpg|webp)$/;

function geldigeNaam(waarde: string | undefined): string | null {
  const naam = waarde?.trim();
  return naam && FILM_NAAM.test(naam) && !naam.includes("..") ? naam : null;
}

/** De bestandsnaam uit KERST_FILM, of null als ze ontbreekt of ongeldig is (geen paden). */
export function kerstFilmNaam(env: Record<string, string | undefined> = process.env): string | null {
  return geldigeNaam(env.KERST_FILM);
}

/**
 * De lichte versie voor een trage verbinding (KERST_FILM_LICHT, bv. Klik_v01_licht.mp4: 540×960,
 * ±600 kbit/s), of null. Enkel naast een gewone film: zonder KERST_FILM bestaat er geen film.
 */
export function kerstFilmLichtNaam(env: Record<string, string | undefined> = process.env): string | null {
  return kerstFilmNaam(env) ? geldigeNaam(env.KERST_FILM_LICHT) : null;
}

/**
 * Het eerste beeld van de film als poster (KERST_FILM_BEELD, bv. Klik_v01_beeld.jpg, ±90 kB), of
 * null. Zo is er meteen beeld onder "even geduld…" en de ▶, ook op een trage verbinding.
 */
export function kerstFilmBeeldNaam(env: Record<string, string | undefined> = process.env): string | null {
  const naam = env.KERST_FILM_BEELD?.trim();
  return kerstFilmNaam(env) && naam && BEELD_NAAM.test(naam) && !naam.includes("..") ? naam : null;
}

/** Of de film hier te zien is: een geldige naam én een plek om hem te halen (bucket of lokale map). */
export function kerstFilmBeschikbaar(): boolean {
  return !!(kerstFilmNaam() && (process.env.KERSTSPEL_BUCKET || lokaleMap()));
}

export interface Bereik {
  start: number;
  einde: number; // inclusief
}

/**
 * Leest een Range-header (enkel één bereik in bytes) voor een bestand van `grootte` bytes.
 * Geeft null zonder header (dan het hele bestand), en "ongeldig" voor wat we niet kunnen
 * leveren (416). Safari vraagt eerst bytes=0-1 en speelt enkel af met een 206.
 */
export function leesBereik(header: string | null, grootte: number): Bereik | null | "ongeldig" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "") || grootte <= 0) return "ongeldig";

  if (m[1] === "") {
    // bytes=-N: de laatste N bytes
    const n = Number(m[2]);
    if (n === 0) return "ongeldig";
    return { start: Math.max(0, grootte - n), einde: grootte - 1 };
  }

  const start = Number(m[1]);
  const einde = m[2] === "" ? grootte - 1 : Math.min(Number(m[2]), grootte - 1);
  if (start >= grootte || einde < start) return "ongeldig";
  return { start, einde };
}
