import type { Bilingual } from "@/types/content";

// De vorm van een gesloten log-post (lib/gesloten). Enkel de vorm staat in de
// repo; de tekst zelf zit versleuteld in content/gesloten/*.versleuteld.ts.
// De figuren zijn papieren schema's in de pagina (components/log/proces):
// de code tekent, de woorden komen uit de versleutelde inhoud.

type T = Bilingual;

/** Standen van de papieren werkplaats bovenaan (components/log/proces/Werkplaats). */
export type WerkplaatsStand = "overzicht" | "werkelijkheid" | "gesprek" | "model" | "wand" | "partner";

export type BasisSoort = "zelf" | "ander" | "bestand" | "afgeleid";

export type GeslotenFiguur =
  /** Twee processen die in elkaar overlopen, met wat ertussen zit. */
  | {
      figuur: "twee-processen";
      kanalen: readonly T[];
      processen: readonly { kop: T; van: T; naar: T }[];
      tussen: { kop: T; items: readonly T[] };
      bijschrift: T;
    }
  /** De opbouw van één workshop van negentig minuten, blok per blok. */
  | { figuur: "sessie"; kop: T; blokken: readonly { kop: T; tekst: T }[]; bijschrift: T }
  /** De kolom "basis": wat telt als bewijs en wat niet. */
  | {
      figuur: "basis";
      soorten: Record<BasisSoort, { naam: T; uitleg: T }>;
      rijen: readonly BasisSoort[];
      knoppen: { sorteer: T; terug: T };
      kolommen: { capture: T; bewijs: T; notitie: T };
      /** Wat een schermlezer hoort na de wissel; {bewijs} en {notitie} zijn aantallen. */
      status: { gesorteerd: T; capture: T };
      bijschrift: T;
    }
  /** De drie lagen van de explorer. */
  | { figuur: "lagen"; lagen: readonly { kop: T; tekst: T }[]; regel: T; bijschrift: T }
  /** Draft, challenged, agreed. */
  | { figuur: "fases"; stappen: readonly T[]; bijschrift: T }
  /** Van stoom naar elektriciteit: één motor aan de oude as, of een motor per machine. */
  | {
      figuur: "as";
      standen: { as: { knop: T; uitleg: T }; machine: { knop: T; uitleg: T } };
      bijschrift: T;
    }
  /** Hoe het werk door de keten loopt, met de projectleider als poort. */
  | { figuur: "keten"; stappen: readonly { kop: T; tekst: T }[]; poort: { kop: T; tekst: T }; bijschrift: T };

export type GeslotenBlok =
  | { soort: "alinea"; tekst: T }
  | { soort: "lijst"; genummerd?: boolean; items: readonly T[] }
  | { soort: "citaat"; tekst: T }
  /** Korte kaartjes met een kop en een uitleg (waar het moeilijk werd). */
  | { soort: "kaartjes"; items: readonly { kop: T; tekst: T }[] }
  | ({ soort: "figuur" } & GeslotenFiguur);

export interface GeslotenSectie {
  /** Anker in de pagina, bv. "de-vraag". */
  id: string;
  kop: T;
  blokken: readonly GeslotenBlok[];
}

export interface GeslotenPost {
  versie: 1;
  soort: T;
  titel: T;
  /** Kort, op het eerste kaartje van de scène. */
  lead: T;
  /** De eerste alinea's van het verhaal, onder de scène. */
  inleiding: readonly T[];
  scene: {
    haltes: readonly { stand: Exclude<WerkplaatsStand, "overzicht">; eyebrow: T; kop: T; tekst: T }[];
    brug: { eyebrow: T; kop: T; tekst: T; link: T };
  };
  cijfers: readonly { waarde: T; label: T }[];
  secties: readonly GeslotenSectie[];
}

// ---------- controle ----------
// Licht maar streng genoeg: het script controleert de bron vóór het
// versleutelen, de pagina na het ontsleutelen. Een fout geeft het pad mee.

const isT = (x: unknown): x is T =>
  typeof x === "object" && x !== null && typeof (x as T).nl === "string" && typeof (x as T).en === "string";

function eisT(x: unknown, pad: string, fouten: string[]) {
  if (!isT(x)) fouten.push(`${pad}: verwacht { nl, en }`);
  else if (/—/.test(x.nl + x.en)) fouten.push(`${pad}: bevat een em dash`);
}

function lijst(x: unknown, pad: string, fouten: string[]): unknown[] {
  if (!Array.isArray(x)) {
    fouten.push(`${pad}: verwacht een lijst`);
    return [];
  }
  return x;
}

/** Alle T-velden in een object, recursief (voor figuren met eigen vorm). */
function eisAlleT(x: unknown, pad: string, fouten: string[]) {
  if (isT(x)) return eisT(x, pad, fouten);
  if (Array.isArray(x)) return x.forEach((y, i) => eisAlleT(y, `${pad}[${i}]`, fouten));
  if (typeof x === "object" && x !== null) {
    for (const [k, v] of Object.entries(x)) if (typeof v === "object") eisAlleT(v, `${pad}.${k}`, fouten);
  }
}

export function controleerGeslotenPost(x: unknown): string[] {
  const fouten: string[] = [];
  const post = x as GeslotenPost;
  if (typeof x !== "object" || x === null) return ["geen object"];
  if (post.versie !== 1) fouten.push("versie: verwacht 1");
  eisT(post.soort, "soort", fouten);
  eisT(post.titel, "titel", fouten);
  eisT(post.lead, "lead", fouten);
  lijst(post.inleiding, "inleiding", fouten).forEach((a, i) => eisT(a, `inleiding[${i}]`, fouten));
  lijst(post.scene?.haltes, "scene.haltes", fouten).forEach((h, i) => eisAlleT(h, `scene.haltes[${i}]`, fouten));
  eisAlleT(post.scene?.brug, "scene.brug", fouten);
  lijst(post.cijfers, "cijfers", fouten).forEach((c, i) => eisAlleT(c, `cijfers[${i}]`, fouten));
  const ids = new Set<string>();
  lijst(post.secties, "secties", fouten).forEach((s, i) => {
    const sectie = s as GeslotenSectie;
    if (typeof sectie.id !== "string" || !/^[a-z0-9-]+$/.test(sectie.id)) fouten.push(`secties[${i}].id: kleine letters en streepjes`);
    if (ids.has(sectie.id)) fouten.push(`secties[${i}].id: dubbel`);
    ids.add(sectie.id);
    eisT(sectie.kop, `secties[${i}].kop`, fouten);
    lijst(sectie.blokken, `secties[${i}].blokken`, fouten).forEach((b, j) => {
      const soort = (b as GeslotenBlok).soort;
      if (!["alinea", "lijst", "citaat", "kaartjes", "figuur"].includes(soort)) fouten.push(`secties[${i}].blokken[${j}]: onbekende soort`);
      eisAlleT(b, `secties[${i}].blokken[${j}]`, fouten);
    });
  });
  return fouten;
}
