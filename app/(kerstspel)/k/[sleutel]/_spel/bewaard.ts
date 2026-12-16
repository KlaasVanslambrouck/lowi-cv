import { MAX_NIVEAU } from "@/lib/kerstspel/runner/banen";

// Wat het toestel onthoudt (localStorage): het eigen record, het niveau en de laatste bijnaam.
// Zonder localStorage (privévenster, geweigerd) speelt het spel gewoon, zonder geheugen.

const SLEUTELS = { record: "ks_record", niveau: "ks_niveau", bijnaam: "ks_bijnaam" } as const;

function lees(sleutel: string): string | null {
  try {
    return window.localStorage.getItem(sleutel);
  } catch {
    return null;
  }
}

function schrijf(sleutel: string, waarde: string) {
  try {
    window.localStorage.setItem(sleutel, waarde);
  } catch {
    // Geen geheugen: niet erg.
  }
}

function getal(sleutel: string): number {
  const n = Number(lees(sleutel));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export const bewaard = {
  record: () => getal(SLEUTELS.record),
  niveau: () => Math.min(MAX_NIVEAU, getal(SLEUTELS.niveau)),
  bijnaam: () => lees(SLEUTELS.bijnaam) ?? "",
  zetBijnaam: (naam: string) => schrijf(SLEUTELS.bijnaam, naam),
  /** Na een uitgespeeld spel: het record bijwerken en het niveau één hoger. Geeft terug of het een nieuw record is. */
  uitgespeeld(punten: number): boolean {
    const nieuw = punten > getal(SLEUTELS.record);
    if (nieuw) schrijf(SLEUTELS.record, String(punten));
    schrijf(SLEUTELS.niveau, String(Math.min(MAX_NIVEAU, getal(SLEUTELS.niveau) + 1)));
    return nieuw;
  },
};
