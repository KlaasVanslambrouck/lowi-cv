// De vier etappes van de estafette door de living (spelontwerp v02). Elke etappe voegt één
// ding toe. Snelheden en afstanden zijn in spel-eenheden (K = 40 per meter), zoals in het
// goedgekeurde prototype. De echte routes komen uit routes_v01.json (een asset, niet in git);
// zonder die file rijdt het spel op de neutrale demoroutes hieronder.

import { type Punt2, vloeiend } from "./route";

export type FiguurId = "wolleke" | "rudy" | "marcel" | "maurice";
export type Thema = "zetel" | "vloer" | "boom" | "kast";
export type Hindernis = "blok" | "laag";

export interface Etappe {
  titel: string;
  /** Wie loopt. */
  figuur: FiguurId;
  /** Wie op het einde wacht om de sok over te nemen. */
  volgende: FiguurId | null;
  /** Hoe de kaart de lopers noemt. */
  wie: string;
  kleur: string;
  thema: Thema;
  /** Eenheden per seconde. */
  snelheid: number;
  /** Welke hindernissen er liggen, met hun kans. Leeg: geen hindernissen. */
  kansen: Partial<Record<Hindernis, number>>;
  /** Kans dat een rij blokken twee sporen tegelijk afsluit. */
  dubbel: number;
  /** Factor op de tijd tussen twee rijen hindernissen (1 = gewoon; kleiner op een hoger niveau). */
  tussentijd?: number;
  /** Marcel duwt lage dingen opzij in plaats van erover te struikelen. */
  duwtLaag: boolean;
  /** Mist: begin en einde in eenheden. */
  zicht: readonly [number, number];
  /** Hoeveel licht er is (1 = gewoon). */
  licht: number;
  /** De lampjes flikkeren. */
  flikker: boolean;
  /** Camerahoogte boven de vloer, in eenheden. */
  camH: number;
  /** De laatste etappe: stuiteren op Maurice en de sok ophangen. */
  finale: boolean;
  uitleg: string;
  toets: string;
}

export const ETAPPES: readonly Etappe[] = [
  {
    titel: "Onder de zetel",
    figuur: "wolleke",
    volgende: "rudy",
    wie: "Wolleke",
    kleur: "#2bb9b9",
    thema: "zetel",
    snelheid: 7,
    kansen: { blok: 1 },
    dubbel: 0,
    duwtLaag: false,
    zicht: [30, 230],
    licht: 1,
    flikker: false,
    camH: 2.6,
    finale: false,
    uitleg: "Wolleke vond de sok onder de zetel. Kruip eronderdoor tot bij Rudy!",
    toets: "← veeg →",
  },
  {
    titel: "Over de tegels",
    figuur: "rudy",
    volgende: "marcel",
    wie: "Rudy",
    kleur: "#c0392b",
    thema: "vloer",
    snelheid: 9.5,
    kansen: { blok: 0.45, laag: 0.55 },
    dubbel: 0.25,
    duwtLaag: false,
    zicht: [50, 420],
    licht: 1,
    flikker: false,
    camH: 3.6,
    finale: false,
    uitleg: "Rudy is snel! Onder de salontafel door, rond de poef, tot bij Marcel.",
    toets: "tik = spring",
  },
  {
    titel: "Achter de zetel",
    figuur: "marcel",
    volgende: "wolleke",
    wie: "Marcel",
    kleur: "#bfb6a8",
    thema: "boom",
    // Gewone snelheid: de route is 6,78 m, dus deze etappe duurt ±28 s (keuze Klaas, 14 december).
    snelheid: 9.5,
    kansen: { blok: 0.5, laag: 0.5 },
    dubbel: 0.35,
    duwtLaag: true,
    zicht: [12, 110],
    licht: 0.55,
    flikker: true,
    camH: 3.6,
    finale: false,
    uitleg: "Onder de kerstboom en achter de zetel. Daar is het donker! Marcel is zwaar: kleine dingen duwt hij gewoon weg.",
    toets: "kijk goed uit 👀",
  },
  {
    titel: "Naar de platenkast",
    figuur: "wolleke",
    volgende: null,
    wie: "Wolleke en Maurice",
    kleur: "#e8862a",
    thema: "kast",
    snelheid: 7,
    kansen: {},
    dubbel: 0,
    duwtLaag: false,
    zicht: [50, 420],
    licht: 1,
    flikker: false,
    camH: 3.4,
    finale: true,
    uitleg: "Maurice ligt klaar voor de platenkast. Spring op hem en stuiter naar boven!",
    toets: "tik = spring",
  },
];

/**
 * Neutrale demoroutes (meters, spelassen) voor als routes_v01.json ontbreekt: ongeveer even
 * lang als de echte (2,8 / 5,4 / 6,8 / 1,7 m), op een lege vloer. Het einde van de ene is het
 * begin van de volgende.
 */
export const DEMO_ROUTES: readonly Punt2[][] = [
  vloeiend([[0, 0], [0.7, 0.1], [1.4, -0.1], [2.1, 0.1], [2.8, 0]]),
  vloeiend([[2.8, 0], [3.6, 0.4], [4.2, 1.2], [4.4, 2.2], [4.0, 3.2], [3.2, 3.7], [2.3, 3.6]]),
  vloeiend([[2.3, 3.6], [1.4, 3.4], [0.6, 2.9], [0.1, 2.1], [-0.1, 1.1], [0.2, 0.3], [0.9, -0.3], [1.8, -0.6], [2.4, -0.8]]),
  vloeiend([[2.4, -0.8], [2.9, -1.1], [3.4, -1.3], [4.0, -1.4]]),
];
