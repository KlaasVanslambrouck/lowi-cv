// De telling van het kerstproject: wie de kerstpagina bezocht en wie het spel speelde.
// Cookieloos, zoals de kerstexpress (ADR 0002 daar): een toestel is een hash van IP-adres en
// user-agent met een zout dat elke Brusselse dag wisselt. Het zout van vorige dagen verdwijnt,
// dus een toestel telt één keer per dag en is de dag nadien niet meer te herkennen. IP-adres en
// user-agent worden nooit bewaard. Wie wil, geeft in het spel een bijnaam.
// Pure functies, zonder Next-imports, zodat ze testbaar zijn.

import { createHash } from "node:crypto";
import { MAX_NIVEAU } from "./runner/banen";
import { bijnaam } from "./scores";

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
}

function geheel(x: unknown, min: number, max: number): number | null {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max ? x : null;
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
  if (soort === "einde") {
    punten = geheel(j.punten, 0, MAX_PUNTEN);
    if (punten === null) return null;
  }
  return { spel, soort, gehaald: soort === "einde" ? AANTAL_ETAPPES : gehaald, niveau, bijnaam: naam, punten };
}

// --- de opgeslagen rijen ---

export interface BezoekRij {
  dag: string;
  toestel: string;
  keren: number;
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
}

export interface TellingOpslag {
  /** Het zout van de dag; maakt het aan als het er nog niet is en wist dat van vorige dagen. */
  zout(dag: string): Promise<string>;
  telBezoek(dag: string, toestel: string): Promise<void>;
  meld(melding: Melding, dag: string, toestel: string): Promise<void>;
  lees(): Promise<{ bezoeken: BezoekRij[]; potjes: PotjeRij[] }>;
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
    };
  }
  return {
    ...vorig,
    bijnaam: m.bijnaam ?? vorig.bijnaam,
    etappe: Math.max(vorig.etappe, m.gehaald),
    oei: Math.min(vorig.oei + oei, 10_000),
    uitgespeeld: vorig.uitgespeeld ?? (m.soort === "einde" ? nu : null),
    punten: m.soort === "einde" ? m.punten : vorig.punten,
  };
}

/** In het geheugen van de server: enkel om lokaal te testen, zonder Supabase. */
export function geheugenTelling(nu: () => Date = () => new Date()): TellingOpslag {
  const zouten = new Map<string, string>();
  const bezoeken = new Map<string, BezoekRij>();
  const potjes = new Map<string, PotjeRij>();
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
    async lees() {
      return { bezoeken: [...bezoeken.values()], potjes: [...potjes.values()] };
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
  spel: {
    trechter: { gestart: number; etappes: number[]; uitgespeeld: number; oei: number };
    spelers: { naam: string; potjes: number; uitgespeeld: number; beste: number | null; laatst: string }[];
    anoniem: { potjes: number; uitgespeeld: number; toestellen: number };
    perDag: { dag: string; potjes: number; uitgespeeld: number }[];
  };
}

const nieuwsteEerst = <T extends { dag: string }>(a: T, b: T) => b.dag.localeCompare(a.dag);

export function berekenCijfers(bezoeken: readonly BezoekRij[], potjes: readonly PotjeRij[]): Cijfers {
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

  return {
    bezoek: {
      toestellen: bezoeken.length,
      keren: bezoeken.reduce((som, b) => som + b.keren, 0),
      perDag: [...bezoekPerDag.values()].sort(nieuwsteEerst),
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
    },
  };
}
