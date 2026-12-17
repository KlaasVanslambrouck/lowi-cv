import { describe, expect, it } from "vitest";
import { type Item, maakBaan, maakWiebel, MAX_NIVEAU, MAX_WIEBEL, opNiveau, VRIJ_BEGIN, VRIJ_EINDE, wiebel } from "./banen";
import { ETAPPES } from "./etappes";
import { type Actie, nieuwSpel, SPOREN, type Spel, stap, volgende } from "./motor";

// Ongeveer de lengtes van de echte routes (2,80 / 5,38 / 6,78 / 1,74 m), in eenheden.
const LENGTES = [112, 215, 271, 70];
const ZADEN = Array.from({ length: 150 }, (_, i) => 1 + i * 7919);

describe("banen uit een zaad", () => {
  it("hetzelfde zaad geeft dezelfde baan, een ander zaad een andere", () => {
    expect(maakBaan(ETAPPES[1], LENGTES[1], 42)).toEqual(maakBaan(ETAPPES[1], LENGTES[1], 42));
    expect(maakBaan(ETAPPES[1], LENGTES[1], 42)).not.toEqual(maakBaan(ETAPPES[1], LENGTES[1], 43));
  });

  it("elke rij hindernissen laat een spoor vrij", () => {
    for (const zaad of ZADEN) {
      for (const [i, etappe] of ETAPPES.entries()) {
        const rijen = new Map<number, Item[]>();
        for (const item of maakBaan(etappe, LENGTES[i], zaad)) {
          if (item.soort !== "blok" && item.soort !== "laag") continue;
          rijen.set(item.d, [...(rijen.get(item.d) ?? []), item]);
        }
        for (const rij of rijen.values()) {
          if (rij.some((it) => it.breed)) continue; // over een kabel spring je
          expect(new Set(rij.map((it) => it.spoor)).size).toBeLessThan(3);
        }
      }
    }
  });

  it("aan het begin en het einde ligt niets in de weg", () => {
    for (const zaad of ZADEN) {
      for (const [i, etappe] of ETAPPES.entries()) {
        for (const item of maakBaan(etappe, LENGTES[i], zaad)) {
          if (item.soort !== "blok" && item.soort !== "laag") continue;
          expect(item.d).toBeGreaterThanOrEqual(VRIJ_BEGIN);
          expect(item.d).toBeLessThan(LENGTES[i] - VRIJ_EINDE);
        }
      }
    }
  });

  it("enkel etappe 2 en 3 hebben lage dingen; de laatste etappe enkel ballen", () => {
    const soorten = ETAPPES.map((e, i) => new Set(ZADEN.flatMap((z) => maakBaan(e, LENGTES[i], z).map((it) => it.soort))));
    expect([...soorten[0]].sort()).toEqual(["bal", "blok", "goud", "hart"]);
    expect(soorten[1].has("laag")).toBe(true);
    expect(soorten[2].has("laag")).toBe(true);
    expect([...soorten[3]].sort()).toEqual(["bal", "goud"]);
  });

  it("gouden ballen en hartjes liggen in het vrije spoor, niet op een hindernis", () => {
    for (const zaad of ZADEN) {
      for (const [i, etappe] of ETAPPES.entries()) {
        const baan = maakBaan(etappe, LENGTES[i], zaad);
        for (const extra of baan.filter((it) => it.soort === "goud" || it.soort === "hart")) {
          const opDeWeg = baan.filter((it) => (it.soort === "blok" || (it.soort === "laag" && !it.breed)) && Math.abs(it.d - extra.d) < 2);
          expect(opDeWeg.some((it) => it.spoor === extra.spoor)).toBe(false);
        }
      }
    }
  });
});

// Een speler die vooruit kijkt: naar een vrij spoor voor een rij blokken, springen over wat
// laag ligt. Haalt die elke etappe zonder één bonk, dan is elke baan te doen.
function bot(spel: Spel): Actie[] {
  const etappe = spel.huidig;
  const volgendeRij = spel.items
    .filter((it) => (it.soort === "blok" || it.soort === "laag") && spel.staat[it.id] === "ligt" && it.d > spel.d - 1)
    .reduce<Item[]>((rij, it) => (rij.length === 0 || it.d < rij[0].d ? [it] : it.d === rij[0].d ? [...rij, it] : rij), []);
  if (volgendeRij.length === 0) return [];
  const afstand = volgendeRij[0].d - spel.d;
  const breed = volgendeRij.some((it) => it.breed);
  const blokken = new Set(volgendeRij.filter((it) => it.soort === "blok").map((it) => it.spoor as number));
  const laag = volgendeRij.find((it) => it.soort === "laag" && !it.breed);

  if (breed) return afstand < etappe.snelheid * 0.3 && spel.y === 0 ? ["spring"] : [];
  const bezet = laag && !etappe.duwtLaag ? new Set([laag.spoor as number]) : blokken;
  if (!bezet.has(spel.spoor)) return [];
  const doel = [0, 1, 2].filter((s) => !bezet.has(s)).sort((a, b) => Math.abs(a - spel.spoor) - Math.abs(b - spel.spoor))[0];
  return [doel < spel.spoor ? "links" : "rechts"];
}

describe("elke baan is te halen", () => {
  it.each([0, 2, MAX_NIVEAU])("een goede speler loopt alle etappes uit zonder te botsen (niveau %i)", (niveau) => {
    for (const zaad of ZADEN) {
      let spel = nieuwSpel(LENGTES, zaad, 0, ETAPPES, niveau);
      for (let beeld = 0; beeld < 60 * 200 && spel.fase !== "slot"; beeld++) {
        spel = stap(spel, bot(spel), 16);
        expect(spel.harten, `zaad ${zaad}, etappe ${spel.etappe + 1}, d ${spel.d.toFixed(1)}`).toBe(3);
        if (spel.fase === "etappeKlaar") spel = volgende(spel);
      }
      expect(spel.fase).toBe("slot");
    }
  });

  it("de sporen liggen binnen de vrije gang van 20 cm, ook met de wiebel", () => {
    // halve_gang uit routes_v01.json is 0,10 m = 4 eenheden; een figuur is ±1 eenheid breed.
    expect(Math.max(...SPOREN.map(Math.abs)) + MAX_WIEBEL + 0.5).toBeLessThanOrEqual(4);
  });
});

describe("telkens een beetje anders", () => {
  it("de wiebel hangt af van het zaad, blijft binnen de gang en is nul aan begin en einde", () => {
    const a = maakWiebel(1, 200);
    const b = maakWiebel(2, 200);
    expect(a).not.toEqual(b);
    expect(wiebel(a, 0)).toBeCloseTo(0);
    expect(wiebel(a, 200)).toBeCloseTo(0);
    for (let d = 0; d <= 200; d += 0.5) expect(Math.abs(wiebel(a, d))).toBeLessThanOrEqual(MAX_WIEBEL);
  });

  it("een hoger niveau is sneller en zet vaker twee sporen dicht", () => {
    const zwaar = opNiveau(ETAPPES[1], 3);
    expect(zwaar.snelheid).toBeGreaterThan(ETAPPES[1].snelheid);
    expect(zwaar.dubbel).toBeGreaterThan(ETAPPES[1].dubbel);
    expect(opNiveau(ETAPPES[3], 3).dubbel).toBe(0);
    expect(opNiveau(ETAPPES[1], 99)).toEqual(opNiveau(ETAPPES[1], MAX_NIVEAU));
  });
});
