import type { TimelineExperience } from "@/lib/experience";
import type { Bilingual } from "@/types/content";

// De bewijsregel onder het aanbod op de home: de huidige rol en de jaren
// functionele analyse en consultancy ervoor. Alles komt uit de loopbaan
// (lib/experience.ts), dus de regel kan niet afwijken van de CV eronder.
// Geen klantnamen: dat is een keuze van Klaas.

export interface AanbodBewijs {
  rol: string;
  werkgever: string;
  /** eerste en laatste jaar als analist en consultant, bv. "2021" en "2026" */
  van: string;
  tot: string;
}

/** null als de loopbaan geen lopende rol of geen afgesloten analysejaren heeft. */
export function aanbodBewijs(loopbaan: readonly TimelineExperience[], taal: "nl" | "en"): AanbodBewijs | null {
  const nu = loopbaan.find((entry) => entry.isCurrent);
  // "flowchart" is het motief van de analyse- en consultancyfuncties
  const analyse = loopbaan.filter((entry) => entry.motif === "flowchart" && !entry.isCurrent && entry.endDate);
  if (!nu || analyse.length === 0) return null;
  const jaren = analyse.flatMap((entry) => [entry.startDate, entry.endDate ?? entry.startDate]).map((datum) => datum.slice(0, 4));
  return {
    rol: nu.role[taal],
    werkgever: nu.company,
    van: jaren.reduce((a, b) => (a < b ? a : b)),
    tot: jaren.reduce((a, b) => (a > b ? a : b)),
  };
}

export function aanbodBewijsZin({ rol, werkgever, van, tot }: AanbodBewijs): Bilingual {
  return {
    nl: `Dit is mijn werk als ${rol} bij ${werkgever}. Daarvoor werkte ik van ${van} tot ${tot} als functioneel analist en consultant.`,
    en: `This is my work as ${rol} at ${werkgever}. Before that I worked as a functional analyst and consultant from ${van} to ${tot}.`,
  };
}
