import type { FiguurId } from "@/lib/kerstspel/runner/etappes";

// Procedurele animatie van de figuren (geen skelet). Puur: uit de toestand en de klok komt een
// houding voor het lijf en de losse onderdelen uit Blender (beentjes, armpjes, staart; zie
// G3D-opkuis, script 32). Het lijf draait en schaalt rond de voeten, elk onderdeel rond zijn scharnier.

export type Modus = "lopen" | "lucht" | "stil" | "wacht" | "feest";

export interface Invoer {
  /** Klok in seconden. */
  t: number;
  modus: Modus;
  /** Loopsnelheid in eenheden per seconde. */
  snelheid: number;
  /** Verticale snelheid in de lucht, positief is omhoog. */
  vy: number;
  /** Hoe ver de figuur nog opzij moet naar het doelspoor (positief is naar rechts). */
  zij: number;
  /** Seconden sinds de laatste landing (Infinity: geen). */
  sindsLanding: number;
  /** Seconden sinds de laatste bonk (Infinity: geen). */
  sindsBonk: number;
  /** 0–1: hoe diep iemand de figuur indrukt (Maurice als springkussen). */
  indruk?: number;
}

export interface Pose {
  /** Hoogte van het lijf boven de voeten (eenheden). */
  y: number;
  /** Voorover hellen (rad, positief is naar voren). */
  voorover: number;
  /** Draaien rond de verticale as (rad, positief is naar links). */
  draai: number;
  /** Opzij hellen (rad, positief is naar links). */
  opzij: number;
  sx: number;
  sy: number;
  sz: number;
  /** Beentjes naar voren zwaaien (rad, positief: de voet gaat naar voren en omhoog). */
  beenL: number;
  beenR: number;
  /** Armpjes naar voren zwaaien (rad, zelfde richting als de beentjes). */
  armL: number;
  armR: number;
  /** Armpjes opzij omhoog (rad, positief is omhoog, voor beide armen). */
  spreid: number;
  /** Kwispelen van de staart (rad). */
  staart: number;
  /** Extra zwaai van de sok (rad). */
  sok: number;
}

export const RUST: Pose = {
  y: 0, voorover: 0, draai: 0, opzij: 0, sx: 1, sy: 1, sz: 1,
  beenL: 0, beenR: 0, armL: 0, armR: 0, spreid: 0, staart: 0, sok: 0,
};

const klem = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const actief = (t: number) => t >= 0 && Number.isFinite(t);
/** Gedempte veer: start op 1, schommelt uit. */
const veer = (t: number, demping: number, freq: number) => (actief(t) ? Math.exp(-demping * t) * Math.cos(freq * t) : 0);
const golf = (t: number, demping: number, freq: number) => (actief(t) ? Math.exp(-demping * t) * Math.sin(freq * t) : 0);

/**
 * Hoe elke figuur stapt. `tempo` maal de snelheid geeft de fase; elke halve periode is één stap.
 * `been`: hoe ver de beentjes zwaaien; bij Rudy (zittend) tillen ze om beurten op in plaats van te zwaaien.
 */
const GANG: Record<FiguurId, { tempo: number; hop: number; wieg: number; voorover: number; kruip: number; been: number; arm: number }> = {
  wolleke: { tempo: 1.5, hop: 0.12, wieg: 0.14, voorover: 0.1, kruip: 0, been: 0.75, arm: 0.6 },
  rudy: { tempo: 1.1, hop: 0.14, wieg: 0.12, voorover: 0.08, kruip: 0, been: 0.7, arm: 0.55 },
  marcel: { tempo: 0.8, hop: 0.015, wieg: 0.04, voorover: 0.02, kruip: 0.09, been: 0, arm: 0 },
  maurice: { tempo: 0.8, hop: 0.04, wieg: 0.05, voorover: 0.02, kruip: 0.05, been: 0, arm: 0 },
};

