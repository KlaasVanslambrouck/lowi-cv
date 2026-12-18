import { rondleiding } from "@/components/home/rondleidingCopy";
import { LOG_INDEX, LOG_POSTS, type LogPost } from "@/content/logPosts";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { SITEFILM, SITEFILM_REGELS } from "@/content/sitefilm";
import { placeholderContent } from "@/content/placeholderContent";
import { schemaRole, siteDescriptionFor } from "@/content/role";
import { logDatums } from "@/lib/logDatums";
import { ogImagePath } from "@/lib/ogImagePath";
import { sitefilmBronnen } from "@/lib/sitefilm";
import {
  PUBLIC_ROUTES,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  localizedPath,
} from "@/lib/site";
import type { Bilingual, Language } from "@/types/content";

// Schema.org JSON-LD als identiteitsanker voor zoekmachines en agents.
// Eigen interfaces (geen schema-dts): enkel de types en velden die we gebruiken.
//
// TAAL: de teksten blijven Engels in beide taalversies — het zijn beschrijvingen
// voor machines, niet de zichtbare copy. Wat per taalversie verschilt, is welke
// pagina beschreven wordt: de paginanodes (ProfilePage, WebPage) hebben per taal
// een eigen @id, url en inLanguage. De entiteiten daarachter (Person, LOWI,
// Nidus) houden in beide talen hetzelfde @id: het is één persoon, één lab.

// ---------------------------------------------------------------------------
// Configuratie — wijzig hier, niet in de builders.
// ---------------------------------------------------------------------------

// Rol en werkgever komen uit content/role.ts (schemaRole): dat volgt ROLE_PHASE.

// Leeg = geen `image` in het schema. De echte foto (800×1200, zonder EXIF),
// dezelfde als op de achterkant van het portret op de home.
export const PERSON_IMAGE_PATH = "/klaas-vanslambrouck.jpg";

// Lege strings worden weggefilterd uit `sameAs`.
export const SOCIAL_PROFILES = {
  linkedin: placeholderContent.contact.linkedinUrl,
  github: "https://github.com/KlaasVanslambrouck",
  x: "",
};

export const PERSON_NAME = "Klaas Vanslambrouck";

// De kernzin van de site in de derde persoon. Eén bron: de stelling in de hero
// (components/home/rondleidingCopy.ts, "I help organisations go from AI
// ambition to something that actually works."). Ook gebruikt in /llms.txt.
export const PERSON_THESIS = rondleiding.stelling.en.replace(/^I help\b/, "Klaas helps");

// Hoe een organisatie met Klaas samenwerkt, in de derde persoon. Zelfde
// inhoud als rondleiding.contactBureau op de home; geen nieuwe claims.
export const ENGAGEMENT_MODEL =
  "Larger engagements run through In The Pocket; a first conversation can go directly to Klaas.";

// Werktalen, zoals in het contactpunt van LOWI en in /llms.txt.
export const WORKING_LANGUAGES = ["Dutch", "English"];

// LOWI heeft geen eigen adres: enkel gemeente en land, geen straat.
const LOCALITY_ADDRESS: PostalAddressNode = {
  "@type": "PostalAddress",
  addressLocality: "Oudenaarde",
  addressCountry: "BE",
};

export const PERSON_ID = `${SITE_URL}/#person`;
export const LOWI_ID = `${SITE_URL}/#lowi`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const NIDUS_ID = `${SITE_URL}/#nidus`;
export const CRISPR_CHICKN_ID = `${SITE_URL}/#crispr-chickn`;
export const OUDENAARDE_1550_ID = `${SITE_URL}/#oudenaarde-1550`;

// Paginanodes: per taalversie een eigen @id, op de URL van die versie plus een
// fragment: "https://…/nidus#webpage", "https://…/en#profilepage". De NL-home
// is de site zelf en volgt dus de vorm van de entiteiten hierboven, met een
// slash: "https://…/#profilepage" (zoals "/#person" en "/#website").
function pageNodeId(basePath: `/${string}`, language: Language, fragment: string): string {
  const path = localizedPath(basePath, language);
  return path === "/" ? `${SITE_URL}/#${fragment}` : `${SITE_URL}${path}#${fragment}`;
}

export function profilePageId(language: Language): string {
  return pageNodeId("/", language, "profilepage");
}

