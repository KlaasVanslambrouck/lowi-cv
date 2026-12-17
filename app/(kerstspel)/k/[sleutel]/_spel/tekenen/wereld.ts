import {
  Box3,
  Color,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
  type WebGLRenderer,
} from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { K } from "@/lib/kerstspel/runner/route";
import { ASSETS } from "@/lib/kerstspel/lokaleAssets";
import type { WereldInfo } from "../laden";

// De spelwereld GW-002 (wereld_v05.glb): meters, y omhoog, licht ingebakken in twee lightmaps.
// - Elke mesh krijgt een eigen MeshBasicMaterial: het tegelmateriaal wordt gedeeld door
//   wereld_zithoek en wereld_rest, die elk een andere lightmap hebben.
// - De lightmap staat op uv1 (texture.channel = 1), sRGB, flipY = false, en
//   lightMapIntensity = schaal × π (MeshBasicMaterial deelt de lightmap door π).
// - Kleine en ronde dingen (wereld_punt) hebben licht per hoekpunt (COLOR_0, lineair, ÷ schaal):
//   vertexColors, en de kleur × schaal. Zo blijft de atlas voor de grote vlakken.
// - De lichtgevende delen (lampjes, raamglas, buiten_vlak) hebben geen lightmap.
// - De lightmaps hebben sinds v05 16 px tussenruimte, al opgevuld in Blender: geen opvulling meer hier.

export interface Wereld {
  groep: Group;
  /** Lampjes die in etappe 3 flikkeren. */
  lampjes: Mesh[];
  /** Zet het ingebakken licht (1 = gewoon, kleiner = donkerder). */
  zetLicht(licht: number): void;
  /** Het vijfde haakje en de bovenkant van de kast, in spel-eenheden; null als het niet te vinden is. */
  plekken: Plekken;
}

export interface Plekken {
  haak5: Vector3;
  kastBoven: number;
  kastVoor: number;
}

/** Uit WK-006: de sokken hangen aan het zetel-einde, het vijfde haakje op y −2,02 (spel z 2,02). */
const HAAK5_Z = 2.02;
const STANDAARD: Plekken = { haak5: new Vector3(0.43 * K, 0.62 * K, HAAK5_Z * K), kastBoven: 0.8 * K, kastVoor: 0.4 * K };

const GROEP_LAMPJES = "lampjes (flikkeren in etappe 3)";

export async function laadWereld(
  gl: WebGLRenderer,
  bestanden: Record<string, string>,
  info: WereldInfo | null,
  onVoortgang: (f: number) => void,
): Promise<Wereld | null> {
  const url = bestanden[ASSETS.wereld];
  if (!url || !info) return null;

  const draco = new DRACOLoader().setDecoderPath("/vendor/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  try {
    const lightmapNamen = Object.keys(info.lightmaps);
    const lightmapBeloftes = lightmapNamen.map(async (naam) => {
      const bestand = bestanden[info.lightmaps[naam].bestand];
      return [naam, bestand ? await laadLightmap(bestand, gl) : null] as const;
    });
    let klaar = 0;
    const totaal = lightmapBeloftes.length + 1;
    const tel = <T>(p: Promise<T>) =>
      p.then((x) => {
        klaar += 1;
        onVoortgang(klaar / totaal);
        return x;
      });
    const [gltf, ...lightmaps] = await Promise.all([tel(loader.loadAsync(url)), ...lightmapBeloftes.map(tel)]);
    const maps = new Map<string, Texture | null>(lightmaps);
    return bereid(gltf.scene, info, maps);
  } catch {
    return null; // Kapotte wereld: de lege vloer.
  } finally {
    draco.dispose();
  }
}

