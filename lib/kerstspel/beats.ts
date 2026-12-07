import type { CameraNaam } from "./cameras";
import { FIGUREN, type FiguurId } from "./navGraaf";
import { HINT_NA_MS, VOORWERP, type PuzzelStaat } from "./puzzel";
import { ontmoetPunten } from "./puzzelPunten";

// De beats van het speelbord, als pure functies op de puzzelstaat. Op elk moment
// is er hoogstens één doel dat gloeit; een tik erop laat de juiste figuur de
// actie doen. Geen React, geen three.

export type BeatNaam =
  | "intro"
  | "p1_kussen"
  | "p1_tillen"
  | "p1_kruipen"
  | "p2_naar_rudy"
  | "p2_kast"
  | "p2_route"
  | "p2_hoog"
  | "p2_boing"
  | "p3_guirlande"
  | "p3_haakje"
  | "slot"
  | "foto";

export interface BeatDoel {
  soort: "voorwerp" | "figuur";
  id: string;
}

export interface Beat {
  naam: BeatNaam;
  // Camera uit cameras_v2.json; null in de intro (die heeft een eigen tijdlijn).
  camera: CameraNaam | null;
  doel: BeatDoel | null;
  // De figuur die de actie doet (wiebelt bij de hint).
  figuur: FiguurId | null;
  // Emoji-ballon die bij deze beat hoort.
  ballon?: { figuur: FiguurId; emoji: string };
  // De camera volgt de figuur de hele beat (de lange route).
  volg?: boolean;
}

export function huidigeBeat(staat: PuzzelStaat): Beat {
  const v = staat.vlaggen;
  switch (staat.fase) {
    case "intro":
      return { naam: "intro", camera: null, doel: null, figuur: null };
    case "ochtend":
      return { naam: "slot", camera: "slot", doel: null, figuur: null };
    case "foto":
      return { naam: "foto", camera: "slot", doel: null, figuur: null };
    case "nacht":
      break;
  }
  if (!v.kussen_open) {
    return { naam: "p1_kussen", camera: "p1_kussen", doel: { soort: "voorwerp", id: "kussen" }, figuur: "marcel" };
  }
  if (!v.kussen_getild) {
    return { naam: "p1_tillen", camera: "p1_tillen", doel: null, figuur: "marcel", ballon: { figuur: "marcel", emoji: "😤" } };
  }
  if (!v.sok_gevonden) {
    return { naam: "p1_kruipen", camera: "p1_kruipen", doel: { soort: "voorwerp", id: "sok" }, figuur: "wolleke" };
  }
  if (!v.sok_bij_rudy) {
    return { naam: "p2_naar_rudy", camera: "p2_naar_rudy", doel: { soort: "figuur", id: "rudy" }, figuur: "rudy" };
  }
  if (!v.rudy_vertrokken) {
    return { naam: "p2_kast", camera: "p2_kast", doel: { soort: "voorwerp", id: "kast" }, figuur: "rudy" };
  }
  if (!v.sok_aan_kast) {
    return { naam: "p2_route", camera: "p2_route", doel: null, figuur: "rudy", volg: true };
  }
  if (!v.maurice_op_plek) {
    return {
      naam: "p2_hoog",
      camera: "p2_hoog",
      doel: { soort: "voorwerp", id: "maurice_plek" },
      figuur: "maurice",
      ballon: { figuur: "wolleke", emoji: "❓" },
    };
  }
  if (!v.wolleke_op_kast) {
    return { naam: "p2_boing", camera: "p2_boing", doel: { soort: "figuur", id: "maurice" }, figuur: "wolleke" };
  }
  if (!v.aan_guirlande) {
    return { naam: "p3_guirlande", camera: "p3_guirlande", doel: { soort: "voorwerp", id: "guirlande" }, figuur: "wolleke" };
  }
  return { naam: "p3_haakje", camera: "p3_haakje", doel: { soort: "voorwerp", id: "haakje" }, figuur: "wolleke" };
}

// Ids die gloeien bij deze beat (de plek en Maurice vormen samen één doel).
export function gloeiIds(beat: Beat): string[] {
  if (!beat.doel) return [];
  return beat.doel.id === "maurice_plek" ? ["maurice_plek", "maurice"] : [beat.doel.id];
}

// Wat gebeurt er na een tik op het doel?
export interface Plan {
  figuur: FiguurId;
  naar: string; // punt waar de figuur heen loopt
  start?: string; // ACTIE die meteen bij de tik gaat
  actie?: string; // ACTIE bij aankomst
  daarna?: { punt: string }; // vervolgbeweging na aankomst
  mee?: { figuur: FiguurId; naar: string }; // een andere figuur loopt vanzelf mee
}

