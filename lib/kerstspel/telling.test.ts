import { describe, expect, it } from "vitest";
import {
  berekenCijfers,
  brusselsDag,
  geheugenTelling,
  kenmerk,
  leesFilmSoort,
  leesMelding,
  maakToestelVan,
  type Melding,
  pasToe,
  type PotjeRij,
  toestelHash,
} from "./telling";

const SPEL = "0b7a3a5e-8c1f-4d2b-9e6a-1f2d3c4b5a69";
const melding = (w: Partial<Melding> = {}): Melding => ({ spel: SPEL, soort: "start", gehaald: 0, niveau: 0, bijnaam: null, punten: null, tellers: null, ...w });

describe("brusselsDag", () => {
  it("telt de dag in Brussel, niet in UTC", () => {
    expect(brusselsDag(Date.parse("2026-12-24T22:59:59Z"))).toBe("2026-12-24");
    expect(brusselsDag(Date.parse("2026-12-24T23:00:00Z"))).toBe("2026-12-25");
    // Zomertijd: UTC+2.
    expect(brusselsDag(Date.parse("2026-07-01T22:00:00Z"))).toBe("2026-07-02");
  });
});

describe("toestelHash", () => {
  it("is stabiel binnen een dag en anders met een ander zout", () => {
    const k = kenmerk("203.0.113.7", "Mozilla/5.0");
    expect(toestelHash("a".repeat(32), k)).toBe(toestelHash("a".repeat(32), k));
    expect(toestelHash("a".repeat(32), k)).not.toBe(toestelHash("b".repeat(32), k));
    expect(toestelHash("a".repeat(32), k)).toMatch(/^[0-9a-f]{32}$/);
  });

  it("bevat het IP-adres niet", () => {
    expect(toestelHash("z".repeat(32), kenmerk("203.0.113.7", null))).not.toContain("203");
  });
});

describe("leesMelding", () => {
  it("leest een geldige start", () => {
    expect(leesMelding({ spel: SPEL, soort: "start", gehaald: 0, niveau: 2, bijnaam: "  Oma  " })).toEqual(
      melding({ niveau: 2, bijnaam: "Oma" }),
    );
  });

  it("zet een einde altijd op vier gehaalde etappes, met punten", () => {
    expect(leesMelding({ spel: SPEL, soort: "einde", gehaald: 3, niveau: 0, punten: 420 })).toEqual(
      melding({ soort: "einde", gehaald: 4, punten: 420 }),
    );
    expect(leesMelding({ spel: SPEL, soort: "einde", gehaald: 4, niveau: 0 })).toBeNull();
  });

  it("leest de tellers enkel bij een einde, en laat ongeldige tellers weg", () => {
    const tellers = { ballen: 31, goud: 2, harten: 3, bonken: 5 };
    expect(leesMelding({ spel: SPEL, soort: "einde", gehaald: 4, niveau: 1, punten: 99, tellers })?.tellers).toEqual(tellers);
    expect(leesMelding({ spel: SPEL, soort: "etappe", gehaald: 1, niveau: 1, tellers })?.tellers).toBeNull();
    expect(leesMelding({ spel: SPEL, soort: "einde", gehaald: 4, niveau: 1, punten: 99, tellers: { ...tellers, goud: -1 } })).toMatchObject({
      punten: 99,
      tellers: null,
    });
    expect(leesMelding({ spel: SPEL, soort: "einde", gehaald: 4, niveau: 1, punten: 99, tellers: "veel" })?.tellers).toBeNull();
  });

  it("maakt van een ongeldige bijnaam een anoniem potje", () => {
    expect(leesMelding({ spel: SPEL, soort: "start", gehaald: 0, niveau: 0, bijnaam: "<script>" })?.bijnaam).toBeNull();
    expect(leesMelding({ spel: SPEL, soort: "start", gehaald: 0, niveau: 0, bijnaam: "" })?.bijnaam).toBeNull();
  });

  it("weigert wat niet klopt", () => {
    for (const fout of [
      null,
      "tekst",
      { spel: "geen-uuid", soort: "start", gehaald: 0, niveau: 0 },
      { spel: SPEL, soort: "valsspelen", gehaald: 0, niveau: 0 },
      { spel: SPEL, soort: "etappe", gehaald: 5, niveau: 0 },
      { spel: SPEL, soort: "etappe", gehaald: 1.5, niveau: 0 },
      { spel: SPEL, soort: "etappe", gehaald: 1, niveau: 9 },
      { spel: SPEL, soort: "einde", gehaald: 4, niveau: 0, punten: -1 },
    ]) {
      expect(leesMelding(fout), JSON.stringify(fout)).toBeNull();
    }
  });
});

