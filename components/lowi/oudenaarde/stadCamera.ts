import type { StadStand } from "@/content/oudenaarde1550";

// De camera van de papieren stad per halte en per opstelling. Zonder JSX,
// zodat de standen getest kunnen worden (stadCamera.test.ts).

/** [focus x, focus hoogte, focus z, rotateX, rotateY, zoom] */
export type StadCamera = readonly [number, number, number, number, number, number];

export const CAMERA: Record<StadStand, StadCamera> = {
  overzicht: [-26, 18, -8, -27, 8, 1.02],
  markt: [-46, 30, 44, -13, 12, 2.3],
  muur: [-58, 22, 2, -15, 26, 2.05],
  schelde: [28, 18, 40, -17, -16, 2.25],
  ename: [34, 22, -116, -14, -16, 2.2],
};

/**
 * desktop: de stad rechts naast de kaartjes. telefoon en tablet: de mobiele
 * opstelling, met de stad in de strook boven het kaartje.
 */
export type Opstelling = "desktop" | "telefoon" | "tablet";

// In de mobiele opstelling is de strook boven het kaartje klein: minder diep
// inzoomen. [overzicht, haltes]. Op een tablet is de bühne breder dan het
// scherm (128 %), dus het eiland moet er in het overzicht helemaal op passen.
const ZOOM: Record<Exclude<Opstelling, "desktop">, readonly [number, number]> = {
  telefoon: [0.7, 0.78],
  tablet: [0.7, 0.78],
};

export function isStadStand(fase: string): fase is StadStand {
  return fase in CAMERA;
}

/** De camera voor een halte (de waarde van data-phase) in een opstelling. */
export function cameraVoor(fase: string, opstelling: Opstelling): StadCamera {
  const stand: StadStand = isStadStand(fase) ? fase : "overzicht";
  const camera = CAMERA[stand];
  if (opstelling === "desktop") return camera;
  const [overzicht, halte] = ZOOM[opstelling];
  const zoom = stand === "overzicht" ? overzicht : halte;
  return [camera[0], camera[1], camera[2], camera[3], camera[4], camera[5] * zoom];
}