export function pose(id: FiguurId, inv: Invoer): Pose {
  const g = GANG[id];
  const p: Pose = { ...RUST };
  let rek = 1; // > 1: hoger en smaller
  let lengte = 1; // Marcel: langer en platter (rupsgang)

  switch (inv.modus) {
    case "lopen": {
      const fase = inv.t * inv.snelheid * g.tempo;
      const s = Math.sin(fase);
      const stap = Math.abs(s); // 0 bij het neerkomen, 1 midden in de stap
      p.y = stap * g.hop;
      p.opzij = s * g.wieg; // het gewicht gaat naar het steunbeen
      p.voorover = g.voorover;
      rek = 1 + (stap - 0.6) * (g.hop > 0.1 ? 0.12 : 0.02);
      lengte = 1 + Math.sin(fase * 2) * g.kruip;
      if (id === "rudy") {
        // zittend: om beurten een beentje optillen en neerzetten, armpjes in tegenfase
        p.beenL = Math.max(0, s) * g.been;
        p.beenR = Math.max(0, -s) * g.been;
      } else {
        p.beenL = s * g.been;
        p.beenR = -s * g.been;
      }
      p.armL = -s * g.arm;
      p.armR = s * g.arm;
      p.spreid = 0.1;
      p.staart = s * 0.45;
      p.sok = Math.sin(fase - 0.9) * 0.22;
      break;
    }
    case "lucht": {
      const op = klem(inv.vy * 0.05, -1, 1); // 1 bij het afzetten, −1 bij het vallen
      rek = 1 + klem(inv.vy * 0.02, -0.08, 0.16);
      p.voorover = -op * (id === "rudy" ? 0.2 : 0.1);
      // beentjes opgetrokken, armpjes omhoog
      p.beenL = id === "rudy" ? 0.6 : 0.35;
      p.beenR = id === "rudy" ? 0.6 : -0.25;
      p.spreid = 0.7 + op * 0.3;
      p.armL = p.armR = -0.2;
      p.staart = -0.3 + op * 0.3;
      p.sok = -op * 0.4;
      break;
    }
    case "wacht": {
      // ongeduldig wachten op de loper: trappelen en wuiven
      const fase = inv.t * 6;
      p.y = Math.abs(Math.sin(fase)) * 0.1;
      p.opzij = Math.sin(fase * 0.5) * 0.15;
      rek = 1 + (Math.abs(Math.sin(fase)) - 0.5) * 0.08;
      p.beenL = Math.max(0, Math.sin(fase)) * 0.4;
      p.beenR = Math.max(0, -Math.sin(fase)) * 0.4;
      p.spreid = 0.9 + Math.sin(inv.t * 10) * 0.4; // wuiven
      p.staart = Math.sin(inv.t * 9) * 0.5;
      break;
    }
    case "feest": {
      const fase = inv.t * 7;
      const stap = Math.abs(Math.sin(fase));
      p.y = stap * (id === "marcel" || id === "maurice" ? 0.25 : 0.5);
      p.opzij = Math.sin(fase) * 0.25;
      p.draai = Math.sin(inv.t * 2.3) * 0.5;
      rek = 1 + (stap - 0.5) * 0.25;
      p.beenL = p.beenR = (1 - stap) * 0.3;
      p.spreid = 1.1 + Math.sin(inv.t * 12) * 0.35; // armen in de lucht
      p.staart = Math.sin(inv.t * 14) * 0.6;
      p.sok = Math.sin(fase - 0.9) * 0.3;
      break;
    }
    case "stil": {
      // ademen en rondkijken
      rek = 1 + Math.sin(inv.t * 2.2) * 0.025;
      p.draai = Math.sin(inv.t * 0.7) * 0.18;
      p.armL = p.armR = Math.sin(inv.t * 2.2) * 0.05;
      p.staart = Math.sin(inv.t * 1.6) * 0.2;
      break;
    }
  }

  // Spoorwissel: overhellen en de kop al naar het nieuwe spoor draaien.
  if (inv.modus === "lopen" || inv.modus === "lucht") {
    p.opzij -= klem(inv.zij, -1.5, 1.5) * 0.25;
    p.draai -= klem(inv.zij, -1.5, 1.5) * 0.18;
  }
  // Landing: indeuken en uitveren; de armpjes veren mee.
  const land = veer(inv.sindsLanding, 10, 26);
  rek -= 0.22 * land;
  p.spreid += 0.4 * Math.max(0, land);
  // Bonk: schudden, achterover, armpjes de lucht in.
  const bonk = inv.sindsBonk < 0.6 ? veer(inv.sindsBonk, 7, 9) : 0;
  p.opzij += 0.35 * golf(inv.sindsBonk, 5, 38);
  p.voorover -= 0.35 * bonk;
  p.spreid += 0.9 * Math.max(0, bonk);
  p.beenL += 0.4 * Math.max(0, bonk);
  p.beenR += 0.4 * Math.max(0, bonk);
  p.sok += 0.6 * golf(inv.sindsBonk, 4, 22);
  // Ingedrukt (Maurice): plat en breed.
  rek *= 1 - klem(inv.indruk ?? 0, 0, 1) * 0.5;

  rek = klem(rek, 0.4, 1.4);
  p.sy = rek / Math.sqrt(lengte);
  p.sx = 1 / Math.sqrt(rek);
  p.sz = (1 / Math.sqrt(rek)) * lengte;
  return p;
}
