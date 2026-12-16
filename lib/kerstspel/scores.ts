// De scorelijst van het kerstspel: wie wil, zet zijn score op de lijst onder een zelfgekozen
// bijnaam. Meedoen is een keuze; er wordt niets anders bewaard dan de bijnaam, de score en het
// tijdstip (geen IP, geen cookie-ID). Pure functies, zonder Next-imports, zodat ze testbaar zijn.

import { MAX_NIVEAU } from "./runner/banen";
import { HARTEN, niveauFactor, PUNTEN } from "./runner/motor";

export interface Inzending {
  bijnaam: string;
  punten: number;
  ballen: number;
  goud: number;
  niveau: number;
}

export interface Score extends Inzending {
  id: string;
  datum: string;
}

export const BIJNAAM = { min: 2, max: 16 } as const;
export const TOP = 10;
const AANTAL_ETAPPES = 4;
const MAX = { ballen: 400, goud: 40 } as const;

// Letters, cijfers, emoji en een paar leestekens. Geen < > / \ of andere code-tekens.
const TOEGELATEN = /^[\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}‍️ _.'!-]+$/u;

/** Kuist een bijnaam op (spaties, Unicode-vorm); null als hij niet mag. */
export function bijnaam(invoer: unknown): string | null {
  if (typeof invoer !== "string") return null;
  const naam = invoer.normalize("NFC").replace(/\s+/g, " ").trim();
  const lengte = [...new Intl.Segmenter("nl", { granularity: "grapheme" }).segment(naam)].length;
  if (lengte < BIJNAAM.min || lengte > BIJNAAM.max) return null;
  return TOEGELATEN.test(naam) ? naam : null;
}

function geheel(x: unknown, min: number, max: number): number | null {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max ? x : null;
}

/**
 * Leest een inzending uit de client. De score moet kunnen kloppen met de vangst: hoogstens de
 * punten van de ballen en de gouden ballen, plus de bonus van drie hartjes per etappe, maal het
 * niveau. Zo blijft een opgeblazen getal buiten de lijst.
 */
export function leesInzending(json: unknown): Inzending | null {
  const j = (json ?? {}) as Record<string, unknown>;
  const naam = bijnaam(j.bijnaam);
  const ballen = geheel(j.ballen, 0, MAX.ballen);
  const goud = geheel(j.goud, 0, MAX.goud);
  const niveau = geheel(j.niveau, 0, MAX_NIVEAU);
  if (naam === null || ballen === null || goud === null || niveau === null) return null;
  const hoogstens = Math.ceil(
    (ballen * PUNTEN.bal + goud * PUNTEN.goud + AANTAL_ETAPPES * HARTEN * PUNTEN.hartOver) * niveauFactor(niveau),
  ) + AANTAL_ETAPPES + ballen + goud; // marge voor afrondingen
  const punten = geheel(j.punten, 0, hoogstens);
  if (punten === null) return null;
  return { bijnaam: naam, punten, ballen, goud, niveau };
}

/** Hoogste score eerst; bij gelijke stand telt wie eerst was. */
export function sorteer(scores: readonly Score[]): Score[] {
  return [...scores].sort((a, b) => b.punten - a.punten || a.datum.localeCompare(b.datum));
}

export interface ScoreOpslag {
  top(aantal: number): Promise<Score[]>;
  /** Voegt een score toe en geeft ze terug, met de plaats in de hele lijst (1 = eerste). */
  voegToe(inzending: Inzending): Promise<{ score: Score; plaats: number }>;
}

/** In het geheugen van de server: enkel om lokaal te testen, zonder Supabase. */
export function geheugenOpslag(nu: () => Date = () => new Date()): ScoreOpslag {
  const lijst: Score[] = [];
  let teller = 0;
  return {
    async top(aantal) {
      return sorteer(lijst).slice(0, aantal);
    },
    async voegToe(inzending) {
      teller += 1;
      const score: Score = { ...inzending, id: String(teller), datum: nu().toISOString() };
      lijst.push(score);
      return { score, plaats: sorteer(lijst).findIndex((s) => s.id === score.id) + 1 };
    },
  };
}

/** Een eenvoudige limiet per sleutel (bv. IP): hoogstens `max` keer per venster. */
export function maakLimiet(max: number, vensterMs: number) {
  const tellers = new Map<string, { aantal: number; resetOm: number }>();
  return (sleutel: string, nu: number = Date.now()): boolean => {
    const t = tellers.get(sleutel);
    if (!t || t.resetOm <= nu) {
      tellers.set(sleutel, { aantal: 1, resetOm: nu + vensterMs });
      return true;
    }
    if (t.aantal >= max) return false;
    t.aantal += 1;
    return true;
  };
}
