import { describe, expect, it, vi } from "vitest";
import { geheugenWensen, type Invoer, type Keuring, keurWens, kerstWensenAan, leesInvoer, leesWensId, PER_TOESTEL, stuurWens, vooraf } from "./wensen";

const ENV = { url: "https://nidus.test", geheim: "een-geheim-van-minstens-24-tekens" };
const T = "a".repeat(32);
const WENS: Invoer = { van: "Tante Lies", tekst: "Zalig kerstfeest!" };
const ok = async (): Promise<Keuring> => ({ status: "getoond", reden: "ok" });

describe("leesInvoer", () => {
  it("kuist op en controleert de lengtes", () => {
    expect(leesInvoer({ van: " Oma ", tekst: " Zalig\n\nkerstfeest " })).toEqual({ van: "Oma", tekst: "Zalig kerstfeest" });
    expect(leesInvoer({ van: "", tekst: "Dikke kus" })).toEqual({ van: null, tekst: "Dikke kus" });
    expect(leesInvoer({ tekst: "Dikke kus" })).toEqual({ van: null, tekst: "Dikke kus" });
    expect(leesInvoer({ tekst: "ok" })).toBeNull();
    expect(leesInvoer({ tekst: "x".repeat(281) })).toBeNull();
    expect(leesInvoer({ tekst: "🎄".repeat(280) })).not.toBeNull();
    expect(leesInvoer({ van: "L", tekst: "Dikke kus" })).toBeNull();
    expect(leesInvoer({ van: "x".repeat(41), tekst: "Dikke kus" })).toBeNull();
    expect(leesInvoer({ van: 5, tekst: "Dikke kus" })).toBeNull();
    expect(leesInvoer(null)).toBeNull();
  });
});

describe("vooraf", () => {
  it("houdt links, e-mail en lange nummers tegen", () => {
    expect(vooraf({ van: null, tekst: "kijk op www.voorbeeld.test" })).toMatch(/link/);
    expect(vooraf({ van: null, tekst: "kijk op https://x" })).toMatch(/link/);
    expect(vooraf({ van: null, tekst: "koop op winkel.be nu" })).toMatch(/link/);
    expect(vooraf({ van: null, tekst: "mail me: a.b@c.de" })).toMatch(/e-mail/);
    expect(vooraf({ van: null, tekst: "bel 0475 12 34 56" })).toMatch(/nummer/);
    expect(vooraf({ van: "0475123456", tekst: "Zalig kerstfeest" })).toMatch(/nummer/);
  });
  it("laat gewone wensen en datums door", () => {
    expect(vooraf({ van: "Oma", tekst: "Zalig kerstfeest en tot 25/12/2026! 🎄" })).toBeNull();
    expect(vooraf({ van: null, tekst: "Een gelukkig 2027. Dikke kus." })).toBeNull();
  });
});

describe("keurWens", () => {
  const antwoord = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it("stuurt het geheim mee en toont bij ok", async () => {
    const haal = antwoord({ oordeel: "ok", reden: "vriendelijke wens" });
    expect(await keurWens(WENS, ENV, haal)).toEqual({ status: "getoond", reden: "vriendelijke wens" });
    const [url, init] = haal.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://nidus.test/kerst/wens/keur");
    expect((init.headers as Record<string, string>)["x-kerst-geheim"]).toBe(ENV.geheim);
    expect(JSON.parse(init.body as string)).toEqual(WENS);
  });

  it("wacht bij twijfel, een fout antwoord, een HTTP-fout of geen netwerk", async () => {
    expect(await keurWens(WENS, ENV, antwoord({ oordeel: "twijfel", reden: "een link" }))).toEqual({ status: "wacht", reden: "een link" });
    expect((await keurWens(WENS, ENV, antwoord({ oordeel: "ja" }))).status).toBe("wacht");
    expect(await keurWens(WENS, ENV, antwoord({}, 404))).toEqual({ status: "wacht", reden: "nidus-404" });
    const weg = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await keurWens(WENS, ENV, weg)).toEqual({ status: "wacht", reden: "netwerk" });
  });

  it("kort een lange reden in", async () => {
    const r = await keurWens(WENS, ENV, antwoord({ oordeel: "twijfel", reden: "x".repeat(900) }));
    expect(r.reden.length).toBeLessThanOrEqual(200);
  });
});

