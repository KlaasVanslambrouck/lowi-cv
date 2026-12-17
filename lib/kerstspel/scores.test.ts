import { describe, expect, it } from "vitest";
import { bijnaam, geheugenOpslag, leesInzending, maakLimiet, sorteer, type Score } from "./scores";

const GOED = { bijnaam: "Mona", punten: 340, ballen: 20, goud: 2, niveau: 0 };

describe("bijnaam", () => {
  it("laat gewone namen, cijfers en emoji door, en kuist spaties op", () => {
    expect(bijnaam("Mona")).toBe("Mona");
    expect(bijnaam("  Opa   Jos ")).toBe("Opa Jos");
    expect(bijnaam("Émile 2")).toBe("Émile 2");
    expect(bijnaam("🎄 Kerstman")).toBe("🎄 Kerstman");
    expect(bijnaam("👍🏽 ok")).toBe("👍🏽 ok");
  });

  it("weigert te kort, te lang en codetekens", () => {
    for (const fout of ["", "a", " ", "x".repeat(17), "<script>", "a/b", "a\\b", "{x}", 5, null]) {
      expect(bijnaam(fout)).toBeNull();
    }
  });
});

describe("inzending", () => {
  it("leest een geldige inzending", () => {
    expect(leesInzending(GOED)).toEqual(GOED);
  });

  it("weigert een score die niet kan kloppen met de vangst", () => {
    expect(leesInzending({ ...GOED, punten: 99999 })).toBeNull();
    expect(leesInzending({ ...GOED, ballen: 0, goud: 0, punten: 400 })).toBeNull();
    // Enkel de bonus van de hartjes: 4 etappes × 3 × 25 = 300.
    expect(leesInzending({ ...GOED, ballen: 0, goud: 0, punten: 300 })).not.toBeNull();
  });

  it("weigert kapotte velden", () => {
    for (const fout of [{ ...GOED, punten: -1 }, { ...GOED, punten: 1.5 }, { ...GOED, niveau: 9 }, { ...GOED, ballen: "3" }, null, "x"]) {
      expect(leesInzending(fout)).toBeNull();
    }
  });
});

describe("lijst", () => {
  it("sorteert op punten; bij gelijke stand wie eerst was", () => {
    const s = (id: string, punten: number, datum: string): Score => ({ ...GOED, id, punten, datum });
    expect(sorteer([s("a", 10, "2026-12-15T10:00"), s("b", 30, "2026-12-15T11:00"), s("c", 10, "2026-12-15T09:00")]).map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("de geheugenopslag geeft de plaats terug", async () => {
    let t = 0;
    const opslag = geheugenOpslag(() => new Date(2026, 11, 15, 10, t++));
    await opslag.voegToe({ ...GOED, punten: 100 });
    await opslag.voegToe({ ...GOED, punten: 300 });
    const { plaats } = await opslag.voegToe({ ...GOED, punten: 200 });
    expect(plaats).toBe(2);
    expect((await opslag.top(2)).map((x) => x.punten)).toEqual([300, 200]);
  });
});

describe("limiet", () => {
  it("laat hoogstens max keer per venster toe", () => {
    const mag = maakLimiet(2, 1000);
    expect([mag("ip", 0), mag("ip", 1), mag("ip", 2)]).toEqual([true, true, false]);
    expect(mag("ander", 2)).toBe(true);
    expect(mag("ip", 1001)).toBe(true);
  });
});
