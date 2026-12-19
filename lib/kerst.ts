// Verborgen kerstpagina op /kerst/<code>. De code zelf staat NIET in de repo
// (publiek op GitHub): ze komt uit de server-side env-variabele KERST_CODE.
// Zonder geldige code bestaat er geen enkele /kerst/-pagina (404).

const CODE_PATROON = /^[a-z0-9]{6,32}$/;

export const KERST_PREFIX = "/kerst/";

/** De geheime code uit de env, of null als ze ontbreekt of ongeldig is. */
export function kerstCode(): string | null {
  const code = process.env.KERST_CODE?.trim();
  return code && CODE_PATROON.test(code) ? code : null;
}

/** Het volledige pad van de kerstpagina, of null zonder geldige code. */
export function kerstPath(): string | null {
  const code = kerstCode();
  return code ? `${KERST_PREFIX}${code}` : null;
}

/**
 * Het pad dat als bezoek geteld wordt (proxy.ts): enkel exact de kerstpagina (zonder
 * query, fragment of trailing slash). Geraden of foute codes worden niet
 * bewaard, net zoals andere onbekende paden.
 */
export function kerstLogPath(pathname: string): string | null {
  const path = kerstPath();
  if (!path) return null;
  return pathname.replace(/\/$/, "") === path ? path : null;
}

/** Het pad van de digitale kerstkaart (wat Klaas deelt), of null zonder geldige code. */
export function kerstKaartPath(): string | null {
  const path = kerstPath();
  return path ? `${path}/kaart` : null;
}

/** Zoals kerstLogPath, maar voor de digitale kaart: enkel exact /kerst/<code>/kaart. */
export function kerstKaartLogPath(pathname: string): string | null {
  const path = kerstKaartPath();
  if (!path) return null;
  return pathname.replace(/\/$/, "") === path ? path : null;
}

/** Waar de linkvoorbeelden (WhatsApp, Slack …) voor de kerstpagina en de kaart terechtkomen. */
export const VOORBEELD_SEGMENT = "voorbeeld";

/**
 * Wat een linkvoorbeeld (WhatsApp, Slack, iMessage …) op dit pad mag zien:
 * - "pagina": de kerstpagina of de kaart. De proxy toont dan enkel de lege voorbeeldpagina,
 *   met titel, beschrijving en og:image, zonder namen, film of spel.
 * - "beeld": het voorbeeldkaartje zelf (opengraph-image).
 * - null: niets (404), zoals voor elke andere bot.
 */
export function linkvoorbeeldDoel(pathname: string): "pagina" | "beeld" | null {
  const path = kerstPath();
  if (!path) return null;
  const pad = pathname.replace(/\/$/, "");
  if (pad === path || pad === `${path}/kaart`) return "pagina";
  if (pad.startsWith(`${path}/opengraph-image`) && !pad.slice(path.length + 1).includes("/")) return "beeld";
  return null;
}

/**
 * Cookie van het spel: waar de bezoeker "thuis" is. Wie via de digitale kaart naar het spel gaat
 * (/kerst/<code>/spel?van=kaart), keert via "← kerstkaart" en "film" terug naar die kaart; wie via
 * de kerstpagina of de spel-QR komt, naar de kerstpagina.
 */
export const THUIS_COOKIE = "kerst_thuis";

/** Of het spel hier ingesteld is (sleutel en geheim); anders toont de kerstpagina "binnenkort". */
export function kerstSpelBeschikbaar(env: Record<string, string | undefined> = process.env): boolean {
  return !!(env.KERSTSPEL_SLEUTEL && env.KERSTSPEL_GEHEIM);
}

/** Ondertekening onderaan de pagina; uit de env, zodat er geen namen in git staan. */
export function kerstOndertekening(): string | null {
  const tekst = process.env.KERST_ONDERTEKENING?.trim();
  return tekst ? tekst.slice(0, 120) : null;
}
