import { describe, expect, it } from "vitest";
import { CAMERA_NAMEN, gladstrijken, leesCameras, maxAfstandVoorFiguur, verticaleFov } from "./cameras";

const cam = { pos: [1, 2, 3], doel: [0, 1, 0], fov_h_graden: 60 };
const geldig = () => ({
  versie: 2,
  beats: Object.fromEntries(CAMERA_NAMEN.map((n) => [n, { ...cam }])),
  figuurHoogte: { wolleke: 0.11, rudy: 0.11, maurice: 0.22, marcel: 0.3 },
});

describe("cameras", () => {
  it("leest een geldig bestand", () => {
    const plan = leesCameras(geldig());
    expect(plan?.beats.p2_route.pos).toEqual([1, 2, 3]);
    expect(plan?.beats.slot.fovH).toBe(60);
    expect(plan?.figuurHoogte.maurice).toBe(0.22);
  });

  it("weigert ontbrekende of kapotte camera's", () => {
    expect(leesCameras(null)).toBeNull();
    expect(leesCameras({ ...geldig(), versie: 1 })).toBeNull();
    const zonder = geldig();
    delete (zonder.beats as Record<string, unknown>).p1_kussen;
    expect(leesCameras(zonder)).toBeNull();
    const rommel = geldig();
    (rommel.beats as Record<string, unknown>).p3_haakje = { ...cam, doel: [1, 2] };
    expect(leesCameras(rommel)).toBeNull();
    const samen = geldig();
    (samen.beats as Record<string, unknown>).slot = { ...cam, doel: cam.pos };
    expect(leesCameras(samen)).toBeNull();
    const zonderHoogte = geldig();
    (zonderHoogte as { figuurHoogte: unknown }).figuurHoogte = { wolleke: 0.1 };
    expect(leesCameras(zonderHoogte)).toBeNull();
  });

  it("houdt de horizontale fov vast en rekent de verticale uit", () => {
    expect(verticaleFov(60, 1)).toBeCloseTo(60, 6);
    expect(verticaleFov(60, 0.5)).toBeGreaterThan(verticaleFov(60, 1));
    const aspect = 9 / 19.5;
    const v = (verticaleFov(55, aspect) * Math.PI) / 180;
    expect((2 * Math.atan(Math.tan(v / 2) * aspect) * 180) / Math.PI).toBeCloseTo(55, 6);
  });

  it("gladstrijken loopt van 0 naar 1", () => {
    expect(gladstrijken(-1)).toBe(0);
    expect(gladstrijken(0.5)).toBeCloseTo(0.5, 6);
    expect(gladstrijken(2)).toBe(1);
  });

  it("de volgafstand laat de figuur minstens 15% van de beeldhoogte vullen", () => {
    const d = maxAfstandVoorFiguur(0.11, 40);
    const zichtbaar = 0.11 / (2 * d * Math.tan((40 * Math.PI) / 360));
    expect(zichtbaar).toBeCloseTo(0.15, 6);
  });
});
