import { describe, expect, it } from "vitest";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { grenzen, standDeel, standIndex, volg, vluchtStand } from "./vluchtVoortgang";

const maat = { hoogte: 3000, podium: 824, plak: 76 };
const DUUR = 10;

describe("vluchtStand", () => {
  it("staat stil zolang de sectie onder het scherm ligt", () => {
    const stand = vluchtStand({ ...maat, top: 2000 }, DUUR);
    expect(stand).toEqual({ in: 0, voortgang: 0, tijd: 0, uit: 0 });
  });

  it("groeit het kader terwijl het podium binnenschuift", () => {
    expect(vluchtStand({ ...maat, top: 76 + 412 }, DUUR).in).toBeCloseTo(0.5);
    expect(vluchtStand({ ...maat, top: 76 }, DUUR)).toMatchObject({ in: 1, voortgang: 0, tijd: 0 });
  });

  it("speelt de film af over het plakkende stuk en houdt dan het laatste beeld vast", () => {
    const baan = maat.hoogte - maat.podium;
    const { filmEinde, uitEinde } = grenzen(maat);
    expect(uitEinde).toBe(1);
    const halfweg = vluchtStand({ ...maat, top: 76 - (baan * filmEinde) / 2 }, DUUR);
    expect(halfweg.tijd).toBeCloseTo(DUUR / 2);
    expect(halfweg.uit).toBe(0);

    const filmKlaar = vluchtStand({ ...maat, top: 76 - baan * filmEinde }, DUUR);
    expect(filmKlaar.tijd).toBeCloseTo(DUUR);
    expect(filmKlaar.uit).toBeCloseTo(0);

    const einde = vluchtStand({ ...maat, top: 76 - baan }, DUUR);
    expect(einde).toMatchObject({ voortgang: 1, tijd: DUUR, uit: 1 });
  });

  it("is in het papier opgegaan voor het verhaal over de sectie schuift", () => {
    const naloop = 360;
    const baan = maat.hoogte - maat.podium;
    const { filmEinde, uitEinde } = grenzen({ ...maat, naloop });
    expect(uitEinde).toBeCloseTo(1 - naloop / baan);
    expect(uitEinde - filmEinde).toBeCloseTo((0.35 * maat.podium) / baan);
    // het verhaal verschijnt onderaan: de bovenrand van de sectie + hoogte - naloop = schermhoogte
    const top = 900 + naloop - maat.hoogte;
    const stand = vluchtStand({ ...maat, naloop, top }, DUUR);
    expect(stand.uit).toBeCloseTo(1);
    expect(stand.tijd).toBe(DUUR);
  });

  it("laat het verhaal al in de vrije ruimte onder het kader schuiven", () => {
    const baan = maat.hoogte - maat.podium;
    expect(grenzen({ ...maat, naloop: 360, vrij: 200 }).uitEinde).toBeCloseTo(1 - 160 / baan);
    expect(grenzen({ ...maat, naloop: 100, vrij: 200 }).uitEinde).toBe(1);
  });

  it("blijft op het einde staan nadat de sectie voorbij is", () => {
    expect(vluchtStand({ ...maat, top: -5000 }, DUUR)).toEqual({ in: 1, voortgang: 1, tijd: DUUR, uit: 1 });
  });

  it("deelt niet door nul als de sectie niet hoger is dan het podium", () => {
    expect(vluchtStand({ hoogte: 824, podium: 824, plak: 76, top: 0 }, DUUR).voortgang).toBe(1);
    expect(vluchtStand({ hoogte: 824, podium: 0, plak: 76, top: 500 }, DUUR).in).toBe(1);
  });
});

describe("onderschriften", () => {
  const { standen, duur } = OUDENAARDE_1550.vlucht;

  it("beginnen bij nul, in volgorde, binnen de film", () => {
    expect(standen[0]?.vanaf).toBe(0);
    const tijden = standen.map((stand) => stand.vanaf);
    expect([...tijden].sort((a, b) => a - b)).toEqual(tijden);
    expect(Math.max(...tijden)).toBeLessThan(duur);
  });

  it("kiest het laatste onderschrift dat al begonnen is", () => {
    expect(standIndex(0, standen)).toBe(0);
    expect(standIndex(2, standen)).toBe(1);
    expect(standIndex(duur, standen)).toBe(standen.length - 1);
  });

  it("vult de balk per onderschrift", () => {
    expect(standDeel(0, standen, 0, duur)).toBe(0);
    expect(standDeel(duur, standen, 0, duur)).toBe(1);
    expect(standDeel(0, standen, 2, duur)).toBe(0);
    expect(standDeel(duur, standen, standen.length - 1, duur)).toBe(1);
  });

  it("zijn er in het Nederlands en het Engels, zonder em-dash", () => {
    const vlucht = OUDENAARDE_1550.vlucht;
    const teksten = [vlucht.eyebrow, vlucht.kop, vlucht.beschrijving, vlucht.hint, vlucht.laden, vlucht.starten, vlucht.overslaan, ...standen.map((s) => s.label)];
    for (const tekst of teksten) {
      expect(tekst.nl.trim()).not.toBe("");
      expect(tekst.en.trim()).not.toBe("");
      expect(`${tekst.nl}${tekst.en}`).not.toContain("—");
    }
  });
});

describe("volg", () => {
  it("haalt het doel in zonder erover te gaan", () => {
    let tijd = 0;
    for (let i = 0; i < 10; i += 1) {
      const volgende = volg(tijd, 5, 1 / 60);
      expect(volgende).toBeGreaterThan(tijd);
      expect(volgende).toBeLessThanOrEqual(5);
      tijd = volgende;
    }
  });

  it("springt op het doel als het dichtbij is, en doet niets zonder tijd", () => {
    expect(volg(4.999, 5, 1 / 60)).toBe(5);
    expect(volg(1, 5, 0)).toBe(1);
  });
});
