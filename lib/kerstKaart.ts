// De digitale kerstkaart op /kerst/<code>/kaart: wat Klaas deelt via WhatsApp, Slack en mail.
// De beelden tonen het gezin, dus ze staan nooit in deze publieke repo: op Vercel in de privébucket
// (KERSTSPEL_BUCKET), lokaal in KERSTSPEL_LOKALE_ASSETS. KERST_KAART is de versie van de beelden
// (bv. v01). Zonder versie bestaat de kaart niet (404) en blijft het voorbeeldkaartje de getekende
// winteravond, zodat er nooit een kapot beeld verschijnt. Een nieuwe versie = nieuwe bestanden
// opladen en enkel de env aanpassen. Het script staat in .kerstspel/kaart_beelden.mjs (niet in git).

import { lokaleMap } from "./kerstspel/lokaleAssets";

const VERSIE = /^v[0-9]{2}$/;

/** De vlag in history.state: de digitale kaart was open toen je wegging (terug = meteen open). */
export const KAART_OPEN_VLAG = "kerstKaartOpen";

/** Het attribuut op <html> dat de dichte kaart verbergt tot ze hersteld is (zonder flits). */
export const KAART_HERSTEL_ATTR = "data-kaart-herstel";

/** De versie uit KERST_KAART, of null als ze ontbreekt of ongeldig is. */
export function kerstKaartVersie(env: Record<string, string | undefined> = process.env): string | null {
  const versie = env.KERST_KAART?.trim();
  return versie && VERSIE.test(versie) ? versie : null;
}

/** Of de kaart hier te zien is: een geldige versie én een plek om de beelden te halen. */
export function kerstKaartBeschikbaar(env: Record<string, string | undefined> = process.env): boolean {
  return !!(kerstKaartVersie(env) && (env.KERSTSPEL_BUCKET || lokaleMap(env)));
}

/** De beelden zoals de browser ze vraagt (/kerst/<code>/kaart/<naam>), met hun type. */
export const KAART_BEELDEN = {
  "voorkant.webp": "image/webp",
  "voorkant.jpg": "image/jpeg",
  "binnen.webp": "image/webp",
  "binnen.jpg": "image/jpeg",
  // De lagen van de pop-up (uit mockup_3d_v08 in kerstproject): achterwand, vloer en de twee
  // knipfiguren die rechtop komen. De figuren hebben een doorzichtige rand en bestaan enkel als
  // webp (elke huidige browser; de bucket laat geen png toe).
  "wand.webp": "image/webp",
  "wand.jpg": "image/jpeg",
  "vloer.webp": "image/webp",
  "vloer.jpg": "image/jpeg",
  "gezin.webp": "image/webp",
  "boom.webp": "image/webp",
} as const;

export type KaartBeeld = keyof typeof KAART_BEELDEN;

export function isKaartBeeld(naam: unknown): naam is KaartBeeld {
  return typeof naam === "string" && Object.hasOwn(KAART_BEELDEN, naam);
}

/** De bestandsnaam in de bucket of de lokale map, bv. kaart_voorkant_v01.webp. */
export function kaartBestand(beeld: KaartBeeld | "voorbeeld.jpg", versie: string): string {
  const [naam, ext] = beeld.split(".");
  return `kaart_${naam}_${versie}.${ext}`;
}

/** Het voorbeeldkaartje (og:image, 1200 × 630): de voorkant, bijgesneden. */
export const VOORBEELD = "voorbeeld.jpg";

/** Wat WhatsApp, Slack en iMessage tonen. Geen namen: die staan enkel in de env. */
export const KAART_DEELTEKST = {
  titel: "Zalig kerstfeest!",
  beschrijving: "Open onze kerstkaart: met een kerstfilm en een spelletje.",
  alt: "Kerstkaart: ons huis in de sneeuw met het gezin ervoor en de slinger Zalig Kerstfeest",
} as const;

export type KaartSoort = "bekeken" | "geopend";

/** De melding van de kaart (enkel "geopend" komt uit de browser; "bekeken" telt de proxy). */
export function leesKaartSoort(tekst: string): "geopend" | null {
  return tekst.trim() === "geopend" ? "geopend" : null;
}
