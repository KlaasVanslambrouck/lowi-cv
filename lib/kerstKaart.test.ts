import { describe, expect, it } from "vitest";
import { isKaartBeeld, kaartBestand, kerstKaartBeschikbaar, kerstKaartVersie, leesKaartSoort } from "./kerstKaart";

describe("kerstKaartVersie", () => {
  it("leest de versie uit de env", () => {
    expect(kerstKaartVersie({ KERST_KAART: "v01" })).toBe("v01");
    expect(kerstKaartVersie({ KERST_KAART: " v12 " })).toBe("v12");
  });

  it.each([undefined, "", "1", "v1", "v001", "V01", "../v01", "v01.jpg"])("weigert %j", (waarde) => {
    expect(kerstKaartVersie({ KERST_KAART: waarde })).toBeNull();
  });
});

describe("kerstKaartBeschikbaar (geen kapotte beelden)", () => {
  it("enkel met een versie én een plek om de beelden te halen", () => {
    expect(kerstKaartBeschikbaar({ KERST_KAART: "v01", KERSTSPEL_BUCKET: "kerstspel" })).toBe(true);
    expect(kerstKaartBeschikbaar({ KERST_KAART: "v01", KERSTSPEL_LOKALE_ASSETS: "/tmp/assets" })).toBe(true);
    expect(kerstKaartBeschikbaar({ KERST_KAART: "v01" })).toBe(false);
    expect(kerstKaartBeschikbaar({ KERSTSPEL_BUCKET: "kerstspel" })).toBe(false);
    // De lokale map telt nooit op Vercel.
    expect(kerstKaartBeschikbaar({ KERST_KAART: "v01", KERSTSPEL_LOKALE_ASSETS: "/tmp/assets", VERCEL: "1" })).toBe(false);
  });
});

describe("de kaartbeelden", () => {
  it("kent enkel de beelden van de kaart en de pop-up", () => {
    for (const naam of ["voorkant.webp", "voorkant.jpg", "binnen.webp", "binnen.jpg", "wand.jpg", "vloer.webp", "gezin.webp", "boom.webp"]) expect(isKaartBeeld(naam), naam).toBe(true);
    for (const naam of ["voorbeeld.jpg", "voorkant.png", "gezin.png", "../voorkant.jpg", "wereld_v05.glb", "toString", "__proto__", ""]) {
      expect(isKaartBeeld(naam), naam).toBe(false);
    }
  });

  it("geeft de naam in de bucket, met de versie", () => {
    expect(kaartBestand("voorkant.webp", "v01")).toBe("kaart_voorkant_v01.webp");
    expect(kaartBestand("voorbeeld.jpg", "v02")).toBe("kaart_voorbeeld_v02.jpg");
  });

  it("leest uit de browser enkel 'geopend'", () => {
    expect(leesKaartSoort("geopend")).toBe("geopend");
    for (const fout of ["", "bekeken", "Geopend", "start"]) expect(leesKaartSoort(fout)).toBeNull();
  });
});
