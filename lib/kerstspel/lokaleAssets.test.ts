import { describe, expect, it } from "vitest";
import { isToegestaneNaam, lokaleMap } from "./lokaleAssets";

describe("lokale assets", () => {
  it("laat alleen de allowlist door", () => {
    for (const naam of ["wereld.glb", "navgraaf.json", "cameras.json", "cameras_v2.json", "wolleke.glb", "rudy.glb"]) {
      expect(isToegestaneNaam(naam)).toBe(true);
    }
    for (const naam of ["../wereld.glb", "a/wereld.glb", "manifest.json", "Wereld.glb", "wereld.glb/", "", "..", "%2e%2e%2fx", 5]) {
      expect(isToegestaneNaam(naam)).toBe(false);
    }
  });

  it("gebruikt de map enkel buiten Vercel en met een absoluut pad", () => {
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "/tmp/x" })).toBe("/tmp/x");
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "/tmp/x", VERCEL: "1" })).toBeNull();
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "relatief/pad" })).toBeNull();
    expect(lokaleMap({})).toBeNull();
  });
});
