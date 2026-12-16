// Wat er op een etappe ligt, getrokken uit een zaad: elk spel is anders, maar een herstart
// loopt dezelfde baan opnieuw. Overgenomen uit het goedgekeurde prototype (runner v2), met
// extra's: af en toe een gouden bal (hoog, je moet springen) of een hartje. Elke rij
// hindernissen laat minstens één spoor vrij; banen.test.ts loopt ze uit om dat te bewijzen.

import type { Etappe, Hindernis } from "./etappes";

export type Spoor = 0 | 1 | 2;
export type Soort = Hindernis | "bal" | "goud" | "hart";

export interface Item {
  id: number;
  soort: Soort;
  spoor: Spoor;
  /** Afstand langs de route, in eenheden. */
  d: number;
  /** Een lage hindernis over de hele breedte (kabel, snoer). */
  breed: boolean;
  /** Welke vorm het tekenwerk kiest. */
  variant: number;
  /** Hoogte boven de vloer (voor ballen en hartjes). */
  h: number;
}

/** Vrije loop aan het begin, om te wennen, en aan het einde, om binnen te lopen. */
export const VRIJ_BEGIN = 22;
export const VRIJ_EINDE = 16;
/** Tussen twee rijen hindernissen: zoveel seconden lopen. */
const TUSSENTIJD_S = { min: 1.25, max: 1.95 };
/** Een gouden bal hangt zo hoog dat je moet springen om hem te vangen. */
export const GOUD_HOOGTE = 1.5;
const KANS = { goud: 0.14, hart: 0.07, ballen: 0.75 };

/** Hoe zwaar het spel is: 0 de eerste keer, één hoger na elk uitgespeeld spel. */
export const MAX_NIVEAU = 4;

/** Een etappe op een hoger niveau: sneller, vaker twee sporen dicht, minder tijd tussen de rijen. */
export function opNiveau(etappe: Etappe, niveau: number): Etappe {
  const n = Math.max(0, Math.min(MAX_NIVEAU, Math.floor(niveau)));
  if (n === 0) return etappe;
  return {
    ...etappe,
    snelheid: etappe.snelheid * (1 + 0.06 * n),
    dubbel: Object.keys(etappe.kansen).length ? Math.min(0.6, etappe.dubbel + 0.08 * n) : 0,
    tussentijd: 1 - 0.07 * n,
  };
}

export function maakBaan(etappe: Etappe, lengte: number, zaad: number): Item[] {
  const r = toeval(zaad);
  const items: Item[] = [];
  const voeg = (item: Omit<Item, "id" | "breed" | "variant" | "h"> & Partial<Item>) =>
    items.push({ breed: false, variant: 0, h: 0, ...item, id: items.length });
  const tussen = etappe.tussentijd ?? 1;

  const soorten = Object.keys(etappe.kansen) as Hindernis[];
  let d = VRIJ_BEGIN;
  while (soorten.length > 0 && d < lengte - VRIJ_EINDE) {
    const soort = kies(etappe.kansen, r());
    let vrij: Spoor;
    if (soort === "blok") {
      vrij = spoor(r());
      const anderen = schud(([0, 1, 2] as Spoor[]).filter((s) => s !== vrij), r);
      const bezet = anderen.slice(0, r() < etappe.dubbel ? 2 : 1);
      for (const s of bezet) voeg({ soort: "blok", spoor: s, d, variant: Math.floor(r() * 3) });
    } else if (r() < 0.5) {
      voeg({ soort: "laag", spoor: 1, d, breed: true });
      vrij = spoor(r());
    } else {
      const s = spoor(r());
      vrij = ((s + 1 + Math.floor(r() * 2)) % 3) as Spoor;
      voeg({ soort: "laag", spoor: s, d, variant: Math.floor(r() * 2) });
    }

    // Wat je kan vangen, in het vrije spoor na de rij.
    const extra = r();
    if (extra < KANS.goud) voeg({ soort: "goud", spoor: vrij, d: d + 5, h: GOUD_HOOGTE });
    else if (extra < KANS.goud + KANS.hart) voeg({ soort: "hart", spoor: vrij, d: d + 5, h: 0.6 });
    else if (r() < KANS.ballen) for (let k = 0; k < 4; k++) voeg({ soort: "bal", spoor: vrij, d: d + 3 + k * 1.6, h: 0.6 });

    d += etappe.snelheid * tussen * (TUSSENTIJD_S.min + r() * (TUSSENTIJD_S.max - TUSSENTIJD_S.min));
  }

  if (etappe.finale) {
    // Een slinger ballen over de drie sporen, en een boog ballen vlak voor Maurice.
    const begin = spoor(r());
    for (let k = 0; k < 6; k++) voeg({ soort: "bal", spoor: ((begin + Math.floor(k / 2)) % 3) as Spoor, d: 8 + k * 3.2, h: 0.6 });
    voeg({ soort: "goud", spoor: spoor(r()), d: 8 + 6 * 3.2 + 4, h: GOUD_HOOGTE });
    for (let k = 0; k < 5; k++) voeg({ soort: "bal", spoor: 1, d: lengte - 14 + k * 1.5, h: 0.6 + Math.sin((k / 4) * Math.PI) * 1.1 });
  }
  return items;
}

/**
 * De route wiebelt telkens een beetje anders binnen de gang: een zachte golf opzij, nul aan het
 * begin en het einde. Enkel het tekenwerk verschuift ermee; de motor rekent ten opzichte van
 * het midden van de golf, dus botsen en vangen veranderen niet.
 */
export interface Wiebel {
  amplitude: number;
  golflengte: number;
  fase: number;
  lengte: number;
}

/** Hoeveel ruimte de golf mag nemen: de gang is 4 eenheden breed aan elke kant (0,10 m). */
export const MAX_WIEBEL = 1.2;

export function maakWiebel(zaad: number, lengte: number): Wiebel {
  const r = toeval(zaad ^ 0x9e3779b9);
  return { amplitude: MAX_WIEBEL * (0.5 + 0.5 * r()), golflengte: 35 + 30 * r(), fase: 2 * Math.PI * r(), lengte };
}

export function wiebel(w: Wiebel, d: number): number {
  const rand = Math.max(0, Math.min(1, d / 15, (w.lengte - d) / 15));
  return w.amplitude * rand * Math.sin((2 * Math.PI * d) / w.golflengte + w.fase);
}

function spoor(x: number): Spoor {
  return Math.min(2, Math.floor(x * 3)) as Spoor;
}

function kies(kansen: Etappe["kansen"], getal: number): Hindernis {
  let som = 0;
  const soorten = Object.entries(kansen) as [Hindernis, number][];
  for (const [soort, k] of soorten) {
    som += k;
    if (getal < som) return soort;
  }
  return soorten[soorten.length - 1][0];
}

/** Fisher-Yates met het zaad: altijd dezelfde volgorde voor hetzelfde zaad. */
function schud<T>(lijst: T[], r: () => number): T[] {
  for (let i = lijst.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [lijst[i], lijst[j]] = [lijst[j], lijst[i]];
  }
  return lijst;
}

/** Mulberry32: klein, snel en altijd dezelfde reeks voor hetzelfde zaad. */
export function toeval(zaad: number): () => number {
  let a = zaad >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Het zaad van een etappe: een herstart van dezelfde etappe geeft dezelfde baan. */
export function etappeZaad(zaad: number, etappe: number): number {
  return (zaad + etappe * 101) >>> 0;
}
