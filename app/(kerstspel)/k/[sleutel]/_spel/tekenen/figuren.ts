import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Euler,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import type { FiguurId } from "@/lib/kerstspel/runner/etappes";
import type { Pose } from "./animatie";
import type { Modellen } from "./modellen";
import { maakProp } from "./props";

// De figuren: het model uit Blender (G3D-opkuis, zie ./modellen) als het geladen is, anders de
// placeholder uit het prototype (runner v2). ±1 eenheid groot, voorkant naar −z. `lijf` beweegt
// (huppen, overhellen, rekken); `sok` is de sok die de figuur draagt; `delen` zijn de losse
// onderdelen uit Blender (beentjes, armpjes, staart), elk met zijn oorsprong op het scharnier.

export interface Delen {
  beenL?: Object3D;
  beenR?: Object3D;
  armL?: Object3D;
  armR?: Object3D;
  staart?: Object3D;
}

export interface Figuur {
  id: FiguurId;
  groep: Group;
  lijf: Group;
  sok: Group | null;
  delen: Delen;
}

type Ruw = Omit<Figuur, "id" | "delen"> & { delen?: Delen };

/** Knoopnamen in de GLB's (script 32_opkuis_figuren.py) → onderdeel. */
const KNOPEN: Record<keyof Delen, string[]> = {
  beenL: ["voet_l", "been_l"],
  beenR: ["voet_r", "been_r"],
  armL: ["arm_l"],
  armR: ["arm_r"],
  staart: ["staart"],
};

let modellen: Modellen = {};

/** De geladen modellen; figuren die daarna gemaakt worden, gebruiken ze. */
export function zetModellen(m: Modellen) {
  modellen = m;
}

/** Het model van `id` in een nieuw lijf, of null (dan de placeholder). */
function lijfUitModel(id: FiguurId): { groep: Group; lijf: Group; delen: Delen } | null {
  const model = modellen[id];
  if (!model) return null;
  const groep = new Group();
  const lijf = new Group();
  groep.add(lijf);
  const kopie = model.clone();
  lijf.add(kopie);
  const delen: Delen = {};
  for (const [deel, namen] of Object.entries(KNOPEN) as [keyof Delen, string[]][]) {
    const knoop = namen.map((n) => kopie.getObjectByName(n)).find(Boolean);
    if (knoop) delen[deel] = knoop;
  }
  return { groep, lijf, delen };
}

/** Zet een houding (zie ./animatie) op het lijf, de onderdelen en de sok. */
export function poseer(f: Figuur, p: Pose) {
  const { lijf, delen } = f;
  lijf.position.y = p.y;
  lijf.rotation.set(-p.voorover, p.draai, p.opzij);
  lijf.scale.set(p.sx, p.sy, p.sz);
  // +x op een onderdeel tilt de voorkant op (de voorkant is −z); armen opzij rond z.
  delen.beenL?.rotation.set(p.beenL, 0, 0);
  delen.beenR?.rotation.set(p.beenR, 0, 0);
  delen.armL?.rotation.set(p.armL, 0, -p.spreid);
  delen.armR?.rotation.set(p.armR, 0, p.spreid);
  delen.staart?.rotation.set(0, p.staart, 0);
  if (f.sok) {
    const basis = (f.sok.userData.basis ??= f.sok.rotation.clone()) as Euler;
    f.sok.rotation.set(basis.x, basis.y, basis.z + p.sok);
  }
}

const kleurMat = new Map<number, MeshLambertMaterial>();
export function mat(kleur: number): MeshLambertMaterial {
  let m = kleurMat.get(kleur);
  if (!m) kleurMat.set(kleur, (m = new MeshLambertMaterial({ color: kleur })));
  return m;
}

export function mesh(geo: BufferGeometry, materiaal: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geo, materiaal);
  m.position.set(x, y, z);
  return m;
}

/**
 * Het sokje van Wolleke (GP-003) in het omhulsel van de placeholder: even groot (boord tot zool
 * ±0,6 eenheden, boord boven op 0,27), teen naar +z. `ophang` is het lusje, in het omhulsel.
 */
const SOK_MODEL = { schaal: 0.88, y: 0.39 };