export function webPageId(basePath: `/${string}`, language: Language): string {
  return pageNodeId(basePath, language, "webpage");
}

export function breadcrumbId(basePath: `/${string}`, language: Language): string {
  return pageNodeId(basePath, language, "breadcrumb");
}

export function blogPostingId(basePath: `/${string}`, language: Language): string {
  return pageNodeId(basePath, language, "blogposting");
}

// Taalcode in inLanguage: gelijk aan <html lang>, dus "nl" of "en".
function inLanguageOf(language: Language): string {
  return language;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface NodeRef {
  "@id": string;
}

interface PostalAddressNode {
  "@type": "PostalAddress";
  addressLocality: string;
  addressCountry: string;
}

interface EmployerNode {
  "@type": "Organization";
  name: string;
  legalName?: string;
  url?: string;
}

interface ContactPointNode {
  "@type": "ContactPoint";
  contactType: string;
  email: string;
  url?: string;
  availableLanguage: string[];
}

// Korte persoonsnode voor de subpagina's: wie, welke rol, bij wie en waar
// nog te vinden. Zo is elke pagina op zich een volledige entiteit, ook voor
// een lezer die de homepage niet ophaalt.
export interface PersonRefNode {
  "@type": "Person";
  "@id": string;
  name: string;
  url: string;
  jobTitle: string;
  worksFor: EmployerNode;
  sameAs: string[];
}

export interface PersonNode {
  "@type": "Person";
  "@id": string;
  name: string;
  alternateName: string[];
  url: string;
  image?: string;
  description: string;
  email: string;
  jobTitle: string;
  worksFor: EmployerNode;
  address: PostalAddressNode;
  contactPoint: ContactPointNode;
  knowsLanguage: string[];
  knowsAbout: string[];
  sameAs: string[];
}

export interface OrganizationNode {
  "@type": "Organization";
  "@id": string;
  name: string;
  alternateName: string[];
  url: string;
  description: string;
  disambiguatingDescription: string;
  email: string;
  address: PostalAddressNode;
  contactPoint: ContactPointNode;
  founder: NodeRef;
}

// mainEntity is de volledige Person, niet enkel een @id-verwijzing: zo staan
// jobTitle, worksFor en sameAs ook in de ProfilePage voor lezers die geen
// @id's in de graaf opzoeken. Die velden horen volgens Schema.org bij Person,
// niet bij ProfilePage zelf.
export interface ProfilePageNode {
  "@type": "ProfilePage";
  "@id": string;
  url: string;
  name: string;
  description: string;
  inLanguage: string;
  dateModified: string;
  mainEntity: PersonNode;
}

export interface SoftwareApplicationNode {
  "@type": "SoftwareApplication";
  "@id": string;
  name: string;
  url: string;
  description: string;
  applicationCategory: string;
  author: NodeRef;
  creator: NodeRef;
  isPartOf: NodeRef;
}

export interface CreativeWorkNode {
  "@type": "CreativeWork";
  "@id": string;
  name: string;
  description: string;
  genre: string;
  creativeWorkStatus: string;
  creator: NodeRef;
  isPartOf: NodeRef;
}

export interface WebSiteNode {
  "@type": "WebSite";
  "@id": string;
  url: string;
  name: string;
  // Beide taalversies van dezelfde site.
  inLanguage: string[];
  publisher: NodeRef;
}

// De sitefilm op de home (sitefilmSchema).
export interface VideoObjectNode {
  "@type": "VideoObject";
  "@id": string;
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string;
  duration: string;
  contentUrl: string;
  inLanguage: string;
  transcript: string;
  creator: NodeRef;
  about: NodeRef;
}

// Korte verwijzingen, zodat een pagina naar een entiteit kan wijzen zonder de
// volledige node te herhalen. Elke @id waar een pagina naar verwijst, staat zo
// ook in haar eigen graaf (lib/structuredData.test.ts bewaakt dat).
export interface WebSiteRefNode {
  "@type": "WebSite";
  "@id": string;
  url: string;
  name: string;
}

export interface OrganizationRefNode {
  "@type": "Organization";
  "@id": string;
  name: string;
  url: string;
}

// De pagina zelf, per taalversie. about wijst naar waar de pagina over gaat.
export interface WebPageNode {
  "@type": "WebPage";
  "@id": string;
  url: string;
  name: string;
  inLanguage: string;
  isPartOf: NodeRef;
  about: NodeRef;
  breadcrumb?: NodeRef;
}

interface ListItemNode {
  "@type": "ListItem";
  position: number;
  name: string;
  /** Bij een kruimel de URL van de pagina; in een ItemList van posts ook. */
  item?: string;
  url?: string;
}

// Het kruimelpad van een subpagina: Home > LOWI > Oudenaarde 1550.
export interface BreadcrumbListNode {
  "@type": "BreadcrumbList";
  "@id": string;
  itemListElement: ListItemNode[];
}

// Een log-post. author en publisher wijzen naar de persoon: het is zijn eigen
// bericht op zijn eigen site.
export interface BlogPostingNode {
  "@type": "BlogPosting";
  "@id": string;
  url: string;
  headline: string;
  description: string;
  inLanguage: string;
  datePublished: string;
  dateModified: string;
  image: string;
  author: NodeRef;
  publisher: NodeRef;
  mainEntityOfPage: NodeRef;
  isPartOf: NodeRef;
}

// Het logoverzicht: een verzamelpagina met de open posts als lijst.
export interface CollectionPageNode {
  "@type": "CollectionPage";
  "@id": string;
  url: string;
  name: string;
  description: string;
  inLanguage: string;
  isPartOf: NodeRef;
  about: NodeRef;
  breadcrumb: NodeRef;
  mainEntity: {
    "@type": "ItemList";
    itemListElement: ListItemNode[];
  };
}

export type StructuredDataNode =
  | PersonNode
  | PersonRefNode
  | OrganizationNode
  | OrganizationRefNode
  | ProfilePageNode
  | WebPageNode
  | BreadcrumbListNode
  | BlogPostingNode
  | CollectionPageNode
  | SoftwareApplicationNode
  | CreativeWorkNode
  | WebSiteNode
  | WebSiteRefNode
  | VideoObjectNode
  | NodeRef;

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

export function nodeRef(id: string): NodeRef {
  return { "@id": id };
}

function personSameAs(): string[] {
  return Object.values(SOCIAL_PROFILES).filter(
    (profileUrl) => profileUrl.trim() !== "",
  );
}

function employerNode(): EmployerNode {
  return {
    "@type": "Organization",
    name: schemaRole.employer.name,
    ...(schemaRole.employer.legalName
      ? { legalName: schemaRole.employer.legalName }
      : {}),
    ...(schemaRole.employer.url ? { url: schemaRole.employer.url } : {}),
  };
}

export function personRef(): PersonRefNode {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PERSON_NAME,
    url: SITE_URL,
    jobTitle: schemaRole.jobTitle,
    worksFor: employerNode(),
    sameAs: personSameAs(),
  };
}

