// Adapter die de BESTAANDE portfolio-content uit content/placeholderContent.ts
// transformeert naar KnowledgeChunk[]. Er wordt hier géén tekst opnieuw
// overgetypt: elke chunk verwijst naar en hergebruikt de echte content-objecten.
// Wanneer de content later uit Supabase komt, blijft deze adapter identiek —
// alleen de bron van `placeholderContent` verandert.
//
// BELANGRIJK — sensitivity: alles in dit bestand is publieke portfolio-content,
// dus elke chunk krijgt sensitivity "public". Een latere uitbreiding mag hier
// NOOIT analytics-, sessie- of admin-data aan toevoegen zonder eerst een echt
// sensitivity-filter in de retrieval-laag te bouwen.

import { KERSTCASE } from "@/content/kerstcase";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { placeholderContent } from "@/content/placeholderContent";
import { experienceFor } from "@/lib/experience";
import type { Bilingual } from "@/types/content";
import type { KnowledgeChunk } from "./types";

// Maakt van vrije tekst een stabiele, URL-veilige slug (diacrieten weg via
// NFD + verwijderen van combining marks; alles behalve a-z/0-9 wordt een
// koppelteken).
function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Bedrijfs-/instellingsnamen bevatten vaak toevoegingen tussen haakjes of na
// een komma/em-dash ("Soundfield NV (freelance & vast)"). Voor stabiele ids
// gebruiken we alleen het primaire naamdeel ("Soundfield NV").
function primaryName(name: string): string {
  return name.split(/[(,—]/)[0].trim();
}

// Ontdubbelt trefwoorden case-insensitief, met behoud van volgorde.
function uniqueKeywords(...groups: string[][]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const group of groups) {
    for (const keyword of group) {
      const key = keyword.toLowerCase().trim();
      if (key.length === 0 || seen.has(key)) continue;
      seen.add(key);
      result.push(key);
    }
  }
  return result;
}

// Automatische NL+EN basistermen per sourceType, zodat vragen als "welke
// ervaring…" of "welke systemen heeft hij gebouwd…" de juiste categorie
// vinden zonder dat elke beschrijving die woorden letterlijk hoeft te bevatten.
const SOURCE_TYPE_KEYWORDS: Record<string, string[]> = {
  experience: ["ervaring", "experience", "loopbaan", "career"],
  project: ["project", "gebouwd", "built", "systeem", "system"],
  skill: ["skill", "vaardigheid"],
  education: ["opleiding", "education", "studie", "diploma"],
  architecture: ["architecture", "architectuur", "stack", "systeem", "system"],
  system: ["systeem", "system", "platform", "lowi"],
};

// Architectuurdata voor deze chunk komt uit components/ArchitectureScene.tsx:
// dezelfde node-labels en connections-array die in de hero-visualisatie zichtbaar
// zijn. We houden hier alleen de pure labels/relaties bij, zodat lib/ai geen
// client component met Three.js-runtime hoeft te importeren.
const ARCHITECTURE_NODES = [
  { id: "next-js", label: "next-js" },
  { id: "supabase", label: "supabase" },
  { id: "railway", label: "railway" },
  { id: "databricks", label: "databricks" },
  { id: "pi", label: "Raspberry Pi" },
  { id: "mobile", label: "mobile" },
  { id: "jarvis", label: "jarvis" },
];

const ARCHITECTURE_CONNECTIONS: Array<[string, string]> = [
  ["next-js", "supabase"],
  ["next-js", "railway"],
  ["railway", "supabase"],
  ["railway", "databricks"],
  ["databricks", "supabase"],
  ["pi", "supabase"],
  ["mobile", "railway"],
  ["jarvis", "railway"],
  ["jarvis", "supabase"],
];

