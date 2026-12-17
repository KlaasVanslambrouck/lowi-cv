import { classifyUserAgent } from "@/lib/analytics/classify";

// Het kerstproject (de kerstpagina op /kerst/… en het spel op /k/…) is enkel voor mensen met de
// link van de QR-kaart. Geen enkele bot mag de inhoud zien: geen zoekmachine, geen AI-crawler,
// geen AI die een geplakte link opent. Wie geen gewone browser is, krijgt dezelfde 404 als bij
// een foute code. Enkel de linkvoorbeelden hieronder (isLinkvoorbeeld) zien het voorbeeldkaartje.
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

// Uitzondering (keuze van Klaas, 17/12, voor de digitale kaart): de linkvoorbeelden van de apps
// waarin hij de link deelt. Enkel deze, en enkel voor de kerstpagina en de kaart
// (lib/kerst.ts, linkvoorbeeldDoel). Ze zien een lege pagina met titel, beschrijving en og:image:
// geen namen, geen film, geen spel. Het voorbeeldkaartje zelf krijgt iedereen met de URL (proxy.ts).
// - WhatsApp (de app van de verzender haalt het voorbeeld zelf op)
// - facebookexternalhit/Facebot: Messenger, Instagram en ook iMessage (dat zich zo noemt)
// - Slackbot-LinkExpanding (de pagina) en Slack-ImgProxy (het beeld)
// - TelegramBot en Discordbot
// Mail (Gmail, Outlook) toont geen voorbeelden; daar is enkel de link.
const LINKVOORBEELD = /^WhatsApp\/|\bfacebookexternalhit\/|\bFacebot\b|\bSlackbot-LinkExpanding\b|\bSlack-ImgProxy\b|^TelegramBot\b|\bDiscordbot\//;

/** Een linkvoorbeeld van een berichtenapp die het voorbeeldkaartje mag zien. */
export function isLinkvoorbeeld(userAgent: string | null): boolean {
  return LINKVOORBEELD.test(userAgent ?? "");
}

/** Enkel een gewone browser; elke bot, crawler, fetcher of linkvoorbeeld niet. */
export function isMens(userAgent: string | null): boolean {
  if (classifyUserAgent(userAgent).automation_type !== "human_candidate") return false;
  return !OOK_GEEN_MENS.test(userAgent ?? "");
}
