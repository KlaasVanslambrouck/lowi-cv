import { describe, expect, it } from "vitest";
import { contentType, isToegestaneNaam, lokaleMap } from "./lokaleAssets";

describe("lokale assets", () => {
  it("laat alleen de allowlist door", () => {
    for (const naam of ["wereld_v05.glb", "wereld_v05.json", "routes_v01.json", "wereld_v05_lightmap_rest.webp", "wolleke.glb", "rudy.glb", "props_hindernissen_v01.glb", "props_sokken_v01.glb"]) {
      expect(isToegestaneNaam(naam)).toBe(true);
    }
    for (const naam of ["../wereld_v05.glb", "v05/wereld_v05.glb", "manifest.json", "Wereld_v05.glb", "wereld_v05.glb/", "", "..", "%2e%2e%2fx", 5]) {
      expect(isToegestaneNaam(naam)).toBe(false);
    }
  });

  it("geeft het juiste type per extensie", () => {
    expect(contentType("a.json")).toBe("application/json");
    expect(contentType("a.webp")).toBe("image/webp");
    expect(contentType("a.glb")).toBe("model/gltf-binary");
  });

  it("gebruikt de map enkel buiten Vercel en met een absoluut pad", () => {
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "/tmp/x" })).toBe("/tmp/x");
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "/tmp/x", VERCEL: "1" })).toBeNull();
    expect(lokaleMap({ KERSTSPEL_LOKALE_ASSETS: "relatief/pad" })).toBeNull();
    expect(lokaleMap({})).toBeNull();
  });
});