describe("pasToe", () => {
  const nu = "2026-12-24T18:00:00.000Z";

  it("houdt één rij per potje bij, van start tot einde", () => {
    let p = pasToe(undefined, melding({ bijnaam: "Rudy" }), "2026-12-24", "t1", nu);
    p = pasToe(p, melding({ soort: "etappe", gehaald: 1 }), "2026-12-24", "t1", "x");
    p = pasToe(p, melding({ soort: "oei", gehaald: 1 }), "2026-12-24", "t1", "x");
    p = pasToe(p, melding({ soort: "oei", gehaald: 1 }), "2026-12-24", "t1", "x");
    p = pasToe(p, melding({ soort: "etappe", gehaald: 3 }), "2026-12-24", "t1", "x");
    p = pasToe(p, melding({ soort: "einde", gehaald: 4, punten: 512 }), "2026-12-24", "t1", "2026-12-24T18:05:00.000Z");
    expect(p).toMatchObject({ bijnaam: "Rudy", gestart: nu, etappe: 4, oei: 2, uitgespeeld: "2026-12-24T18:05:00.000Z", punten: 512 });
  });

  it("zet de tellers bij het einde en houdt ze bij een latere melding", () => {
    const tellers = { ballen: 10, goud: 1, harten: 2, bonken: 4 };
    let p = pasToe(undefined, melding(), "d", "t", nu);
    expect(p).toMatchObject({ tellers: null, verhaal: null });
    p = pasToe(p, melding({ soort: "einde", gehaald: 4, punten: 50, tellers }), "d", "t", nu);
    expect(p.tellers).toEqual(tellers);
    expect(pasToe(p, melding({ soort: "oei", gehaald: 4 }), "d", "t", nu).tellers).toEqual(tellers);
  });

  it("gaat nooit terug in etappes en houdt de bijnaam als een latere melding er geen heeft", () => {
    const p = pasToe(undefined, melding({ soort: "etappe", gehaald: 3, bijnaam: "Oma" }), "d", "t", nu);
    expect(pasToe(p, melding({ soort: "etappe", gehaald: 1 }), "d", "t", nu)).toMatchObject({ etappe: 3, bijnaam: "Oma" });
  });
});

describe("berekenCijfers: verhaaltjes", () => {
  it("toont de verhaaltjes, nieuwste eerst, zonder de potjes zonder verhaaltje", () => {
    const basis = { dag: "d", toestel: "t", niveau: 0, etappe: 4, oei: 0, tellers: null };
    const c = berekenCijfers(
      [],
      [
        { ...basis, id: "1", bijnaam: "Oma", gestart: "2026-12-24T18:00:00Z", uitgespeeld: "2026-12-24T18:05:00Z", punten: 10, verhaal: "Eerst." },
        { ...basis, id: "2", bijnaam: null, gestart: "2026-12-24T19:00:00Z", uitgespeeld: "2026-12-24T19:05:00Z", punten: 20, verhaal: "Later." },
        { ...basis, id: "3", bijnaam: "Rudy", gestart: "2026-12-24T20:00:00Z", uitgespeeld: null, punten: null, verhaal: null },
      ],
    );
    expect(c.spel.verhalen).toEqual([
      { naam: null, punten: 20, wanneer: "2026-12-24T19:05:00Z", tekst: "Later." },
      { naam: "Oma", punten: 10, wanneer: "2026-12-24T18:05:00Z", tekst: "Eerst." },
    ]);
  });
});

describe("geheugenTelling: potje en verhaal", () => {
  it("geeft een potje terug en bewaart het verhaaltje maar één keer", async () => {
    const opslag = geheugenTelling();
    expect(await opslag.potje(SPEL)).toBeNull();
    await opslag.bewaarVerhaal(SPEL, "zonder potje");
    expect(await opslag.potje(SPEL)).toBeNull();
    await opslag.meld(melding({ soort: "einde", gehaald: 4, punten: 7 }), "d", "t");
    await opslag.bewaarVerhaal(SPEL, "eerste");
    await opslag.bewaarVerhaal(SPEL, "tweede");
    expect(await opslag.potje(SPEL)).toMatchObject({ punten: 7, verhaal: "eerste" });
  });
});

