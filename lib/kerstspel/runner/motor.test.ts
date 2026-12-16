import { describe, expect, it } from "vitest";
import type { Item } from "./banen";
import { ETAPPES, type Etappe } from "./etappes";
import { type Actie, HARTEN, HOOGTE, herstart, nieuwSpel, niveauFactor, PUNTEN, type Spel, SPRONG, stap, UITLOOP, volgende, ZWAARTEKRACHT } from "./motor";
import { K } from "./route";

const BEELD_MS = 16;
const LEEG: Etappe = { ...ETAPPES[1], kansen: {}, finale: false, duwtLaag: false };

/** Een spel op een lege etappe, met zelf gekozen items. */
function met(items: Omit<Item, "id" | "breed" | "variant" | "h">[] & Partial<Item>[], etappe: Etappe = LEEG, lengte = 300): Spel {
  const spel = nieuwSpel([lengte], 1, 0, [etappe]);
  const lijst = items.map((it, id) => ({ breed: false, variant: 0, h: 0, ...it, id }) as Item);
  return { ...spel, items: lijst, staat: lijst.map(() => "ligt") };
}

function loopTot(spel: Spel, d: number, acties: Actie[] = []): Spel {
  spel = stap(spel, acties, BEELD_MS);
  while (spel.fase === "lopen" && spel.d < d) spel = stap(spel, [], BEELD_MS);
  return spel;
}

describe("lopen", () => {
  it("loopt aan de snelheid van de etappe", () => {
    const spel = stap(met([]), [], 1000);
    expect(spel.d).toBeCloseTo(LEEG.snelheid, 5);
    expect(spel.tijd).toBeCloseTo(1, 5);
  });

  it("is klaar een eindje voorbij het einde van de route", () => {
    let spel = loopTot(met([], LEEG, 50), 50);
    expect(spel.fase).toBe("lopen");
    spel = loopTot(spel, 50 + UITLOOP);
    expect(spel.fase).toBe("etappeKlaar");
  });

  it("etappe 3 duurt ±28 s aan de gewone snelheid (6,78 m)", () => {
    const etappe3 = { ...ETAPPES[2], kansen: {} };
    let spel = nieuwSpel([6.78 * K], 1, 0, [etappe3]);
    while (spel.fase === "lopen") spel = stap(spel, [], BEELD_MS);
    expect(spel.tijd).toBeGreaterThan(27.5);
    expect(spel.tijd).toBeLessThan(29.5);
  });

  it("de laatste etappe eindigt in het slot", () => {
    let spel = nieuwSpel([40], 1, 0, [ETAPPES[3]]);
    while (spel.fase === "lopen") spel = stap(spel, [], BEELD_MS);
    expect(spel.fase).toBe("slot");
  });
});

describe("vegen en springen", () => {
  it("vegen wisselt van spoor, maar niet voorbij de rand", () => {
    let spel = met([]);
    spel = stap(spel, ["links", "links", "links"], BEELD_MS);
    expect(spel.spoor).toBe(0);
    spel = stap(spel, ["rechts", "rechts", "rechts"], 500);
    expect(spel.spoor).toBe(2);
    expect(spel.x).toBeCloseTo(1.6, 1);
  });

  it("een sprong gaat omhoog en komt terug neer", () => {
    let spel = stap(met([]), ["spring"], BEELD_MS);
    expect(spel.gebeurtenissen).toContainEqual({ soort: "sprong" });
    let hoogste = 0;
    for (let t = 0; t < 1000; t += BEELD_MS) {
      spel = stap(spel, [], BEELD_MS);
      hoogste = Math.max(hoogste, spel.y);
    }
    expect(hoogste).toBeGreaterThan(1);
    expect(spel.y).toBe(0);
  });

  it("in de lucht springen doet niets", () => {
    let spel = stap(met([]), ["spring"], 100);
    const vy = spel.vy;
    spel = stap(spel, ["spring"], 0);
    expect(spel.vy).toBe(vy);
  });
});

