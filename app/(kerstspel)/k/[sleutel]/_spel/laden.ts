import { Group, type WebGLRenderer } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { leesCameras, type CameraPlan } from "@/lib/kerstspel/cameras";
import { DEMO_GRAAF } from "@/lib/kerstspel/demo";
import { isNavGraaf, startPunten, FIGUREN, type FiguurId, type NavGraaf } from "@/lib/kerstspel/navGraaf";

// Laadpad voor de (privé) assets. Er zijn nog geen GLB's: zonder bestanden in
// het manifest draait het spel op placeholders en de demo-graaf.

export interface Bron {
  graaf: NavGraaf;
  bestanden: Record<string, string>; // naam -> signed URL (of lokale URL)
  cameras: CameraPlan | null; // null = demo-camera's
}

export interface Modellen {
  wereld: Group | null;
  figuren: Partial<Record<FiguurId, Group>>;
}

// Haalt het manifest (signed URL's) en, als die er is, navgraaf.json.
export async function haalBron(sleutel: string): Promise<Bron> {
  let bestanden: Record<string, string> = {};
  try {
    const antwoord = await fetch(`/k/${sleutel}/assets`, { cache: "no-store" });
    if (antwoord.ok) {
      const json = (await antwoord.json()) as { bestanden?: Record<string, string> };
      bestanden = json.bestanden ?? {};
    }
  } catch {
    // Netwerkfout: gewoon placeholders.
  }

  let graaf = DEMO_GRAAF;
  if (bestanden["navgraaf.json"]) {
    try {
      const json: unknown = await (await fetch(bestanden["navgraaf.json"])).json();
      if (isNavGraaf(json) && startPunten(json)) graaf = json;
    } catch {
      // Kapotte graaf: demo-graaf.
    }
  }
  let cameras: CameraPlan | null = null;
  if (bestanden["cameras_v2.json"]) {
    try {
      cameras = leesCameras(await (await fetch(bestanden["cameras_v2.json"])).json());
    } catch {
      // Kapot bestand: demo-camera's.
    }
  }
  return { graaf, bestanden, cameras };
}

export function maakGltfLoader(gl: WebGLRenderer) {
  const ktx2 = new KTX2Loader().setTranscoderPath("/vendor/basis/").detectSupport(gl);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
  return { loader, ktx2 };
}

// Laadt wereld.glb en <figuur>.glb als ze in het manifest staan.
export async function laadModellen(
  gl: WebGLRenderer,
  bestanden: Record<string, string>,
  onVoortgang: (fractie: number) => void,
): Promise<Modellen> {
  const modellen: Modellen = { wereld: null, figuren: {} };
  const namen = ["wereld.glb", ...FIGUREN.map((f) => `${f}.glb`)].filter((n) => bestanden[n]);
  if (namen.length === 0) {
    onVoortgang(1);
    return modellen;
  }

  const { loader, ktx2 } = maakGltfLoader(gl);
  let klaar = 0;
  await Promise.all(
    namen.map(async (naam) => {
      try {
        const gltf = await loader.loadAsync(bestanden[naam]);
        if (naam === "wereld.glb") modellen.wereld = gltf.scene;
        else modellen.figuren[naam.replace(".glb", "") as FiguurId] = gltf.scene;
      } catch {
        // Eén kapot model: die figuur of wereld blijft een placeholder.
      }
      klaar += 1;
      onVoortgang(klaar / namen.length);
    }),
  );
  ktx2.dispose(); // stopt de transcoder-workers
  return modellen;
}
