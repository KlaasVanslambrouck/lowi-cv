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
    expect(await vraagVerhaal(potje, ENV, haal as unknown as typeof fetch)).toEqual({ verhaal: "Een verhaaltje.", reden: null });
    const [url, init] = haal.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://nidus.test/kerst/verhaal");
    expect((init.headers as Record<string, string>)["x-kerst-geheim"]).toBe(GEHEIM);
    expect(JSON.parse(init.body as string)).toEqual({ bijnaam: "Oma", niveau: 1, oei: 2, punten: 120, tellers });
  });

  it("geeft een korte reden bij een fout, een time-out of een raar antwoord", async () => {
    const reden = async (f: () => Promise<Response>) => {
      const u = await vraagVerhaal(potje, ENV, f as unknown as typeof fetch);
      expect(u.verhaal).toBeNull();
      return u.reden;
    };
    expect(await reden(async () => new Response("boem", { status: 500 }))).toBe("nidus-500");
    expect(await reden(async () => Response.json({ error: "Niet gevonden" }, { status: 404 }))).toBe("nidus-404");
    expect(await reden(async () => Response.json({ verhaal: null, reden: "budget" }))).toBe("budget");
    expect(await reden(async () => Response.json({ verhaal: null, reden: "<script>geheim</script>" }))).toBe("leeg");
    expect(await reden(async () => Response.json({ verhaal: "x".repeat(1001) }))).toBe("leeg");
    expect(await reden(async () => new Response("geen json"))).toBe("leeg");
    expect(
      await reden(async () => {
        throw new DOMException("time-out", "TimeoutError");
      }),
    ).toBe("time-out");
    expect(
      await reden(async () => {
        throw new TypeError("fetch failed");
      }),
    ).toBe("netwerk");
  });
});

describe("verhaalVoorPotje", () => {
  const wacht = vi.fn(async () => {});

  it("vraagt één keer per potje en bewaart het verhaaltje", async () => {
    const opslag = geheugenTelling();
    await opslag.meld(einde, "d", "t");
    const vraag = vi.fn(async () => ({ verhaal: "Het verhaaltje.", reden: null }));
    const goed = { verhaal: "Het verhaaltje.", reden: null };
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toEqual(goed);
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toEqual(goed);
    expect(vraag).toHaveBeenCalledTimes(1);
    expect((await opslag.potje(SPEL))?.verhaal).toBe("Het verhaaltje.");
  });

  it("wacht één keer als de melding van het einde nog onderweg is", async () => {
    const opslag = geheugenTelling();
    const vraag = vi.fn(async () => ({ verhaal: "Laat maar goed.", reden: null }));
    const traag = vi.fn(async () => void (await opslag.meld(einde, "d", "t")));
    expect((await verhaalVoorPotje(SPEL, { opslag, vraag, wacht: traag })).verhaal).toBe("Laat maar goed.");
    expect(traag).toHaveBeenCalledOnce();
  });

  it("geen verhaaltje voor een onbekend of niet uitgespeeld potje", async () => {
    const opslag = geheugenTelling();
    const vraag = vi.fn(async () => ({ verhaal: "nee", reden: null }));
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toEqual({ verhaal: null, reden: "geen-potje" });
    await opslag.meld({ ...einde, soort: "etappe", gehaald: 2, punten: null, tellers: null }, "d", "t");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag, wacht })).toEqual({ verhaal: null, reden: "niet-uitgespeeld" });
    expect(vraag).not.toHaveBeenCalled();
  });

  it("geeft het verhaaltje ook als bewaren mislukt, en de reden als Jarvis niets geeft", async () => {
    const opslag = geheugenTelling();
    await opslag.meld(einde, "d", "t");
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag: async () => ({ verhaal: null, reden: "nidus-404" }), wacht })).toEqual({
      verhaal: null,
      reden: "nidus-404",
    });
    opslag.bewaarVerhaal = async () => {
      throw new Error("db weg");
    };
    expect(await verhaalVoorPotje(SPEL, { opslag, vraag: async () => ({ verhaal: "Toch.", reden: null }), wacht })).toEqual({
      verhaal: "Toch.",
      reden: "niet-bewaard",
    });
  });
});