export function sok(schaal = 1, kleur = 0xd63a3a): Group {
  const g = new Group();
  const model = maakProp("sok_wolleke");
  if (model) {
    model.scale.setScalar(SOK_MODEL.schaal);
    model.position.y = SOK_MODEL.y;
    g.add(model);
    g.userData.ophang = new Vector3(0, SOK_MODEL.y, 0);
    g.scale.setScalar(schaal);
    return g;
  }
  g.add(mesh(new CylinderGeometry(0.13, 0.13, 0.42, 12), mat(kleur)));
  const voet = mesh(new CylinderGeometry(0.13, 0.13, 0.3, 12), mat(kleur), 0, -0.2, 0.08);
  voet.rotation.x = Math.PI / 2;
  g.add(voet);
  g.add(mesh(new CylinderGeometry(0.15, 0.15, 0.1, 12), mat(0xf5ecd7), 0, 0.22, 0));
  g.scale.setScalar(schaal);
  return g;
}

function ogen(g: Group, y: number, z: number, afst = 0.14, r = 0.1) {
  for (const x of [-afst, afst]) {
    g.add(mesh(new SphereGeometry(r, 12, 10), mat(0xffffff), x, y, z));
    g.add(mesh(new SphereGeometry(r * 0.55, 10, 8), mat(0x111111), x, y, z - r * 0.7));
  }
}

/** Waar de sok zit op het model (in eenheden, in het lijf). */
const SOK_OP_MODEL: Record<Exclude<FiguurId, "maurice">, { pos: [number, number, number]; rot: [number, number, number]; schaal: number }> = {
  wolleke: { pos: [0.05, 1.0, 0], rot: [0, 0, 1.35], schaal: 0.9 },
  rudy: { pos: [0.25, 1.5, 0.05], rot: [0, 0, -0.3], schaal: 1.1 },
  marcel: { pos: [0, 1.15, 0.46], rot: [Math.PI / 2, 0, 0], schaal: 1 },
};

function metModel(id: Exclude<FiguurId, "maurice">): Ruw | null {
  const m = lijfUitModel(id);
  if (!m) return null;
  const plek = SOK_OP_MODEL[id];
  const s = sok(plek.schaal);
  s.position.set(...plek.pos);
  s.rotation.set(...plek.rot);
  m.lijf.add(s);
  return { ...m, sok: s };
}

function wolleke(): Ruw {
  const model = metModel("wolleke");
  if (model) return model;
  const groep = new Group();
  const lijf = new Group();
  groep.add(lijf);
  const romp = mesh(new SphereGeometry(0.42, 24, 18), mat(0x2bb9b9), 0, 0.47, 0);
  romp.scale.y = 1.1;
  lijf.add(romp);
  [0xff6f61, 0xf2b632, 0x8cc63f, 0xf49ac1, 0xf5ecd7].forEach((c, i) => {
    const yy = -0.28 + i * 0.12;
    const r = 0.42 * Math.sqrt(1 - (yy / 0.462) ** 2);
    const ring = mesh(new TorusGeometry(r + 0.005, 0.035, 8, 28), mat(c), 0, 0.47 + yy, 0);
    ring.rotation.x = Math.PI / 2;
    lijf.add(ring);
  });
  ogen(lijf, 0.62, -0.34);
  [0xff6f61, 0xf2b632, 0x8cc63f, 0xd63ad6, 0xf5ecd7].forEach((c, i) => {
    const k = mesh(new CylinderGeometry(0.025, 0.035, 0.3, 6), mat(c), (i - 2) * 0.05, 0.98, 0);
    k.rotation.z = (i - 2) * 0.3;
    lijf.add(k);
  });
  lijf.add(mesh(new TorusGeometry(0.12, 0.04, 8, 16, Math.PI * 1.5), mat(0xd63ad6), 0, 0.3, 0.45));
  const s = sok(0.9);
  s.position.set(0.05, 1.0, 0);
  s.rotation.z = 1.35;
  lijf.add(s);
  return { groep, lijf, sok: s };
}