// Handmatig gecureerde extra trefwoorden per chunk-id — alléén waar
// automatische extractie te mager is, met per entry de reden waarom.
const CURATED_KEYWORDS: Record<string, string[]> = {
  // hero.targetRole ("Bouwer van AI-gedreven systemen") is geen eigen chunk; de
  // over-mij-tekst draagt dat verhaal en de brug business↔techniek, dus de
  // termen uit hero.targetRole en hero.focusAreas horen hier thuis.
  "system-about-me": [
    "ai-gedreven systemen",
    "ai-enabled systems",
    "engineering",
    "businessanalyse",
    "technische implementatie",
    "verbinden",
    // Rol en werkgever staan in de about-tekst; expliciet als trefwoord zodat
    // een vraag over AI-transformatie deze chunk vindt (zie content/role.ts).
    "ai transformation",
    "ai-transformatie",
    "in the pocket",
    // In de "current"-fase zegt de about-tekst "functionele analyse" i.p.v.
    // "functioneel analist"; zonder deze termen mist de vraag "wat onderscheidt
    // hem van een klassieke functioneel analist?" deze chunk.
    "functioneel analist",
    "functional analyst",
  ],
  // De centrale AI-knoop moet vindbaar zijn op de actuele rolrichting uit de
  // hero, niet alleen op de losse term "AI".
  "skill-ai": [
    "ai-gedreven systemen",
    "ai-enabled systems",
    "bouwen",
    "building",
    "ai transformation",
    "ai-transformatie",
  ],
  // De skill-node heet in de content Engels "Functional Analysis"; NL-bezoekers
  // zoeken op deze Nederlandse varianten van hetzelfde begrip.
  "skill-functional-analysis": [
    "functionele analyse",
    "businessanalyse",
    "functioneel analist",
    "requirements",
    // De node is in skillNodes verbonden met "ai" en "systems-thinking"; die
    // relatie is de reden dat deze chunk hoort bij vragen over het bouwen van
    // AI-gedreven systemen. Zonder deze termen valt ze uit de top-k.
    "ai-gedreven systemen",
    "ai-enabled systems",
  ],
  // De intro claimt letterlijk "technisch degelijk"; de losse term
  // "betrouwbaarheid/reliability" ontbreekt maar wordt door die claim gedragen.
  "system-lowi-intro": ["betrouwbaarheid", "reliability", "degelijk"],
  // De transparantienote gebruikt samenstellingen ("privacyvriendelijke",
  // "advertentiecookies"); losse kerntermen maken de chunk vindbaar.
  "system-privacy-analytics": [
    "privacy",
    "analytics",
    "tracking",
    "cookies",
    "transparantie",
    "transparency",
  ],
  // Nidus heeft in de content expliciet status "In productie" — het is dus een
  // gebouwd, draaiend systeem; die status is een Bilingual-veld en geen
  // doorzoekbare tekst, daarom hier als termen.
  "system-lowi-nidus": [
    "productie",
    "production",
    "automatisering",
    "automation",
    "gebouwd",
    "built",
  ],
  // Het Pi-netwerk is fysieke, draaiende infrastructuur; termen voor
  // hardware-/productievragen die niet letterlijk in de beschrijving staan.
  "project-pi-network": ["sensornetwerk", "hardware", "productie", "production", "iot"],
};

function curatedFor(chunkId: string): string[] {
  return CURATED_KEYWORDS[chunkId] ?? [];
}

// Bedrijf plus periode tussen haakjes; een lege periode laten we weg.
function experienceContext(company: string, period: string): string {
  return period ? `(${company}, ${period})` : `(${company})`;
}

function buildExperienceChunks(): KnowledgeChunk[] {
  // Via experienceFor(): dezelfde lijst als de tijdlijn en /cv.json, inclusief
  // de functie uit content/role.ts en de fase-afhankelijke periodeteksten.
  return experienceFor().map((entry) => {
    const orgSlug = slugify(primaryName(entry.company));
    const id = `experience-${orgSlug}`;
    const periodNl = entry.periodLabel?.nl ?? entry.period;
    const periodEn = entry.periodLabel?.en ?? entry.period;
    return {
      id,
      sourceType: "experience",
      sourceId: orgSlug,
      title: {
        nl: `${entry.role.nl} — ${entry.company}`,
        en: `${entry.role.en} — ${entry.company}`,
      },
      // Periode en bedrijf horen bij de doorzoekbare tekst van de ervaring.
      content: {
        nl: `${entry.description.nl} ${experienceContext(entry.company, periodNl)}`,
        en: `${entry.description.en} ${experienceContext(entry.company, periodEn)}`,
      },
      keywords: uniqueKeywords(
        [primaryName(entry.company)],
        SOURCE_TYPE_KEYWORDS.experience,
        curatedFor(id)
      ),
      tags: ["experience", entry.motif],
      sensitivity: "public",
    };
  });
}

