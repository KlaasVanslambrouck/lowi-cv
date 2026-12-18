import { describe, expect, it } from "vitest";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { CAMERA, cameraVoor, isStadStand } from "./stadCamera";

describe("camera van de papieren stad", () => {
  it("elke halte van de pagina heeft een camerastand", () => {
    for (const halte of OUDENAARDE_1550.scene.haltes) {
      expect(isStadStand(halte.stand), halte.stand).toBe(true);
    }
  });

  it("desktop gebruikt de stand zoals ze is", () => {
    expect(cameraVoor("markt", "desktop")).toBe(CAMERA.markt);
  });

  it("een onbekende halte valt terug op het overzicht", () => {
    expect(cameraVoor("bestaat-niet", "desktop")).toBe(CAMERA.overzicht);
  });

  it.each(["telefoon", "tablet"] as const)("in de mobiele opstelling (%s) zoomt de camera minder diep in, op dezelfde plek", (opstelling) => {
    for (const stand of Object.keys(CAMERA)) {
      const breed = cameraVoor(stand, "desktop");
      const smal = cameraVoor(stand, opstelling);
      expect(smal.slice(0, 5)).toEqual(breed.slice(0, 5));
      expect(smal[5]).toBeLessThan(breed[5]);
    }
  });

  it("het eiland past in het overzicht op een scherm in portret", () => {
    // De bühne is in de mobiele opstelling 164 % (telefoon) of 128 % (tablet)
    // van het scherm breed en het eiland is 392 van de 400 eenheden breed.
    const eilandOpScherm = (opstelling: "telefoon" | "tablet", podium: number) => (392 / 400) * podium * cameraVoor("overzicht", opstelling)[5];
    expect(eilandOpScherm("telefoon", 1.64)).toBeLessThan(1.2);
    expect(eilandOpScherm("tablet", 1.28)).toBeLessThan(1);
  });
});