export function personSchema(): PersonNode {
  const sameAs = personSameAs();

  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PERSON_NAME,
    alternateName: ["Klaas Van Slambrouck"],
    url: SITE_URL,
    ...(PERSON_IMAGE_PATH ? { image: absoluteUrl(PERSON_IMAGE_PATH) } : {}),
    // Rol, kernzin en samenwerkingsmodel: dezelfde positionering als de hero,
    // /llms.txt en /cv.json.
    description: `${schemaRole.jobTitle} at ${schemaRole.employer.name}. ${PERSON_THESIS} ${ENGAGEMENT_MODEL}`,
    email: placeholderContent.contact.email,
    jobTitle: schemaRole.jobTitle,
    worksFor: employerNode(),
    address: LOCALITY_ADDRESS,
    // Een eerste gesprek loopt rechtstreeks via Klaas (rondleiding.contactBureau).
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "first conversation",
      email: placeholderContent.contact.email,
      availableLanguage: WORKING_LANGUAGES,
    },
    knowsLanguage: WORKING_LANGUAGES,
    knowsAbout: [
      "AI transformation",
      "functional analysis",
      "agentic AI",
      "systems thinking",
      "Microsoft Dynamics 365",
      "AI product development",
      "biotechnology communication",
    ],
    sameAs,
  };
}