function buildProjectChunks(): KnowledgeChunk[] {
  return placeholderContent.projects.map((project) => {
    const id = `project-${project.id}`;
    // xrayBreakdown levert extra technische termen op (lagen + items).
    const xrayLayers = project.xrayBreakdown?.map((layer) => layer.layer) ?? [];
    const xrayItems = project.xrayBreakdown?.flatMap((layer) => layer.items) ?? [];
    return {
      id,
      sourceType: "project",
      sourceId: project.id,
      title: project.title,
      content: project.description,
      keywords: uniqueKeywords(
        project.tech,
        xrayItems,
        SOURCE_TYPE_KEYWORDS.project,
        curatedFor(id)
      ),
      tags: uniqueKeywords(["project"], xrayLayers),
      sensitivity: "public",
    };
  });
}

function buildSkillChunks(): KnowledgeChunk[] {
  const nodeNameById = new Map(
    placeholderContent.skillNodes.map((node) => [node.id, node.name])
  );
  const projectTitleById = new Map(
    placeholderContent.projects.map((project) => [project.id, project.title])
  );

  return placeholderContent.skillNodes.map((node) => {
    const id = `skill-${node.id}`;
    const connectionNames = node.connections
      .map((connectionId) => nodeNameById.get(connectionId))
      .filter((name): name is string => Boolean(name));
    const relatedTitles = node.relatedProjectIds
      .map((projectId) => projectTitleById.get(projectId))
      .filter((title): title is Bilingual => Boolean(title));

    // SkillNodes hebben zelf geen beschrijving; de chunk-tekst wordt opgebouwd
    // uit de échte relaties in de graaf (verbindingen + gerelateerde projecten).
    return {
      id,
      sourceType: "skill",
      sourceId: node.id,
      title: { nl: node.name, en: node.name },
      content: {
        nl: `${node.name} is een knoop in de skill-constellatie, verbonden met ${connectionNames.join(", ")}. Toegepast in: ${relatedTitles.map((title) => title.nl).join("; ")}.`,
        en: `${node.name} is a node in the skill constellation, connected to ${connectionNames.join(", ")}. Applied in: ${relatedTitles.map((title) => title.en).join("; ")}.`,
      },
      keywords: uniqueKeywords(
        [node.name],
        connectionNames,
        SOURCE_TYPE_KEYWORDS.skill,
        curatedFor(id)
      ),
      tags: ["skill", ...node.relatedProjectIds],
      sensitivity: "public",
    };
  });
}

function buildEducationChunks(): KnowledgeChunk[] {
  return placeholderContent.education.map((entry) => {
    const institutionSlug = slugify(primaryName(entry.institution));
    const id = `education-${institutionSlug}`;
    return {
      id,
      sourceType: "education",
      sourceId: institutionSlug,
      title: {
        nl: `${entry.degree.nl} — ${entry.institution}`,
        en: `${entry.degree.en} — ${entry.institution}`,
      },
      content: {
        nl: `${entry.degree.nl} aan ${entry.institution} (${entry.period}).`,
        en: `${entry.degree.en} at ${entry.institution} (${entry.period}).`,
      },
      keywords: uniqueKeywords(
        [primaryName(entry.institution)],
        SOURCE_TYPE_KEYWORDS.education,
        curatedFor(id)
      ),
      tags: entry.motif ? ["education", entry.motif] : ["education"],
      sensitivity: "public",
    };
  });
}

function architectureLabelFor(nodeId: string): string {
  return (
    ARCHITECTURE_NODES.find((node) => node.id === nodeId)?.label ?? nodeId
  );
}