function rudy(): Ruw {
  const model = metModel("rudy");
  if (model) return model;
  const groep = new Group();
  const lijf = new Group();
  groep.add(lijf);
  const romp = mesh(new CapsuleGeometry(0.3, 0.6, 6, 14), mat(0xc0392b), 0, 0.62, 0);
  romp.rotation.x = Math.PI / 2;
  lijf.add(romp);
  for (const [x, z] of [[-0.18, -0.3], [0.18, -0.3], [-0.18, 0.3], [0.18, 0.3]]) {
    lijf.add(mesh(new CylinderGeometry(0.07, 0.06, 0.4, 8), mat(0xc68642), x, 0.22, z));
  }
  const kop = new Group();
  kop.position.set(0, 0.98, -0.5);
  lijf.add(kop);
  kop.add(mesh(new SphereGeometry(0.27, 16, 12), mat(0xc68642)));
  kop.add(mesh(new SphereGeometry(0.08, 10, 8), mat(0x8b1e1e), 0, -0.05, -0.27));
  ogen(kop, 0.06, -0.2, 0.11, 0.07);
  for (const x of [-1, 1]) {
    const tak = mesh(new CylinderGeometry(0.035, 0.045, 0.45, 6), mat(0x7a5532), x * 0.15, 0.35, 0);
    tak.rotation.z = -x * 0.35;
    kop.add(tak);
    const zij = mesh(new CylinderGeometry(0.03, 0.03, 0.22, 6), mat(0x7a5532), x * 0.26, 0.45, -0.05);
    zij.rotation.z = -x * 1.1;
    kop.add(zij);
  }
  const s = sok(1);
  s.position.set(0.28, 0.55, 0);
  s.rotation.z = -0.3;
  kop.add(s);
  groep.scale.setScalar(1.15);
  return { groep, lijf, sok: s };
}

function marcel(): Ruw {
  const model = metModel("marcel");
  if (model) return model;
  const groep = new Group();
  const lijf = new Group();
  groep.add(lijf);
  const romp = mesh(new SphereGeometry(0.6, 24, 16), mat(0xcfc6b8), 0, 0.38, 0);
  romp.scale.set(1.15, 0.6, 1.35);
  lijf.add(romp);
  for (let i = 0; i < 3; i++) lijf.add(mesh(new BoxGeometry(0.5, 0.04, 0.08), mat(0x4a4a4a), 0, 0.73, -0.5 + i * 0.18));
  lijf.add(mesh(new BoxGeometry(0.03, 0.03, 0.5), mat(0x9a8f80), 0.15, 0.74, 0.1));
  for (const x of [-0.35, 0.35]) lijf.add(mesh(new ConeGeometry(0.13, 0.25, 4), mat(0xcfc6b8), x, 0.78, -0.55));
  ogen(lijf, 0.5, -0.78, 0.18, 0.07);
  const s = sok(1);
  s.position.set(0, 0.82, 0.25);
  s.rotation.x = Math.PI / 2;
  lijf.add(s);
  return { groep, lijf, sok: s };
}

function maurice(): Ruw {
  const model = lijfUitModel("maurice");
  if (model) return { ...model, sok: null };
  const groep = new Group();
  const lijf = new Group();
  groep.add(lijf);
  const romp = mesh(new SphereGeometry(0.6, 24, 16), mat(0xe8862a), 0, 0.32, 0);
  romp.scale.set(1.2, 0.55, 1.1);
  lijf.add(romp);
  for (let i = 0; i < 3; i++) lijf.add(mesh(new BoxGeometry(0.45, 0.04, 0.07), mat(0xf5ecd7), 0, 0.64, -0.3 + i * 0.16));
  for (const x of [-0.4, 0.4]) lijf.add(mesh(new ConeGeometry(0.13, 0.25, 4), mat(0xe8862a), x, 0.66, -0.4));
  ogen(lijf, 0.4, -0.62, 0.17, 0.06);
  groep.scale.setScalar(1.7);
  return { groep, lijf, sok: null };
}

const MAKERS: Record<FiguurId, () => Ruw> = { wolleke, rudy, marcel, maurice };

export const FIGUREN = Object.fromEntries(
  (Object.keys(MAKERS) as FiguurId[]).map((id) => [id, (): Figuur => {
    const f = MAKERS[id]();
    return { ...f, id, delen: f.delen ?? {} };
  }]),
) as Record<FiguurId, () => Figuur>;
