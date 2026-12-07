// PROTOTYPE fase 0 — wegwerpcode. Zie docs/adr/0001 en CONTEXT.md.
// De zes plekken van de pop-up-wereld met hun positie op de opengeslagen
// spread (x, z in wereldeenheden) en een kleur uit de kleurstudie.

export type PlekId = "jij" | "lowi" | "nidus" | "cases" | "ai" | "contact";

export interface Plek {
  id: PlekId;
  naam: string;
  vorm: string; // wat het grijze blok voorstelt
  kleur: string; // accent overdag
  pos: [number, number]; // x, z op de spread
  // TODO concept-copy: korte tekst voor het paneel komt in fase 1.
  kort: string;
  href: string;
}

export const PLEKKEN: Plek[] = [
  {
    id: "jij",
    naam: "Klaas",
    vorm: "bureautje",
    kleur: "#f0b233",
    pos: [0, 0.2],
    kort: "Wie ik ben, wat ik doe en waar ik werkte. De volledige CV-tijdlijn.",
    href: "/#cv",
  },
  {
    id: "lowi",
    naam: "LOWI",
    vorm: "serre",
    kleur: "#5f9a6e",
    pos: [-2.7, 1.3],
    kort: "Een leerpad over het leven, met een celmodel dat je kan verkennen.",
    href: "/lowi",
  },
  {
    id: "nidus",
    naam: "Nidus",
    vorm: "huisje",
    kleur: "#c9461f",
    pos: [2.7, 1.3],
    kort: "Mijn zelfgebouwde platform: data, automatisering en intelligentie in één nest.",
    href: "/nidus",
  },
  {
    id: "cases",
    naam: "Cases",
    vorm: "atelier",
    kleur: "#e08e79",
    pos: [-2.5, -1.4],
    kort: "Linguix en de biotech-case: problemen die ik uitwerkte van analyse tot prototype.",
    href: "/cases/linguix",
  },
  {
    id: "ai",
    naam: "AI playground",
    vorm: "werkplaats",
    kleur: "#256f7b",
    pos: [2.5, -1.4],
    kort: "Hoe retrieval, agents en evaluatie onder de motorkap werken.",
    href: "/#ai",
  },
  {
    id: "contact",
    naam: "Contact",
    vorm: "brievenbus",
    kleur: "#5b7fb8",
    pos: [0, -2.0],
    kort: "Mail, LinkedIn en de CV als PDF.",
    href: "/#contact",
  },
];
