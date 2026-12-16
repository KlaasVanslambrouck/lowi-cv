import { describe, expect, it } from "vitest";
import { FIGUUR_ASSETS, isToegestaneNaam } from "@/lib/kerstspel/lokaleAssets";
import { SPOREN } from "@/lib/kerstspel/runner/motor";
import { MAAT_IN_SPEL, schaalVoor } from "./modellen";

describe("modellen van de figuren", () => {
  it("brengt een model in meters op de maat in spel-eenheden", () => {
    // Wolleke: 10 cm hoog → 1,15 eenheden; Marcel: 45 cm breed → 2,6 eenheden.
    expect(schaalVoor({ x: 0.069, y: 0.1 }, MAAT_IN_SPEL.wolleke) * 0.1).toBeCloseTo(1.15);
    expect(schaalVoor({ x: 0.45, y: 0.27 }, MAAT_IN_SPEL.marcel) * 0.45).toBeCloseTo(2.6);
  });

  it("houdt Marcel smaller dan de drie sporen samen", () => {
    expect(MAAT_IN_SPEL.marcel.eenheden).toBeLessThanOrEqual(2 * Math.max(...SPOREN));
  });

  it("schaalt niet bij een leeg model", () => {
    expect(schaalVoor({ x: 0, y: 0 }, MAAT_IN_SPEL.rudy)).toBe(1);
  });

  it("heeft voor elke figuur een maat en een toegelaten bestand", () => {
    for (const id of Object.keys(FIGUUR_ASSETS) as (keyof typeof FIGUUR_ASSETS)[]) {
      expect(MAAT_IN_SPEL[id].eenheden).toBeGreaterThan(0);
      expect(isToegestaneNaam(FIGUUR_ASSETS[id])).toBe(true);
    }
  });
});
