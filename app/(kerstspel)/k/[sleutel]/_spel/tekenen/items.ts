import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { Item } from "@/lib/kerstspel/runner/banen";
import type { Thema } from "@/lib/kerstspel/runner/etappes";
import { mat, mesh } from "./figuren";
import { maakProp, type PropNaam, propVoor } from "./props";

// Hindernissen en kerstballetjes, per plek in de living: de props uit Blender (GP-001 en GP-002,
// zie ./props) als ze geladen zijn, anders de placeholders uit het prototype.

const DUPLO = [0x4fa3e0, 0xf2b632, 0x8cc63f, 0xe2493b, 0xb57edc];
const BONT = [0xffd36b, 0xff6f61, 0x8cff8c, 0x6bc7ff];

function blok(thema: Thema, variant: number, kleur: number, d: number): Group {
  const g = new Group();
  if (thema === "zetel" && variant === 0) {
    // een stofbol
    const b = mesh(new IcosahedronGeometry(0.7, 1), new MeshLambertMaterial({ color: 0x9a98a2, flatShading: true }), 0, 0.65, 0);
    b.scale.set(1, 0.95, 1);
    g.add(b);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + d;
      const v = new Vector3(Math.cos(a) * Math.sin(i), Math.cos(i * 1.7), Math.sin(a) * Math.sin(i)).normalize().multiplyScalar(0.7);
      const haar = mesh(new CylinderGeometry(0.015, 0.015, 0.5, 4), mat(0xb5b3bd), v.x, 0.65 + v.y, v.z);
      haar.lookAt(v.clone().multiplyScalar(3));
      g.add(haar);
    }
  } else if (thema === "boom" && variant !== 2) {
    // een cadeautje
    g.add(mesh(new BoxGeometry(1.2, 1.3, 1.2), mat(kleur), 0, 0.65, 0));
    g.add(mesh(new BoxGeometry(1.24, 1.32, 0.2), mat(0xf6c453), 0, 0.65, 0));
    g.add(mesh(new BoxGeometry(0.2, 1.32, 1.24), mat(0xf6c453), 0, 0.65, 0));
    g.add(mesh(new TorusGeometry(0.18, 0.06, 6, 12), mat(0xf6c453), -0.15, 1.38, 0));
    g.add(mesh(new TorusGeometry(0.18, 0.06, 6, 12), mat(0xf6c453), 0.15, 1.38, 0));
  } else if (thema === "boom") {
    // een gevallen kerstbal
    g.add(mesh(new SphereGeometry(0.72, 20, 16), new MeshPhongMaterial({ color: 0x2d5a8c, shininess: 90 }), 0, 0.72, 0));
    g.add(mesh(new CylinderGeometry(0.15, 0.15, 0.18, 10), mat(0xc9a227), 0.5, 1.25, 0));
  } else if (variant === 1) {
    // magnetische bouwtegels
    for (let i = 0; i < 3; i++) {
      const m = new MeshLambertMaterial({ color: DUPLO[(i + kleur) % 5], transparent: true, opacity: 0.75 });
      g.add(mesh(new BoxGeometry(1.2, 1.2, 0.06), m, 0, 0.6, (i - 1) * 0.45));
    }
    g.add(mesh(new BoxGeometry(1.2, 0.06, 1.0), new MeshLambertMaterial({ color: 0xe2493b, transparent: true, opacity: 0.75 }), 0, 1.2, 0));
  } else {
    // een duploblok
    g.add(mesh(new BoxGeometry(1.3, 1.0, 1.3), mat(kleur), 0, 0.5, 0));
    for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) g.add(mesh(new CylinderGeometry(0.2, 0.2, 0.18, 14), mat(kleur), x, 1.09, z));
    g.scale.y = 1.4;
  }
  return g;
}

