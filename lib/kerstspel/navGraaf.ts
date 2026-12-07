// Navigatiegraaf voor het kerstspel: types, A* en "dichtstbijzijnde bereikbare
// punt". Pure TypeScript, geen React of three. Het formaat komt later uit
// Blender (navgraaf.json, Y-up, meters); tot dan gebruikt het spel lib/kerstspel/demo.ts.

export const FIGUREN = ["wolleke", "maurice", "marcel", "rudy"] as const;
export type FiguurId = (typeof FIGUREN)[number];

export type PuntSoort = "vloer" | "verhoogd" | "start";
export type RandSoort = "lopen" | "springen" | "stuiteren" | "kruipen" | "zakken";
export type Vec3 = readonly [number, number, number];

export interface NavPunt {
  id: string;
  pos: Vec3;
  soort: PuntSoort;
  start_van?: FiguurId;
}

export interface NavRand {
  a: string;
  b: string;
  wie: FiguurId[];
  soort: RandSoort;
  // Naam van een spelvlag (zie puzzel.ts): de rand is pas begaanbaar als die vlag staat.
  vereist?: string;
}

export interface NavGraaf {
  versie: 1;
  eenheid: "m";
  punten: NavPunt[];
  randen: NavRand[];
}

export interface PadStap {
  punt: string;
  // Hoe je op dit punt komt; het eerste punt (de start) heeft geen "via".
  via?: RandSoort;
}

export interface Filter {
  wie: FiguurId;
  // Vlaggen die op dit moment gelden (randen met "vereist" hebben er een nodig).
  vlaggen: ReadonlySet<string>;
}

// Randen zijn in beide richtingen begaanbaar.
export function isBegaanbaar(rand: NavRand, filter: Filter): boolean {
  if (!rand.wie.includes(filter.wie)) return false;
  return !rand.vereist || filter.vlaggen.has(rand.vereist);
}

export function afstand(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// Springen, stuiteren en kruipen kosten iets meer dan hun lengte, zodat de
// kortste route liever lopend gaat.
const SOORT_FACTOR: Record<RandSoort, number> = {
  lopen: 1,
  springen: 1.5,
  stuiteren: 1.5,
  kruipen: 1.3,
  zakken: 1.2,
};

export function maakIndex(graaf: NavGraaf) {
  const punten = new Map<string, NavPunt>();
  for (const punt of graaf.punten) punten.set(punt.id, punt);
  const buren = new Map<string, { naar: string; rand: NavRand }[]>();
  for (const rand of graaf.randen) {
    if (!punten.has(rand.a) || !punten.has(rand.b)) continue;
    if (!buren.has(rand.a)) buren.set(rand.a, []);
    if (!buren.has(rand.b)) buren.set(rand.b, []);
    buren.get(rand.a)!.push({ naar: rand.b, rand });
    buren.get(rand.b)!.push({ naar: rand.a, rand });
  }
  return { punten, buren };
}

export type NavIndex = ReturnType<typeof maakIndex>;

// A*: kortste pad van "van" naar "naar", of null als er geen is voor deze
// figuur en deze spelstatus. De graaf is klein, dus een lineaire scan op de
// open lijst volstaat.
export function zoekPad(
  index: NavIndex,
  van: string,
  naar: string,
  filter: Filter,
): PadStap[] | null {
  const start = index.punten.get(van);
  const doel = index.punten.get(naar);
  if (!start || !doel) return null;
  if (van === naar) return [{ punt: van }];

  const g = new Map<string, number>([[van, 0]]);
  const f = new Map<string, number>([[van, afstand(start.pos, doel.pos)]]);
  const vorige = new Map<string, { punt: string; via: RandSoort }>();
  const open = new Set<string>([van]);

  while (open.size > 0) {
    let huidig = "";
    let besteF = Infinity;
    for (const id of open) {
      const waarde = f.get(id) ?? Infinity;
      if (waarde < besteF) {
        besteF = waarde;
        huidig = id;
      }
    }
    if (huidig === naar) break;
    open.delete(huidig);

    const huidigPunt = index.punten.get(huidig)!;
    for (const { naar: buur, rand } of index.buren.get(huidig) ?? []) {
      if (!isBegaanbaar(rand, filter)) continue;
      const buurPunt = index.punten.get(buur)!;
      const kost =
        (g.get(huidig) ?? Infinity) +
        afstand(huidigPunt.pos, buurPunt.pos) * SOORT_FACTOR[rand.soort];
      if (kost < (g.get(buur) ?? Infinity)) {
        g.set(buur, kost);
        f.set(buur, kost + afstand(buurPunt.pos, doel.pos));
        vorige.set(buur, { punt: huidig, via: rand.soort });
        open.add(buur);
      }
    }
  }

  if (!vorige.has(naar)) return null;
  const pad: PadStap[] = [];
  let teller: string | undefined = naar;
  while (teller !== undefined) {
    const stap = vorige.get(teller);
    pad.unshift({ punt: teller, via: stap?.via });
    teller = stap?.punt;
  }
  return pad;
}

// Alle punten die de figuur vanaf "van" kan bereiken (inclusief "van").
export function bereikbaar(index: NavIndex, van: string, filter: Filter): Set<string> {
  const gezien = new Set<string>();
  if (!index.punten.has(van)) return gezien;
  gezien.add(van);
  const wachtrij = [van];
  while (wachtrij.length > 0) {
    const id = wachtrij.pop()!;
    for (const { naar, rand } of index.buren.get(id) ?? []) {
      if (gezien.has(naar) || !isBegaanbaar(rand, filter)) continue;
      gezien.add(naar);
      wachtrij.push(naar);
    }
  }
  return gezien;
}

// Het bereikbare punt dat het dichtst bij een 3D-tappunt ligt, of null.
export function dichtstbijPunt(
  index: NavIndex,
  vanPunt: string,
  tap: Vec3,
  filter: Filter,
): string | null {
  let beste: string | null = null;
  let besteAfstand = Infinity;
  for (const id of bereikbaar(index, vanPunt, filter)) {
    const d = afstand(index.punten.get(id)!.pos, tap);
    if (d < besteAfstand) {
      besteAfstand = d;
      beste = id;
    }
  }
  return beste;
}

// Minimale controle voor een graaf uit een asset (komt van buiten, dus onbetrouwbaar).
export function isNavGraaf(waarde: unknown): waarde is NavGraaf {
  if (!waarde || typeof waarde !== "object") return false;
  const g = waarde as Partial<NavGraaf>;
  if (g.versie !== 1 || !Array.isArray(g.punten) || !Array.isArray(g.randen)) return false;
  const pos = (p: unknown) =>
    Array.isArray(p) && p.length === 3 && p.every((n) => typeof n === "number" && Number.isFinite(n));
  return (
    g.punten.every((p) => p && typeof p.id === "string" && pos(p.pos)) &&
    g.randen.every(
      (r) => r && typeof r.a === "string" && typeof r.b === "string" && Array.isArray(r.wie),
    )
  );
}

// Startpunt per figuur (punt met start_van); null als er een figuur ontbreekt.
export function startPunten(graaf: NavGraaf): Record<FiguurId, string> | null {
  const resultaat: Partial<Record<FiguurId, string>> = {};
  for (const punt of graaf.punten) {
    if (punt.start_van && FIGUREN.includes(punt.start_van)) resultaat[punt.start_van] = punt.id;
  }
  return FIGUREN.every((f) => resultaat[f]) ? (resultaat as Record<FiguurId, string>) : null;
}
