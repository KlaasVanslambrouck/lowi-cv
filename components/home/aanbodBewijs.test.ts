import { describe, expect, it } from "vitest";
import { experienceFor } from "@/lib/experience";
import { ROLE } from "@/content/role";
import { aanbodBewijs, aanbodBewijsZin } from "./aanbodBewijs";

describe("aanbodBewijs", () => {
  it("leidt de huidige rol en de analysejaren af uit de loopbaan", () => {
    const loopbaan = experienceFor("current");
    const bewijs = aanbodBewijs(loopbaan, "nl");
    expect(bewijs).not.toBeNull();
    expect(bewijs?.rol).toBe(ROLE.role);
    expect(bewijs?.werkgever).toBe(ROLE.employer.name);

    const analyse = loopbaan.filter((entry) => entry.motif === "flowchart" && !entry.isCurrent);
    const start = analyse.map((entry) => entry.startDate.slice(0, 4)).sort()[0];
    expect(bewijs?.van).toBe(start);
    expect(bewijs?.tot).toBe(ROLE.previousRole.endDate.slice(0, 4));
  });

  it("volgt de fase: voor de start is de vorige functie de lopende rol", () => {
    const bewijs = aanbodBewijs(experienceFor("incoming"), "nl");
    expect(bewijs?.werkgever).toBe(ROLE.previousRole.employer.name);
  });

  it("geeft null zonder lopende rol", () => {
    expect(aanbodBewijs([], "nl")).toBeNull();
  });

  it("schrijft de zin in beide talen, zonder klantnamen of em-dashes", () => {
    const bewijs = aanbodBewijs(experienceFor("current"), "en");
    if (!bewijs) throw new Error("geen bewijs");
    const zin = aanbodBewijsZin(bewijs);
    for (const tekst of [zin.nl, zin.en]) {
      expect(tekst).toContain(ROLE.employer.name);
      expect(tekst).toContain(bewijs.van);
      expect(tekst).toContain(bewijs.tot);
      expect(tekst).not.toMatch(/Watergroep|FOD|FPS|Itineris|EGOV|—/);
    }
  });
});
