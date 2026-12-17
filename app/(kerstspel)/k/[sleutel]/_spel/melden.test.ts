import { describe, expect, it, vi } from "vitest";
import { leesMelding } from "@/lib/kerstspel/telling";
import { maakVerhaler, nieuweSpelId } from "./melden";

describe("nieuweSpelId", () => {
  it("geeft een UUID v4 die de server aanvaardt", () => {
    const id = nieuweSpelId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(leesMelding({ spel: id, soort: "start", gehaald: 0, niveau: 0 })).not.toBeNull();
  });

  it("zet de versie- en variantbits ook bij extreme bytes", () => {
    expect(nieuweSpelId((b) => b.fill(0xff))).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
    expect(nieuweSpelId((b) => b.fill(0))).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("verschilt telkens", () => {
    expect(new Set(Array.from({ length: 50 }, () => nieuweSpelId())).size).toBe(50);
  });
});

describe("maakVerhaler", () => {
  const ID = "0b7a3a5e-8c1f-4d2b-9e6a-1f2d3c4b5a69";

  it("vraagt het verhaaltje voor het spel aan de eigen server", async () => {
    const haal = vi.fn(async () => Response.json({ verhaal: " Een verhaaltje. " }));
    expect(await maakVerhaler("abc", haal as unknown as typeof fetch)(ID)).toBe("Een verhaaltje.");
    const [url, init] = haal.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/k/abc/verhaal");
    expect(JSON.parse(init.body as string)).toEqual({ spel: ID });
  });

  it("geeft null bij een fout, een leeg antwoord of geen netwerk", async () => {
    const met = (f: () => Promise<Response>) => maakVerhaler("abc", f as unknown as typeof fetch)(ID);
    expect(await met(async () => Response.json({ verhaal: null }))).toBeNull();
    expect(await met(async () => Response.json({ verhaal: "  " }))).toBeNull();
    expect(await met(async () => new Response("nee", { status: 404 }))).toBeNull();
    expect(
      await met(async () => {
        throw new TypeError("offline");
      }),
    ).toBeNull();
  });
});