// Vertaalt een tik op een doel naar een plan, of null als dat niet kan: het
// verkeerde doel, geen doel in deze beat, of onbereikbaar. `kan` zegt of een
// figuur een punt kan bereiken (A* met haar huidige vlaggen).
export function tikOpDoel(
  staat: PuzzelStaat,
  doelId: string,
  kan: (figuur: FiguurId, punt: string) => boolean,
): Plan | null {
  const beat = huidigeBeat(staat);
  if (!beat.doel) return null;
  const geldig = doelId === beat.doel.id || (beat.naam === "p2_hoog" && doelId === "maurice");
  if (!geldig) return null;
  const P = staat.punten;
  const eerste = (figuur: FiguurId, punten: string[]) => punten.find((p) => kan(figuur, p));
  const maak = (figuur: FiguurId, punten: string[], rest: Omit<Plan, "figuur" | "naar"> = {}): Plan | null => {
    const naar = eerste(figuur, punten);
    return naar ? { figuur, naar, ...rest } : null;
  };

  switch (beat.naam) {
    case "p1_kussen":
      return maak("marcel", [P.chaise], { actie: VOORWERP.kussen });
    case "p1_kruipen":
      return maak("wolleke", [P.onderKussen], { daarna: { punt: P.overdracht } });
    case "p2_naar_rudy":
      // Rudy rent naar Wolleke; zonder sok mag hij door de smalle doorgang.
      return maak("rudy", ontmoetPunten(P, staat.posities.wolleke), { actie: "wolleke" });
    case "p2_kast": {
      // Met de sok is de doorgang dicht: Rudy neemt de lange weg, Wolleke loopt mee.
      const plan = maak("rudy", [P.kastVoet], { start: VOORWERP.kast });
      return plan && kan("wolleke", P.mauricePlek) ? { ...plan, mee: { figuur: "wolleke", naar: P.mauricePlek } } : plan;
    }
    case "p2_hoog":
      return maak("maurice", [P.mauricePlek]);
    case "p2_boing":
      return maak("wolleke", [P.kastTop]);
    case "p3_guirlande":
      return maak("wolleke", [P.guirlandeTop], { daarna: { punt: P.haakje } });
    case "p3_haakje":
      return maak("wolleke", [P.haakje], { actie: VOORWERP.haakje });
    default:
      return null;
  }
}

// Welke figuur wiebelt als de speler 10 s niets doet? Alleen als er een doel is.
export function hintFiguur(staat: PuzzelStaat, inactiefMs: number): FiguurId | null {
  if (inactiefMs < HINT_NA_MS) return null;
  const beat = huidigeBeat(staat);
  return beat.doel ? beat.figuur : null;
}

// Ochtend: wie moet nog naar huis?
export function nogNaarHuis(staat: PuzzelStaat): FiguurId[] {
  return FIGUREN.filter((f) => staat.posities[f] !== staat.startPunten[f]);
}

// --- Intro ---------------------------------------------------------------
// Tijdlijn van de intro, in seconden: de vier slapen, de sok valt, dan zoomt
// de camera kort in op elke figuur die wakker schrikt. Samen met de
// camera-overgang naar p1_kussen blijft het onder 6 s.

const SLAAP_S = 1.4;
const VAL_S = 0.6;
const WAKKER_S = 0.7;
export const INTRO_VOLGORDE: FiguurId[] = ["wolleke", "rudy", "maurice", "marcel"];
export const INTRO_DUUR = SLAAP_S + VAL_S + WAKKER_S * INTRO_VOLGORDE.length;

export interface IntroStand {
  stap: number; // wisselt alleen op de grenzen van de tijdlijn
  camera: CameraNaam;
  ballonnen: Partial<Record<FiguurId, string>>;
}

export function introStand(t: number): IntroStand {
  if (t < SLAAP_S) {
    return { stap: 0, camera: "intro_wijd", ballonnen: Object.fromEntries(FIGUREN.map((f) => [f, "💤"])) };
  }
  if (t < SLAAP_S + VAL_S) {
    return { stap: 1, camera: "intro_wijd", ballonnen: { wolleke: "💥", rudy: "💤", maurice: "💤", marcel: "💤" } };
  }
  const i = Math.min(INTRO_VOLGORDE.length - 1, Math.floor((t - SLAAP_S - VAL_S) / WAKKER_S));
  const wakker = INTRO_VOLGORDE[i];
  const ballonnen: Partial<Record<FiguurId, string>> = { [wakker]: "❗" };
  for (const f of INTRO_VOLGORDE.slice(i + 1)) ballonnen[f] = "💤";
  return { stap: 2 + i, camera: `intro_${wakker}` as CameraNaam, ballonnen };
}

// Ballonnen bij een stap van de tijdlijn (voor de weergave, die enkel de stap kent).
export function introStandVanStap(stap: number): IntroStand {
  if (stap <= 0) return introStand(0);
  if (stap === 1) return introStand(SLAAP_S + 0.01);
  return introStand(SLAAP_S + VAL_S + (stap - 2) * WAKKER_S + 0.01);
}

// --- Slot ----------------------------------------------------------------
// Het intro in omgekeerde volgorde: kort een close-up per figuur terwijl ze naar
// hun plek lopen, daarna wijd.
export const SLOT_VOLGORDE: FiguurId[] = [...INTRO_VOLGORDE].reverse();
const SLOT_CLOSEUP_S = 0.7;
export const SLOT_CLOSEUPS_DUUR = SLOT_CLOSEUP_S * SLOT_VOLGORDE.length;

export function slotCamera(t: number): CameraNaam {
  if (t >= SLOT_CLOSEUPS_DUUR) return "slot";
  return `intro_${SLOT_VOLGORDE[Math.floor(t / SLOT_CLOSEUP_S)]}` as CameraNaam;
}
