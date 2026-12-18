import { CAMERA, type HuisStand } from "./Poppenhuis";

// Rekenwerk rond de camera van het poppenhuis, los van React (getest in
// huisCamera.test.ts).

export type Camera = readonly number[];

/**
 * De mobiele opstelling (scène bovenaan, kaartjes schuiven erover). Letterlijk
 * dezelfde query als in components/diorama/Scene.module.css: telefoons, en
 * tablets in portret.
 */
export const MOBIELE_OPSTELLING = "(max-width: 760px), (max-width: 1023px) and (orientation: portrait)";
/**
 * Binnen de mobiele opstelling: een tablet in portret. Zelfde grens als de
 * tabletregel in Scene.module.css, die de bühne daar minder uitvergroot.
 */
export const TABLET_PORTRET = "(min-width: 600px) and (max-width: 1023px) and (orientation: portrait)";

/** Binnen de mobiele opstelling: een telefoon op zijn kant (heel laag scherm). */
export const LIGGEND = "(orientation: landscape) and (max-height: 500px)";

export type Opstelling = "desktop" | "telefoon" | "tablet" | "liggend";

// Zoomfactor bovenop CAMERA in de mobiele opstelling. De strook boven het
// kaartje is klein: het onderwerp moet er met wat context in passen. Het
// overzicht (hero en brug) gaat nog verder uit, zodat het hele huis met nest
// boven het titelkaartje past. Op een tablet is de strook in verhouding tot
// de breedte lager dan op een telefoon: het overzicht zoomt daar verder uit,
// zodat het nest onder de header blijft. Op een telefoon op zijn kant is de
// bühne breed en de strook maar een paar centimeter hoog: daar zoomt alles
// ver uit, anders zie je enkel een uitvergroot stuk muur.
const ZOOM: Record<Exclude<Opstelling, "desktop">, { overzicht: number; halte: number }> = {
  telefoon: { overzicht: 0.64, halte: 0.78 },
  tablet: { overzicht: 0.52, halte: 0.8 },
  liggend: { overzicht: 0.22, halte: 0.4 },
};

// Op desktop schuift het huis bij deze haltes naar rechts, weg van het
// kaartje. In de mobiele opstelling staat het kaartje eronder en hoort het
// onderwerp in het midden van de strook.
const MIDDEN_OP_MOBIEL: readonly string[] = ["ai", "api"];

/** Camera van een halte in een opstelling. */
export function cameraVoor(fase: string, opstelling: Opstelling): Camera {
  const c = CAMERA[fase as HuisStand] ?? CAMERA.overzicht;
  if (opstelling === "desktop") return c;
  const zoom = fase === "overzicht" ? ZOOM[opstelling].overzicht : ZOOM[opstelling].halte;
  const x = MIDDEN_OP_MOBIEL.includes(fase) ? 0 : c[0];
  // Een paar graden meer draaien, anders staat het linkerdakvlak bijna op
  // zijn kant en tekent het als een haarlijn.
  return [x, c[1], c[2], c[3], c[4] + 10, c[5] * zoom];
}

// Hoe dicht de camera bij een halte moet staan om "aangekomen" te zijn:
// positie in u, hoeken in graden, zoom als verhouding.
const MARGE = { positie: 0.75, hoek: 0.4, zoom: 0.012 } as const;

/** Staat de camera (zo goed als) op deze halte? */
export function opHalte(camera: Camera, halte: Camera): boolean {
  for (let i = 0; i < 3; i++) if (Math.abs(camera[i] - halte[i]) > MARGE.positie) return false;
  for (let i = 3; i < 5; i++) if (Math.abs(camera[i] - halte[i]) > MARGE.hoek) return false;
  return Math.abs(camera[5] / halte[5] - 1) <= MARGE.zoom;
}

const STANDEN = Object.keys(CAMERA) as HuisStand[];

/**
 * De stand die bij een camera hoort: de halte waar hij op staat, of null
 * zolang hij onderweg is. Onderweg toont de scène het hele huis; pas bij
 * aankomst gaat de rest uit focus (anders zie je een leeg skelet).
 */
export function standVanCamera(camera: Camera, opstelling: Opstelling): HuisStand | null {
  return STANDEN.find((stand) => opHalte(camera, cameraVoor(stand, opstelling))) ?? null;
}
