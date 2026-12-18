import { rondleiding } from "@/components/home/rondleidingCopy";
import { logPost } from "@/content/logPosts";
import { nidusCaseStudy } from "@/content/nidusCaseStudy";
import { placeholderContent } from "@/content/placeholderContent";
import { ROLE, ROLE_PHASE, aboutBodyFor, resumeLabelFor } from "@/content/role";
import { experienceFor } from "@/lib/experience";
import { logDatums } from "@/lib/logDatums";
import { CV_LAST_MODIFIED, SITE_URL, absoluteUrl, localizedPath } from "@/lib/site";
import { PERSON_IMAGE_PATH, SOCIAL_PROFILES } from "@/lib/structuredData";
import type { IsoDatePart, RolePhase } from "@/types/content";

// CV in JSON Resume v1 (https://jsonresume.org/schema). Engelstalig en
// afgeleid uit content/placeholderContent.ts + content/role.ts: geen kopie
// van de CV-data. Het schema kent geen verplichte velden en staat extra
// velden toe in `meta` en op de root.
//
// OPEN PUNT (technische schuld): de CV-gegevens leven vandaag op drie plekken:
//   - nidus-api   src/data/cvData.ts         (bron van de PDF, rijker: bullets,
//                                             tweede opleiding, aanbevelingen)
//   - nidus-api   src/data/portfolioContent.ts (tekst voor Jarvis/AI)
//   - lowi-cv     content/placeholderContent.ts (deze site en /cv.json)
// Die drie moeten handmatig in sync blijven. Doel op termijn: één bron.
// Bewust niet nu opgelost.

export interface ResumeProfile {
  network: string;
  username: string;
  url: string;
}

export interface ResumeBasics {
  name: string;
  label: string;
  email: string;
  url: string;
  image: string;
  summary: string;
  location: {
    city: string;
    countryCode: string;
  };
  profiles: ResumeProfile[];
}

export interface ResumeWork {
  name: string;
  description?: string; // korte typering van de opdracht (companyNote)
  position: string;
  url?: string;
  startDate?: IsoDatePart;
  endDate?: IsoDatePart;
  summary?: string;
}

export interface ResumeEducation {
  institution: string;
  area: string;
  startDate?: IsoDatePart;
  endDate?: IsoDatePart;
}

export interface ResumeSkill {
  name: string;
  keywords: string[];
}

export interface ResumeLanguage {
  language: string;
  fluency: string;
}

// Eigen werk: de projecten uit LOWI en de kerstcase uit de log. `status` is
// geen veld van JSON Resume; het schema laat extra velden toe.
export interface ResumeProject {
  name: string;
  description: string;
  url?: string;
  roles: string[];
  keywords: string[];
  entity?: string;
  type: string;
  status?: string;
  startDate?: string;
}

export interface ResumeMeta {
  canonical: string;
  version: string;
  lastModified: string;
  pdf: string;
  /** Taal van dit bestand. De site zelf bestaat in het Nederlands en het Engels. */
  language: "en";
  /** De CV als pagina, per taal. */
  pages: { nl: string; en: string };
}

export interface JsonResume {
  $schema: string;
  basics: ResumeBasics;
  work: ResumeWork[];
  education: ResumeEducation[];
  skills: ResumeSkill[];
  languages: ResumeLanguage[];
  projects: ResumeProject[];
  meta: ResumeMeta;
}

const SCHEMA_URL =
  "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json";

// Netwerknaam per sleutel uit SOCIAL_PROFILES; lege URL's vallen weg,
// net als in sameAs van de JSON-LD.
const PROFILE_NETWORKS: Record<keyof typeof SOCIAL_PROFILES, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  x: "X",
};

// Laatste padsegment als gebruikersnaam ("…/in/klaas-…/" -> "klaas-…").
function usernameFromUrl(profileUrl: string): string {
  const segments = new URL(profileUrl).pathname.split("/").filter(Boolean);
  return segments.at(-1) ?? "";
}

function buildProfiles(): ResumeProfile[] {
  return Object.entries(SOCIAL_PROFILES)
    .filter(([, profileUrl]) => profileUrl.trim() !== "")
    .map(([key, profileUrl]) => ({
      network: PROFILE_NETWORKS[key as keyof typeof SOCIAL_PROFILES],
      username: usernameFromUrl(profileUrl),
      url: profileUrl,
    }));
}

// "2018" en "2018-01" horen bij elkaar gesorteerd te worden; een los jaar
// telt als de maand vóór januari, zodat het niet ná "2018-01" belandt.
function sortKey(date: IsoDatePart | undefined): string {
  if (!date) return "";
  return date.length === 4 ? `${date}-00` : date;
}

function buildWork(phase: RolePhase): ResumeWork[] {
  // Zelfde bron als de tijdlijn op de site (lib/experience.ts).
  const entries: ResumeWork[] = experienceFor(phase).map((entry) => ({
    name: entry.company,
    // work.description is het schemaveld voor zo'n typering; location is
    // voorbehouden aan een plaats.
    ...(entry.companyNote ? { description: entry.companyNote.en } : {}),
    position: entry.role.en,
    // Enkel de huidige werkgever heeft een URL in de content (content/role.ts).
    ...(entry.company === ROLE.employer.name && ROLE.employer.url
      ? { url: ROLE.employer.url }
      : {}),
    startDate: entry.startDate,
    ...(entry.endDate ? { endDate: entry.endDate } : {}),
    summary: entry.description.en,
  }));

  // Omgekeerd chronologisch; entries zonder startDate achteraan.
  return entries.sort((left, right) => {
    const leftKey = sortKey(left.startDate);
    const rightKey = sortKey(right.startDate);
    if (leftKey === rightKey) return 0;
    if (leftKey === "") return 1;
    if (rightKey === "") return -1;
    return rightKey.localeCompare(leftKey);
  });
}

