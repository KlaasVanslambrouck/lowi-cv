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

/** Ondertekening onderaan de pagina; uit de env, zodat er geen namen in git staan. */
export function kerstOndertekening(): string | null {
  const tekst = process.env.KERST_ONDERTEKENING?.trim();
  return tekst ? tekst.slice(0, 120) : null;
}
