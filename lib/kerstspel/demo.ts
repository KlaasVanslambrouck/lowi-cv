import type { FiguurId, NavGraaf, NavRand, Vec3 } from "./navGraaf";

// Generieke demo-wereld en demo-graaf, voor als het manifest geen navgraaf.json
// (en geen modellen) bevat. Grijze dozen: een zetel met los kussen, twee
// tafeltjes, een poef en een lage kast met haakje. Y-up, meters. De graaf maakt
// alle drie de puzzels speelbaar (zie puzzel.ts voor de verplichte puntnamen).

export interface DemoDoos {
  id: string;
  pos: Vec3; // middelpunt
  maat: Vec3; // breedte, hoogte, diepte
  kleur: string;
  // Id waarmee tikken op dit voorwerp een actie is (bv. "kussen").
  interactief?: string;
}

export const DEMO_DOZEN: DemoDoos[] = [
  { id: "vloer_zetel", pos: [-1.0, 0.2, -1.0], maat: [1.4, 0.4, 0.8], kleur: "#8a8f98" },
  { id: "rug_zetel", pos: [-1.0, 0.55, -1.35], maat: [1.4, 0.7, 0.1], kleur: "#7b808a" },
  { id: "kussen", pos: [-1.0, 0.45, -1.0], maat: [0.5, 0.1, 0.4], kleur: "#c9b8a8", interactief: "kussen" },
  { id: "tafel_a", pos: [1.2, 0.15, -1.0], maat: [0.5, 0.3, 0.5], kleur: "#9a9488" },
  { id: "tafel_b", pos: [1.2, 0.15, -0.2], maat: [0.5, 0.3, 0.5], kleur: "#9a9488" },
  { id: "poef", pos: [-0.6, 0.2, 1.4], maat: [0.6, 0.4, 0.6], kleur: "#8e8a96" },
  { id: "kast", pos: [1.0, 0.3, 1.4], maat: [1.4, 0.6, 0.4], kleur: "#857f78", interactief: "kast" },
  { id: "guirlande", pos: [1.4, 0.48, 1.17], maat: [0.04, 0.26, 0.04], kleur: "#4f8f5a", interactief: "guirlande" },
  { id: "haakje", pos: [1.4, 0.34, 1.17], maat: [0.05, 0.05, 0.05], kleur: "#d9b44a", interactief: "haakje" },
];

// Rond de dozen (loopruimte): 4 x 4 m vloer, middelpunt in de oorsprong.
export const DEMO_VLOER = { breedte: 4, diepte: 4 };

const ALLEN: FiguurId[] = ["wolleke", "maurice", "marcel", "rudy"];
const KLEIN: FiguurId[] = ["wolleke", "maurice", "rudy"];

function rand(a: string, b: string, soort: NavRand["soort"], wie: FiguurId[], vereist?: string): NavRand {
  return vereist ? { a, b, wie, soort, vereist } : { a, b, wie, soort };
}

export const DEMO_GRAAF: NavGraaf = {
  versie: 1,
  eenheid: "m",
  punten: [
    { id: "v_midden", pos: [0, 0, 0], soort: "vloer" },
    { id: "start_wolleke", pos: [0, 0, -0.8], soort: "start", start_van: "wolleke" },
    { id: "start_rudy", pos: [0.6, 0, -0.5], soort: "start", start_van: "rudy" },
    { id: "start_marcel", pos: [-0.3, 0, 0.7], soort: "start", start_van: "marcel" },
    { id: "start_maurice", pos: [-0.6, 0.4, 1.4], soort: "start", start_van: "maurice" },
    { id: "chaise", pos: [-1.0, 0, -0.3], soort: "vloer" },
    { id: "zetel_rand", pos: [-1.0, 0.4, -0.75], soort: "verhoogd" },
    { id: "onder_kussen", pos: [-1.0, 0.4, -1.0], soort: "verhoogd" },
    { id: "v_tafels", pos: [1.2, 0, -0.6], soort: "vloer" },
    { id: "tafel_a", pos: [1.2, 0.3, -1.0], soort: "verhoogd" },
    { id: "tafel_b", pos: [1.2, 0.3, -0.2], soort: "verhoogd" },
    { id: "kast_voet", pos: [0.6, 0, 0.9], soort: "vloer" },
    { id: "maurice_plek", pos: [1.3, 0, 0.9], soort: "vloer" },
    { id: "kast_top", pos: [1.0, 0.6, 1.4], soort: "verhoogd" },
    { id: "guirlande_top", pos: [1.4, 0.6, 1.25], soort: "verhoogd" },
    { id: "haakje", pos: [1.4, 0.34, 1.1], soort: "verhoogd" },
  ],
  randen: [
    rand("v_midden", "start_wolleke", "lopen", ALLEN),
    rand("v_midden", "start_rudy", "lopen", ALLEN),
    rand("v_midden", "start_marcel", "lopen", ALLEN),
    rand("v_midden", "chaise", "lopen", ALLEN),
    rand("v_midden", "v_tafels", "lopen", ALLEN),
    rand("v_midden", "kast_voet", "lopen", ALLEN),
    rand("kast_voet", "maurice_plek", "lopen", ALLEN),
    rand("start_maurice", "kast_voet", "springen", KLEIN),
    rand("chaise", "zetel_rand", "springen", KLEIN),
    rand("zetel_rand", "onder_kussen", "kruipen", ["wolleke"], "kussen_open"),
    rand("v_tafels", "tafel_a", "springen", ["wolleke", "rudy"]),
    rand("v_tafels", "tafel_b", "springen", ["wolleke", "rudy"]),
    rand("tafel_a", "tafel_b", "springen", ["wolleke", "rudy"]),
    rand("maurice_plek", "kast_top", "stuiteren", ["wolleke"], "maurice_op_plek"),
    rand("kast_top", "guirlande_top", "lopen", ["wolleke"], "wolleke_op_kast"),
    rand("guirlande_top", "haakje", "zakken", ["wolleke"]),
  ],
};
