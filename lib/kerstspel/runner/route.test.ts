import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_ROUTES } from "./etappes";
import { K, leesRoutes, maakRoute, vloeiend } from "./route";

describe("route", () => {
  it("meet de lengte langs de lijn, in spel-eenheden", () => {
    const route = maakRoute([[0, 0], [1, 0], [1, 2]]);
    expect(route.lengte).toBeCloseTo(3 * K);
  });

  it("geeft het punt en de looprichting op een afstand", () => {
    const route = maakRoute([[0, 0], [2, 0]]);
    const f = route.frame(K);
    expect(f.x).toBeCloseTo(K);
    expect(f.z).toBeCloseTo(0);
    expect([f.tx, f.tz]).toEqual([1, 0]);
  });

  it("rechts staat loodrecht op de looprichting, zoals in het prototype", () => {
    // Lopen naar −z (vooruit in three): rechts is +x.
    const f = maakRoute([[0, 0], [0, -1]]).frame(10);
    expect(f.rx).toBeCloseTo(1);
    expect(f.rz).toBeCloseTo(0);
    expect(f.yaw).toBeCloseTo(0);
    expect(maakRoute([[0, 0], [0, -1]]).op(10, 2).x).toBeCloseTo(2);
  });

  it("loopt voorbij de uiteinden rechtdoor", () => {
    const route = maakRoute([[0, 0], [1, 0]]);
    expect(route.frame(route.lengte + 5).x).toBeCloseTo(K + 5);
    expect(route.frame(-5).x).toBeCloseTo(-5);
  });

  it("draait geleidelijk in een bocht, zonder sprong in de richting", () => {
    const route = maakRoute(vloeiend([[0, 0], [1, 0], [1, 1]], 0.02));
    let vorige = route.frame(0).yaw;
    for (let d = 0.25; d < route.lengte; d += 0.25) {
      const yaw = route.frame(d).yaw;
      let verschil = Math.abs(yaw - vorige);
      if (verschil > Math.PI) verschil = 2 * Math.PI - verschil;
      expect(verschil).toBeLessThan(0.1);
      vorige = yaw;
    }
  });

  it("weigert een route zonder twee verschillende punten", () => {
    expect(() => maakRoute([[1, 1], [1, 1]])).toThrow();
  });
});

describe("routes inlezen", () => {
  it("leest punten_spel per etappe, in volgorde van nr", () => {
    const json = {
      etappes: [
        { nr: 2, punten_spel: [[1, 0], [2, 0]] },
        { nr: 1, punten_spel: [[0, 0], [1, 0]] },
      ],
    };
    expect(leesRoutes(json)).toEqual([
      [[0, 0], [1, 0]],
      [[1, 0], [2, 0]],
    ]);
  });

  it("geeft null bij een kapot bestand", () => {
    expect(leesRoutes(null)).toBeNull();
    expect(leesRoutes({})).toBeNull();
    expect(leesRoutes({ etappes: [{ nr: 1, punten_spel: [[0, 0]] }] })).toBeNull();
    expect(leesRoutes({ etappes: [{ nr: 1, punten_spel: [[0, "x"], [1, 1]] }] })).toBeNull();
  });

  it("de demoroutes sluiten op elkaar aan", () => {
    for (let i = 1; i < DEMO_ROUTES.length; i++) {
      expect(DEMO_ROUTES[i][0]).toEqual(DEMO_ROUTES[i - 1].at(-1));
    }
  });
});

// De echte routes (GW-003) staan niet in git. Als ze lokaal aanwezig zijn, controleren we ze ook.
const ECHT = path.resolve(".kerstspel/assets/routes_v01.json");
describe.skipIf(!existsSync(ECHT))("routes_v01.json (lokaal)", () => {
  const routes = leesRoutes(JSON.parse(existsSync(ECHT) ? readFileSync(ECHT, "utf8") : "null"));

  it("heeft vier etappes met de lengtes uit Blender", () => {
    expect(routes?.map((r) => Math.round((maakRoute(r).lengte / K) * 100) / 100)).toEqual([2.8, 5.38, 6.78, 1.74]);
  });

  it("het einde van de ene etappe is het begin van de volgende", () => {
    for (let i = 1; i < (routes?.length ?? 0); i++) expect(routes![i][0]).toEqual(routes![i - 1].at(-1));
  });
});
