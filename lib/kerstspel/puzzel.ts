import { FIGUREN, type FiguurId } from "./navGraaf";
import { DEMO_PUNTEN, bijElkaar, type PuzzelPunten } from "./puzzelPunten";

// Puzzelstate machine als pure reducer. Geen React, geen three: alles testbaar.
//
// Fasen: intro (de vier slapen, de sok valt) -> nacht (de puzzels) -> ochtend
// (iedereen loopt terug naar zijn startpunt) -> foto.
// De puzzels, in vaste volgorde (elke vlag vergt de vorige):
//  1. Marcel staat aan de chaise en tilt het kussen op: kussen_open, daarna
//     kussen_getild (tijdstap, de opening gloeit). Wolleke kruipt eronder:
//     sok_gevonden.
//  2. Rudy rent naar Wolleke (zonder sok mag hij door de smalle doorgang) en
//     krijgt de sok (beiden op hetzelfde punt): sok_bij_rudy.
//     Rudy vertrekt (rudy_vertrokken) en brengt de sok naar de kast, nu de
//     lange weg want met de sok is de doorgang dicht:
//     sok_aan_kast. Maurice gaat naar zijn plek: maurice_op_plek. Wolleke
//     stuitert op de kast en neemt de sok mee: wolleke_op_kast.
//  3. Wolleke zakt langs de guirlande: aan_guirlande (bovenaan) en hangt de sok
//     aan het haakje: sok_opgehangen.
// De beats (beats.ts) leiden uit deze vlaggen af wat er gloeit.

// De puntnamen van de demo-graaf. Per graaf wijzen ze anders (puzzelPunten.ts);
// de reducer leest ze uit staat.punten.
export const PUNT = DEMO_PUNTEN;

// Voorwerpen waarop een ACTIE kan mikken (naast figuur-ID's).
export const VOORWERP = { kussen: "kussen", kast: "kast", haakje: "haakje" } as const;

export const VLAGGEN = [
  "kussen_open",
  "kussen_getild",
  "sok_gevonden",
  "sok_bij_rudy",
  "rudy_vertrokken",
  "sok_aan_kast",
  "maurice_op_plek",
  "wolleke_op_kast",
  "aan_guirlande",
  "sok_opgehangen",
] as const;
export type Vlag = (typeof VLAGGEN)[number];

export type Fase = "intro" | "nacht" | "ochtend" | "foto";

export interface PuzzelStaat {
  fase: Fase;
  vlaggen: Readonly<Record<Vlag, boolean>>;
  posities: Readonly<Record<FiguurId, string>>;
  startPunten: Readonly<Record<FiguurId, string>>;
  punten: PuzzelPunten;
}

export type PuzzelEvent =
  | { type: "ACTIE"; figuur: FiguurId; doel: string }
  | { type: "AANGEKOMEN"; figuur: FiguurId; punt: string }
  | { type: "START" } // einde van de intro
  | { type: "KLAAR"; stap: "tillen" }; // een tijdstap is voorbij

export const HINT_NA_MS = 10_000;

export function beginStaat(
  startPunten: Readonly<Record<FiguurId, string>>,
  punten: PuzzelPunten = DEMO_PUNTEN,
): PuzzelStaat {
  return {
    punten,
    fase: "intro",
    vlaggen: Object.fromEntries(VLAGGEN.map((v) => [v, false])) as Record<Vlag, boolean>,
    posities: { ...startPunten },
    startPunten: { ...startPunten },
  };
}

// Draagt deze figuur nu de sok? Wolleke vanaf het vinden tot de overdracht en
// opnieuw vanaf de kast; Rudy van de overdracht tot de sok aan de kast ligt.
export function draagtSok(staat: PuzzelStaat, figuur: FiguurId): boolean {
  const v = staat.vlaggen;
  if (figuur === "wolleke") {
    return (v.sok_gevonden && !v.sok_bij_rudy) || (v.wolleke_op_kast && !v.sok_opgehangen);
  }
  if (figuur === "rudy") return v.sok_bij_rudy && !v.sok_aan_kast;
  return false;
}