function buildArchitectureChunks(): KnowledgeChunk[] {
  const nidus = placeholderContent.lowi.projects.find(
    (project) => slugify(project.name) === "nidus"
  );
  const nodeLabels = ARCHITECTURE_NODES.map((node) => node.label);
  const connectionSummary = ARCHITECTURE_CONNECTIONS.map(
    ([fromId, toId]) =>
      `${architectureLabelFor(fromId)} -> ${architectureLabelFor(toId)}`
  ).join("; ");

  return [
    {
      id: "architecture-system-overview",
      sourceType: "architecture",
      sourceId: "components/ArchitectureScene.tsx",
      title: {
        nl: "Systeemarchitectuur",
        en: "System architecture",
      },
      content: {
        nl: `${nidus?.description.nl ?? ""} Architectuurgrafiek: ${nodeLabels.join(", ")}. Verbindingen: ${connectionSummary}.`,
        en: `${nidus?.description.en ?? ""} Architecture graph: ${nodeLabels.join(", ")}. Connections: ${connectionSummary}.`,
      },
      keywords: uniqueKeywords(
        nodeLabels,
        ARCHITECTURE_NODES.map((node) => node.id),
        SOURCE_TYPE_KEYWORDS.architecture
      ),
      tags: uniqueKeywords(
        ["architecture", "architectuur", "stack", "system"],
        ARCHITECTURE_NODES.map((node) => node.id)
      ),
      sensitivity: "public",
    },
  ];
}

function buildSystemChunks(): KnowledgeChunk[] {
  const { aboutMe, lowi, sectionTitles, uiLabels } = placeholderContent;

  const chunks: KnowledgeChunk[] = [
    // De recente over-mij-tekst (aboutMe) — kern van het profielverhaal.
    {
      id: "system-about-me",
      sourceType: "system",
      sourceId: "about-me",
      title: aboutMe.heading,
      content: aboutMe.body,
      keywords: uniqueKeywords(
        // hero.focusAreas zijn bestaande contenttermen die het profiel typeren.
        placeholderContent.hero.focusAreas,
        SOURCE_TYPE_KEYWORDS.system,
        curatedFor("system-about-me")
      ),
      tags: ["system", "profile"],
      sensitivity: "public",
    },
    // De LOWI-intro: wat het platform is en hoe Klaas denkt/bouwt.
    {
      id: "system-lowi-intro",
      sourceType: "system",
      sourceId: "lowi-intro",
      title: sectionTitles.lowi,
      content: lowi.intro,
      keywords: uniqueKeywords(
        SOURCE_TYPE_KEYWORDS.system,
        curatedFor("system-lowi-intro")
      ),
      tags: ["system", "lowi"],
      sensitivity: "public",
    },
    // De analytics-transparantienote is bestaande content die het privacy-
    // standpunt van de site draagt; zonder deze chunk zou een privacyvraag
    // geen enkele echte bron hebben.
    {
      id: "system-privacy-analytics",
      sourceType: "system",
      sourceId: "privacy-analytics",
      title: {
        nl: "Privacy & analytics-aanpak",
        en: "Privacy & analytics approach",
      },
      content: uiLabels.analyticsTransparencyNote,
      keywords: uniqueKeywords(
        SOURCE_TYPE_KEYWORDS.system,
        curatedFor("system-privacy-analytics")
      ),
      tags: ["system", "privacy"],
      sensitivity: "public",
    },
  ];

  // Elk LOWI-project (Nidus, CRISPR & CHICKN) als systeem-chunk — dit zijn de
  // echte, recent toegevoegde beschrijvingen uit lowi.projects.
  for (const project of lowi.projects) {
    const projectSlug = slugify(project.name);
    const id = `system-lowi-${projectSlug}`;
    chunks.push({
      id,
      sourceType: "system",
      sourceId: `lowi-${projectSlug}`,
      title: {
        nl: `${project.name} — ${project.tagline.nl}`,
        en: `${project.name} — ${project.tagline.en}`,
      },
      content: project.description,
      keywords: uniqueKeywords(
        [project.name],
        // De status ("In productie" / "In production") is doorzoekbare context.
        [project.status.nl, project.status.en],
        SOURCE_TYPE_KEYWORDS.system,
        curatedFor(id)
      ),
      tags: ["system", "lowi", projectSlug],
      sensitivity: "public",
    });
  }

  return chunks;
}

