// De telling van het kerstproject: wie de kerstpagina bezocht en wie het spel speelde.
// Cookieloos, zoals de kerstexpress (ADR 0002 daar): een toestel is een hash van IP-adres en
// user-agent met een zout dat elke Brusselse dag wisselt. Het zout van vorige dagen verdwijnt,
// dus een toestel telt één keer per dag en is de dag nadien niet meer te herkennen. IP-adres en
// user-agent worden nooit bewaard. Wie wil, geeft in het spel een bijnaam.
// Pure functies, zonder Next-imports, zodat ze testbaar zijn.

import { createHash } from "node:crypto";
import { MAX_NIVEAU } from "./runner/banen";
import { bijnaam } from "./scores";
import type { KaartSoort } from "../kerstKaart";

export const AANTAL_ETAPPES = 4;
const MAX_PUNTEN = 1_000_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** De datum in Brussel, als "YYYY-MM-DD". */
export function brusselsDag(nu: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(nu);
}

/** Wat een toestel verraadt zonder cookie. Wordt enkel gehasht, nooit bewaard. */
export function kenmerk(ip: string, userAgent: string | null): string {
  return `${ip}\n${userAgent ?? ""}`;
}

/** Het toestel als hash met het zout van de dag (32 hex-tekens). */
export function toestelHash(zout: string, kenmerkTekst: string): string {
  return createHash("sha256").update(`${zout}\n${kenmerkTekst}`).digest("hex").slice(0, 32);
}

// --- het spel ---

export type Soort = "start" | "etappe" | "oei" | "einde";
const SOORTEN: readonly Soort[] = ["start", "etappe", "oei", "einde"];

/** Wat het spel bij het einde extra meldt, voor het verhaaltje van Jarvis. */
export interface Tellers {
  ballen: number;
  goud: number;
  /** Hoeveel hartjes er overbleven op het einde (van 3). */
  harten: number;
  /** Alle bonken in het potje, ook die voor een "Oei!". */
  bonken: number;
}

/** Wat het spel meldt. Eén potje = één willekeurige spel-ID, enkel in het geheugen van de browser. */
export interface Melding {
  spel: string;
  soort: Soort;
  /** Hoeveel etappes er gehaald zijn (0–4). */
  gehaald: number;
  niveau: number;
  bijnaam: string | null;
  /** Enkel bij "einde". */
  punten: number | null;
  /** Enkel bij "einde", en enkel als ze kloppen. */
  tellers: Tellers | null;
}

function geheel(x: unknown, min: number, max: number): number | null {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max ? x : null;
}

/** Leest de tellers uit de browser; null als er iets niet klopt (dan zonder tellers). */
export function leesTellers(x: unknown): Tellers | null {
  if (typeof x !== "object" || x === null) return null;
  const t = x as Record<string, unknown>;
  const ballen = geheel(t.ballen, 0, 99_999);
  const goud = geheel(t.goud, 0, 99_999);
  const harten = geheel(t.harten, 0, 99);
  const bonken = geheel(t.bonken, 0, 99_999);
  if (ballen === null || goud === null || harten === null || bonken === null) return null;
  return { ballen, goud, harten, bonken };
}

/** Leest een melding uit de browser; null als er iets niet klopt. */
export function leesMelding(json: unknown): Melding | null {
  const j = (json ?? {}) as Record<string, unknown>;
  const spel = typeof j.spel === "string" ? j.spel.toLowerCase() : "";
  const soort = SOORTEN.find((s) => s === j.soort);
  const gehaald = geheel(j.gehaald, 0, AANTAL_ETAPPES);
  const niveau = geheel(j.niveau, 0, MAX_NIVEAU);
  if (!UUID.test(spel) || !soort || gehaald === null || niveau === null) return null;
  // Een ongeldige bijnaam maakt de melding niet ongeldig: dan telt het potje als anoniem.
  const naam = j.bijnaam === undefined || j.bijnaam === null || j.bijnaam === "" ? null : bijnaam(j.bijnaam);
  let punten: number | null = null;
  let tellers: Tellers | null = null;
  if (soort === "einde") {
    punten = geheel(j.punten, 0, MAX_PUNTEN);
    if (punten === null) return null;
    tellers = leesTellers(j.tellers);
  }
  return { spel, soort, gehaald: soort === "einde" ? AANTAL_ETAPPES : gehaald, niveau, bijnaam: naam, punten, tellers };
}

// --- de opgeslagen rijen ---

