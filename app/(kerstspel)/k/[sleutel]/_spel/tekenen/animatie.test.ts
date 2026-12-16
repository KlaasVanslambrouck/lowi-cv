import { describe, expect, it } from "vitest";
import type { FiguurId } from "@/lib/kerstspel/runner/etappes";
import { type Invoer, type Modus, pose } from "./animatie";

const IDS: FiguurId[] = ["wolleke", "rudy", "marcel", "maurice"];
const MODI: Modus[] = ["lopen", "lucht", "stil", "wacht", "feest"];

function invoer(extra: Partial<Invoer> = {}): Invoer {
  return { t: 0, modus: "lopen", snelheid: 9.5, vy: 0, zij: 0, sindsLanding: Infinity, sindsBonk: Infinity, ...extra };
}

/** Een tijdstip midden in een stap (|sin(fase)| = 1) voor deze figuur. */
const middenInStap = (tempo: number, snelheid = 9.5) => Math.PI / 2 / (snelheid * tempo);

describe("animatie van de figuren", () => {
  it("geeft altijd eindige waarden en houdt het volume ongeveer gelijk", () => {
    for (const id of IDS) {
      for (const modus of MODI) {
        for (const t of [0, 0.13, 0.5, 1.7, 3.3]) {
          for (const extra of [{}, { sindsLanding: 0.02 }, { sindsBonk: 0.1 }, { vy: 12 }, { vy: -12 }, { zij: 1.4 }, { indruk: 1 }]) {
            const p = pose(id, invoer({ t, modus, ...extra }));
            for (const [k, v] of Object.entries(p)) expect(Number.isFinite(v), `${id} ${modus} ${k}`).toBe(true);
            const volume = p.sx * p.sy * p.sz;
            expect(volume).toBeGreaterThan(0.9);
            expect(volume).toBeLessThan(1.1);
          }
        }
      }
    }
  });

  it("laat Wolleke om beurten met haar beentjes stappen, de armpjes in tegenfase", () => {
    const p = pose("wolleke", invoer({ t: middenInStap(1.5) }));
    expect(p.beenL).toBeGreaterThan(0.5);
    expect(p.beenR).toBeCloseTo(-p.beenL);
    expect(Math.sign(p.armL)).toBe(-Math.sign(p.beenL));
    const later = pose("wolleke", invoer({ t: 3 * middenInStap(1.5) }));
    expect(later.beenL).toBeLessThan(-0.5);
  });

  it("laat Rudy (zittend) telkens één beentje optillen", () => {
    for (const t of [0.05, middenInStap(1.1), 0.3, 3 * middenInStap(1.1), 0.71]) {
      const p = pose("rudy", invoer({ t }));
      expect(Math.min(p.beenL, p.beenR)).toBe(0);
      expect(p.beenL).toBeGreaterThanOrEqual(0);
      expect(p.beenR).toBeGreaterThanOrEqual(0);
    }
    expect(pose("rudy", invoer({ t: middenInStap(1.1) })).beenL).toBeGreaterThan(0.5);
    expect(pose("rudy", invoer({ t: 3 * middenInStap(1.1) })).beenR).toBeGreaterThan(0.5);
  });

  it("deukt in bij een landing en veert uit", () => {
    const net = pose("wolleke", invoer({ modus: "stil", sindsLanding: 0 }));
    const later = pose("wolleke", invoer({ modus: "stil", sindsLanding: 1 }));
    expect(net.sy).toBeLessThan(0.85);
    expect(Math.abs(later.sy - 1)).toBeLessThan(0.05);
  });

  it("rekt bij het afzetten en trekt de beentjes op in de lucht", () => {
    const p = pose("rudy", invoer({ modus: "lucht", vy: 10 }));
    expect(p.sy).toBeGreaterThan(1.1);
    expect(p.beenL).toBeGreaterThan(0.3);
    expect(p.spreid).toBeGreaterThan(0.5);
  });

  it("helt over naar het nieuwe spoor", () => {
    const rechts = pose("wolleke", invoer({ t: 0, zij: 1 }));
    expect(rechts.opzij).toBeLessThan(0);
    expect(rechts.draai).toBeLessThan(0);
  });

  it("schrikt bij een bonk: achterover en armpjes omhoog", () => {
    const p = pose("wolleke", invoer({ modus: "stil", sindsBonk: 0.02 }));
    expect(p.voorover).toBeLessThan(-0.2);
    expect(p.spreid).toBeGreaterThan(0.6);
    const later = pose("wolleke", invoer({ modus: "stil", sindsBonk: 2 }));
    expect(later.spreid).toBeLessThan(0.1);
  });

  it("drukt Maurice plat als Wolleke op hem landt", () => {
    expect(pose("maurice", invoer({ modus: "stil", t: 0, indruk: 1 })).sy).toBeLessThan(0.6);
  });

  it("laat Marcel kruipen zonder te springen", () => {
    for (const t of [0.1, 0.2, 0.3]) expect(pose("marcel", invoer({ t })).y).toBeLessThan(0.02);
  });
});