// De kerstcase uit de log (content/kerstcase.ts): een persoonlijk project dat
// Klaas uitgebreid vertelt. De samenvatting, de lead en de vier haltes van de
// scène; dezelfde publieke tekst als op /log/een-kerst-in-wol.
function buildLogChunks(): KnowledgeChunk[] {
  const post = KERSTCASE;
  const haltes = post.rondleiding?.haltes ?? [];
  const samen = (language: "nl" | "en") =>
    [post.samenvatting[language], post.lead[language], ...haltes.map((halte) => `${halte.kop[language]}: ${halte.tekst[language]}`)].join(" ");
  return [
    {
      id: "project-log-een-kerst-in-wol",
      sourceType: "project",
      sourceId: "log-een-kerst-in-wol",
      title: {
        nl: `Kerstproject 2026: ${post.titel.nl}`,
        en: `Christmas project 2026: ${post.titel.en}`,
      },
      content: { nl: samen("nl"), en: samen("en") },
      keywords: uniqueKeywords(SOURCE_TYPE_KEYWORDS.project, [
        "kerst",
        "christmas",
        "kerstkaart",
        "christmas card",
        "kerstfilm",
        "kerstproject",
        "film",
        "spel",
        "game",
        "wolleke",
        "knuffels",
        "three.js",
        "blender",
        "higgsfield",
        "claude code",
        "haiku",
        "persoonlijk project",
        "personal project",
      ]),
      tags: ["project", "log", "kerstproject"],
      sensitivity: "public",
    },
  ];
}

// De projectpagina Oudenaarde 1550 (content/oudenaarde1550.ts): samenvatting,
// lead en de vier haltes, plus wat er nog open is. Dezelfde publieke tekst als
// op /lowi/oudenaarde-1550. Niets over waar Klaas woont.
function buildOudenaardeChunks(): KnowledgeChunk[] {
  const pagina = OUDENAARDE_1550;
  const samen = (language: "nl" | "en") =>
    [
      pagina.samenvatting[language],
      pagina.lead[language],
      ...pagina.scene.haltes.map((halte) => `${halte.kop[language]}: ${halte.tekst[language]}`),
      pagina.wereld.noot[language],
    ].join(" ");
  return [
    {
      id: "project-lowi-oudenaarde-1550",
      sourceType: "project",
      sourceId: "lowi-oudenaarde-1550",
      title: {
        nl: `LOWI-project: ${pagina.titel.nl}`,
        en: `LOWI project: ${pagina.titel.en}`,
      },
      content: { nl: samen("nl"), en: samen("en") },
      // Bewust zonder SOURCE_TYPE_KEYWORDS.project ("gebouwd", "systeem"): dit is
      // geen systeem, en anders verdringt het Nidus bij "welke systemen bouwde hij?".
      keywords: uniqueKeywords(["project", "lowi"], [
        "oudenaarde",
        "1550",
        "karel v",
        "charles v",
        "pamele",
        "ename",
        "eine",
        "schelde",
        "scheldt",
        "3d",
        "wereld",
        "world",
        "reconstructie",
        "reconstruction",
        "geschiedenis",
        "history",
        "three.js",
        "gis",
        "archeologie",
        "archaeology",
        "van deventer",
        "claude code",
        "persoonlijk project",
        "personal project",
      ]),
      tags: ["project", "lowi", "oudenaarde-1550"],
      sensitivity: "public",
    },
  ];
}

function buildKnowledgeBase(): KnowledgeChunk[] {
  return [
    ...buildExperienceChunks(),
    ...buildProjectChunks(),
    ...buildSkillChunks(),
    ...buildEducationChunks(),
    ...buildArchitectureChunks(),
    ...buildSystemChunks(),
    ...buildLogChunks(),
    ...buildOudenaardeChunks(),
  ];
}

// Module-level cache: de knowledge base is deterministisch afgeleid van
// statische content en hoeft maar één keer opgebouwd te worden.
let cachedKnowledgeBase: KnowledgeChunk[] | null = null;

export function getKnowledgeBase(): KnowledgeChunk[] {
  if (cachedKnowledgeBase === null) {
    cachedKnowledgeBase = buildKnowledgeBase();
  }
  return cachedKnowledgeBase;
}