export function lowiSchema(): OrganizationNode {
  return {
    "@type": "Organization",
    "@id": LOWI_ID,
    name: "LOWI, Lab of Wonder and Imagination",
    alternateName: ["LOWI", "Lab of Wonder and Imagination"],
    url: absoluteUrl("/lowi"),
    // Afgeleid van placeholderContent.lowi.intro (en).
    description:
      "Personal learning, research and building lab of Klaas Vanslambrouck at the intersection of AI, biology, automation and creative technology.",
    disambiguatingDescription:
      "A personal lab of Klaas Vanslambrouck (Oudenaarde, Belgium). Not related to lowi.nl.",
    // Contact loopt via Klaas zelf: hetzelfde publieke adres als op de site.
    email: placeholderContent.contact.email,
    address: LOCALITY_ADDRESS,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "general inquiries",
      email: placeholderContent.contact.email,
      url: placeholderContent.contact.linkedinUrl,
      availableLanguage: WORKING_LANGUAGES,
    },
    founder: nodeRef(PERSON_ID),
  };
}

// De homepage per taalversie. mainEntity is in beide talen dezelfde persoon
// (zelfde @id); description is de meta description van die taalversie.
export function profilePageSchema(language: Language): ProfilePageNode {
  const homeRoute = PUBLIC_ROUTES.find((route) => route.path === "/");

  return {
    "@type": "ProfilePage",
    "@id": profilePageId(language),
    url: absoluteUrl(localizedPath("/", language)),
    name: SITE_NAME,
    description: siteDescriptionFor(language),
    inLanguage: inLanguageOf(language),
    dateModified: homeRoute?.lastModified ?? "",
    mainEntity: personSchema(),
  };
}

// De pagina zelf op /nidus en /lowi (en hun /en-versies). Elke subpagina
// heeft een kruimelpad (breadcrumbSchema) en verwijst ernaar.
export function webPageSchema(
  basePath: `/${string}`,
  language: Language,
  name: string,
  aboutId: string,
): WebPageNode {
  return {
    "@type": "WebPage",
    "@id": webPageId(basePath, language),
    url: absoluteUrl(localizedPath(basePath, language)),
    name,
    inLanguage: inLanguageOf(language),
    isPartOf: nodeRef(WEBSITE_ID),
    about: nodeRef(aboutId),
    breadcrumb: nodeRef(breadcrumbId(basePath, language)),
  };
}

// Eén stap in een kruimelpad: het NL-basispad en de naam per taal.
export interface Kruimel {
  basePath: `/${string}`;
  naam: Bilingual;
}

const KRUIMEL_HOME: Kruimel = { basePath: "/", naam: { nl: "Home", en: "Home" } };
const KRUIMEL_LOWI: Kruimel = { basePath: "/lowi", naam: { nl: "LOWI", en: "LOWI" } };
const KRUIMEL_NIDUS: Kruimel = { basePath: "/nidus", naam: { nl: "Nidus", en: "Nidus" } };

function kruimelLog(): Kruimel {
  return { basePath: LOG_INDEX.basePath, naam: LOG_INDEX.titel };
}

// BreadcrumbList voor een subpagina. `pad` loopt van de home tot en met de
// pagina zelf; namen en URL's volgen de taal van de pagina.
export function breadcrumbSchema(
  pad: readonly Kruimel[],
  language: Language,
): BreadcrumbListNode {
  const pagina = pad[pad.length - 1];

  return {
    "@type": "BreadcrumbList",
    "@id": breadcrumbId(pagina.basePath, language),
    itemListElement: pad.map((kruimel, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: kruimel.naam[language],
      item: absoluteUrl(localizedPath(kruimel.basePath, language)),
    })),
  };
}

export function websiteRef(): WebSiteRefNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
  };
}

export function lowiRef(): OrganizationRefNode {
  return {
    "@type": "Organization",
    "@id": LOWI_ID,
    name: "LOWI, Lab of Wonder and Imagination",
    url: absoluteUrl("/lowi"),
  };
}

// SoftwareApplication: Nidus is draaiende software (web, mobiel, API, workers).
// Bewust geen offers/aggregateRating: die bestaan niet en mogen niet verzonnen
// worden. Google Rich Results Test meldt ze als ontbrekend voor het
// "Software App"-resultaat; het schema zelf blijft geldig.
export function nidusSchema(): SoftwareApplicationNode {
  return {
    "@type": "SoftwareApplication",
    "@id": NIDUS_ID,
    name: "Nidus",
    url: absoluteUrl("/nidus"),
    // Afgeleid van placeholderContent.lowi.projects (Nidus, en).
    description:
      "A personal operating system that brings together data from family, home and daily routines (energy usage, location data, automations, dashboards, Raspberry Pi workers, Supabase and mobile interfaces), with Jarvis as an AI layer on top.",
    applicationCategory: "LifestyleApplication",
    author: nodeRef(PERSON_ID),
    creator: nodeRef(PERSON_ID),
    isPartOf: nodeRef(LOWI_ID),
  };
}

