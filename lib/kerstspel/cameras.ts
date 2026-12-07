import type { FiguurId, Vec3 } from "./navGraaf";

// Camera's per beat uit cameras_v2.json (Y-up, zelfde assenstelsel als navgraaf.json).
// Pure functies, zonder three.

export const CAMERA_NAMEN = [
  "intro_wijd",
  "intro_wolleke",
  "intro_rudy",
  "intro_maurice",
  "intro_marcel",
  "p1_kussen",
  "p1_tillen",
  "p1_kruipen",
  "p2_naar_rudy",
  "p2_kast",
  "p2_route",
  "p2_hoog",
  "p2_boing",
  "p3_guirlande",
  "p3_haakje",
  "slot",
] as const;
export type CameraNaam = (typeof CAMERA_NAMEN)[number];

export interface CameraStand {
  pos: Vec3;
  doel: Vec3; // kijkpunt
  // Horizontale beeldhoek in graden: die blijft constant, de verticale volgt het scherm.
  fovH: number;
}

export interface CameraPlan {
  beats: Record<CameraNaam, CameraStand>;
  // Hoogte van elke figuur in meter (voor de volgcamera en de placeholders).
  figuurHoogte: Record<FiguurId, number>;
}

const FIGUREN_IDS: FiguurId[] = ["wolleke", "maurice", "marcel", "rudy"];
const isGetal = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isVec3 = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every(isGetal);

// Geeft null als iets ontbreekt of rommel is (externe asset, dus onbetrouwbaar).
export function leesCameras(json: unknown): CameraPlan | null {
  const j = json as { versie?: unknown; beats?: Record<string, Record<string, unknown>>; figuurHoogte?: Record<string, unknown> } | null;
  if (!j || j.versie !== 2 || !j.beats || typeof j.beats !== "object") return null;
  const beats: Partial<Record<CameraNaam, CameraStand>> = {};
  for (const naam of CAMERA_NAMEN) {
    const c = j.beats[naam];
    if (!c || !isVec3(c.pos) || !isVec3(c.doel)) return null;
    const fovH = c.fov_h_graden;
    if (!isGetal(fovH) || fovH <= 0 || fovH >= 180) return null;
    // Positie en doel mogen niet samenvallen: dan is er geen kijkrichting.
    if (Math.hypot(c.pos[0] - c.doel[0], c.pos[1] - c.doel[1], c.pos[2] - c.doel[2]) < 1e-6) return null;
    beats[naam] = { pos: c.pos, doel: c.doel, fovH };
  }
  const hoogtes: Partial<Record<FiguurId, number>> = {};
  for (const f of FIGUREN_IDS) {
    const h = j.figuurHoogte?.[f];
    if (!isGetal(h) || h <= 0 || h > 5) return null;
    hoogtes[f] = h;
  }
  return { beats: beats as Record<CameraNaam, CameraStand>, figuurHoogte: hoogtes as Record<FiguurId, number> };
}

// Verticale beeldhoek (graden) bij een vaste horizontale, voor beeldverhouding breedte/hoogte.
export function verticaleFov(fovHGraden: number, aspect: number): number {
  const h = (fovHGraden * Math.PI) / 180;
  return (2 * Math.atan(Math.tan(h / 2) / aspect) * 180) / Math.PI;
}

// Zachte in- en uitversnelling, 0..1.
export function gladstrijken(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

// Grootste afstand (m) waarop een figuur van deze hoogte nog minstens `fractie`
// van de beeldhoogte vult, bij een verticale beeldhoek in graden.
export function maxAfstandVoorFiguur(hoogte: number, fovVGraden: number, fractie = 0.15): number {
  return hoogte / (2 * fractie * Math.tan((fovVGraden * Math.PI) / 360));
}
