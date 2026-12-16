// De motor van de runner: een pure simulatie zonder tekenwerk of klok, zoals de Geheime Rit.
// Het scherm roept stap() aan met de acties sinds het vorige beeld en de verstreken tijd, en
// tekent wat terugkomt. De figuur staat op afstand `d` langs de route en `x` opzij (positief
// is rechts), op hoogte `y`. Alles in spel-eenheden (K = 40 per meter).

import { etappeZaad, type Item, maakBaan, maakWiebel, opNiveau, type Spoor, type Wiebel } from "./banen";
import { ETAPPES, type Etappe } from "./etappes";

export type Actie = "links" | "rechts" | "spring";
export type Fase = "lopen" | "oei" | "etappeKlaar" | "slot";
export type ItemStaat = "ligt" | "gevangen" | "geraakt" | "opzij";

export type Gebeurtenis =
  | { soort: "bal"; item: number }
  | { soort: "goud"; item: number }
  | { soort: "hart"; item: number }
  | { soort: "bonus"; punten: number }
  | { soort: "bonk"; item: number }
  | { soort: "geraakt"; item: number }
  | { soort: "opzij"; item: number }
  | { soort: "sprong" };

export interface Spel {
  /**
   * lopen: de figuur loopt. oei: drie keer gebotst, de etappe moet opnieuw.
   * etappeKlaar: wacht op volgende(). slot: de laatste etappe is uitgelopen (het tekenwerk
   * speelt het slot: stuiteren op Maurice en de sok ophangen).
   */
  fase: Fase;
  etappes: readonly Etappe[];
  /** De huidige etappe, aangepast aan het niveau (snelheid, hindernissen). */
  huidig: Etappe;
  /** 0 de eerste keer; elk uitgespeeld spel maakt het volgende iets moeilijker. */
  niveau: number;
  /** Hoe de route deze keer opzij wiebelt (enkel voor het tekenwerk). */
  wiebel: Wiebel;
  /** Lengte van elke route, in eenheden. */
  lengtes: readonly number[];
  zaad: number;
  etappe: number;
  items: readonly Item[];
  /** De staat van elk item, op index `id`. */
  staat: readonly ItemStaat[];
  spoor: Spoor;
  x: number;
  y: number;
  /** Verticale snelheid, positief is omhoog. */
  vy: number;
  d: number;
  /** Na een bonk loopt de figuur even trager; 1 is volle snelheid. */
  rem: number;
  /** Seconden dat een nieuwe bonk niet telt. */
  onkwetsbaar: number;
  harten: number;
  ballen: number;
  goud: number;
  /** De score: ballen, gouden ballen en een bonus per hartje dat overblijft, maal het niveau. */
  punten: number;
  /** De vangst bij het begin van deze etappe, waarnaar een herstart terugkeert. */
  bijBegin: Vangst;
  herstarts: number;
  /** Seconden sinds het begin van deze etappe. */
  tijd: number;
  /** Wat er gebeurde tijdens de laatste stap(), voor geluid en ballonnetjes. */
  gebeurtenissen: readonly Gebeurtenis[];
}

export const SPOREN = [-1.6, 0, 1.6] as const;
export const HARTEN = 3;
// Een sprong gaat tot SPRONG² / (2 × ZWAARTEKRACHT) ≈ 1,38 eenheden, net onder een blok, en duurt
// ±0,63 s, zoals in het prototype (7,6 en 24 gaven 1,2: "niet hoog genoeg", Klaas, 16 december).
export const SPRONG = 8.8;
export const ZWAARTEKRACHT = 28;
/** Hoe hoog je moet zijn om over een hindernis te raken. Een blok is hoger dan een sprong. */
export const HOOGTE = { blok: 1.5, laag: 0.36 } as const;
/** Voorbij het einde van de route loopt de figuur nog zo ver, tot bij wie overneemt. */
export const UITLOOP = 1.5;

const TUSSENSTAP_S = 1 / 120;
const ONKWETSBAAR_S = 1.2;
const REM_NA_BONK = 0.35;
const REM_HERSTEL_PER_S = 0.8;
const ZIJWAARTS_PER_S = 14;

/** Punten, vóór de factor van het niveau. */
export const PUNTEN = { bal: 10, goud: 50, hartOver: 25 } as const;

export function niveauFactor(niveau: number): number {
  return 1 + 0.25 * niveau;
}

type Vangst = Pick<Spel, "ballen" | "goud" | "punten">;
const GEEN: Vangst = { ballen: 0, goud: 0, punten: 0 };

export function nieuwSpel(
  lengtes: readonly number[],
  zaad: number,
  etappe = 0,
  etappes: readonly Etappe[] = ETAPPES,
  niveau = 0,
): Spel {
  if (lengtes.length !== etappes.length) throw new Error("Elke etappe heeft een route nodig.");
  return begin({ etappes, lengtes, zaad, niveau, herstarts: 0, ...GEEN }, etappe);
}

function begin(
  basis: Pick<Spel, "etappes" | "lengtes" | "zaad" | "niveau" | "herstarts"> & Vangst,
  etappe: number,
): Spel {
  const huidig = opNiveau(basis.etappes[etappe], basis.niveau);
  const zaad = etappeZaad(basis.zaad, etappe);
  const items = maakBaan(huidig, basis.lengtes[etappe], zaad);
  const vangst = { ballen: basis.ballen, goud: basis.goud, punten: basis.punten };
  return {
    etappes: basis.etappes,
    lengtes: basis.lengtes,
    zaad: basis.zaad,
    niveau: basis.niveau,
    herstarts: basis.herstarts,
    ...vangst,
    huidig,
    wiebel: maakWiebel(zaad, basis.lengtes[etappe]),
    fase: "lopen",
    etappe,
    items,
    staat: items.map(() => "ligt"),
    spoor: 1,
    x: 0,
    y: 0,
    vy: 0,
    d: 0,
    rem: 1,
    onkwetsbaar: 0,
    harten: HARTEN,
    bijBegin: vangst,
    tijd: 0,
    gebeurtenissen: [],
  };
}