export interface BezoekRij {
  dag: string;
  toestel: string;
  keren: number;
}

/** De kerstfilm per toestel per dag: hoe vaak gestart en hoe vaak tot het einde bekeken. */
export interface FilmRij {
  dag: string;
  toestel: string;
  gestart: number;
  uitgekeken: number;
}

export type FilmSoort = "start" | "einde";

/** De melding van de bioscoop: enkel "start" of "einde", anders null. */
export function leesFilmSoort(tekst: string): FilmSoort | null {
  const t = tekst.trim();
  return t === "start" || t === "einde" ? t : null;
}

/** De digitale kaart per toestel per dag: hoe vaak bekeken en hoe vaak opengedaan. */
export interface KaartRij {
  dag: string;
  toestel: string;
  bekeken: number;
  geopend: number;
}

export interface PotjeRij {
  id: string;
  dag: string;
  toestel: string;
  bijnaam: string | null;
  niveau: number;
  gestart: string;
  etappe: number;
  oei: number;
  uitgespeeld: string | null;
  punten: number | null;
  tellers: Tellers | null;
  /** Het eindverhaaltje van Jarvis, als dat er is. */
  verhaal: string | null;
}

export interface TellingOpslag {
  /** Het zout van de dag; maakt het aan als het er nog niet is en wist dat van vorige dagen. */
  zout(dag: string): Promise<string>;
  telBezoek(dag: string, toestel: string): Promise<void>;
  meld(melding: Melding, dag: string, toestel: string): Promise<void>;
  telFilm(dag: string, toestel: string, soort: FilmSoort): Promise<void>;
  telKaart(dag: string, toestel: string, soort: KaartSoort): Promise<void>;
  lees(): Promise<{ bezoeken: BezoekRij[]; potjes: PotjeRij[]; film: FilmRij[]; kaart: KaartRij[] }>;
  /** Eén potje, of null als het (nog) niet bestaat. */
  potje(id: string): Promise<PotjeRij | null>;
  /** Bewaart het verhaaltje, enkel als het potje er nog geen heeft. */
  bewaarVerhaal(id: string, verhaal: string): Promise<void>;
}

/** Past een melding toe op een potje, zoals de SQL-functie kerstspel_meld. */
export function pasToe(vorig: PotjeRij | undefined, m: Melding, dag: string, toestel: string, nu: string): PotjeRij {
  const oei = m.soort === "oei" ? 1 : 0;
  if (!vorig) {
    return {
      id: m.spel,
      dag,
      toestel,
      bijnaam: m.bijnaam,
      niveau: m.niveau,
      gestart: nu,
      etappe: m.gehaald,
      oei,
      uitgespeeld: m.soort === "einde" ? nu : null,
      punten: m.soort === "einde" ? m.punten : null,
      tellers: m.soort === "einde" ? m.tellers : null,
      verhaal: null,
    };
  }
  return {
    ...vorig,
    bijnaam: m.bijnaam ?? vorig.bijnaam,
    etappe: Math.max(vorig.etappe, m.gehaald),
    oei: Math.min(vorig.oei + oei, 10_000),
    uitgespeeld: vorig.uitgespeeld ?? (m.soort === "einde" ? nu : null),
    punten: m.soort === "einde" ? m.punten : vorig.punten,
    tellers: m.soort === "einde" ? m.tellers : vorig.tellers,
  };
}