function buildEducation(): ResumeEducation[] {
  return placeholderContent.education.map((entry) => ({
    institution: entry.institution,
    area: entry.degree.en,
    startDate: entry.startDate,
    ...(entry.endDate ? { endDate: entry.endDate } : {}),
  }));
}

function buildSkills(): ResumeSkill[] {
  return placeholderContent.skillsSection.clusters.map((cluster) => ({
    name: cluster.title.en,
    keywords: cluster.items.map((item) => item.en),
  }));
}

function buildLanguages(): ResumeLanguage[] {
  return placeholderContent.languageSkills.map((skill) => ({
    language: skill.language.en,
    fluency: skill.level.en,
  }));
}

// Trefwoorden van Nidus, uit de architectuur op de Nidus-pagina: voor de
// eigen onderdelen (nidus, nidus-api …) de technologie ("Expo / React Native"
// wordt twee trefwoorden), voor diensten van derden hun naam (Supabase).
function nidusKeywords(): string[] {
  const keywords = nidusCaseStudy.architecture.flatMap((component) =>
    component.name.startsWith("nidus")
      ? component.tech.split(" / ").map((part) => part.trim())
      : [component.name],
  );
  return [...new Set(keywords.filter(Boolean))];
}

// De projecten van LOWI (content/placeholderContent.ts) en de kerstcase
// (content/kerstcase.ts, via de log). De kerstcase linkt naar de log-post,
// nooit naar de kerstpagina zelf. Rollen en trefwoorden komen uit de bestaande
// content en de JSON-LD (lib/structuredData.ts); geen nieuwe claims.
function buildProjects(): ResumeProject[] {
  const [nidus, crisprChickn, oudenaarde] = placeholderContent.lowi.projects;
  const kerstcase = logPost("een-kerst-in-wol");
  const kerstDatums = logDatums(kerstcase);
  const lab = "LOWI, Lab of Wonder and Imagination";

  const projectUrl = (path: string | undefined) =>
    path ? { url: absoluteUrl(localizedPath(path, "en")) } : {};

  return [
    {
      name: nidus.name,
      description: nidus.description.en,
      ...projectUrl(nidus.caseStudyPath),
      roles: ["Creator", "Architect", "Developer"],
      keywords: nidusKeywords(),
      entity: lab,
      type: "application",
      status: nidus.status.en,
    },
    {
      name: oudenaarde.name,
      description: oudenaarde.description.en,
      ...projectUrl(oudenaarde.caseStudyPath),
      roles: ["Creator"],
      keywords: ["Historical 3D reconstruction", "AI", "Historical maps", "Archaeology"],
      entity: lab,
      type: "application",
      status: oudenaarde.status.en,
    },
    {
      name: crisprChickn.name,
      description: crisprChickn.description.en,
      roles: ["Creator"],
      keywords: ["Theatre", "CRISPR", "Genetic technology", "Synthetic biology"],
      entity: lab,
      type: "production",
      status: crisprChickn.status.en,
    },
    {
      name: kerstcase.titel.en,
      description: kerstcase.samenvatting.en,
      url: absoluteUrl(localizedPath(kerstcase.basePath, "en")),
      roles: ["Creator"],
      keywords: ["Claude Code", "Higgsfield", "Blender", "three.js", "Claude Haiku"],
      type: "personal project",
      startDate: kerstDatums.gepubliceerd,
    },
  ];
}

// Samenvatting in de ik-vorm: eerst de kernzin van de site (de stelling in de
// hero), dan wie Klaas is, dan hoe een organisatie met hem samenwerkt. Zo
// geven /cv.json, /llms.txt en de JSON-LD dezelfde positionering.
function buildSummary(phase: RolePhase): string {
  return [
    rondleiding.stelling.en,
    aboutBodyFor(phase).en,
    rondleiding.contactBureau.en,
  ].join(" ");
}

export function buildResume(phase: RolePhase = ROLE_PHASE): JsonResume {
  return {
    $schema: SCHEMA_URL,
    basics: {
      name: placeholderContent.hero.name,
      label: resumeLabelFor(phase),
      email: placeholderContent.contact.email,
      url: SITE_URL,
      image: absoluteUrl(PERSON_IMAGE_PATH),
      summary: buildSummary(phase),
      location: {
        city: "Oudenaarde",
        countryCode: "BE",
      },
      profiles: buildProfiles(),
    },
    work: buildWork(phase),
    education: buildEducation(),
    skills: buildSkills(),
    languages: buildLanguages(),
    projects: buildProjects(),
    meta: {
      canonical: absoluteUrl("/cv.json"),
      version: "v1.0.0",
      lastModified: CV_LAST_MODIFIED,
      pdf: absoluteUrl("/cv.pdf"),
      language: "en",
      pages: { nl: absoluteUrl("/"), en: absoluteUrl(localizedPath("/", "en")) },
    },
  };
}