describe("hindernissen", () => {
  it("een blok in je spoor kost een hartje", () => {
    const spel = loopTot(met([{ soort: "blok", spoor: 1, d: 30 }]), 40);
    expect(spel.harten).toBe(HARTEN - 1);
    expect(spel.staat[0]).toBe("geraakt");
  });

  it("een blok in een ander spoor raak je niet", () => {
    const spel = loopTot(met([{ soort: "blok", spoor: 0, d: 30 }]), 40);
    expect(spel.harten).toBe(HARTEN);
  });

  it("over een blok kan je niet springen", () => {
    let spel = loopTot(met([{ soort: "blok", spoor: 1, d: 30 }]), 27.5);
    spel = loopTot(spel, 40, ["spring"]);
    expect(spel.harten).toBe(HARTEN - 1);
  });

  it("over iets laags spring je", () => {
    const items = [{ soort: "laag" as const, spoor: 1 as const, d: 30 }];
    expect(loopTot(met(items), 40).harten).toBe(HARTEN - 1);
    const gesprongen = loopTot(loopTot(met(items), 27.5), 40, ["spring"]);
    expect(gesprongen.harten).toBe(HARTEN);
  });

  it("een kabel over de hele breedte raak je in elk spoor", () => {
    const items = [{ soort: "laag" as const, spoor: 1 as const, d: 30, breed: true }];
    expect(loopTot(stap(met(items), ["links"], 0), 40).harten).toBe(HARTEN - 1);
  });

  it("Marcel duwt lage dingen opzij, zonder hartje te verliezen", () => {
    const marcel = { ...LEEG, duwtLaag: true };
    const spel = loopTot(met([{ soort: "laag", spoor: 1, d: 30 }], marcel), 40);
    expect(spel.harten).toBe(HARTEN);
    expect(spel.staat[0]).toBe("opzij");
  });

  it("vlak na een bonk telt een tweede bonk niet", () => {
    const spel = loopTot(met([{ soort: "blok", spoor: 1, d: 30 }, { soort: "blok", spoor: 1, d: 32 }]), 40);
    expect(spel.harten).toBe(HARTEN - 1);
    expect(spel.staat).toEqual(["geraakt", "geraakt"]);
  });

  it("na een bonk loop je even trager", () => {
    let spel = met([{ soort: "blok", spoor: 1, d: 30 }]);
    while (spel.staat[0] === "ligt") spel = stap(spel, [], BEELD_MS);
    expect(spel.rem).toBeLessThan(0.4);
    const trager = spel.d;
    spel = stap(spel, [], 100);
    expect(spel.d - trager).toBeLessThan(LEEG.snelheid * 0.1 * 0.5);
  });

  it("drie bonken: oei, en de etappe begint opnieuw met dezelfde baan", () => {
    const etappe = { ...ETAPPES[0] };
    let spel = nieuwSpel([112], 7, 0, [etappe]);
    spel = { ...spel, ballen: 5, punten: 50, bijBegin: { ballen: 2, goud: 0, punten: 20 } };
    const baan = spel.items;
    for (const d of [40, 60, 80]) {
      spel = {
        ...spel,
        items: [...spel.items, { id: spel.items.length, soort: "blok", spoor: 1, d, breed: false, variant: 0, h: 0 }],
        staat: [...spel.staat, "ligt"],
      };
    }
    // Enkel de toegevoegde blokken op spoor 1; de baan zelf ontwijken we niet, dus tel tot oei.
    while (spel.fase === "lopen") spel = stap(spel, [], BEELD_MS);
    expect(spel.fase).toBe("oei");
    const opnieuw = herstart(spel);
    expect(opnieuw.fase).toBe("lopen");
    expect(opnieuw.items).toEqual(baan);
    expect(opnieuw.harten).toBe(HARTEN);
    expect(opnieuw.ballen).toBe(2);
    expect(opnieuw.punten).toBe(20);
    expect(opnieuw.herstarts).toBe(1);
  });
});

