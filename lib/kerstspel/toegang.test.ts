import { beforeEach, describe, expect, it } from "vitest";
import {
  CIJFERS_LEVENSDUUR_S,
  cijfersCookieOpties,
  cijfersEnv,
  cijfersGeheim,
  controleerToken,
  heeftCijferToegang,
  gelijkConstant,
  ingangViaKerstCode,
  klaptMetEnv,
  maakToken,
  registreerPoging,
  wisPogingen,
} from "./toegang";

const GEHEIM = "dummy-geheim";
const NU = 1_800_000_000_000;

describe("token", () => {
  it("accepteert een geldig token", () => {
    expect(controleerToken(maakToken(GEHEIM, NU), GEHEIM, NU + 1000)).toBe(true);
  });

  it("weigert een verlopen token", () => {
    const token = maakToken(GEHEIM, NU, 60);
    expect(controleerToken(token, GEHEIM, NU + 59_000)).toBe(true);
    expect(controleerToken(token, GEHEIM, NU + 61_000)).toBe(false);
  });

  it("weigert een gemanipuleerde exp of handtekening", () => {
    const [exp, mac] = maakToken(GEHEIM, NU).split(".");
    const langer = String(Number(exp) + 1_000_000);
    expect(controleerToken(`${langer}.${mac}`, GEHEIM, NU)).toBe(false);
    expect(controleerToken(`${exp}.${mac.replace(/.$/, mac.endsWith("0") ? "1" : "0")}`, GEHEIM, NU)).toBe(false);
    expect(controleerToken(`${exp}`, GEHEIM, NU)).toBe(false);
    expect(controleerToken(`${exp}.${mac}.x`, GEHEIM, NU)).toBe(false);
  });

  it("weigert een ander geheim, leeg token of ontbrekend geheim", () => {
    const token = maakToken(GEHEIM, NU);
    expect(controleerToken(token, "ander", NU)).toBe(false);
    expect(controleerToken(undefined, GEHEIM, NU)).toBe(false);
    expect(controleerToken("", GEHEIM, NU)).toBe(false);
    expect(controleerToken(token, undefined, NU)).toBe(false);
    expect(() => maakToken("", NU)).toThrow();
  });
});

describe("vergelijken", () => {
  it("gelijkConstant", () => {
    expect(gelijkConstant("abc", "abc")).toBe(true);
    expect(gelijkConstant("abc", "abd")).toBe(false);
    expect(gelijkConstant("abc", "abcd")).toBe(false);
  });

  it("klaptMetEnv weigert ontbrekende env", () => {
    expect(klaptMetEnv("x", undefined)).toBe(false);
    expect(klaptMetEnv("", "")).toBe(false);
    expect(klaptMetEnv(42, "42")).toBe(false);
    expect(klaptMetEnv("x", "x")).toBe(true);
  });
});

describe("snelheidslimiet", () => {
  beforeEach(() => wisPogingen());

  it("blokkeert na vijf pogingen en herstelt na het venster", () => {
    for (let i = 0; i < 5; i++) expect(registreerPoging("ip", NU)).toBe(true);
    expect(registreerPoging("ip", NU)).toBe(false);
    expect(registreerPoging("andere", NU)).toBe(true);
    expect(registreerPoging("ip", NU + 11 * 60 * 1000)).toBe(true);
  });
});

describe("ingang via de kerstpagina", () => {
  const env = { kerstCode: "abc123", sleutel: "spel-sleutel", geheim: GEHEIM };

  it("laat binnen met de juiste kerstcode, met een geldige cookie", () => {
    const ingang = ingangViaKerstCode("abc123", env, NU);
    expect(ingang?.sleutel).toBe("spel-sleutel");
    expect(controleerToken(ingang?.token, GEHEIM, NU)).toBe(true);
  });

  it("weigert een foute code", () => {
    for (const code of ["abc124", "", "ABC123", undefined, 5]) expect(ingangViaKerstCode(code, env, NU)).toBeNull();
  });

  it("weigert alles als de kerstcode of het spel niet ingesteld is", () => {
    expect(ingangViaKerstCode("abc123", { ...env, kerstCode: null }, NU)).toBeNull();
    expect(ingangViaKerstCode("abc123", { ...env, sleutel: undefined }, NU)).toBeNull();
    expect(ingangViaKerstCode("abc123", { ...env, geheim: "" }, NU)).toBeNull();
  });
});

describe("cijferpagina", () => {
  const env = { KERSTSPEL_CIJFERS_WACHTWOORD: "sneeuw", KERSTSPEL_GEHEIM: "g".repeat(32) } as unknown as NodeJS.ProcessEnv;
  const nu = Date.parse("2026-12-24T12:00:00Z");
  const token = maakToken(cijfersGeheim("sneeuw", "g".repeat(32)), nu, CIJFERS_LEVENSDUUR_S);

  it("aanvaardt een geldig cijfercookie, een week lang", () => {
    expect(heeftCijferToegang(token, nu, env)).toBe(true);
    expect(heeftCijferToegang(token, nu + (CIJFERS_LEVENSDUUR_S + 1) * 1000, env)).toBe(false);
  });

  it("weigert het cookie van het spel en een cookie van een oud wachtwoord", () => {
    expect(heeftCijferToegang(maakToken("g".repeat(32), nu), nu, env)).toBe(false);
    const nieuw = { ...env, KERSTSPEL_CIJFERS_WACHTWOORD: "ijs" } as NodeJS.ProcessEnv;
    expect(heeftCijferToegang(token, nu, nieuw)).toBe(false);
  });

  it("bestaat niet zonder wachtwoord in de env", () => {
    expect(cijfersEnv({ KERSTSPEL_GEHEIM: "g" } as unknown as NodeJS.ProcessEnv)).toBeNull();
    expect(heeftCijferToegang(token, nu, { KERSTSPEL_GEHEIM: "g".repeat(32) } as unknown as NodeJS.ProcessEnv)).toBe(false);
  });

  it("zet het cookie enkel op het pad van de cijfers", () => {
    expect(cijfersCookieOpties("abc")).toMatchObject({ path: "/k/abc/cijfers", httpOnly: true, sameSite: "strict" });
  });
});