function bereid(scene: Group, info: WereldInfo, maps: Map<string, Texture | null>): Wereld {
  const emissief = new Set(info.emissief);
  const flikker = new Set(info.groepen[GROEP_LAMPJES] ?? []);
  const lampjes: Mesh[] = [];
  const metLightmap: { mat: MeshBasicMaterial; schaal: number }[] = [];
  const metHoekpuntlicht: { mat: MeshBasicMaterial; kleur: Color; schaal: number }[] = [];
  const sokken = new Box3();
  scene.updateMatrixWorld(true);

  scene.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const oud = obj.material as MeshStandardMaterial;
    const knoop = knoopNaam(obj, info);
    if (knoop && emissief.has(knoop)) {
      obj.material = gloeiend(oud);
      if (flikker.has(knoop)) lampjes.push(obj);
    } else {
      const lightmap = knoop ? maps.get(knoop) : null;
      const schaal = knoop ? info.lightmaps[knoop]?.schaal ?? 1 : 1;
      const punt = knoop ? info.hoekpuntlicht[knoop] : undefined;
      const mat = new MeshBasicMaterial({ color: oud.color ?? new Color(1, 1, 1), map: oud.map ?? null });
      if (lightmap) {
        mat.lightMap = lightmap;
        metLightmap.push({ mat, schaal });
      } else if (punt && obj.geometry.getAttribute("color")) {
        mat.vertexColors = true;
        metHoekpuntlicht.push({ mat, kleur: mat.color.clone(), schaal: punt.schaal });
      }
      obj.material = mat;
      if (/^x_sok_\d_brei$/.test(oud.name)) {
        obj.geometry.computeBoundingBox();
        sokken.union(obj.geometry.boundingBox!.clone().applyMatrix4(obj.matrixWorld));
      }
    }
    oud.dispose();
  });

  const groep = new Group();
  groep.name = "wereld";
  groep.scale.setScalar(K);
  groep.add(scene);

  function zetLicht(licht: number) {
    for (const { mat, schaal } of metLightmap) mat.lightMapIntensity = schaal * Math.PI * licht;
    // Zonder lightmap telt MeshBasicMaterial het licht als 1: de kleur draagt dan schaal × licht.
    for (const { mat, kleur, schaal } of metHoekpuntlicht) mat.color.copy(kleur).multiplyScalar(schaal * licht);
  }
  zetLicht(1);

  // De sokken in de GLB geven de hoogte van de haakjes en de voorkant van de kast.
  const plekken = sokken.isEmpty()
    ? STANDAARD
    : {
        haak5: new Vector3(sokken.max.x * K, sokken.max.y * K, HAAK5_Z * K),
        kastBoven: STANDAARD.kastBoven,
        kastVoor: sokken.min.x * K,
      };
  return { groep, lampjes, zetLicht, plekken };
}

/** Laadt een lightmap (sRGB, op uv1). De tussenruimte rond de UV-eilanden is in Blender al opgevuld. */
async function laadLightmap(url: string, gl: WebGLRenderer): Promise<Texture> {
  const tex = await new TextureLoader().loadAsync(url);
  tex.flipY = false; // glTF-conventie, zoals de UV's uit Blender
  tex.channel = 1;
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

/** De naam van de knoop uit de GLB waartoe een mesh hoort (een mesh met meerdere materialen wordt een groep). */
function knoopNaam(obj: Object3D, info: WereldInfo): string | null {
  for (let o: Object3D | null = obj; o; o = o.parent) {
    if (info.lightmaps[o.name] || info.hoekpuntlicht[o.name] || info.emissief.includes(o.name)) return o.name;
  }
  return null;
}

function gloeiend(oud: MeshStandardMaterial): Material {
  const glas = oud.transparent || oud.opacity < 1;
  const kleur = oud.emissive && (oud.emissive.r || oud.emissive.g || oud.emissive.b) ? oud.emissive : oud.color;
  return new MeshBasicMaterial({
    color: kleur.clone(),
    transparent: glas,
    opacity: glas ? oud.opacity : 1,
    depthWrite: !glas,
    side: glas ? DoubleSide : oud.side,
    fog: !glas,
  });
}

/** Een lege vloer met tegelvoegen, voor als er geen wereld is (demoroutes). */
export function legeVloer(): Group {
  const groep = new Group();
  const vloer = new Mesh(new PlaneGeometry(24 * K, 24 * K), new MeshBasicMaterial({ color: 0x3a4157 }));
  vloer.rotation.x = -Math.PI / 2;
  vloer.position.set(2 * K, 0, 1.5 * K);
  groep.add(vloer);
  const voeg = new MeshBasicMaterial({ color: 0x2c3245 });
  for (let i = -20; i <= 20; i++) {
    for (const draai of [0, Math.PI / 2]) {
      const lijn = new Mesh(new PlaneGeometry(24 * K, 0.12), voeg);
      lijn.rotation.set(-Math.PI / 2, 0, draai);
      lijn.position.set(2 * K + (draai ? i * 0.6 * K : 0), 0.01, 1.5 * K + (draai ? 0 : i * 0.6 * K));
      groep.add(lijn);
    }
  }
  return groep;
}
