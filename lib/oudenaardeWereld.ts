// Oudenaarde 1550 (LOWI): een 3D-wereld om in rond te wandelen, gebouwd in de aparte, privé repo
// oudenaarde-walk (Vite + three.js, ±40 MB terreintegels die niet in git staan). Die draait als eigen
// Vercel-project; deze site stuurt het pad ongewijzigd door, zodat de wereld op het eigen domein staat
// (zelfde origin: geen CORS, pointer lock en de Web Worker werken gewoon).
//
// Bewust zonder aliassen (@/…): next.config.ts importeert dit bestand.

/** Pad van de wereld op de site. Moet gelijk zijn aan SITEPAD in oudenaarde-walk/06_app/vite.config.ts. */
export const OUDENAARDE_WERELD_PAD = "/lowi/oudenaarde-1550/wereld";

interface Rewrite {
  source: string;
  destination: string;
}

/**
 * De rewrites naar het Vercel-project van de wereld, of geen als OUDENAARDE_WERELD_URL ontbreekt of
 * ongeldig is (dan geeft het pad de gewone 404). Enkel https, behalve localhost om lokaal te testen.
 */
export function oudenaardeWereldRewrites(basisUrl: string | undefined): Rewrite[] {
  const basis = geldigeBasis(basisUrl);
  if (!basis) return [];
  return [
    // Next haalt de slash achteraan weg (308), dus het kale pad moet zelf de pagina geven. De wereld laadt
    // alles met absolute paden onder het sitepad, dus dat werkt ook zonder slash.
    { source: OUDENAARDE_WERELD_PAD, destination: `${basis}${OUDENAARDE_WERELD_PAD}/index.html` },
    { source: `${OUDENAARDE_WERELD_PAD}/:pad*`, destination: `${basis}${OUDENAARDE_WERELD_PAD}/:pad*` },
  ];
}

function geldigeBasis(waarde: string | undefined): string | null {
  const ruw = waarde?.trim().replace(/\/+$/, "");
  if (!ruw) return null;
  try {
    const url = new URL(ruw);
    const lokaal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(lokaal && url.protocol === "http:")) return null;
    if (url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}
