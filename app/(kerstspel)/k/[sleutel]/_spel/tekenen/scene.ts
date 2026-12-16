import {
  AgXToneMapping,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { type Item, wiebel } from "@/lib/kerstspel/runner/banen";
import type { Etappe } from "@/lib/kerstspel/runner/etappes";
import { SPOREN, type Spel } from "@/lib/kerstspel/runner/motor";
import { K, type Route } from "@/lib/kerstspel/runner/route";
import { type Invoer, type Modus, pose } from "./animatie";
import { type Figuur, FIGUREN, poseer } from "./figuren";
import type { Scherm } from "../sessie";
import { maakItem } from "./items";
import { HAAKJE_UIT, maakProp } from "./props";
import { legeVloer, type Plekken, type Wereld } from "./wereld";

// Het tekenwerk: neemt de toestand van de motor en zet die in een three.js-scène. Rekent
// zelf niets uit over het spel; enkel animatie (huppen, wegvliegen, het slot).

const NACHT = new Color(0x0d1426);
const OMHOOG = new Vector3(0, 1, 0);

/**
 * De camera van het slot volgt Wolleke: schuin van voor de platenkast (+x) en van de tv-kant
 * (+z), zodat de sokken rechts in beeld hangen. In eenheden, ten opzichte van Wolleke.
 */
const SLOT_CAMERA = { afstand: new Vector3(11, 4, 5), kijk: new Vector3(-2, 0.2, -2) };
/** Zo groot hangt het sokje (en het haakje) aan de kast, naast de gezinssokken. */
const SLOT_SOK = 2.4;

interface Vlieg {
  item: Item;
  groep: Group;
  v: Vector3;
  t: number;
}

export class Tekenaar {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  // Near op 0,25: meer diepteprecisie, minder flikkerende vlakken die bijna samenvallen.
  private readonly camera = new PerspectiveCamera(60, 1, 0.25, 900);
  private readonly hemi = new HemisphereLight(0x8a9ccc, 0x3a3530, 1.25);
  private readonly maan = new DirectionalLight(0xa9bcff, 1.1);
  private readonly gloed = new PointLight(0xffb259, 6, 12, 1.6);
  private readonly sneeuw: Points;
  private wereld: Wereld | null = null;
  private plekken: Plekken | null = null;
  private leeg: Group | null = null;

  private groep: Group | null = null;
  private etappe: Etappe | null = null;
  private route: Route | null = null;
  private speler: Figuur | null = null;
  private wachter: Figuur | null = null;
  private maurice: Figuur | null = null;
  private toeschouwers: Figuur[] = [];
  private items = new Map<number, Group>();
  private gezien: Spel["staat"] = [];
  private vliegers: Vlieg[] = [];

  private klok = 0;
  private slotT = 0;
  // voor de animatie: wanneer de speler landde of botste, en hoe diep Maurice ingedrukt is
  private landT = -Infinity;
  private bonkT = -Infinity;
  private vorigeY = 0;
  private vorigeOnk = 0;
  private indruk = 0;
  private slotStart = new Vector3();
  /** Waar Wolleke op Maurice landt: een stuk in hem, want hij is zacht (zie indruk). */
  private opMauriceY = 1.0;
  private slotSok: { van: Vector3; naar: Vector3 } | null = null;
  /** Het ophangpunt van het haakje (GP-003) in de finale, of null zonder model. */
  private haakPunt: Vector3 | null = null;
  private readonly camDoel = new Vector3();
  private readonly kijkDoel = new Vector3();
  private readonly kijk = new Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // AgX, zoals de view transform in Blender: zo lijkt het ingebakken licht op het contactblad (GW-004).
    this.renderer.toneMapping = AgXToneMapping;
    this.scene.background = NACHT;
    this.scene.fog = new Fog(NACHT, 50, 420);
    this.maan.position.set(2.5 * K, 3 * K, -3 * K);
    this.maan.target.position.set(2 * K, 0, 2.5 * K);
    this.scene.add(this.hemi, this.maan, this.maan.target, this.gloed);
    this.sneeuw = maakSneeuw();
    this.scene.add(this.sneeuw);
    this.zetWereld(null);
  }

  /** De wereld uit de GLB, of null voor de lege vloer. */
  zetWereld(wereld: Wereld | null) {
    if (this.wereld) this.scene.remove(this.wereld.groep);
    if (this.leeg) this.scene.remove(this.leeg);
    this.wereld = wereld;
    this.plekken = wereld?.plekken ?? null;
    if (wereld) this.scene.add(wereld.groep);
    else this.scene.add((this.leeg ??= legeVloer()));
    this.sneeuw.visible = !!wereld;
  }

  grootte(breedte: number, hoogte: number) {
    this.renderer.setSize(breedte, hoogte, false);
    this.camera.aspect = breedte / hoogte;
    this.camera.fov = breedte < hoogte ? 74 : 56;
    this.camera.updateProjectionMatrix();
  }

  /** Bouwt de figuren en de hindernissen van een (nieuwe of herstarte) etappe. */
  bouwEtappe(spel: Spel, route: Route) {
    if (this.groep) this.scene.remove(this.groep);
    const groep = (this.groep = new Group());
    this.scene.add(groep);
    const etappe = (this.etappe = spel.etappes[spel.etappe]);
    this.route = route;
    this.items.clear();
    this.vliegers = [];
    this.gezien = spel.staat;
    for (const item of spel.items) {
      const g = maakItem(item, etappe.thema);
      const f = route.frame(item.d);
      const p = route.op(item.d, (item.breed ? 0 : SPOREN[item.spoor]) + wiebel(spel.wiebel, item.d));
      g.position.set(p.x, item.h, p.z);
      g.rotation.y = f.yaw + (item.soort === "blok" ? ((Math.abs(item.d * 13) % 1) - 0.5) * 0.5 : 0);
      groep.add(g);
      this.items.set(item.id, g);
    }

    this.speler = FIGUREN[etappe.figuur]();
    groep.add(this.speler.groep);
    this.wachter = this.maurice = null;
    this.toeschouwers = [];
    this.slotSok = null;
    if (etappe.volgende) {
      // Wie overneemt, wacht aan het einde van de route, met het gezicht naar de loper.
      const w = (this.wachter = FIGUREN[etappe.volgende]());
      const f = route.frame(route.lengte + 3);
      w.groep.position.set(f.x, 0, f.z);
      w.groep.rotation.y = f.yaw + Math.PI;
      if (w.sok) w.sok.visible = false;
      groep.add(w.groep);
    }
    if (etappe.finale) this.bouwFinale(groep, route);

    const fog = this.scene.fog as Fog;
    [fog.near, fog.far] = etappe.zicht;
    this.hemi.intensity = 1.25 * etappe.licht;
    this.maan.intensity = 1.1 * etappe.licht;
    this.wereld?.zetLicht(etappe.licht);
    this.slotT = 0;
    this.landT = this.bonkT = -Infinity;
    this.vorigeY = spel.y;
    this.vorigeOnk = spel.onkwetsbaar;
    this.indruk = 0;
    this.zetSpeler(spel);
    this.zetCamera(spel, 1);
  }

  private bouwFinale(groep: Group, route: Route) {
    const eind = route.frame(route.lengte);
    const haak = this.haak();
    // Maurice ligt voor het vijfde haakje, op het verlengde van de route.
    const m = (this.maurice = FIGUREN.maurice());
    m.groep.position.set(eind.x, 0, haak.z);
    m.groep.rotation.y = Math.PI;
    groep.add(m.groep);
    // 1,0 op Maurice van 1,69 hoog was goedgekeurd; die verhouding blijft als hij groeit.
    const top = new Box3().setFromObject(m.groep).max.y;
    this.opMauriceY = top > 0 ? top * 0.59 : 1.0;
    // Rudy en Marcel kijken toe, in beeld van de slotcamera.
    const r = FIGUREN.rudy();
    r.groep.position.set(0.55 * K, 0, haak.z - 0.07 * K);
    r.groep.rotation.y = -2.2;
    const c = FIGUREN.marcel();
    c.groep.position.set(0.62 * K, 0, haak.z - 0.32 * K);
    c.groep.rotation.y = -0.9;
    for (const f of [r, c]) {
      if (f.sok) f.sok.visible = false;
      groep.add(f.groep);
    }
    this.toeschouwers = [r, c];
    // Het vijfde haakje: het plaatje tegen de kast, het ophangpunt op de hoogte van de sokken.
    const haakje = maakProp("haakje");
    this.haakPunt = null;
    if (haakje) {
      const kastVoor = this.plekken?.kastVoor ?? 0.4 * K;
      this.haakPunt = new Vector3(kastVoor + HAAKJE_UIT * SLOT_SOK, haak.y, haak.z);
      haakje.position.copy(this.haakPunt);
      haakje.scale.setScalar(SLOT_SOK);
      groep.add(haakje);
    }
  }

  private haak(): Vector3 {
    return (this.plekken ?? { haak5: new Vector3(0.43 * K, 0.62 * K, 2.02 * K) }).haak5;
  }

  /** Eén beeld. `fase` komt van de sessie: wat er op het scherm gebeurt. */
  beeld(spel: Spel, fase: Scherm, dt: number): { slotKlaar: boolean } {
    this.klok += dt;
    const etappe = this.etappe;
    let slotKlaar = false;
    if (!etappe || !this.speler) return { slotKlaar };

    this.volgItems(spel, dt);
    if (fase === "slot" || fase === "einde") slotKlaar = this.slot(dt) || fase === "einde";
    else this.zetSpeler(spel);

    const lopen = fase === "lopen";
    this.animeer(spel, fase);
    this.speler.groep.visible = !(lopen && spel.onkwetsbaar > 0 && Math.floor(this.klok * 14) % 2);

    if (this.wereld) for (const l of this.wereld.lampjes) l.visible = !etappe.flikker || Math.random() > 0.04;
    this.valSneeuw(dt);
    this.gloed.position.copy(this.speler.groep.position).addScaledVector(OMHOOG, 3);
    this.gloed.intensity = etappe.flikker ? 4.8 : 6;

    this.zetCamera(spel, 1 - Math.pow(0.88, dt * 60), fase);
    this.renderer.render(this.scene, this.camera);
    return { slotKlaar };
  }

  /** Houdingen (zie ./animatie): de speler volgt de motor, de anderen wachten, ademen of juichen. */
  private animeer(spel: Spel, fase: Scherm) {
    const speler = this.speler!;
    if (spel.y === 0 && this.vorigeY > 0) this.landT = this.klok;
    if (spel.onkwetsbaar > this.vorigeOnk + 0.05) this.bonkT = this.klok;
    this.vorigeY = spel.y;
    this.vorigeOnk = spel.onkwetsbaar;

    const slot = fase === "slot" || fase === "einde";
    const juich = slot && this.slotT > 4.3;
    const invoer = (modus: Modus, extra: Partial<Invoer> = {}): Invoer => ({
      t: this.klok, modus, snelheid: 0, vy: 0, zij: 0, sindsLanding: Infinity, sindsBonk: Infinity, ...extra,
    });
    const modus: Modus = slot ? (juich ? "feest" : "stil") : fase === "lopen" ? (spel.y > 0 ? "lucht" : "lopen") : "stil";
    poseer(speler, pose(speler.id, invoer(modus, {
      snelheid: spel.huidig.snelheid * spel.rem,
      vy: spel.vy,
      zij: fase === "lopen" ? SPOREN[spel.spoor] - spel.x : 0,
      sindsLanding: this.klok - this.landT,
      sindsBonk: this.klok - this.bonkT,
    })));
    if (this.wachter) poseer(this.wachter, pose(this.wachter.id, invoer("wacht")));
    if (this.maurice) poseer(this.maurice, pose("maurice", invoer("stil", { indruk: this.indruk })));
    this.toeschouwers.forEach((f, i) => poseer(f, pose(f.id, invoer(juich ? "feest" : "stil", { t: this.klok + i * 0.37 }))));
  }

  private zetSpeler(spel: Spel) {
    if (!this.route || !this.speler) return;
    const f = this.route.frame(spel.d);
    const x = spel.x + wiebel(spel.wiebel, spel.d);
    this.speler.groep.position.set(f.x + f.rx * x, spel.y, f.z + f.rz * x);
    this.speler.groep.rotation.y = f.yaw;
  }

  /** Nieuw geraakte of gevangen items: ballen verdwijnen, hindernissen vliegen weg. */
  private volgItems(spel: Spel, dt: number) {
    if (spel.staat !== this.gezien && this.route) {
      for (const item of spel.items) {
        const nu = spel.staat[item.id];
        if (nu === this.gezien[item.id] || nu === "ligt") continue;
        const g = this.items.get(item.id);
        if (!g) continue;
        if (nu === "gevangen") {
          g.visible = false;
          continue;
        }
        const f = this.route.frame(item.d);
        const r = new Vector3(f.rx, 0, f.rz);
        const t = new Vector3(f.tx, 0, f.tz);
        const v =
          nu === "opzij"
            ? r.multiplyScalar((SPOREN[item.spoor] >= spel.x ? 1 : -1) * 9).addScaledVector(OMHOOG, 3).addScaledVector(t, 2)
            : r.multiplyScalar((Math.random() - 0.5) * 6).addScaledVector(OMHOOG, 6).addScaledVector(t, 4);
        this.vliegers.push({ item, groep: g, v, t: 0 });
      }
      this.gezien = spel.staat;
    }
    for (const [id, g] of this.items) {
      const item = spel.items[id];
      if ((item?.soort === "bal" || item?.soort === "goud" || item?.soort === "hart") && g.visible) g.rotation.y += dt * 2;
    }
    this.vliegers = this.vliegers.filter((v) => {
      v.t += dt;
      v.v.y -= 20 * dt;
      v.groep.position.addScaledVector(v.v, dt);
      v.groep.rotation.x += dt * 5;
      if (v.t > 1.4) v.groep.visible = false;
      return v.t <= 1.4;
    });
  }

  /** Het slot: stuiteren op Maurice, naar boven op de kast, en de sok aan het vijfde haakje. */
  private slot(dt: number): boolean {
    const speler = this.speler!;
    const maurice = this.maurice;
    if (this.slotT === 0) this.slotStart.copy(speler.groep.position);
    const voor = this.slotT;
    this.slotT += dt;
    const t = this.slotT;
    // landen op Maurice en op de kast: indeuken (zie animeer)
    if ((voor < 0.5 && t >= 0.5) || (voor < 2.0 && t >= 2.0)) this.landT = this.klok;
    this.indruk = 0;
    const haak = this.haak();
    const kastBoven = this.plekken?.kastBoven ?? 0.8 * K;
    const kastVoor = this.plekken?.kastVoor ?? 0.4 * K;
    const pos = speler.groep.position;
    const opMaurice = (maurice ? maurice.groep.position.clone() : this.slotStart.clone()).setY(this.opMauriceY);
    const opKast = new Vector3(kastVoor * 0.5, kastBoven, haak.z);
    const rand = new Vector3(kastVoor - 0.02 * K, kastBoven, haak.z);
    const voorHaak = haak.clone().add(new Vector3(1.0, -1.2, 0));

    if (t < 0.5) {
      pos.copy(boog(this.slotStart, opMaurice, 1.2, klem(t / 0.5)));
      speler.groep.rotation.y += (Math.PI - speler.groep.rotation.y) * 0.2;
    } else if (t < 0.8) {
      const k = (t - 0.5) / 0.3;
      if (maurice) this.indruk = Math.sin(k * Math.PI);
      pos.y = opMaurice.y - Math.sin(k * Math.PI) * 0.4;
    } else if (t < 2.0) {
      pos.copy(boog(opMaurice, opKast, 14, zacht(klem((t - 0.8) / 1.2))));
      speler.groep.rotation.y += dt * 6;
    } else if (t < 2.5) {
      pos.lerpVectors(opKast, rand, zacht(klem((t - 2.0) / 0.5)));
      speler.groep.rotation.y = -Math.PI / 2;
    } else if (t < 3.8) {
      pos.lerpVectors(rand.clone().add(new Vector3(0.8, 0, 0)), voorHaak, zacht(klem((t - 2.5) / 1.3)));
    } else if (t < 4.3) {
      const sokje = speler.sok;
      if (sokje && !this.slotSok) {
        sokje.removeFromParent();
        this.groep!.add(sokje);
        sokje.scale.setScalar(SLOT_SOK);
        // Het model hangt met zijn lusje aan het haakje, de teen opzij zoals de gezinssokken.
        const ophang = sokje.userData.ophang as Vector3 | undefined;
        sokje.rotation.set(0, ophang ? 0 : Math.PI / 2, 0);
        const naar = ophang
          ? (this.haakPunt ?? haak).clone().addScaledVector(ophang, -SLOT_SOK)
          : haak.clone().add(new Vector3(0.1, -0.45, 0));
        this.slotSok = { van: pos.clone().add(new Vector3(0, 1.1, 0)), naar };
      }
      if (sokje && this.slotSok) sokje.position.lerpVectors(this.slotSok.van, this.slotSok.naar, zacht(klem((t - 3.8) / 0.5)));
    } else {
      const k = t - 4.3;
      pos.copy(voorHaak).add(new Vector3(0, Math.abs(Math.sin(k * 6)) * 0.35, 0.35 * Math.sin(k * 3)));
      speler.groep.rotation.z = Math.sin(k * 6) * 0.2;
    }
    return t > 6.6;
  }

  private zetCamera(spel: Spel, volg: number, fase?: string) {
    const etappe = this.etappe;
    if (!etappe || !this.route) return;
    if (fase === "slot" || fase === "einde") {
      const wolleke = this.speler!.groep.position;
      this.camDoel.copy(wolleke).add(SLOT_CAMERA.afstand);
      this.kijkDoel.copy(wolleke).add(SLOT_CAMERA.kijk);
    } else {
      // 13 cm (5,2 eenheden) achter de figuur, op camH boven de vloer.
      const f = this.route.frame(spel.d);
      const t = new Vector3(f.tx, 0, f.tz);
      const r = new Vector3(f.rx, 0, f.rz);
      const w = wiebel(spel.wiebel, spel.d);
      this.camDoel.set(f.x, 0, f.z).addScaledVector(t, -5.2).addScaledVector(r, w + spel.x * 0.55).addScaledVector(OMHOOG, etappe.camH + spel.y * 0.3);
      this.kijkDoel.set(f.x, 0, f.z).addScaledVector(t, 5.5).addScaledVector(r, w + spel.x * 0.3).addScaledVector(OMHOOG, 0.6);
    }
    this.camera.position.lerp(this.camDoel, volg);
    this.kijk.lerp(this.kijkDoel, Math.min(1, volg * 1.5));
    this.camera.lookAt(this.kijk);
  }

  private valSneeuw(dt: number) {
    if (!this.sneeuw.visible) return;
    const pos = this.sneeuw.geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * 12;
      if (y < 0) y = 2.6 * K;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }

  dispose() {
    this.renderer.dispose();
  }
}

/** Sneeuw die buiten valt, achter het grote raam (de tuinmuur ligt op z = 0). */
function maakSneeuw(): Points {
  const n = 500;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() * 9 - 1) * K;
    pos[i * 3 + 1] = Math.random() * 2.6 * K;
    pos[i * 3 + 2] = -(0.3 + Math.random() * 3.2) * K;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  return new Points(geo, new PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.85 }));
}

const klem = (t: number) => Math.max(0, Math.min(1, t));
const zacht = (t: number) => t * t * (3 - 2 * t);
function boog(a: Vector3, b: Vector3, piek: number, t: number): Vector3 {
  return new Vector3().lerpVectors(a, b, t).add(new Vector3(0, Math.sin(t * Math.PI) * piek, 0));
}
