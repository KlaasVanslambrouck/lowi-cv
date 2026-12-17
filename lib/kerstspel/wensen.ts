// De kerstwensen op de kerstpagina: wie de link heeft, laat een wens achter, en de goedgekeurde
// wensen staan op een muur. Eerst een eenvoudige controle hier (links, e-mail, telefoonnummers),
// daarna de keuring door Jarvis in nidus-api (privé). Wat niet zeker goed is, wacht tot Klaas het
// vrijgeeft op de cijferpagina. Lukt de keuring niet, dan wacht de wens ook: nooit "geweigerd".
// Pure functies, zonder Next-imports, zodat ze testbaar zijn.

import type { JarvisEnv } from "./jarvis";

export const WENS = { min: 3, max: 280 } as const;
export const VAN = { min: 2, max: 40 } as const;
/** Zoveel wensen staan er op de muur (de nieuwste). */
export const MUUR = 60;
/** Zoveel wensen mag een toestel per dag achterlaten. */
export const PER_TOESTEL = 3;
const MAX_REDEN = 200;
const TIMEOUT_MS = 8000;

export type WensStatus = "getoond" | "wacht" | "verborgen";

export interface Invoer {
  van: string | null;
  tekst: string;
}

/** Een wens zoals de muur ze toont: zonder status, toestel of reden. */
export interface MuurWens {
  id: string;
  van: string | null;
  tekst: string;
  gemaakt: string;
}

/** Een wens zoals de cijferpagina ze toont. */
export interface WensRij extends MuurWens {
  dag: string;
  status: WensStatus;
  reden: string | null;
}

/** Wat de keuring besliste, met een korte reden (voor de cijferpagina, nooit voor de bezoeker). */
export interface Keuring {
  status: "getoond" | "wacht";
  reden: string;
}

const lengte = (s: string) => [...s].length;

