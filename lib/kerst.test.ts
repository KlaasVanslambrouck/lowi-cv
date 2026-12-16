import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLlmsTxt } from "@/lib/llmsTxt";
import { requestObservation } from "@/lib/analytics/requestObservation";
import { kerstCode, kerstLogPath, kerstOndertekening } from "./kerst";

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
