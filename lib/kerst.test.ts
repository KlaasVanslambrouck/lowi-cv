import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLlmsTxt } from "@/lib/llmsTxt";
import { requestObservation } from "@/lib/analytics/requestObservation";
import { kerstCode, kerstKaartLogPath, kerstKaartPath, kerstLogPath, kerstOndertekening, linkvoorbeeldDoel } from "./kerst";

afterEach(() => vi.unstubAllEnvs());

describe("kerstCode", () => {
  it("leest de code uit de env", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(kerstCode()).toBe("abc123xyz");
  });

  it.each(["", "  ", "kort", "MET-HOOFDLETTERS", "../etc", "a".repeat(33)])(
    "weigert %j",
    (waarde) => {
      vi.stubEnv("KERST_CODE", waarde);
      expect(kerstCode()).toBeNull();
    },
  );
});

describe("kerstLogPath (het pad dat geteld wordt)", () => {
  it("laat enkel exact de kerstpagina door", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(kerstLogPath("/kerst/abc123xyz")).toBe("/kerst/abc123xyz");
    expect(kerstLogPath("/kerst/abc123xyz/")).toBe("/kerst/abc123xyz");
    expect(kerstLogPath("/kerst")).toBeNull();
    expect(kerstLogPath("/kerst/geraden")).toBeNull();
    expect(kerstLogPath("/kerst/abc123xyz/opengraph-image")).toBeNull();
  });

  it("logt niets zonder code", () => {
    vi.stubEnv("KERST_CODE", "");
    expect(kerstLogPath("/kerst/")).toBeNull();
  });

  it("komt nooit in de request-logging van de portfolio (de code mag daar niet staan)", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    const url = new URL("https://site.test/kerst/abc123xyz?utm_source=kaart");
    expect(requestObservation(url, "GET", new Headers({ "user-agent": "Mozilla/5.0" }))).toBeNull();
    expect(
      requestObservation(new URL("https://site.test/kerst/fout1234"), "GET", new Headers()),
    ).toBeNull();
  });
});

describe("de digitale kaart", () => {
  it("heeft een pad enkel met een geldige code", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(kerstKaartPath()).toBe("/kerst/abc123xyz/kaart");
    vi.stubEnv("KERST_CODE", "");
    expect(kerstKaartPath()).toBeNull();
  });

  it("telt enkel exact de kaart, los van de kerstpagina", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(kerstKaartLogPath("/kerst/abc123xyz/kaart")).toBe("/kerst/abc123xyz/kaart");
    expect(kerstKaartLogPath("/kerst/abc123xyz/kaart/")).toBe("/kerst/abc123xyz/kaart");
    expect(kerstKaartLogPath("/kerst/abc123xyz")).toBeNull();
    expect(kerstKaartLogPath("/kerst/abc123xyz/kaart/voorkant.jpg")).toBeNull();
    expect(kerstKaartLogPath("/kerst/geraden/kaart")).toBeNull();
    expect(kerstLogPath("/kerst/abc123xyz/kaart")).toBeNull();
  });
});

describe("linkvoorbeeldDoel (wat WhatsApp en co mogen zien)", () => {
  it("de kerstpagina en de kaart als lege voorbeeldpagina, en het voorbeeldkaartje", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(linkvoorbeeldDoel("/kerst/abc123xyz")).toBe("pagina");
    expect(linkvoorbeeldDoel("/kerst/abc123xyz/")).toBe("pagina");
    expect(linkvoorbeeldDoel("/kerst/abc123xyz/kaart")).toBe("pagina");
    expect(linkvoorbeeldDoel("/kerst/abc123xyz/opengraph-image")).toBe("beeld");
    expect(linkvoorbeeldDoel("/kerst/abc123xyz/opengraph-image-1a2b3c")).toBe("beeld");
  });

  it("niets anders: geen film, spel, kaartbeelden, cijfers of geraden code", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    for (const pad of [
      "/kerst",
      "/kerst/geraden",
      "/kerst/geraden/kaart",
      "/kerst/geraden/opengraph-image",
      "/kerst/abc123xyz/film",
      "/kerst/abc123xyz/spel",
      "/kerst/abc123xyz/voorbeeld",
      "/kerst/abc123xyz/kaart/voorkant.jpg",
      "/kerst/abc123xyz/kaart/binnen.webp",
      "/kerst/abc123xyz/kaart/geopend",
      "/kerst/abc123xyz/opengraph-image/x",
      "/kerst/abc123xyz/kaart/opengraph-image",
      "/k/sleutel",
    ]) {
      expect(linkvoorbeeldDoel(pad), pad).toBeNull();
    }
  });

  it("niets zonder code", () => {
    vi.stubEnv("KERST_CODE", "");
    expect(linkvoorbeeldDoel("/kerst/")).toBeNull();
  });
});

describe("kerstOndertekening", () => {
  it("is leeg zonder env", () => {
    vi.stubEnv("KERST_ONDERTEKENING", "");
    expect(kerstOndertekening()).toBeNull();
  });
});

describe("llms.txt", () => {
  it("noemt de kerstpagina niet", () => {
    vi.stubEnv("KERST_CODE", "abc123xyz");
    expect(buildLlmsTxt()).not.toContain("/kerst");
  });
});
