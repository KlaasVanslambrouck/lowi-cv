import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Toegang tot de verborgen kerstspel-route. Pure functies, zonder Next-imports,
// zodat ze zonder server testbaar zijn. De echte waarden (sleutel, wachtwoord,
// geheim, QR-token) staan enkel in process.env en nooit in de repo.

export const COOKIE_NAAM = "ks";
export const COOKIE_LEVENSDUUR_S = 60 * 24 * 60 * 60; // 60 dagen

// Constant-time vergelijking: beide kanten eerst hashen, zodat timingSafeEqual
// altijd op even lange buffers draait en de lengte niets verraadt.
export function gelijkConstant(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

// Vergelijkt met een env-waarde. Ontbrekende of lege env = nooit gelijk.
export function klaptMetEnv(invoer: unknown, envWaarde: string | undefined): boolean {
  if (typeof invoer !== "string" || !envWaarde) return false;
  return gelijkConstant(invoer, envWaarde);
}

function handtekening(exp: string, geheim: string): string {
  return createHmac("sha256", geheim).update(exp).digest("hex");
}

// Cookiewaarde "<exp>.<hmac>"; exp in seconden sinds epoch.
export function maakToken(
  geheim: string,
  nu: number = Date.now(),
  levensduurS: number = COOKIE_LEVENSDUUR_S,
): string {
  if (!geheim) throw new Error("Kerstspel-geheim ontbreekt.");
  const exp = String(Math.floor(nu / 1000) + levensduurS);
  return `${exp}.${handtekening(exp, geheim)}`;
}

export function controleerToken(
  token: string | undefined | null,
  geheim: string | undefined,
  nu: number = Date.now(),
): boolean {
  if (!token || !geheim) return false;
  const delen = token.split(".");
  if (delen.length !== 2) return false;
  const [exp, mac] = delen;
  if (!/^\d{1,12}$/.test(exp)) return false;
  if (!gelijkConstant(mac, handtekening(exp, geheim))) return false;
  return Number(exp) * 1000 > nu;
}

export function cookieOpties(sleutel: string) {
  return {
    httpOnly: true,
    // Op Vercel altijd https. Lokaal (ook `next start` over wifi naar een
    // testtoestel) is er geen https, en dan zou een secure-cookie geweigerd worden.
    secure: process.env.VERCEL === "1",
    sameSite: "lax" as const,
    path: `/k/${sleutel}`,
    maxAge: COOKIE_LEVENSDUUR_S,
  };
}

// Heeft deze request een geldige cookie? Leest de env zelf.
export function heeftToegang(cookieWaarde: string | undefined): boolean {
  return controleerToken(cookieWaarde, process.env.KERSTSPEL_GEHEIM);
}

export function sleutelKlopt(sleutel: string): boolean {
  return klaptMetEnv(sleutel, process.env.KERSTSPEL_SLEUTEL);
}

// In-memory teller per IP, zelfde patroon als app/api/auth/login/route.ts.
// Reset bij cold starts of meerdere instances: een basisdrempel, geen
// waterdichte brute-forcebescherming.
const MAX_POGINGEN = 5;
const VENSTER_MS = 10 * 60 * 1000;
const pogingen = new Map<string, { aantal: number; resetOm: number }>();

export function registreerPoging(ip: string, nu: number = Date.now()): boolean {
  const huidig = pogingen.get(ip);
  if (!huidig || huidig.resetOm <= nu) {
    pogingen.set(ip, { aantal: 1, resetOm: nu + VENSTER_MS });
    return true;
  }
  if (huidig.aantal >= MAX_POGINGEN) return false;
  huidig.aantal += 1;
  return true;
}

export function wisPogingen() {
  pogingen.clear();
}

export function clientIp(headers: Headers): string {
  const doorgestuurd = headers.get("x-forwarded-for");
  if (doorgestuurd) return doorgestuurd.split(",")[0]?.trim() || "onbekend";
  return headers.get("x-real-ip") ?? "onbekend";
}

/**
 * Ingang vanaf de kerstpagina (/kerst/<code>/spel): wie de link van de QR-kaart heeft, mag spelen,
 * zonder wachtwoord. Geeft de sleutel van het spel en een verse cookiewaarde, of null als de code
 * niet klopt of het spel niet ingesteld is.
 */
export function ingangViaKerstCode(
  code: unknown,
  env: { kerstCode: string | null; sleutel: string | undefined; geheim: string | undefined },
  nu: number = Date.now(),
): { sleutel: string; token: string } | null {
  if (!env.kerstCode || !env.sleutel || !env.geheim) return null;
  if (!klaptMetEnv(code, env.kerstCode)) return null;
  return { sleutel: env.sleutel, token: maakToken(env.geheim, nu) };
}

// --- de cijferpagina (/k/<sleutel>/cijfers) ---
// Een eigen wachtwoord (KERSTSPEL_CIJFERS_WACHTWOORD) en een eigen cookie, enkel geldig op dat pad.
// Het cookie is gesigneerd met een sleutel die van het wachtwoord afhangt: een nieuw wachtwoord
// maakt alle oude sessies ongeldig.

export const CIJFERS_COOKIE = "ksc";
export const CIJFERS_LEVENSDUUR_S = 7 * 24 * 60 * 60;

export function cijfersGeheim(wachtwoord: string, geheim: string): string {
  return createHmac("sha256", geheim).update(`cijfers\n${wachtwoord}`).digest("hex");
}

/** De env-waarden voor de cijferpagina, of null als ze niet ingesteld is (dan is er geen pagina). */
export function cijfersEnv(env: NodeJS.ProcessEnv = process.env): { wachtwoord: string; geheim: string } | null {
  const wachtwoord = env.KERSTSPEL_CIJFERS_WACHTWOORD;
  const geheim = env.KERSTSPEL_GEHEIM;
  return wachtwoord && geheim ? { wachtwoord, geheim } : null;
}

export function heeftCijferToegang(cookieWaarde: string | undefined, nu: number = Date.now(), env: NodeJS.ProcessEnv = process.env): boolean {
  const c = cijfersEnv(env);
  return c ? controleerToken(cookieWaarde, cijfersGeheim(c.wachtwoord, c.geheim), nu) : false;
}

export function cijfersCookieOpties(sleutel: string) {
  return { ...cookieOpties(sleutel), path: `/k/${sleutel}/cijfers`, maxAge: CIJFERS_LEVENSDUUR_S, sameSite: "strict" as const };
}
