import type { CameraNaam, CameraPlan, CameraStand } from "@/lib/kerstspel/cameras";
import type { Vec3 } from "@/lib/kerstspel/navGraaf";

// Camera's voor de demo-wereld (geen cameras_v2.json): per puzzel één standpunt.
function stand(pos: Vec3, doel: Vec3, fovH = 60): CameraStand {
  return { pos, doel, fovH };
}

const WIJD = stand([0, 2.4, 3.2], [0, 0, 0]);
const P1 = stand([-0.5, 1.4, 1.6], [-0.9, 0.1, -0.5]);
const P2 = stand([0.2, 2.0, 3.0], [0.2, 0.1, 0.2]);
const P3 = stand([1.3, 1.0, 2.2], [1.2, 0.2, 1.2]);

const PER_NAAM: Record<CameraNaam, CameraStand> = {
  intro_wijd: WIJD,
  intro_wolleke: stand([0.4, 0.5, -0.1], [0, 0.1, -0.8], 50),
  intro_rudy: stand([1.0, 0.5, 0.2], [0.6, 0.1, -0.5], 50),
  intro_maurice: stand([-0.2, 0.9, 2.3], [-0.6, 0.3, 1.4], 50),
  intro_marcel: stand([0.2, 0.7, 1.5], [-0.3, 0.2, 0.7], 50),
  p1_kussen: P1,
  p1_tillen: P1,
  p1_kruipen: P1,
  p2_naar_rudy: P2,
  p2_kast: P2,
  p2_route: P2,
  p2_hoog: P2,
  p2_boing: P2,
  p3_guirlande: P3,
  p3_haakje: P3,
  slot: WIJD,
};

export const DEMO_CAMERAS: CameraPlan = {
  beats: PER_NAAM,
  figuurHoogte: { wolleke: 0.12, rudy: 0.12, maurice: 0.2, marcel: 0.2 },
};