export function crisprChicknSchema(): CreativeWorkNode {
  return {
    "@type": "CreativeWork",
    "@id": CRISPR_CHICKN_ID,
    name: "CRISPR & CHICKN",
    // Afgeleid van placeholderContent.lowi.projects (CRISPR & CHICKN, en).
    description:
      "An artistic-scientific theatre project about genetic technology, the malleability of life and how far humanity may go in rewriting it, making CRISPR, genetic modification and synthetic biology tangible for a broad audience.",
    genre: "Theatre",
    creativeWorkStatus: "In development",
    creator: nodeRef(PERSON_ID),
    isPartOf: nodeRef(LOWI_ID),
  };
}

// Oudenaarde 1550: een wandelbare 3D-reconstructie, werk in uitvoering.
// Afgeleid van content/oudenaarde1550.ts (voorAgents).
export function oudenaardeSchema(): CreativeWorkNode {
  return {
    "@type": "CreativeWork",
    "@id": OUDENAARDE_1550_ID,
    name: "Oudenaarde 1550",
    description:
      "A walkable 3D reconstruction of Oudenaarde, Pamele, Ename and Eine around 1550, running in the browser on the real elevation model, with a source (historical maps, the heritage inventory, archaeological reports) or an explicit hypothesis behind every object.",
    genre: "Historical 3D reconstruction",
    creativeWorkStatus: "Work in progress",
    creator: nodeRef(PERSON_ID),
    isPartOf: nodeRef(LOWI_ID),
  };
}

// Eén node voor de hele site, in beide talen; de taalversies zelf zijn de
// ProfilePage- en WebPage-nodes.
export function websiteSchema(): WebSiteNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: ["nl", "en"],
    publisher: nodeRef(PERSON_ID),
  };
}

// ---------------------------------------------------------------------------
// De graaf per pagina — hier staat welke nodes een pagina meestuurt.
// De route-componenten geven enkel hun taal door.
// ---------------------------------------------------------------------------

export const SITEFILM_ID = `${SITE_URL}/#sitefilm`;

// De sitefilm op de home (content/sitefilm.ts), enkel als hij online staat
// (NEXT_PUBLIC_SITEFILM_URL, lib/sitefilm.ts). Eén entiteit voor beide
// taalversies: de film is Engels gesproken.
export function sitefilmSchema(bronnen = sitefilmBronnen()): VideoObjectNode | null {
  if (!bronnen) return null;
  return {
    "@type": "VideoObject",
    "@id": SITEFILM_ID,
    name: `${SITEFILM.naam} · ${PERSON_NAME}`,
    description: SITEFILM.voorMachines,
    thumbnailUrl: absoluteUrl(SITEFILM.poster),
    uploadDate: SITEFILM.uploadDatum,
    duration: `PT${SITEFILM.duur}S`,
    contentUrl: bronnen.groot,
    inLanguage: "en",
    transcript: SITEFILM_REGELS.map((regel) => regel.en).join(" "),
    creator: nodeRef(PERSON_ID),
    // de film gaat over Klaas: zo hangt hij aan de Person, niet los in de graaf
    about: nodeRef(PERSON_ID),
  };
}

export function homeGraph(language: Language): readonly StructuredDataNode[] {
  const film = sitefilmSchema();
  return [
    websiteSchema(),
    // Bevat de volledige Person als mainEntity.
    profilePageSchema(language),
    lowiSchema(),
    ...(film ? [film] : []),
  ];
}

export function nidusGraph(language: Language): readonly StructuredDataNode[] {
  return [
    webPageSchema("/nidus", language, "Nidus: case study", NIDUS_ID),
    breadcrumbSchema([KRUIMEL_HOME, KRUIMEL_NIDUS], language),
    nidusSchema(),
    // Nidus verwijst naar LOWI en naar de persoon; beide krijgen een korte
    // node, zodat de graaf van deze pagina geen losse @id's bevat.
    lowiRef(),
    personRef(),
    websiteRef(),
  ];
}

