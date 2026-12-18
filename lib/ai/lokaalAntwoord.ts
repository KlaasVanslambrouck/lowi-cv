// Terugval voor Jarvis wanneer de Nidus-API niet bereikbaar is: een antwoord
// uit de lokale kennisbank (dezelfde chunks, keyword-retrieval, geen LLM).
// Er wordt niets geformuleerd dat niet letterlijk in de kennisbank staat:
// een antwoord is een of twee fragmenten, elk met de pagina waar het
// vandaan komt.
// JarvisAsk laadt dit bestand met een dynamische import(), zodat de
// kennisbank (en dus de volledige content) niet in de gewone bundel zit.

import type { Bilingual, Language } from "@/types/content";
import { getKnowledgeBase } from "./portfolioKnowledgeBase";
import { LocalKeywordRetrievalProvider, analyzeQuery } from "./retrieval";
import type { KnowledgeChunk } from "./types";

export interface BronPagina {
  /** NL-basispad, voor localizedPath */
  pad: `/${string}`;
  label: Bilingual;
}

export interface AntwoordFragment {
  chunkId: string;
  titel: string;
  tekst: string;
  bron: BronPagina | null;
}

// Onder deze score is een treffer te los om als antwoord te tonen.
const DREMPEL = 0.3;
// Woorden die in bijna elke vraag en in bijna elke chunk staan. Een treffer
// op enkel zo'n woord ("project" in een vraag over prijzen) is geen antwoord
// zodra de vraag ook een specifiek woord bevat.
const GENERIEK = new Set([
  "klaas", "project", "projecten", "projects", "systeem", "systemen", "system", "systems",
  "ervaring", "ervaringen", "experience", "werk", "work", "gebouwd", "built", "skill", "skills", "platform",
]);
const MAX_FRAGMENTEN = 2;
const MAX_TEKENS = 460;

const NIDUS: BronPagina = { pad: "/nidus", label: { nl: "Nidus", en: "Nidus" } };
const LOWI: BronPagina = { pad: "/lowi", label: { nl: "LOWI", en: "LOWI" } };
const CV: BronPagina = { pad: "/#cv", label: { nl: "CV", en: "CV" } };
const OUDENAARDE: BronPagina = {
  pad: "/lowi/oudenaarde-1550",
  label: { nl: "Oudenaarde 1550", en: "Oudenaarde 1550" },
};

const LOG_PREFIX = "project-log-";

/** De pagina waar een chunk zijn inhoud vandaan haalt, of null. */
export function bronPaginaVoor(chunk: Pick<KnowledgeChunk, "id" | "sourceType">): BronPagina | null {
  const { id } = chunk;
  if (id.startsWith(LOG_PREFIX)) {
    return { pad: `/log/${id.slice(LOG_PREFIX.length)}`, label: { nl: "de volledige case", en: "the full case" } };
  }
  if (id.includes("oudenaarde")) return OUDENAARDE;
  if (id === "system-lowi-nidus" || id === "architecture-system-overview") return NIDUS;
  if (chunk.sourceType === "project") return NIDUS; // Jarvis, Pi-netwerk, mobiele app: delen van Nidus
  if (id.startsWith("system-lowi")) return LOWI;
  if (chunk.sourceType === "experience" || chunk.sourceType === "education" || chunk.sourceType === "skill") return CV;
  if (id === "system-about-me") return CV;
  return null;
}

// De kennisbank gebruikt hier en daar een gedachtestreep in titels; in de
// zichtbare tekst van de site staan er geen.
function zonderStreep(tekst: string): string {
  return tekst.replace(/\s+[—–]\s+/g, ": ").replace(/[—–]/g, "-");
}

// Lange chunks (de cases) inkorten op een zinsgrens.
function kort(tekst: string): string {
  if (tekst.length <= MAX_TEKENS) return tekst;
  const stuk = tekst.slice(0, MAX_TEKENS);
  const einde = Math.max(stuk.lastIndexOf(". "), stuk.lastIndexOf("? "), stuk.lastIndexOf("! "));
  return einde > 120 ? stuk.slice(0, einde + 1) : `${stuk.slice(0, stuk.lastIndexOf(" "))}…`;
}

function fragment(chunk: KnowledgeChunk, taal: Language): AntwoordFragment {
  return {
    chunkId: chunk.id,
    titel: zonderStreep(chunk.title[taal]),
    tekst: kort(zonderStreep(chunk.content[taal])),
    bron: bronPaginaVoor(chunk),
  };
}

/**
 * Antwoord uit de lokale kennisbank, of null als er niets passends is.
 * `vasteBronnen`: chunk-id's voor een vraag waarvan het antwoord vastligt
 * (de startvragen), zodat die niet van de keyword-score afhangen.
 */
export async function lokaalAntwoord(
  vraag: string,
  taal: Language,
  vasteBronnen?: readonly string[],
): Promise<AntwoordFragment[] | null> {
  const kennis = getKnowledgeBase();
  const perId = new Map(kennis.map((chunk) => [chunk.id, chunk]));

  if (vasteBronnen?.length) {
    const vast = vasteBronnen
      .map((id) => perId.get(id))
      .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk));
    if (vast.length > 0) return vast.map((chunk) => fragment(chunk, taal));
  }

  const resultaten = await new LocalKeywordRetrievalProvider().retrieve(vraag, taal, 12);
  const specifiekeVraag = analyzeQuery(vraag).terms.some((term) => !GENERIEK.has(term.raw));
  const raakSpecifiek = (termen: string[]) => termen.some((term) => !GENERIEK.has(term));
  const goed = resultaten.filter(
    (resultaat) => resultaat.score >= DREMPEL && (!specifiekeVraag || raakSpecifiek(resultaat.matchedTerms)),
  );
  if (goed.length === 0) return null;

  // Een tweede fragment enkel als het bijna even goed scoort als het eerste
  // en de vraag in zijn titel of trefwoorden raakt (niet ergens in de tekst).
  const beste = goed[0];
  const tweede = goed.slice(1).find(
    (resultaat) =>
      resultaat.score >= beste.score * 0.92 &&
      (resultaat.matchBreakdown ?? []).some((match) => match.tier !== "content" && !GENERIEK.has(match.term)),
  );
  const gekozen = (tweede ? [beste, tweede] : [beste]).slice(0, MAX_FRAGMENTEN);
  const fragmenten = gekozen
    .map((resultaat) => perId.get(resultaat.chunkId))
    .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk))
    .map((chunk) => fragment(chunk, taal));
  return fragmenten.length > 0 ? fragmenten : null;
}
