// Koppeling tussen de generieke puzzellogica (puzzel.ts) en de puntnamen van een
// concrete graaf. Eén bestand: de reducer blijft generiek, demo en echte graaf
// werken allebei. Een nieuwe graaf = hier een set toevoegen.

import type { NavGraaf } from "./navGraaf";

export interface PuzzelPunten {
  chaise: string; // Marcel staat hier om het kussen open te maken
  onderKussen: string; // Wolleke vindt hier de sok
  overdracht: string; // Wolleke springt hierheen na het kruipen; Rudy rent erheen voor de sok
  kastVoet: string; // Rudy brengt de sok hierheen
  mauricePlek: string; // Maurice staat hier; Wolleke stuitert van hier de kast op
  kastTop: string; // bovenop de kast
  guirlandeTop: string; // bovenaan de guirlande: hier begint Wolleke te zakken
  haakje: string; // eindpunt van de sok
  // Groepen punten die tellen als "bij elkaar" voor de sokoverdracht
  // (twee punten in dezelfde groep, of hetzelfde punt).
  bijElkaar: string[][];
}

export const DEMO_PUNTEN: PuzzelPunten = {
  chaise: "chaise",
  onderKussen: "onder_kussen",
  overdracht: "chaise",
  kastVoet: "kast_voet",
  mauricePlek: "maurice_plek",
  kastTop: "kast_top",
  guirlandeTop: "guirlande_top",
  haakje: "haakje",
  bijElkaar: [],
};

export const ECHTE_PUNTEN: PuzzelPunten = {
  chaise: "h_chaise",
  onderKussen: "h_onder_kussen",
  overdracht: "v_chaise",
  kastVoet: "v_kast2",
  mauricePlek: "v_kast1",
  kastTop: "h_kast1_top",
  guirlandeTop: "h_guirlande_top",
  haakje: "h_haakje",
  // De overdracht gebeurt op één punt (v_chaise): geen groepen nodig.
  bijElkaar: [],
};

function bevatAlles(graaf: NavGraaf, punten: PuzzelPunten): boolean {
  const ids = new Set(graaf.punten.map((p) => p.id));
  return (
    [punten.chaise, punten.onderKussen, punten.overdracht, punten.kastVoet, punten.mauricePlek, punten.kastTop, punten.guirlandeTop, punten.haakje] as string[]
  ).every((id) => ids.has(id));
}

export function kiesPunten(graaf: NavGraaf): PuzzelPunten {
  return bevatAlles(graaf, ECHTE_PUNTEN) ? ECHTE_PUNTEN : DEMO_PUNTEN;
}

export function bijElkaar(punten: PuzzelPunten, a: string, b: string): boolean {
  return a === b || punten.bijElkaar.some((g) => g.includes(a) && g.includes(b));
}

// Punten waar Rudy terecht kan om de sok van Wolleke te krijgen: haar eigen punt
// eerst, daarna de punten die als "bij elkaar" tellen.
export function ontmoetPunten(punten: PuzzelPunten, wollekePunt: string): string[] {
  const rest = punten.bijElkaar.filter((g) => g.includes(wollekePunt)).flatMap((g) => g.filter((p) => p !== wollekePunt));
  return [wollekePunt, ...rest];
}

// Benoemde objecten in wereld.glb -> doel-id van een tik en gloed.
export const OBJECT_NAAR_DOEL: Record<string, string> = {
  spel_zitkussen_chaise: "kussen",
  spel_sok_wolleke: "sok",
  spel_haakje_5: "haakje",
  spel_guirlande_einde: "guirlande",
  spel_maurice_plek: "maurice_plek",
  "wereld_creme_gebreid.001+plant_blad.001_plant_platenkast": "kast",
  // De glTF-lader haalt punten uit knoopnamen: dezelfde naam zoals three hem kent.
  "wereld_creme_gebreid001+plant_blad001_plant_platenkast": "kast",
  // De bovenkant van de kast: ook de guirlande die erlangs ligt.
  "wereld_dennengroen.001_guirlande_platenkast": "kast",
  wereld_dennengroen001_guirlande_platenkast: "kast",
};