/** In het geheugen van de server: enkel om lokaal te testen, zonder Supabase. */
export function geheugenTelling(nu: () => Date = () => new Date()): TellingOpslag {
  const zouten = new Map<string, string>();
  const bezoeken = new Map<string, BezoekRij>();
  const potjes = new Map<string, PotjeRij>();
  const film = new Map<string, FilmRij>();
  const kaart = new Map<string, KaartRij>();
  return {
    async zout(dag) {
      for (const d of zouten.keys()) if (d < dag) zouten.delete(d);
      if (!zouten.has(dag)) zouten.set(dag, crypto.randomUUID().replaceAll("-", ""));
      return zouten.get(dag)!;
    },
    async telBezoek(dag, toestel) {
      const sleutel = `${dag}|${toestel}`;
      const vorig = bezoeken.get(sleutel);
      bezoeken.set(sleutel, { dag, toestel, keren: (vorig?.keren ?? 0) + 1 });
    },
    async meld(m, dag, toestel) {
      potjes.set(m.spel, pasToe(potjes.get(m.spel), m, dag, toestel, nu().toISOString()));
    },
    async telFilm(dag, toestel, soort) {
      const sleutel = `${dag}|${toestel}`;
      const vorig = film.get(sleutel) ?? { dag, toestel, gestart: 0, uitgekeken: 0 };
      film.set(sleutel, {
        ...vorig,
        gestart: Math.min(vorig.gestart + (soort === "start" ? 1 : 0), 10_000),
        uitgekeken: Math.min(vorig.uitgekeken + (soort === "einde" ? 1 : 0), 10_000),
      });
    },
    async telKaart(dag, toestel, soort) {
      const sleutel = `${dag}|${toestel}`;
      const vorig = kaart.get(sleutel) ?? { dag, toestel, bekeken: 0, geopend: 0 };
      kaart.set(sleutel, {
        ...vorig,
        bekeken: Math.min(vorig.bekeken + (soort === "bekeken" ? 1 : 0), 10_000),
        geopend: Math.min(vorig.geopend + (soort === "geopend" ? 1 : 0), 10_000),
      });
    },
    async lees() {
      return { bezoeken: [...bezoeken.values()], potjes: [...potjes.values()], film: [...film.values()], kaart: [...kaart.values()] };
    },
    async potje(id) {
      return potjes.get(id) ?? null;
    },
    async bewaarVerhaal(id, verhaal) {
      const p = potjes.get(id);
      if (p && p.verhaal === null) potjes.set(id, { ...p, verhaal });
    },
  };
}

/**
 * Het toestel van vandaag. Het zout wordt per server-instantie onthouden voor de dag, zodat niet
 * elke melding een extra vraag aan de database kost.
 */
export function maakToestelVan(opslag: () => TellingOpslag) {
  let onthouden: { dag: string; zout: string } | null = null;
  return async (nu: number, kenmerkTekst: string): Promise<{ dag: string; toestel: string }> => {
    const dag = brusselsDag(nu);
    if (onthouden?.dag !== dag) onthouden = { dag, zout: await opslag().zout(dag) };
    return { dag, toestel: toestelHash(onthouden.zout, kenmerkTekst) };
  };
}

// --- de cijfers voor de pagina ---

export interface Cijfers {
  bezoek: {
    /** Toestellen opgeteld over de dagen (wie op twee dagen kwam, telt twee keer). */
    toestellen: number;
    keren: number;
    perDag: { dag: string; toestellen: number; keren: number }[];
  };
  film: {
    /** Toestellen die de film startten, opgeteld over de dagen (zoals bij het bezoek). */
    toestellen: number;
    gestart: number;
    uitgekeken: number;
    perDag: { dag: string; toestellen: number; gestart: number; uitgekeken: number }[];
  };
  kaart: {
    /** Toestellen die de digitale kaart bekeken, opgeteld over de dagen (zoals bij het bezoek). */
    toestellen: number;
    bekeken: number;
    /** Hoe vaak er op "Open de kaart" getikt werd. */
    geopend: number;
    perDag: { dag: string; toestellen: number; bekeken: number; geopend: number }[];
  };
  spel: {
    trechter: { gestart: number; etappes: number[]; uitgespeeld: number; oei: number };
    spelers: { naam: string; potjes: number; uitgespeeld: number; beste: number | null; laatst: string }[];
    anoniem: { potjes: number; uitgespeeld: number; toestellen: number };
    perDag: { dag: string; potjes: number; uitgespeeld: number }[];
    /** De verhaaltjes van Jarvis, nieuwste eerst (hoogstens MAX_VERHALEN). */
    verhalen: { naam: string | null; punten: number | null; wanneer: string; tekst: string }[];
  };
}

const MAX_VERHALEN = 30;

const nieuwsteEerst = <T extends { dag: string }>(a: T, b: T) => b.dag.localeCompare(a.dag);