/** Na "Oei!": dezelfde etappe en dezelfde baan van voren af aan, met de vangst van bij het begin. */
export function herstart(spel: Spel): Spel {
  return begin({ ...spel, ...spel.bijBegin, herstarts: spel.herstarts + 1 }, spel.etappe);
}

/** De volgende etappe, als deze klaar is. */
export function volgende(spel: Spel): Spel {
  if (spel.fase !== "etappeKlaar") return spel;
  return begin(spel, spel.etappe + 1);
}

export function stap(spel: Spel, acties: readonly Actie[], ms: number): Spel {
  if (spel.fase !== "lopen") return spel.gebeurtenissen.length ? { ...spel, gebeurtenissen: [] } : spel;
  const s: Spel & { staat: ItemStaat[]; gebeurtenissen: Gebeurtenis[] } = {
    ...spel,
    staat: [...spel.staat],
    gebeurtenissen: [],
  };
  for (const actie of acties) {
    if (actie === "links") s.spoor = Math.max(0, s.spoor - 1) as Spoor;
    else if (actie === "rechts") s.spoor = Math.min(2, s.spoor + 1) as Spoor;
    else if (s.y <= 0.001) {
      s.vy = SPRONG;
      s.gebeurtenissen.push({ soort: "sprong" });
    }
  }
  for (let rest = ms / 1000; rest > 1e-9 && s.fase === "lopen"; rest -= TUSSENSTAP_S) {
    tussenstap(s, Math.min(rest, TUSSENSTAP_S));
  }
  return s;
}

function tussenstap(s: Spel & { staat: ItemStaat[]; gebeurtenissen: Gebeurtenis[] }, dt: number) {
  const etappe = s.huidig;
  const lengte = s.lengtes[s.etappe];
  const factor = niveauFactor(s.niveau);
  s.tijd += dt;
  s.rem = Math.min(1, s.rem + dt * REM_HERSTEL_PER_S);
  s.d += etappe.snelheid * s.rem * dt;
  s.x += (SPOREN[s.spoor] - s.x) * Math.min(1, dt * ZIJWAARTS_PER_S);
  s.vy -= ZWAARTEKRACHT * dt;
  s.y = Math.max(0, s.y + s.vy * dt);
  if (s.y === 0) s.vy = Math.max(0, s.vy);
  s.onkwetsbaar = Math.max(0, s.onkwetsbaar - dt);

  for (const item of s.items) {
    if (s.staat[item.id] !== "ligt") continue;
    const voor = Math.abs(s.d - item.d);
    if (voor > 1.2) continue;
    const opzij = Math.abs(s.x - SPOREN[item.spoor]);
    if (item.soort === "bal" || item.soort === "goud" || item.soort === "hart") {
      if (opzij < 0.8 && voor < 0.6 && Math.abs(s.y + 0.5 - item.h) < 0.9) {
        s.staat[item.id] = "gevangen";
        if (item.soort === "bal") {
          s.ballen += 1;
          s.punten += Math.round(PUNTEN.bal * factor);
        } else if (item.soort === "goud") {
          s.goud += 1;
          s.punten += Math.round(PUNTEN.goud * factor);
        } else s.harten = Math.min(HARTEN, s.harten + 1);
        s.gebeurtenissen.push({ soort: item.soort, item: item.id });
      }
      continue;
    }
    const diepte = item.soort === "blok" ? 0.65 : item.breed ? 0.15 : 0.45;
    if (voor > diepte + 0.3) continue;
    if (!item.breed && opzij > 0.95) continue;
    if (s.y >= HOOGTE[item.soort]) continue;

    if (item.soort === "laag" && etappe.duwtLaag) {
      s.staat[item.id] = "opzij";
      s.gebeurtenissen.push({ soort: "opzij", item: item.id });
      continue;
    }
    s.staat[item.id] = "geraakt";
    if (s.onkwetsbaar > 0) {
      s.gebeurtenissen.push({ soort: "geraakt", item: item.id });
      continue;
    }
    s.harten -= 1;
    s.rem = REM_NA_BONK;
    s.onkwetsbaar = ONKWETSBAAR_S;
    s.gebeurtenissen.push({ soort: "bonk", item: item.id });
    if (s.harten <= 0) {
      s.fase = "oei";
      return;
    }
  }

  if (etappe.finale && s.d >= lengte) s.fase = "slot";
  else if (s.d >= lengte + UITLOOP) s.fase = "etappeKlaar";
  if (s.fase !== "lopen") {
    // Een bonus voor elk hartje dat overblijft.
    const bonus = Math.round(PUNTEN.hartOver * s.harten * factor);
    s.punten += bonus;
    s.gebeurtenissen.push({ soort: "bonus", punten: bonus });
  }
}

/** Hoe ver de figuur in deze etappe is, van 0 tot 1. */
export function voortgang(spel: Spel): number {
  return Math.min(1, Math.max(0, spel.d / spel.lengtes[spel.etappe]));
}
