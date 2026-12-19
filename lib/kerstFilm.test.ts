import { describe, expect, it } from "vitest";
import { kerstFilmBeeldNaam, kerstFilmLichtNaam, kerstFilmNaam, leesBereik } from "./kerstFilm";

describe("kerstFilmNaam", () => {
  it("aanvaardt een gewone mp4-naam", () => {
    expect(kerstFilmNaam({ KERST_FILM: "Klik_v01_site.mp4" })).toBe("Klik_v01_site.mp4");
    expect(kerstFilmNaam({ KERST_FILM: "  klik-v02.mp4 " })).toBe("klik-v02.mp4");
  });

  it("weigert paden, andere types en lege waarden", () => {
    for (const KERST_FILM of [undefined, "", "film/klik.mp4", "../klik.mp4", "klik..mp4", ".klik.mp4", "klik.mov", "klik.mp4?x=1", "klik mp4.mp4"]) {
      expect(kerstFilmNaam({ KERST_FILM })).toBeNull();
    }
  });
});

describe("kerstFilmLichtNaam", () => {
  it("geeft de lichte versie enkel naast een gewone film", () => {
    expect(kerstFilmLichtNaam({ KERST_FILM: "Klik_v01_site.mp4", KERST_FILM_LICHT: "Klik_v01_licht.mp4" })).toBe("Klik_v01_licht.mp4");
    expect(kerstFilmLichtNaam({ KERST_FILM_LICHT: "Klik_v01_licht.mp4" })).toBeNull();
    expect(kerstFilmLichtNaam({ KERST_FILM: "Klik_v01_site.mp4" })).toBeNull();
  });

  it("weigert paden en andere bestanden", () => {
    for (const KERST_FILM_LICHT of ["../geheim.mp4", "map/licht.mp4", "licht.mov", ""]) {
      expect(kerstFilmLichtNaam({ KERST_FILM: "Klik_v01_site.mp4", KERST_FILM_LICHT })).toBeNull();
    }
  });
});

describe("kerstFilmBeeldNaam", () => {
  it("geeft een jpg of webp, enkel naast een gewone film", () => {
    expect(kerstFilmBeeldNaam({ KERST_FILM: "Klik_v01_site.mp4", KERST_FILM_BEELD: "Klik_v01_beeld.jpg" })).toBe("Klik_v01_beeld.jpg");
    expect(kerstFilmBeeldNaam({ KERST_FILM: "Klik_v01_site.mp4", KERST_FILM_BEELD: "beeld.webp" })).toBe("beeld.webp");
    expect(kerstFilmBeeldNaam({ KERST_FILM_BEELD: "Klik_v01_beeld.jpg" })).toBeNull();
  });

  it("weigert paden en andere bestanden", () => {
    for (const KERST_FILM_BEELD of ["../beeld.jpg", "map/beeld.jpg", "beeld.png", "beeld.mp4"]) {
      expect(kerstFilmBeeldNaam({ KERST_FILM: "Klik_v01_site.mp4", KERST_FILM_BEELD })).toBeNull();
    }
  });
});

describe("leesBereik", () => {
  const grootte = 1000;

  it("geeft null zonder header: het hele bestand", () => {
    expect(leesBereik(null, grootte)).toBeNull();
  });

  it("leest de bereiken die browsers vragen", () => {
    expect(leesBereik("bytes=0-1", grootte)).toEqual({ start: 0, einde: 1 });
    expect(leesBereik("bytes=500-", grootte)).toEqual({ start: 500, einde: 999 });
    expect(leesBereik("bytes=900-5000", grootte)).toEqual({ start: 900, einde: 999 });
    expect(leesBereik("bytes=-100", grootte)).toEqual({ start: 900, einde: 999 });
    expect(leesBereik("bytes=-5000", grootte)).toEqual({ start: 0, einde: 999 });
  });

  it("weigert wat niet te leveren is", () => {
    for (const h of ["bytes=1000-", "bytes=5-4", "bytes=-", "bytes=-0", "bytes=0-1,5-6", "items=0-1", "bytes=a-b"]) {
      expect(leesBereik(h, grootte)).toBe("ongeldig");
    }
    expect(leesBereik("bytes=0-1", 0)).toBe("ongeldig");
  });
});
