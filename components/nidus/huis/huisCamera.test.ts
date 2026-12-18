import { describe, expect, it } from "vitest";
import { mengCamera } from "@/hooks/useScrollCamera";
import { CAMERA, type HuisStand } from "./Poppenhuis";
import { cameraVoor, opHalte, standVanCamera, type Opstelling } from "./huisCamera";

const STANDEN = Object.keys(CAMERA) as HuisStand[];
const OPSTELLINGEN: Opstelling[] = ["desktop", "telefoon", "tablet", "liggend"];

describe("cameraVoor", () => {
  it("geeft op desktop de camera van de halte ongewijzigd", () => {
    for (const stand of STANDEN) expect(cameraVoor(stand, "desktop")).toBe(CAMERA[stand]);
  });

  it("valt voor een onbekende fase terug op het overzicht", () => {
    expect(cameraVoor("bestaat-niet", "desktop")).toBe(CAMERA.overzicht);
  });

  it("zoomt in de mobiele opstelling verder uit dan op desktop", () => {
    for (const stand of STANDEN) {
      const desktop = cameraVoor(stand, "desktop")[5];
      expect(cameraVoor(stand, "telefoon")[5]).toBeLessThan(desktop);
      expect(cameraVoor(stand, "tablet")[5]).toBeLessThan(desktop);
      expect(cameraVoor(stand, "liggend")[5]).toBeLessThan(cameraVoor(stand, "telefoon")[5]);
    }
  });

  it("zet het nest en de API-kamer in de mobiele opstelling in het midden", () => {
    for (const opstelling of ["telefoon", "tablet", "liggend"] as const) {
      expect(cameraVoor("ai", opstelling)[0]).toBe(0);
      expect(cameraVoor("api", opstelling)[0]).toBe(0);
    }
  });
});

describe("standVanCamera", () => {
  it("herkent elke halte in elke opstelling", () => {
    for (const opstelling of OPSTELLINGEN) {
      for (const stand of STANDEN) expect(standVanCamera(cameraVoor(stand, opstelling), opstelling)).toBe(stand);
    }
  });

  it("geeft null zolang de camera tussen twee haltes onderweg is", () => {
    for (const opstelling of OPSTELLINGEN) {
      for (let i = 0; i < STANDEN.length - 1; i++) {
        const a = cameraVoor(STANDEN[i], opstelling);
        const b = cameraVoor(STANDEN[i + 1], opstelling);
        expect(standVanCamera(mengCamera(a, b, 0.5), opstelling)).toBeNull();
      }
    }
  });

  it("telt een camera die bijna stilstaat op de halte als aangekomen", () => {
    const halte = cameraVoor("api", "desktop");
    const bijna = mengCamera(cameraVoor("client", "desktop"), halte, 0.995);
    expect(opHalte(bijna, halte)).toBe(true);
  });
});
