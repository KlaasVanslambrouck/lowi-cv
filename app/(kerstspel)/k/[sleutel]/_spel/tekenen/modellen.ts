import { Box3, Group, Mesh, type Material, MeshStandardMaterial, Vector3 } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FIGUUR_ASSETS } from "@/lib/kerstspel/lokaleAssets";
import type { FiguurId } from "@/lib/kerstspel/runner/etappes";

// De figuren uit Blender (G3D-opkuis, spel_v01): GLB's in echte meters, voorkant naar −z,
// oorsprong onder de voeten. Hier krijgen ze de maat van de placeholders in spel-eenheden, zodat
// botsingen, camera en sok niet veranderen. Ontbreekt een GLB, dan blijft de placeholder.

export type Modellen = Partial<Record<FiguurId, Group>>;

/** Hoe groot elke figuur in het spel is (spel-eenheden), langs de maat die het beeld bepaalt. */
export const MAAT_IN_SPEL: Record<FiguurId, { as: "hoogte" | "breedte"; eenheden: number }> = {
  wolleke: { as: "hoogte", eenheden: 1.15 },
  rudy: { as: "hoogte", eenheden: 1.75 },
  // Marcel en Maurice groter dan de placeholders (Klaas, 16 december). Marcel blijft net smaller dan
  // de sporen samen (±3,2), anders steken de hindernissen op de andere sporen door hem heen.
  marcel: { as: "breedte", eenheden: 2.6 },
  maurice: { as: "breedte", eenheden: 3.2 },
};

/** Schaalfactor om een model met afmetingen `grootte` (x = breedte, y = hoogte) op `doel` te brengen. */
export function schaalVoor(grootte: { x: number; y: number }, doel: (typeof MAAT_IN_SPEL)[FiguurId]): number {
  const huidig = doel.as === "hoogte" ? grootte.y : grootte.x;
  return huidig > 0 ? doel.eenheden / huidig : 1;
}

export async function laadModellen(bestanden: Record<string, string>): Promise<Modellen> {
  const ids = (Object.keys(FIGUUR_ASSETS) as FiguurId[]).filter((id) => bestanden[FIGUUR_ASSETS[id]]);
  if (ids.length === 0) return {};
  const draco = new DRACOLoader().setDecoderPath("/vendor/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  try {
    const geladen = await Promise.all(
      ids.map(async (id) => {
        try {
          const gltf = await loader.loadAsync(bestanden[FIGUUR_ASSETS[id]]);
          return [id, bereid(gltf.scene, id)] as const;
        } catch {
          return [id, null] as const; // Kapotte GLB: de placeholder.
        }
      }),
    );
    const uit: Modellen = {};
    for (const [id, model] of geladen) if (model) uit[id] = model;
    return uit;
  } finally {
    draco.dispose();
  }
}

function bereid(scene: Group, id: FiguurId): Group {
  scene.updateMatrixWorld(true);
  const grootte = new Box3().setFromObject(scene).getSize(new Vector3());
  scene.scale.setScalar(schaalVoor(grootte, MAAT_IN_SPEL[id]));
  scene.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    obj.material = mat(obj.material);
  });
  const g = new Group();
  g.add(scene);
  return g;
}

// Pluche glanst niet: geen metaal, volle ruwheid (de GLB's zijn al mat, dit is een vangnet).
function mat(m: Material | Material[]): Material | Material[] {
  if (Array.isArray(m)) return m.map((x) => mat(x) as Material);
  if (m instanceof MeshStandardMaterial) {
    m.metalness = 0;
    m.roughness = 1;
  }
  return m;
}
