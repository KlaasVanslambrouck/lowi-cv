import { GEZICHT_ASSETS } from "@/lib/kerstspel/lokaleAssets";
import type { Etappe, FiguurId } from "@/lib/kerstspel/runner/etappes";

// De gezichtjes (GU-001) voor de HUD en de etappekaarten. De signed URL's uit de bucket verlopen na
// 10 minuten, terwijl de kaarten ook later in het spel nog komen: daarom één keer ophalen bij de
// start en als blob-URL bewaren. Ontbreekt een gezichtje, dan blijft het gekleurde bolletje.

export type Gezichten = Partial<Record<FiguurId, string>>;

/** Wie er op de kaart van een etappe staat: de loper, en in de finale ook Maurice. */
export function wieOpDeKaart(etappe: Pick<Etappe, "figuur" | "finale">): FiguurId[] {
  return etappe.finale && etappe.figuur !== "maurice" ? [etappe.figuur, "maurice"] : [etappe.figuur];
}

export async function laadGezichten(bestanden: Record<string, string>): Promise<Gezichten> {
  const uit: Gezichten = {};
  await Promise.all(
    (Object.keys(GEZICHT_ASSETS) as FiguurId[]).map(async (id) => {
      const url = bestanden[GEZICHT_ASSETS[id]];
      if (!url) return;
      try {
        const antwoord = await fetch(url);
        if (antwoord.ok) uit[id] = URL.createObjectURL(await antwoord.blob());
      } catch {
        // Netwerkfout: het bolletje.
      }
    }),
  );
  return uit;
}

export function gooiGezichtenWeg(gezichten: Gezichten) {
  for (const url of Object.values(gezichten)) if (url) URL.revokeObjectURL(url);
}