function laag(thema: Thema, item: Item): Group {
  const g = new Group();
  if (item.breed) {
    if (thema === "boom") {
      // het snoer van de boomlichtjes
      const k = mesh(new CylinderGeometry(0.07, 0.07, 5.4, 8), mat(0x1f4a2a), 0, 0.1, 0);
      k.rotation.z = Math.PI / 2;
      g.add(k);
      for (let i = -4; i <= 4; i++) g.add(mesh(new SphereGeometry(0.1, 8, 6), new MeshBasicMaterial({ color: BONT[(i + 8) % 4] }), i * 0.6, 0.2, 0));
    } else {
      // een verlengkabel
      const k = mesh(new CylinderGeometry(0.1, 0.1, 5.4, 10), mat(0xf2f2f2), 0, 0.12, 0);
      k.rotation.z = Math.PI / 2;
      g.add(k);
    }
  } else if (thema === "zetel") {
    const p = mesh(new CylinderGeometry(0.11, 0.11, 1.5, 6), mat(0xf2b632), 0, 0.12, 0);
    p.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.3);
    g.add(p);
  } else {
    // een prentenboek
    const b = mesh(new BoxGeometry(1.3, 0.32, 1.0), mat(item.variant ? 0x8c2d3a : 0x2d5a8c), 0, 0.16, 0);
    b.rotation.y = 0.25;
    g.add(b);
    g.add(mesh(new BoxGeometry(1.24, 0.26, 0.02), mat(0xf5ecd7), 0, 0.16, 0.48));
  }
  return g;
}

const balRood = new MeshLambertMaterial({ color: 0xe2232b, emissive: 0x6a0a0a });
const balGoud = new MeshLambertMaterial({ color: 0xffd34d, emissive: 0x8a5a00 });
const hartRood = new MeshLambertMaterial({ color: 0xff3b5c, emissive: 0x7a0a1c });

export function kerstbal(): Group {
  const g = new Group();
  g.add(mesh(new SphereGeometry(0.26, 16, 12), balRood));
  g.add(mesh(new CylinderGeometry(0.07, 0.07, 0.1, 8), mat(0xf6c453), 0, 0.28, 0));
  return g;
}

/** Een gouden bal: groter, met een gloed eromheen, zodat je hem van ver ziet hangen. */
function gouden(): Group {
  const g = new Group();
  g.add(mesh(new SphereGeometry(0.36, 20, 14), balGoud));
  g.add(mesh(new CylinderGeometry(0.09, 0.09, 0.12, 8), mat(0xfff1b0), 0, 0.38, 0));
  g.add(gloedBol());
  return g;
}

const gloedMat = new MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.18, depthWrite: false });

function gloedBol() {
  return mesh(new SphereGeometry(0.6, 16, 12), gloedMat);
}

/** Een hartje: twee bollen en een kegel. */
function hartje(): Group {
  const g = new Group();
  for (const x of [-0.14, 0.14]) g.add(mesh(new SphereGeometry(0.19, 14, 10), hartRood, x, 0.08, 0));
  const punt = mesh(new ConeGeometry(0.3, 0.42, 16), hartRood, 0, -0.17, 0);
  punt.rotation.z = Math.PI;
  g.add(punt);
  return g;
}

/** Pakpapier van de cadeautjes, zoals onder de boom in de wereld (rood, groen, crème). */
const PAK = [0xb5352b, 0x5f7a45, 0xe9dcc0];

/** Per instantie een andere kleur, zoals de placeholders: duplo's, pakjes en boekenkaften. */
function kleurenVoor(naam: PropNaam, item: Item): Record<string, number> | undefined {
  const i = Math.floor(Math.abs(item.d * 7)) % 5;
  if (naam === "duplo") return { duplo_a: DUPLO[i], duplo_b: DUPLO[(i + 2) % 5] };
  if (naam === "cadeau") return { pak: PAK[i % 3] };
  if (naam === "prentenboek") return { boek_kaft: item.variant ? 0x8c2d3a : 0x2d5a8c };
  return undefined;
}

export function maakItem(item: Item, thema: Thema): Group {
  const naam = propVoor(item, thema);
  const prop = maakProp(naam, kleurenVoor(naam, item));
  if (prop) {
    // De gouden bal houdt zijn gloed, zodat je hem van ver ziet hangen.
    if (item.soort === "goud") prop.add(gloedBol());
    return prop;
  }
  if (item.soort === "blok") return blok(thema, item.variant, DUPLO[Math.floor(Math.abs(item.d * 7)) % 5], item.d);
  if (item.soort === "laag") return laag(thema, item);
  if (item.soort === "goud") return gouden();
  if (item.soort === "hart") return hartje();
  return kerstbal();
}
