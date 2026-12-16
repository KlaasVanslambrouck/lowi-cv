import { Color, Group, Mesh, type Material, MeshStandardMaterial, type Object3D } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PROP_ASSETS } from "@/lib/kerstspel/lokaleAssets";
import type { Item } from "@/lib/kerstspel/runner/banen";
import type { Thema } from "@/lib/kerstspel/runner/etappes";
import { K } from "@/lib/kerstspel/runner/route";

// De props uit Blender (GP-001…003, script 34_props_v01.py): hindernissen, kerstballetjes en het
// sokje van Wolleke met een haakje. De GLB's zijn in "spelmeters" (eenheden / K): hier enkel × K.
// Ontbreekt een GLB, dan blijven de placeholders uit ./items en ./figuren.

export type PropNaam =
  | "stofbol"
  | "duplo"
  | "bouwtegels"
  | "cadeau"
  | "kerstbal_gevallen"
  | "potlood"
  | "prentenboek"
  | "verlengkabel"
  | "snoer"
  | "kerstballetje"
  | "gouden_bal"
  | "hartje"
  | "sok_wolleke"
  | "haakje";

/** Welke prop bij een item hoort; dezelfde keuze als de placeholders in ./items. */
export function propVoor(item: Pick<Item, "soort" | "variant" | "breed">, thema: Thema): PropNaam {
  switch (item.soort) {
    case "bal":
      return "kerstballetje";
    case "goud":
      return "gouden_bal";
    case "hart":
      return "hartje";
    case "laag":
      if (item.breed) return thema === "boom" ? "snoer" : "verlengkabel";
      return thema === "zetel" ? "potlood" : "prentenboek";
    case "blok":
      if (thema === "zetel" && item.variant === 0) return "stofbol";
      if (thema === "boom") return item.variant === 2 ? "kerstbal_gevallen" : "cadeau";
      return item.variant === 1 ? "bouwtegels" : "duplo";
  }
}

/** Het sokje hangt met zijn lusje (de oorsprong) aan het haakje; zo ver steekt dat uit de kast. */
export const HAAKJE_UIT = 0.2125;

let props = new Map<string, Object3D>();

export function zetProps(p: Map<string, Object3D>) {
  props = p;
}

export function heeftProp(naam: PropNaam): boolean {
  return props.has(naam);
}

/** Een nieuwe kopie van de prop in spel-eenheden, of null (dan de placeholder). */
export function maakProp(naam: PropNaam, kleuren?: Record<string, number>): Group | null {
  const bron = props.get(naam);
  if (!bron) return null;
  const kopie = bron.clone();
  if (kleuren) kleur(kopie, kleuren);
  const g = new Group();
  g.add(kopie);
  return g;
}

// Eén materiaal per (naam, kleur), gedeeld door alle kopieën.
const getint = new Map<string, Material>();

function kleur(obj: Object3D, kleuren: Record<string, number>) {
  obj.traverse((o) => {
    if (!(o instanceof Mesh) || Array.isArray(o.material)) return;
    const m = o.material as Material;
    const hex = kleuren[m.name];
    if (hex === undefined || !(m instanceof MeshStandardMaterial)) return;
    const sleutel = `${m.name}#${hex}`;
    let nieuw = getint.get(sleutel);
    if (!nieuw) {
      const kopie = m.clone();
      kopie.color = new Color(hex);
      getint.set(sleutel, (nieuw = kopie));
    }
    o.material = nieuw;
  });
}

export async function laadProps(bestanden: Record<string, string>): Promise<Map<string, Object3D>> {
  const urls = Object.values(PROP_ASSETS)
    .map((naam) => bestanden[naam])
    .filter(Boolean);
  const uit = new Map<string, Object3D>();
  if (urls.length === 0) return uit;
  const draco = new DRACOLoader().setDecoderPath("/vendor/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  try {
    await Promise.all(
      urls.map(async (url) => {
        try {
          const gltf = await loader.loadAsync(url);
          for (const knoop of [...gltf.scene.children]) {
            knoop.removeFromParent();
            knoop.position.set(0, 0, 0);
            knoop.scale.multiplyScalar(K);
            uit.set(knoop.name, knoop);
          }
        } catch {
          // Kapotte GLB: de placeholders.
        }
      }),
    );
    return uit;
  } finally {
    draco.dispose();
  }
}