// Vlaggen die gelden voor de navigatie (NavRand.vereist). Met een figuur erbij
// komt "zonder_sok" mee als die figuur de sok niet draagt (per figuur, dus
// niet bruikbaar zonder figuur).
export function actieveVlaggen(staat: PuzzelStaat, figuur?: FiguurId): Set<string> {
  const vlaggen = new Set<string>(VLAGGEN.filter((v) => staat.vlaggen[v]));
  if (figuur && !draagtSok(staat, figuur)) vlaggen.add("zonder_sok");
  return vlaggen;
}

function zet(staat: PuzzelStaat, vlag: Vlag): PuzzelStaat {
  const vlaggen = { ...staat.vlaggen, [vlag]: true };
  const fase: Fase = vlag === "sok_opgehangen" ? "ochtend" : staat.fase;
  return { ...staat, vlaggen, fase };
}

function allemaalOpPlek(staat: PuzzelStaat): boolean {
  return FIGUREN.every((f) => staat.posities[f] === staat.startPunten[f]);
}

// Aankomst op een punt kan een stap in de puzzel voltooien (kruipen, lopen, stuiteren, zakken).
function naAankomst(staat: PuzzelStaat, figuur: FiguurId): PuzzelStaat {
  const v = staat.vlaggen;
  const p = staat.posities[figuur];
  const PUNT = staat.punten;
  if (staat.fase === "nacht") {
    if (figuur === "wolleke" && p === PUNT.onderKussen && v.kussen_open && !v.sok_gevonden)
      return zet(staat, "sok_gevonden");
    if (figuur === "rudy" && p === PUNT.kastVoet && v.rudy_vertrokken && !v.sok_aan_kast)
      return zet(staat, "sok_aan_kast");
    if (figuur === "maurice" && p === PUNT.mauricePlek && v.sok_aan_kast && !v.maurice_op_plek)
      return zet(staat, "maurice_op_plek");
    if (figuur === "wolleke" && p === PUNT.kastTop && v.maurice_op_plek && !v.wolleke_op_kast)
      return zet(staat, "wolleke_op_kast");
    if (figuur === "wolleke" && p === PUNT.guirlandeTop && v.wolleke_op_kast && !v.aan_guirlande)
      return zet(staat, "aan_guirlande");
  }
  if (staat.fase === "ochtend" && allemaalOpPlek(staat)) {
    return { ...staat, fase: "foto" };
  }
  return staat;
}

// Ongeldige events geven exact hetzelfde staatobject terug (referentie-gelijk).
export function puzzelReducer(staat: PuzzelStaat, event: PuzzelEvent): PuzzelStaat {
  if (event.type === "START") return staat.fase === "intro" ? { ...staat, fase: "nacht" } : staat;
  if (event.type === "KLAAR") {
    const v = staat.vlaggen;
    return staat.fase === "nacht" && v.kussen_open && !v.kussen_getild ? zet(staat, "kussen_getild") : staat;
  }
  if (event.type === "AANGEKOMEN") {
    if (staat.fase === "foto" || staat.fase === "intro") return staat;
    const bijgewerkt = {
      ...staat,
      posities: { ...staat.posities, [event.figuur]: event.punt },
    };
    return naAankomst(bijgewerkt, event.figuur);
  }

  const { figuur, doel } = event;
  const v = staat.vlaggen;
  const PUNT = staat.punten;
  if (staat.fase === "nacht") {
    if (
      figuur === "marcel" &&
      doel === VOORWERP.kussen &&
      staat.posities.marcel === PUNT.chaise &&
      !v.kussen_open
    ) {
      return zet(staat, "kussen_open");
    }
    if (
      figuur === "rudy" &&
      doel === "wolleke" &&
      v.sok_gevonden &&
      !v.sok_bij_rudy &&
      bijElkaar(staat.punten, staat.posities.rudy, staat.posities.wolleke)
    ) {
      return zet(staat, "sok_bij_rudy");
    }
    if (figuur === "rudy" && doel === VOORWERP.kast && v.sok_bij_rudy && !v.rudy_vertrokken) {
      return zet(staat, "rudy_vertrokken");
    }
    if (
      figuur === "wolleke" &&
      doel === VOORWERP.haakje &&
      staat.posities.wolleke === PUNT.haakje &&
      v.aan_guirlande &&
      !v.sok_opgehangen
    ) {
      return zet(staat, "sok_opgehangen");
    }
  }
  return staat;
}