/** Stuurtekens weg, witruimte samen, Unicode-vorm vast. */
function schoon(tekst: string): string {
  return tekst.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

/** Leest een wens uit de browser; null als ze niet mag (te kort, te lang, geen tekst). */
export function leesInvoer(json: unknown): Invoer | null {
  const j = (json ?? {}) as Record<string, unknown>;
  if (typeof j.tekst !== "string") return null;
  const tekst = schoon(j.tekst);
  if (lengte(tekst) < WENS.min || lengte(tekst) > WENS.max) return null;
  if (j.van !== undefined && j.van !== null && typeof j.van !== "string") return null;
  const van = typeof j.van === "string" ? schoon(j.van) : "";
  if (van && (lengte(van) < VAN.min || lengte(van) > VAN.max)) return null;
  return { van: van || null, tekst };
}

const LINK = /https?:|www\.|\b[\p{L}\p{N}-]+\.(?:be|nl|com|net|org|eu|io|app|info|ly|me|co|shop|xyz)\b/iu;
const MAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[a-z]{2,}/iu;
const NUMMER = /(?:\d[\s./-]?){9,}/; // 9+ cijfers: een datum als 24/12/2026 mag wel

/**
 * Een eerste, vaste controle vóór de keuring: links, e-mailadressen en telefoon- of
 * rekeningnummers wachten altijd op Klaas. Geeft de reden, of null als er niets opvalt.
 */
export function vooraf(invoer: Invoer): string | null {
  const alles = `${invoer.van ?? ""} ${invoer.tekst}`;
  if (LINK.test(alles)) return "vooraf: link";
  if (MAIL.test(alles)) return "vooraf: e-mail";
  if (NUMMER.test(alles)) return "vooraf: nummer";
  return null;
}

function reden(x: unknown, anders: string): string {
  return typeof x === "string" && x.trim() ? schoon(x).slice(0, MAX_REDEN) : anders;
}

/** Vraagt de keuring aan nidus-api. Nooit een fout: bij elk probleem wacht de wens. */
export async function keurWens(invoer: Invoer, env: JarvisEnv, haal: typeof fetch = fetch): Promise<Keuring> {
  try {
    const antwoord = await haal(`${env.url}/kerst/wens/keur`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-kerst-geheim": env.geheim },
      body: JSON.stringify(invoer),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!antwoord.ok) return { status: "wacht", reden: `nidus-${antwoord.status}` };
    const json = (await antwoord.json().catch(() => null)) as { oordeel?: unknown; reden?: unknown } | null;
    if (json?.oordeel === "ok") return { status: "getoond", reden: reden(json.reden, "ok") };
    return { status: "wacht", reden: reden(json?.reden, "twijfel") };
  } catch (fout) {
    return { status: "wacht", reden: fout instanceof DOMException && fout.name === "TimeoutError" ? "time-out" : "netwerk" };
  }
}

export interface WensOpslag {
  /** De nieuwste getoonde wensen, de nieuwste eerst. */
  muur(aantal: number): Promise<MuurWens[]>;
  /** Alle wensen, de nieuwste eerst (voor de cijferpagina). */
  alle(): Promise<WensRij[]>;
  aantalVandaag(dag: string, toestel: string): Promise<number>;
  /** Bewaart de wens als het toestel vandaag nog onder `max` zit; anders null. */
  bewaar(dag: string, toestel: string, invoer: Invoer, keuring: Keuring, max: number): Promise<MuurWens | null>;
  zetStatus(id: string, status: "getoond" | "verborgen"): Promise<void>;
}

/** In het geheugen van de server: enkel om lokaal te testen, zonder Supabase. */
export function geheugenWensen(nu: () => Date = () => new Date()): WensOpslag {
  const lijst: (WensRij & { toestel: string })[] = [];
  let teller = 0;
  const nieuwsteEerst = <T extends { gemaakt: string }>(a: T[]) => [...a].sort((x, y) => y.gemaakt.localeCompare(x.gemaakt));
  const muurWens = ({ id, van, tekst, gemaakt }: MuurWens): MuurWens => ({ id, van, tekst, gemaakt });
  return {
    async muur(aantal) {
      return nieuwsteEerst(lijst.filter((w) => w.status === "getoond")).slice(0, aantal).map(muurWens);
    },
    async alle() {
      return nieuwsteEerst(lijst).map(({ id, dag, van, tekst, status, reden, gemaakt }) => ({ id, dag, van, tekst, status, reden, gemaakt }));
    },
    async aantalVandaag(dag, toestel) {
      return lijst.filter((w) => w.dag === dag && w.toestel === toestel).length;
    },
    async bewaar(dag, toestel, invoer, keuring, max) {
      if (lijst.filter((w) => w.dag === dag && w.toestel === toestel).length >= max) return null;
      teller += 1;
      const rij = { id: `w${teller}`, dag, toestel, ...invoer, status: keuring.status, reden: keuring.reden, gemaakt: new Date(nu().getTime() + teller).toISOString() };
      lijst.push(rij);
      return muurWens(rij);
    },
    async zetStatus(id, status) {
      const rij = lijst.find((w) => w.id === id);
      if (rij) rij.status = status;
    },
  };
}

export type Uitslag =
  | { status: "getoond"; wens: MuurWens }
  | { status: "wacht" }
  | { status: "te-veel" };

export interface StuurAfhankelijkheden {
  opslag: WensOpslag;
  /** De keuring door Jarvis (of lokaal een vaste uitkomst). */
  keur: (invoer: Invoer) => Promise<Keuring>;
  dag: string;
  toestel: string;
}

/**
 * Een nieuwe wens: eerst de limiet per toestel (zodat een volle dag geen keuring kost), dan de
 * vaste controle, dan de keuring, dan bewaren (dat telt nog eens atomisch).
 */
export async function stuurWens(invoer: Invoer, deps: StuurAfhankelijkheden): Promise<Uitslag> {
  const { opslag, keur, dag, toestel } = deps;
  if ((await opslag.aantalVandaag(dag, toestel)) >= PER_TOESTEL) return { status: "te-veel" };
  const verdacht = vooraf(invoer);
  const keuring: Keuring = verdacht ? { status: "wacht", reden: verdacht } : await keur(invoer);
  const wens = await opslag.bewaar(dag, toestel, invoer, keuring, PER_TOESTEL);
  if (!wens) return { status: "te-veel" };
  return keuring.status === "getoond" ? { status: "getoond", wens } : { status: "wacht" };
}

const ID = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|w[0-9]{1,6})$/;

/** Een wens-id uit een formulier op de cijferpagina (een UUID, of lokaal w1, w2 …). */
export function leesWensId(x: unknown): string | null {
  return typeof x === "string" && ID.test(x) ? x : null;
}

/** Of de kerstwensen hier aan staan (KERST_WENSEN=aan). Zo kan de code live vóór de migratie. */
export function kerstWensenAan(env: Record<string, string | undefined> = process.env): boolean {
  return env.KERST_WENSEN?.trim() === "aan";
}