export function lowiGraph(language: Language): readonly StructuredDataNode[] {
  return [
    webPageSchema(
      "/lowi",
      language,
      "LOWI, Lab of Wonder and Imagination",
      LOWI_ID,
    ),
    breadcrumbSchema([KRUIMEL_HOME, KRUIMEL_LOWI], language),
    lowiSchema(),
    crisprChicknSchema(),
    personRef(),
    websiteRef(),
  ];
}

export function oudenaardeGraph(language: Language): readonly StructuredDataNode[] {
  return [
    webPageSchema(OUDENAARDE_1550.basePath, language, "Oudenaarde 1550", OUDENAARDE_1550_ID),
    breadcrumbSchema(
      [KRUIMEL_HOME, KRUIMEL_LOWI, { basePath: OUDENAARDE_1550.basePath, naam: OUDENAARDE_1550.titel }],
      language,
    ),
    oudenaardeSchema(),
    lowiRef(),
    personRef(),
    websiteRef(),
  ];
}

// Een log-post als BlogPosting: kop, samenvatting, datums en afbeelding.
// datePublished is de datum van de log-post zelf (lib/logDatums.ts);
// dateModified volgt lastModified in PUBLIC_ROUTES en dus de sitemap.
export function blogPostingSchema(post: LogPost, language: Language): BlogPostingNode {
  const datums = logDatums(post);

  return {
    "@type": "BlogPosting",
    "@id": blogPostingId(post.basePath, language),
    url: absoluteUrl(localizedPath(post.basePath, language)),
    headline: post.titel[language],
    description: post.samenvatting[language],
    inLanguage: inLanguageOf(language),
    datePublished: datums.gepubliceerd,
    dateModified: datums.bijgewerkt ?? datums.gepubliceerd,
    // Dezelfde afbeelding als og:image (opengraph-image.tsx van de post).
    image: absoluteUrl(ogImagePath(post.basePath, language)),
    author: nodeRef(PERSON_ID),
    publisher: nodeRef(PERSON_ID),
    mainEntityOfPage: nodeRef(webPageId(post.basePath, language)),
    isPartOf: nodeRef(WEBSITE_ID),
  };
}

// Een log-post (content/logPosts.ts): de pagina gaat over Klaas zelf, het is
// zijn eigen bericht. De post wordt opgezocht via het basePath; een pad dat
// niet in LOG_POSTS staat (een gesloten post, content/gesloten) krijgt enkel
// de kale pagina en bewust geen BlogPosting of kruimelpad met inhoud.
export function logPostGraph(
  basePath: `/${string}`,
  language: Language,
  name: string,
): readonly StructuredDataNode[] {
  const post = LOG_POSTS.find((candidate) => candidate.basePath === basePath);
  const page = webPageSchema(basePath, language, name, PERSON_ID);

  if (!post) {
    return [
      page,
      breadcrumbSchema([KRUIMEL_HOME, kruimelLog(), { basePath, naam: { nl: name, en: name } }], language),
      personRef(),
      websiteRef(),
    ];
  }

  return [
    page,
    blogPostingSchema(post, language),
    breadcrumbSchema([KRUIMEL_HOME, kruimelLog(), { basePath: post.basePath, naam: post.titel }], language),
    personRef(),
    websiteRef(),
  ];
}

// Het logoverzicht (/log): een CollectionPage met de open posts als ItemList.
// Gesloten posts staan niet in LOG_POSTS en dus ook niet in deze lijst.
export function logIndexGraph(language: Language): readonly StructuredDataNode[] {
  const basePath = LOG_INDEX.basePath;

  return [
    {
      "@type": "CollectionPage",
      "@id": webPageId(basePath, language),
      url: absoluteUrl(localizedPath(basePath, language)),
      name: LOG_INDEX.titel[language],
      description: LOG_INDEX.samenvatting[language],
      inLanguage: inLanguageOf(language),
      isPartOf: nodeRef(WEBSITE_ID),
      about: nodeRef(PERSON_ID),
      breadcrumb: nodeRef(breadcrumbId(basePath, language)),
      mainEntity: {
        "@type": "ItemList",
        itemListElement: LOG_POSTS.map((post, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: post.titel[language],
          url: absoluteUrl(localizedPath(post.basePath, language)),
        })),
      },
    },
    breadcrumbSchema([KRUIMEL_HOME, kruimelLog()], language),
    personRef(),
    websiteRef(),
  ];
}