describe("stuurWens", () => {
  it("toont een goedgekeurde wens meteen op de muur", async () => {
    const opslag = geheugenWensen();
    const uit = await stuurWens(WENS, { opslag, keur: ok, dag: "2026-12-18", toestel: T });
    expect(uit.status).toBe("getoond");
    expect(await opslag.muur(60)).toHaveLength(1);
  });

  it("bewaart een wens die wacht, maar toont ze niet", async () => {
    const opslag = geheugenWensen();
    const uit = await stuurWens(WENS, { opslag, keur: async () => ({ status: "wacht", reden: "twijfel" }), dag: "2026-12-18", toestel: T });
    expect(uit).toEqual({ status: "wacht" });
    expect(await opslag.muur(60)).toHaveLength(0);
    expect((await opslag.alle())[0]).toMatchObject({ status: "wacht", reden: "twijfel", tekst: WENS.tekst });
  });

  it("een link gaat niet naar de keuring en wacht", async () => {
    const keur = vi.fn(ok);
    const opslag = geheugenWensen();
    expect(await stuurWens({ van: null, tekst: "www.spam.test" }, { opslag, keur, dag: "d", toestel: T })).toEqual({ status: "wacht" });
    expect(keur).not.toHaveBeenCalled();
  });

  it(`hoogstens ${PER_TOESTEL} per toestel per dag, zonder keuring daarna`, async () => {
    const keur = vi.fn(ok);
    const opslag = geheugenWensen();
    const deps = { opslag, keur, dag: "2026-12-18", toestel: T };
    for (let i = 0; i < PER_TOESTEL; i++) expect((await stuurWens(WENS, deps)).status).toBe("getoond");
    expect(await stuurWens(WENS, deps)).toEqual({ status: "te-veel" });
    expect(keur).toHaveBeenCalledTimes(PER_TOESTEL);
    expect((await stuurWens(WENS, { ...deps, dag: "2026-12-19" })).status).toBe("getoond");
    expect((await stuurWens(WENS, { ...deps, toestel: "b".repeat(32) })).status).toBe("getoond");
  });
});

describe("geheugenWensen", () => {
  it("muur: de nieuwste eerst, enkel getoond; toon en verberg werken", async () => {
    const opslag = geheugenWensen();
    const a = await opslag.bewaar("d", T, { van: null, tekst: "een" }, { status: "getoond", reden: "ok" }, 99);
    const b = await opslag.bewaar("d", T, { van: null, tekst: "twee" }, { status: "wacht", reden: "?" }, 99);
    expect((await opslag.muur(60)).map((w) => w.tekst)).toEqual(["een"]);
    await opslag.zetStatus(b!.id, "getoond");
    await opslag.zetStatus(a!.id, "verborgen");
    expect((await opslag.muur(60)).map((w) => w.tekst)).toEqual(["twee"]);
    expect(Object.keys((await opslag.muur(60))[0]).sort()).toEqual(["gemaakt", "id", "tekst", "van"]);
  });
});

describe("leesWensId en kerstWensenAan", () => {
  it("enkel een UUID of een lokaal id", () => {
    expect(leesWensId("0b7a3a5e-8c1f-4d2b-9e6a-1f2d3c4b5a69")).not.toBeNull();
    expect(leesWensId("w12")).toBe("w12");
    expect(leesWensId("'; drop")).toBeNull();
    expect(leesWensId(3)).toBeNull();
  });
  it("aan enkel met KERST_WENSEN=aan", () => {
    expect(kerstWensenAan({ KERST_WENSEN: "aan" })).toBe(true);
    expect(kerstWensenAan({ KERST_WENSEN: "ja" })).toBe(false);
    expect(kerstWensenAan({})).toBe(false);
  });
});