describe("geheugenTelling en maakToestelVan", () => {
  it("telt een toestel één keer per dag, met het aantal keer", async () => {
    const opslag = geheugenTelling();
    const toestelVan = maakToestelVan(() => opslag);
    const nu = Date.parse("2026-12-24T10:00:00Z");
    const a = await toestelVan(nu, kenmerk("1.1.1.1", "Mozilla/5.0 A"));
    const b = await toestelVan(nu + 1000, kenmerk("1.1.1.1", "Mozilla/5.0 A"));
    const c = await toestelVan(nu, kenmerk("2.2.2.2", "Mozilla/5.0 A"));
    expect(a).toEqual(b);
    expect(a.toestel).not.toBe(c.toestel);
    await opslag.telBezoek(a.dag, a.toestel);
    await opslag.telBezoek(b.dag, b.toestel);
    await opslag.telBezoek(c.dag, c.toestel);
    const { bezoeken } = await opslag.lees();
    expect(bezoeken.map((r) => r.keren).sort()).toEqual([1, 2]);
  });

  it("geeft de volgende dag een ander toestel (nieuw zout)", async () => {
    const opslag = geheugenTelling();
    const toestelVan = maakToestelVan(() => opslag);
    const k = kenmerk("1.1.1.1", "Mozilla/5.0 A");
    const vandaag = await toestelVan(Date.parse("2026-12-24T10:00:00Z"), k);
    const morgen = await toestelVan(Date.parse("2026-12-25T10:00:00Z"), k);
    expect(morgen.dag).toBe("2026-12-25");
    expect(morgen.toestel).not.toBe(vandaag.toestel);
  });
});

describe("berekenCijfers", () => {
  const potje = (w: Partial<PotjeRij>): PotjeRij => ({
    id: crypto.randomUUID(),
    dag: "2026-12-24",
    toestel: "t1",
    bijnaam: null,
    niveau: 0,
    gestart: "2026-12-24T18:00:00Z",
    etappe: 0,
    oei: 0,
    uitgespeeld: null,
    punten: null,
    tellers: null,
    verhaal: null,
    ...w,
  });

  it("maakt de trechter, de spelers en de dagen", () => {
    const c = berekenCijfers(
      [
        { dag: "2026-12-24", toestel: "a", keren: 3 },
        { dag: "2026-12-24", toestel: "b", keren: 1 },
        { dag: "2026-12-25", toestel: "a2", keren: 2 },
      ],
      [
        potje({ bijnaam: "Oma", etappe: 4, uitgespeeld: "x", punten: 300, gestart: "2026-12-24T18:00:00Z" }),
        potje({ bijnaam: "oma", etappe: 2, oei: 1, gestart: "2026-12-24T19:00:00Z" }),
        potje({ bijnaam: "Rudy", etappe: 4, uitgespeeld: "x", punten: 500, dag: "2026-12-25", gestart: "2026-12-25T09:00:00Z" }),
        potje({ etappe: 1, oei: 2, toestel: "t9" }),
        potje({ etappe: 0, toestel: "t9" }),
      ],
    );

    expect(c.bezoek).toEqual({
      toestellen: 3,
      keren: 6,
      perDag: [
        { dag: "2026-12-25", toestellen: 1, keren: 2 },
        { dag: "2026-12-24", toestellen: 2, keren: 4 },
      ],
    });
    expect(c.spel.trechter).toEqual({ gestart: 5, etappes: [4, 3, 2], uitgespeeld: 2, oei: 3 });
    expect(c.spel.spelers).toEqual([
      { naam: "oma", potjes: 2, uitgespeeld: 1, beste: 300, laatst: "2026-12-24T19:00:00Z" },
      { naam: "Rudy", potjes: 1, uitgespeeld: 1, beste: 500, laatst: "2026-12-25T09:00:00Z" },
    ]);
    expect(c.spel.anoniem).toEqual({ potjes: 2, uitgespeeld: 0, toestellen: 1 });
    expect(c.spel.perDag).toEqual([
      { dag: "2026-12-25", potjes: 1, uitgespeeld: 1 },
      { dag: "2026-12-24", potjes: 4, uitgespeeld: 1 },
    ]);
  });

  it("werkt zonder gegevens", () => {
    const c = berekenCijfers([], []);
    expect(c.bezoek.toestellen).toBe(0);
    expect(c.spel.trechter).toEqual({ gestart: 0, etappes: [0, 0, 0], uitgespeeld: 0, oei: 0 });
  });
});

