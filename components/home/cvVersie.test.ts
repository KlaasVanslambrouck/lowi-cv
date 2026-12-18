import { describe, expect, it } from "vitest";
import { cvMaand } from "./cvVersie";

describe("cvMaand", () => {
  it("geeft maand en jaar zonder de dag, in beide talen", () => {
    expect(cvMaand("2026-10-18")).toEqual({ nl: "oktober 2026", en: "October 2026" });
    expect(cvMaand("2027-01-05")).toEqual({ nl: "januari 2027", en: "January 2027" });
  });

  it("volgt standaard CV_LAST_MODIFIED", () => {
    expect(cvMaand().nl).toMatch(/^[a-z]+ \d{4}$/);
  });
});
