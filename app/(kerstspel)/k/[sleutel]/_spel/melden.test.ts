import { describe, expect, it } from "vitest";
import { leesMelding } from "@/lib/kerstspel/telling";
import { nieuweSpelId } from "./melden";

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