describe("de kerstfilm", () => {
  it("leest enkel start of einde", () => {
    expect(leesFilmSoort("start")).toBe("start");
    expect(leesFilmSoort(" einde\n")).toBe("einde");
    for (const fout of ["", "Start", "oei", "start einde", '{"soort":"start"}']) expect(leesFilmSoort(fout)).toBeNull();
  });

  it("telt starts en eindes per toestel per dag", async () => {
    const opslag = geheugenTelling();
    await opslag.telFilm("2026-12-24", "a".repeat(32), "start");
    await opslag.telFilm("2026-12-24", "a".repeat(32), "start");
    await opslag.telFilm("2026-12-24", "a".repeat(32), "einde");
    await opslag.telFilm("2026-12-24", "b".repeat(32), "start");
    const { film } = await opslag.lees();
    expect(film).toEqual([
      { dag: "2026-12-24", toestel: "a".repeat(32), gestart: 2, uitgekeken: 1 },
      { dag: "2026-12-24", toestel: "b".repeat(32), gestart: 1, uitgekeken: 0 },
    ]);
  });

  it("maakt de filmcijfers, nieuwste dag eerst, en telt een toestel zonder start niet als kijker", () => {
    const c = berekenCijfers([], [], [
      { dag: "2026-12-24", toestel: "a".repeat(32), gestart: 2, uitgekeken: 1 },
      { dag: "2026-12-24", toestel: "b".repeat(32), gestart: 1, uitgekeken: 1 },
      { dag: "2026-12-25", toestel: "a".repeat(32), gestart: 1, uitgekeken: 0 },
      { dag: "2026-12-25", toestel: "c".repeat(32), gestart: 0, uitgekeken: 1 },
    ]);
    expect(c.film).toEqual({
      toestellen: 3,
      gestart: 4,
      uitgekeken: 3,
      perDag: [
        { dag: "2026-12-25", toestellen: 1, gestart: 1, uitgekeken: 1 },
        { dag: "2026-12-24", toestellen: 2, gestart: 3, uitgekeken: 2 },
      ],
    });
  });

  it("werkt zonder filmgegevens (migratie nog niet uitgevoerd)", () => {
    expect(berekenCijfers([], []).film).toEqual({ toestellen: 0, gestart: 0, uitgekeken: 0, perDag: [] });
  });
});

describe("de digitale kaart", () => {
  it("telt bekeken en geopend per toestel per dag", async () => {
    const opslag = geheugenTelling();
    await opslag.telKaart("2026-12-24", "a".repeat(32), "bekeken");
    await opslag.telKaart("2026-12-24", "a".repeat(32), "geopend");
    await opslag.telKaart("2026-12-24", "a".repeat(32), "bekeken");
    await opslag.telKaart("2026-12-24", "b".repeat(32), "bekeken");
    const { kaart } = await opslag.lees();
    expect(kaart).toEqual([
      { dag: "2026-12-24", toestel: "a".repeat(32), bekeken: 2, geopend: 1 },
      { dag: "2026-12-24", toestel: "b".repeat(32), bekeken: 1, geopend: 0 },
    ]);
  });

  it("maakt de kaartcijfers, nieuwste dag eerst", () => {
    const c = berekenCijfers([], [], [], [
      { dag: "2026-12-24", toestel: "a".repeat(32), bekeken: 2, geopend: 1 },
      { dag: "2026-12-24", toestel: "b".repeat(32), bekeken: 1, geopend: 0 },
      { dag: "2026-12-25", toestel: "a".repeat(32), bekeken: 1, geopend: 1 },
    ]);
    expect(c.kaart).toEqual({
      toestellen: 3,
      bekeken: 4,
      geopend: 2,
      perDag: [
        { dag: "2026-12-25", toestellen: 1, bekeken: 1, geopend: 1 },
        { dag: "2026-12-24", toestellen: 2, bekeken: 3, geopend: 1 },
      ],
    });
  });

  it("werkt zonder kaartgegevens (migratie nog niet uitgevoerd)", () => {
    expect(berekenCijfers([], []).kaart).toEqual({ toestellen: 0, bekeken: 0, geopend: 0, perDag: [] });
  });
});
