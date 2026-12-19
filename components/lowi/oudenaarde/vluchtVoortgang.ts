// De rekensom achter de vlucht (Vlucht.tsx), zonder DOM: wat de scroll
// betekent voor het kader, de film en de overgang naar het verhaal.
//
// De sectie is een paar schermen hoog; het podium erin plakt onder de header.
// - `in`: het podium schuift binnen (0 = bovenrand onderaan het scherm,
//   1 = bovenrand tegen de header). Het kader groeit dan tot de volle breedte.
// - `voortgang`: zolang het podium plakt, van 0 tot 1.
// - Het verhaal schuift al over het laatste stuk van de sectie (een negatieve
//   marge onderaan, `naloop`), zodat er geen leeg papier tussen film en tekst
//   valt. De film loopt tot vlak daarvoor; dan loopt het laatste beeld over
//   in het papier (`uit`, over UITLOOP podiumhoogte), en is dat klaar op het
//   moment dat de bovenrand van het verhaal de onderrand van het kader haalt.
//   Over de volle breedte is dat de onderkant van het scherm; in de mobiele
//   opstelling ligt er papier onder het kader (`vrij`), en schuift de tekst
//   daar al in terwijl het beeld nog uitloopt.

/** De overgang naar het papier duurt zoveel podiumhoogtes scroll. */
export const UITLOOP = 0.35;

const klem = (x: number) => Math.min(1, Math.max(0, x));

export interface Meting {
  /** bovenrand van de sectie, ten opzichte van de bovenkant van het scherm */
  top: number;
  /** hoogte van de sectie */
  hoogte: number;
  /** hoogte van het plakkende podium */
  podium: number;
  /** waar het podium plakt (hoogte van de header) */
  plak: number;
  /** hoe ver het verhaal over het einde van de sectie schuift (px, 0 = niet) */
  naloop?: number;
  /** vrije ruimte op het podium onder het kader (px): daar mag het verhaal al in */
  vrij?: number;
}

export interface Stand {
  in: number;
  voortgang: number;
  /** tijd in de film, in seconden */
  tijd: number;
  uit: number;
}

/** Waar (in voortgang) de film eindigt en de overgang naar het papier klaar is. */
export function grenzen({ hoogte, podium, naloop = 0, vrij = 0 }: Omit<Meting, "top">): { filmEinde: number; uitEinde: number } {
  const baan = hoogte - podium;
  if (baan <= 0) return { filmEinde: 1, uitEinde: 1 };
  const uitEinde = Math.max(0.5, klem(1 - Math.max(0, naloop - vrij) / baan));
  const filmEinde = Math.max(0.3, uitEinde - (UITLOOP * podium) / baan);
  return { filmEinde, uitEinde };
}

export function vluchtStand(meting: Meting, duur: number): Stand {
  const { top, hoogte, podium, plak } = meting;
  const weg = top - plak;
  const binnen = podium > 0 ? klem(1 - weg / podium) : 1;
  const baan = hoogte - podium;
  const voortgang = baan > 0 ? klem(-weg / baan) : weg <= 0 ? 1 : 0;
  const { filmEinde, uitEinde } = grenzen(meting);
  return {
    in: binnen,
    voortgang,
    tijd: duur * klem(voortgang / filmEinde),
    uit: uitEinde > filmEinde ? klem((voortgang - filmEinde) / (uitEinde - filmEinde)) : voortgang >= filmEinde ? 1 : 0,
  };
}

/** Index van het onderschrift bij een tijd: het laatste dat al begonnen is. */
export function standIndex(tijd: number, standen: readonly { vanaf: number }[]): number {
  let index = 0;
  standen.forEach((stand, i) => {
    if (tijd >= stand.vanaf) index = i;
  });
  return index;
}

/** Hoe ver een onderschrift gevorderd is (0 tot 1), voor de voortgangsbalk. */
export function standDeel(tijd: number, standen: readonly { vanaf: number }[], i: number, duur: number): number {
  const start = standen[i]?.vanaf ?? duur;
  const einde = standen[i + 1]?.vanaf ?? duur;
  if (einde <= start) return tijd >= einde ? 1 : 0;
  return klem((tijd - start) / (einde - start));
}

/**
 * Lichte inertie, zoals de camera van de scènes (useScrollCamera, TAU 0,14 s):
 * de getoonde tijd haalt het doel exponentieel in. Dichtbij springt ze erop.
 */
export function volg(huidig: number, doel: number, dt: number, tau = 0.14): number {
  if (dt <= 0) return huidig;
  const volgende = huidig + (doel - huidig) * (1 - Math.exp(-dt / tau));
  return Math.abs(doel - volgende) < 0.004 ? doel : volgende;
}