describe("kerstballetjes", () => {
  it("een bal in je spoor vang je", () => {
    const spel = loopTot(met([{ soort: "bal", spoor: 1, d: 30, h: 0.6 }]), 40);
    expect(spel.ballen).toBe(1);
    expect(spel.staat[0]).toBe("gevangen");
  });

  it("een hoge bal vang je enkel met een sprong", () => {
    const items = [{ soort: "bal" as const, spoor: 1 as const, d: 30, h: 1.7 }];
    expect(loopTot(met(items), 40).ballen).toBe(0);
    expect(loopTot(loopTot(met(items), 27), 40, ["spring"]).ballen).toBe(1);
  });

  it("de ballen gaan mee naar de volgende etappe", () => {
    let spel = nieuwSpel([30, 30], 3, 0, [LEEG, LEEG]);
    spel = { ...spel, items: [{ id: 0, soort: "bal", spoor: 1, d: 10, breed: false, variant: 0, h: 0.6 }], staat: ["ligt"] };
    while (spel.fase === "lopen") spel = stap(spel, [], BEELD_MS);
    expect(spel.fase).toBe("etappeKlaar");
    spel = volgende(spel);
    expect(spel.etappe).toBe(1);
    expect(spel.ballen).toBe(1);
    expect(spel.bijBegin.ballen).toBe(1);
    expect(spel.d).toBe(0);
  });
});

describe("score en extra's", () => {
  it("een bal is 10 punten, een gouden bal 50", () => {
    let spel = loopTot(met([{ soort: "bal", spoor: 1, d: 20, h: 0.6 }]), 25);
    expect(spel.punten).toBe(PUNTEN.bal);
    spel = loopTot(loopTot(met([{ soort: "goud", spoor: 1, d: 30, h: 1.5 }]), 27), 40, ["spring"]);
    expect(spel.goud).toBe(1);
    expect(spel.punten).toBe(PUNTEN.goud);
  });

  it("een gouden bal hangt te hoog om zonder sprong te vangen", () => {
    expect(loopTot(met([{ soort: "goud", spoor: 1, d: 30, h: 1.5 }]), 40).goud).toBe(0);
  });

  it("een hartje geeft een hartje terug, maar nooit meer dan drie", () => {
    let spel = loopTot(met([{ soort: "blok", spoor: 1, d: 20 }, { soort: "hart", spoor: 1, d: 40, h: 0.6 }]), 45);
    expect(spel.harten).toBe(HARTEN);
    spel = loopTot(met([{ soort: "hart", spoor: 1, d: 20, h: 0.6 }]), 25);
    expect(spel.harten).toBe(HARTEN);
  });

  it("op het einde van een etappe: een bonus per hartje dat overblijft", () => {
    let spel = met([{ soort: "blok", spoor: 1, d: 20 }], LEEG, 50);
    while (spel.fase === "lopen") spel = stap(spel, [], BEELD_MS);
    expect(spel.punten).toBe(PUNTEN.hartOver * 2);
    expect(spel.gebeurtenissen).toContainEqual({ soort: "bonus", punten: PUNTEN.hartOver * 2 });
  });

  it("op een hoger niveau loop je sneller en tellen de punten meer", () => {
    const gewoon = nieuwSpel([300], 1, 0, [LEEG], 0);
    const zwaar = nieuwSpel([300], 1, 0, [LEEG], 2);
    expect(stap(zwaar, [], 1000).d).toBeGreaterThan(stap(gewoon, [], 1000).d);
    let spel: Spel = { ...zwaar, items: [{ id: 0, soort: "bal", spoor: 1, d: 20, breed: false, variant: 0, h: 0.6 }], staat: ["ligt"] };
    spel = loopTot(spel, 25);
    expect(spel.punten).toBe(Math.round(PUNTEN.bal * niveauFactor(2)));
  });
});

describe("de sprong", () => {
  it("is hoger dan Wolleke, maar blijft onder een blok", () => {
    const top = SPRONG ** 2 / (2 * ZWAARTEKRACHT);
    expect(top).toBeGreaterThan(1.3);
    expect(top).toBeLessThan(HOOGTE.blok);
  });
});
