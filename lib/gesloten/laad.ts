import "server-only";

import { PROCES_IN_KAART } from "@/content/gesloten/procesInKaart.versleuteld";
import type { GeslotenSlug } from "@/content/gesloten/openbaar";
import { controleerGeslotenPost, type GeslotenPost } from "@/content/gesloten/types";
import { ontsleutel } from "./kluis";

// Ontsleutelt een gesloten log-post op de server, per aanvraag. Zonder
// sleutel (LOG_GESLOTEN_SLEUTEL) of met een beschadigde blob: null, en de
// pagina toont een 404. De leesbare tekst gaat enkel naar mensen: bots komen
// niet voorbij proxy.ts.

const VERSLEUTELD: Record<GeslotenSlug, string> = {
  "proces-in-kaart": PROCES_IN_KAART,
};

export function laadGeslotenPost(slug: GeslotenSlug): GeslotenPost | null {
  const sleutel = process.env.LOG_GESLOTEN_SLEUTEL;
  if (!sleutel) {
    console.error(`[log] ${slug}: LOG_GESLOTEN_SLEUTEL ontbreekt, de pagina geeft een 404.`);
    return null;
  }
  try {
    const post: unknown = JSON.parse(ontsleutel(VERSLEUTELD[slug], sleutel));
    const fouten = controleerGeslotenPost(post);
    if (fouten.length) {
      console.error(`[log] ${slug}: de inhoud klopt niet: ${fouten.slice(0, 5).join("; ")}`);
      return null;
    }
    return post as GeslotenPost;
  } catch {
    console.error(`[log] ${slug}: ontsleutelen mislukt (andere sleutel of beschadigde blob).`);
    return null;
  }
}
