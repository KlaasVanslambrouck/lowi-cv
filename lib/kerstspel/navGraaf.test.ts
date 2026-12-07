import { describe, expect, it } from "vitest";
import { DEMO_GRAAF } from "./demo";
import { dichtstbijPunt, isNavGraaf, maakIndex, zoekPad, type NavGraaf } from "./navGraaf";

const alle = (vlaggen: string[] = []) => ({ vlaggen: new Set(vlaggen) });

// v -- a -- b, en een kortere route v -- c -- b die alleen Rudy mag nemen.
const KLEIN: NavGraaf = {
  versie: 1,
  eenheid: "m",
  punten: [
    { id: "v", pos: [0, 0, 0], soort: "vloer" },
    { id: "a", pos: [0, 0, 2], soort: "vloer" },
    { id: "b", pos: [2, 0, 2], soort: "vloer" },
    { id: "c", pos: [1, 0, 1], soort: "vloer" },
    { id: "hoog", pos: [2, 1, 2], soort: "verhoogd" },
  ],
  randen: [
    { a: "v", b: "a", wie: ["wolleke", "rudy"], soort: "lopen" },
    { a: "a", b: "b", wie: ["wolleke", "rudy"], soort: "lopen" },
    { a: "v", b: "c", wie: ["rudy"], soort: "lopen" },
    { a: "c", b: "b", wie: ["rudy"], soort: "lopen" },
    { a: "b", b: "hoog", wie: ["wolleke"], soort: "springen", vereist: "open" },
  ],
};

describe("zoekPad", () => {
  const index = maakIndex(KLEIN);
  const punten = (pad: ReturnType<typeof zoekPad>) => pad?.map((s) => s.punt);

  it("vindt het kortste pad", () => {
    expect(punten(zoekPad(index, "v", "b", { wie: "rudy", ...alle() }))).toEqual(["v", "c", "b"]);
  });

  it("filtert per figuur", () => {
    expect(punten(zoekPad(index, "v", "b", { wie: "wolleke", ...alle() }))).toEqual(["v", "a", "b"]);
    expect(zoekPad(index, "v", "b", { wie: "marcel", ...alle() })).toBeNull();
  });

  it("blokkeert tot de vereiste vlag staat, en geeft het soort rand mee", () => {
    expect(zoekPad(index, "v", "hoog", { wie: "wolleke", ...alle() })).toBeNull();
    const pad = zoekPad(index, "v", "hoog", { wie: "wolleke", ...alle(["open"]) });
    expect(punten(pad)).toEqual(["v", "a", "b", "hoog"]);
    expect(pad?.[3].via).toBe("springen");
  });

  it("gaat ook in omgekeerde richting en kent start gelijk aan doel", () => {
    expect(punten(zoekPad(index, "b", "v", { wie: "rudy", ...alle() }))).toEqual(["b", "c", "v"]);
    expect(punten(zoekPad(index, "v", "v", { wie: "rudy", ...alle() }))).toEqual(["v"]);
    expect(zoekPad(index, "v", "bestaat_niet", { wie: "rudy", ...alle() })).toBeNull();
  });
});

describe("dichtstbijPunt", () => {
  const index = maakIndex(KLEIN);

  it("kiest het dichtstbijzijnde bereikbare punt", () => {
    expect(dichtstbijPunt(index, "v", [2, 1, 2], { wie: "wolleke", ...alle() })).toBe("b");
    expect(dichtstbijPunt(index, "v", [2, 1, 2], { wie: "wolleke", ...alle(["open"]) })).toBe("hoog");
  });

  it("slaat onbereikbare punten over", () => {
    expect(dichtstbijPunt(index, "v", [1, 0, 1], { wie: "wolleke", ...alle() })).not.toBe("c");
  });
});

describe("isNavGraaf", () => {
  it("herkent de demo-graaf en weigert rommel", () => {
    expect(isNavGraaf(DEMO_GRAAF)).toBe(true);
    expect(isNavGraaf(null)).toBe(false);
    expect(isNavGraaf({ versie: 2, punten: [], randen: [] })).toBe(false);
    expect(isNavGraaf({ versie: 1, punten: [{ id: "x", pos: [1, 2] }], randen: [] })).toBe(false);
  });
});
