import { SITEFILM_REGELS, type FilmRegel } from "@/content/sitefilm";
import type { Language } from "@/types/content";

// Waar de sitefilm staat. De mp4's horen niet in deze publieke repo (te
// groot, zie Personal_branding/CLAUDE.md): ze staan in openbare opslag, en
// NEXT_PUBLIC_SITEFILM_URL is de map waarin beide bestanden staan. Zonder
// (geldige) waarde verschijnt de film nergens: geen knop, geen JSON-LD, geen
// regel in de Markdown. Een nieuwe versie = nieuwe bestanden uploaden en de
// namen hieronder aanpassen. Wordt tijdens de build ingelijnd.

export const SITEFILM_BESTANDEN = {
  /** 1920×1080, H.264, ± 19 MB: voor brede schermen */
  groot: "sitefilm_v01_web_1080.mp4",
  /** 1280×720, H.264, ± 10 MB: voor gsm's en als terugval */
  klein: "sitefilm_v01_web_720.mp4",
} as const;

export interface SitefilmBronnen {
  groot: string;
  klein: string;
}

/** Enkel https, behalve lokaal (localhost of 127.0.0.1) om te testen. */
function basisUrl(waarde: string | undefined): string | null {
  const ruw = waarde?.trim();
  if (!ruw) return null;
  let url: URL;
  try {
    url = new URL(ruw);
  } catch {
    return null;
  }
  const lokaal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(lokaal && url.protocol === "http:")) return null;
  if (url.search || url.hash || url.username || url.password) return null;
  return url.href.replace(/\/+$/, "");
}

/**
 * De twee mp4's van de film, of null als de film (nog) niet online staat.
 * `waarde` is NEXT_PUBLIC_SITEFILM_URL; als argument zodat de tests ze
 * kunnen meegeven. Next lijnt process.env.NEXT_PUBLIC_* enkel in als de
 * naam letterlijk in de code staat, vandaar de standaardwaarde.
 */
export function sitefilmBronnen(waarde: string | undefined = process.env.NEXT_PUBLIC_SITEFILM_URL): SitefilmBronnen | null {
  const basis = basisUrl(waarde);
  if (!basis) return null;
  return {
    groot: `${basis}/${SITEFILM_BESTANDEN.groot}`,
    klein: `${basis}/${SITEFILM_BESTANDEN.klein}`,
  };
}

/** Pad van de ondertitels (app/sitefilm/[spoor]/route.ts). */
export function sitefilmOndertitelPad(taal: Language): string {
  return `/sitefilm/${taal}.vtt`;
}

function tijdcode(seconden: number): string {
  const ms = Math.round(seconden * 1000);
  const uur = Math.floor(ms / 3_600_000);
  const min = Math.floor((ms % 3_600_000) / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  const rest = ms % 1000;
  const twee = (n: number) => String(n).padStart(2, "0");
  return `${twee(uur)}:${twee(min)}:${twee(sec)}.${String(rest).padStart(3, "0")}`;
}

/** De ondertitels als WebVTT, in de taal van het spoor. */
export function sitefilmVtt(taal: Language, regels: readonly FilmRegel[] = SITEFILM_REGELS): string {
  const blokken = regels.map((regel, index) =>
    [String(index + 1), `${tijdcode(regel.start)} --> ${tijdcode(regel.einde)}`, regel[taal]].join("\n"),
  );
  return ["WEBVTT", "", ...blokken.flatMap((blok) => [blok, ""])].join("\n");
}