export function berekenCijfers(
  bezoeken: readonly BezoekRij[],
  potjes: readonly PotjeRij[],
  film: readonly FilmRij[] = [],
  kaart: readonly KaartRij[] = [],
): Cijfers {
  const bezoekPerDag = new Map<string, { dag: string; toestellen: number; keren: number }>();
  for (const b of bezoeken) {
    const d = bezoekPerDag.get(b.dag) ?? { dag: b.dag, toestellen: 0, keren: 0 };
    d.toestellen += 1;
    d.keren += b.keren;
    bezoekPerDag.set(b.dag, d);
  }

  const etappes = Array.from({ length: AANTAL_ETAPPES - 1 }, (_, i) => potjes.filter((p) => p.etappe >= i + 1).length);
  const uitgespeeld = (p: PotjeRij) => p.uitgespeeld !== null;

  // Per bijnaam, ongeacht hoofdletters; de schrijfwijze van het laatste potje telt.
  const spelers = new Map<string, Cijfers["spel"]["spelers"][number]>();
  const anoniemeToestellen = new Set<string>();
  const anoniem = { potjes: 0, uitgespeeld: 0, toestellen: 0 };
  for (const p of [...potjes].sort((a, b) => a.gestart.localeCompare(b.gestart))) {
    if (!p.bijnaam) {
      anoniem.potjes += 1;
      if (uitgespeeld(p)) anoniem.uitgespeeld += 1;
      anoniemeToestellen.add(`${p.dag}|${p.toestel}`);
      continue;
    }
    const sleutel = p.bijnaam.toLocaleLowerCase("nl");
    const s = spelers.get(sleutel) ?? { naam: p.bijnaam, potjes: 0, uitgespeeld: 0, beste: null, laatst: p.gestart };
    s.naam = p.bijnaam;
    s.potjes += 1;
    s.laatst = p.gestart;
    if (uitgespeeld(p)) {
      s.uitgespeeld += 1;
      if (p.punten !== null) s.beste = Math.max(s.beste ?? 0, p.punten);
    }
    spelers.set(sleutel, s);
  }
  anoniem.toestellen = anoniemeToestellen.size;

  const potjesPerDag = new Map<string, { dag: string; potjes: number; uitgespeeld: number }>();
  for (const p of potjes) {
    const d = potjesPerDag.get(p.dag) ?? { dag: p.dag, potjes: 0, uitgespeeld: 0 };
    d.potjes += 1;
    if (uitgespeeld(p)) d.uitgespeeld += 1;
    potjesPerDag.set(p.dag, d);
  }

  const filmPerDag = new Map<string, Cijfers["film"]["perDag"][number]>();
  for (const f of film) {
    const d = filmPerDag.get(f.dag) ?? { dag: f.dag, toestellen: 0, gestart: 0, uitgekeken: 0 };
    if (f.gestart > 0) d.toestellen += 1;
    d.gestart += f.gestart;
    d.uitgekeken += f.uitgekeken;
    filmPerDag.set(f.dag, d);
  }

  const kaartPerDag = new Map<string, Cijfers["kaart"]["perDag"][number]>();
  for (const k of kaart) {
    const d = kaartPerDag.get(k.dag) ?? { dag: k.dag, toestellen: 0, bekeken: 0, geopend: 0 };
    d.toestellen += 1;
    d.bekeken += k.bekeken;
    d.geopend += k.geopend;
    kaartPerDag.set(k.dag, d);
  }

  return {
    bezoek: {
      toestellen: bezoeken.length,
      keren: bezoeken.reduce((som, b) => som + b.keren, 0),
      perDag: [...bezoekPerDag.values()].sort(nieuwsteEerst),
    },
    film: {
      toestellen: film.filter((f) => f.gestart > 0).length,
      gestart: film.reduce((som, f) => som + f.gestart, 0),
      uitgekeken: film.reduce((som, f) => som + f.uitgekeken, 0),
      perDag: [...filmPerDag.values()].sort(nieuwsteEerst),
    },
    kaart: {
      toestellen: kaart.length,
      bekeken: kaart.reduce((som, k) => som + k.bekeken, 0),
      geopend: kaart.reduce((som, k) => som + k.geopend, 0),
      perDag: [...kaartPerDag.values()].sort(nieuwsteEerst),
    },
    spel: {
      trechter: {
        gestart: potjes.length,
        etappes,
        uitgespeeld: potjes.filter(uitgespeeld).length,
        oei: potjes.reduce((som, p) => som + p.oei, 0),
      },
      spelers: [...spelers.values()].sort((a, b) => b.potjes - a.potjes || b.laatst.localeCompare(a.laatst)),
      anoniem,
      perDag: [...potjesPerDag.values()].sort(nieuwsteEerst),
      verhalen: potjes
        .filter((p): p is PotjeRij & { verhaal: string } => !!p.verhaal)
        .map((p) => ({ naam: p.bijnaam, punten: p.punten, wanneer: p.uitgespeeld ?? p.gestart, tekst: p.verhaal }))
        .sort((a, b) => b.wanneer.localeCompare(a.wanneer))
        .slice(0, MAX_VERHALEN),
    },
  };
}
