import { classifyUserAgent } from "@/lib/analytics/classify";

// Het kerstproject (de kerstpagina op /kerst/… en het spel op /k/…) is enkel voor mensen met de
// link van de QR-kaart. Geen enkele bot mag de inhoud zien: geen zoekmachine, geen AI-crawler,
// geen AI die een geplakte link opent, en ook geen linkvoorbeeld (WhatsApp, iMessage …).
// Wie geen gewone browser is, krijgt dezelfde 404 als bij een foute code.
//
// De user-agent is een verklaring, geen bewijs: een scraper die zich als Chrome voordoet, komt
// hier door. Daar blijft de geheime code de echte bescherming.

/** Alles onder /kerst en /k (ook de OG-afbeelding, de assets, de scores en de cijfers). */
export function isKerstPad(pathname: string): boolean {
  return /^\/(kerst|k)(\/|$)/.test(pathname);
}

// Wat de algemene indeling als mens kan laten passeren, maar hier toch weg moet: bots die een URL
// in hun user-agent zetten, Google-hulpjes, en diensten die linkvoorbeelden maken.
const OOK_GEEN_MENS =
  /\+https?:\/\/|\bGoogleOther\b|\bGoogle-[A-Z]|\bStorebot\b|\bEmbedly\b|\bIframely\b|\bpreview\b|\bfetcher\b|\bMastodon\b|\bPinterest\b|\bredditbot\b|\bSnap URL Preview\b|\bSkypeUriPreview\b|\bViber\b|\bMicrosoft Office\b|\bTeams\//i;

/** Enkel een gewone browser; elke bot, crawler, fetcher of linkvoorbeeld niet. */
export function isMens(userAgent: string | null): boolean {
  if (classifyUserAgent(userAgent).automation_type !== "human_candidate") return false;
  return !OOK_GEEN_MENS.test(userAgent ?? "");
}
