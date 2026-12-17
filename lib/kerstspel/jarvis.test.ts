import { describe, expect, it, vi } from "vitest";
import { jarvisEnv, leesSpelId, verhaalVoorPotje, vraagVerhaal } from "./jarvis";
import { geheugenTelling, type Melding, type PotjeRij } from "./telling";

const SPEL = "0b7a3a5e-8c1f-4d2b-9e6a-1f2d3c4b5a69";
const GEHEIM = "een-geheim-van-minstens-24-tekens";
const ENV = { url: "https://nidus.test", geheim: GEHEIM };
const tellers = { ballen: 12, goud: 1, harten: 2, bonken: 3 };
const einde: Melding = { spel: SPEL, soort: "einde", gehaald: 4, niveau: 1, bijnaam: "Oma", punten: 120, tellers };

const potje: PotjeRij = {
  id: SPEL,
  dag: "2026-12-24",
  toestel: "t",
  bijnaam: "Oma",
  niveau: 1,
  gestart: "x",
  etappe: 4,
  oei: 2,
  uitgespeeld: "y",
  punten: 120,
  tellers,
  verhaal: null,
};

describe("jarvisEnv", () => {
  it("vraagt een https-adres en een lang genoeg geheim", () => {
    expect(jarvisEnv({ KERST_NIDUS_URL: "https://nidus.test//", KERST_NIDUS_GEHEIM: GEHEIM })).toEqual(ENV);
    expect(jarvisEnv({ KERST_NIDUS_URL: "https://nidus.test", KERST_NIDUS_GEHEIM: "kort" })).toBeNull();
    expect(jarvisEnv({ KERST_NIDUS_URL: "nidus.test", KERST_NIDUS_GEHEIM: GEHEIM })).toBeNull();
    expect(jarvisEnv({})).toBeNull();
  });
});

describe("leesSpelId", () => {
  it("leest enkel een UUID", () => {
    expect(leesSpelId({ spel: SPEL.toUpperCase() })).toBe(SPEL);
    expect(leesSpelId({ spel: "x" })).toBeNull();
    expect(leesSpelId(null)).toBeNull();
    expect(leesSpelId({ spel: 5 })).toBeNull();
  });
});

describe("vraagVerhaal", () => {
  it("stuurt het potje met het geheim, zonder spel-ID of toestel", async () => {
    const haal = vi.fn(async () => Response.json({ verhaal: "  Een verhaaltje.  " }));
    expect(await vraagVerhaal(potje, ENV, haal as unknown as typeof fetch)).toBe("Een verhaaltje.");
    const [url, init] = haal.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://nidus.test/kerst/verhaal");
    expect((init.headers as Record<string, string>)["x-kerst-geheim"]).toBe(GEHEIM);
    expect(JSON.parse(init.body as string)).toEqual({ bijnaam: "Oma", niveau: 1, oei: 2, punten: 120, tellers });
  });

  it("geeft null bij een fout, een time-out of een raar antwoord", async () => {
    const met = (f: () => Promise<Response>) => vraagVerhaal(potje, ENV, f as unknown as typeof fetch);
    expect(await met(async () => new Response("boem", { status: 500 }))).toBeNull();
    expect(await met(async () => Response.json({ verhaal: null }))).toBeNull();
    expect(await met(async () => Response.json({ verhaal: "x".repeat(1001) }))).toBeNull();
    expect(await met(async () => new Response("geen json"))).toBeNull();
    expect(
      await met(async () => {
        throw new DOMException("time-out", "TimeoutError");
      }),
    ).toBeNull();
  });
});

describe("verhaalVoorPotje", () => {
  const wacht = vi.fn(async () => {});

  it("vraagt één keer per potje en bewaart het verhaaltje", async () => {
    const opslag = geheugenTelling();
    await opslag.meld(einde, "d", "t");
    const vraag = vi.fn(async () => "Het verhaaltje.");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toBe("Het verhaaltje.");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toBe("Het verhaaltje.");
    expect(vraag).toHaveBeenCalledTimes(1);
    expect((await opslag.potje(SPEL))?.verhaal).toBe("Het verhaaltje.");
  });

  it("wacht één keer als de melding van het einde nog onderweg is", async () => {
    const opslag = geheugenTelling();
    const vraag = vi.fn(async () => "Laat maar goed.");
    const traag = vi.fn(async () => void (await opslag.meld(einde, "d", "t")));
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht: traag })).toBe("Laat maar goed.");
    expect(traag).toHaveBeenCalledOnce();
  });

  it("geen verhaaltje voor een onbekend of niet uitgespeeld potje", async () => {
    const opslag = geheugenTelling();
    const vraag = vi.fn(async () => "nee");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toBeNull();
    await opslag.meld({ ...einde, soort: "etappe", gehaald: 2, punten: null, tellers: null }, "d", "t");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toBeNull();
    expect(vraag).not.toHaveBeenCalled();
  });

  it("geeft het verhaaltje ook als bewaren mislukt, en null als Jarvis niets geeft", async () => {
    const opslag = geheugenTelling();
    await opslag.meld(einde, "d", "t");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag: async () => null, wacht })).toBeNull();
    opslag.bewaarVerhaal = async () => {
      throw new Error("db weg");
    };
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag: async () => "Toch.", wacht })).toBe("Toch.");
  });
});
