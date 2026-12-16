import { describe, expect, it } from "vitest";
import { GEZICHT_ASSETS, isToegestaneNaam } from "@/lib/kerstspel/lokaleAssets";
import { ETAPPES } from "@/lib/kerstspel/runner/etappes";
import { wieOpDeKaart } from "./gezichten";

describe("gezichtjes", () => {
  it("zet de loper op de kaart, en in de finale ook Maurice", () => {
    expect(ETAPPES.map((e) => wieOpDeKaart(e))).toEqual([["wolleke"], ["rudy"], ["marcel"], ["wolleke", "maurice"]]);
  });

  it("laat de gezichtjes toe", () => {
    for (const naam of Object.values(GEZICHT_ASSETS)) expect(isToegestaneNaam(naam)).toBe(true);
  });
});
