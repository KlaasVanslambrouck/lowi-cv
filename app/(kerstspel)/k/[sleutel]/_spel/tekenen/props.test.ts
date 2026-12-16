import { describe, expect, it } from "vitest";
import { isToegestaneNaam, PROP_ASSETS } from "@/lib/kerstspel/lokaleAssets";
import { maakBaan } from "@/lib/kerstspel/runner/banen";
import { ETAPPES } from "@/lib/kerstspel/runner/etappes";
import { propVoor } from "./props";

const item = (soort: "blok" | "laag" | "bal" | "goud" | "hart", variant = 0, breed = false) => ({ soort, variant, breed });

describe("props per item", () => {
  it("kiest per plek in de living dezelfde dingen als de placeholders", () => {
    expect(propVoor(item("blok", 0), "zetel")).toBe("stofbol");
    expect(propVoor(item("blok", 1), "zetel")).toBe("bouwtegels");
    expect(propVoor(item("blok", 2), "zetel")).toBe("duplo");
    expect(propVoor(item("blok", 0), "vloer")).toBe("duplo");
    expect(propVoor(item("blok", 0), "boom")).toBe("cadeau");
    expect(propVoor(item("blok", 2), "boom")).toBe("kerstbal_gevallen");
    expect(propVoor(item("laag"), "zetel")).toBe("potlood");
    expect(propVoor(item("laag"), "vloer")).toBe("prentenboek");
    expect(propVoor(item("laag", 0, true), "vloer")).toBe("verlengkabel");
    expect(propVoor(item("laag", 0, true), "boom")).toBe("snoer");
    expect(propVoor(item("bal"), "kast")).toBe("kerstballetje");
    expect(propVoor(item("goud"), "vloer")).toBe("gouden_bal");
    expect(propVoor(item("hart"), "boom")).toBe("hartje");
  });

  it("heeft voor elk item van elke etappe een prop", () => {
    for (const etappe of ETAPPES) {
      for (const it of maakBaan(etappe, 300, 7)) expect(propVoor(it, etappe.thema)).toBeTruthy();
    }
  });

  it("laat de GLB's van de props toe", () => {
    for (const naam of Object.values(PROP_ASSETS)) expect(isToegestaneNaam(naam)).toBe(true);
  });
});
