"use client";

// Per frame schrijft useFrame rechtstreeks naar three-objecten en refs (geen React-state):
// de React-compilerregel over mutaties past daar niet op.
/* eslint-disable react-hooks/immutability */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Box3,
  Color,
  Raycaster,
  Vector2,
  Vector3,
  type AmbientLight,
  type DirectionalLight,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { DEMO_DOZEN, DEMO_VLOER } from "@/lib/kerstspel/demo";
import { FIGUREN, type FiguurId, type Vec3 } from "@/lib/kerstspel/navGraaf";
import { gloeiIds, huidigeBeat, introStand, introStandVanStap, slotCamera } from "@/lib/kerstspel/beats";
import {
  gladstrijken,
  maxAfstandVoorFiguur,
  verticaleFov,
  type CameraNaam,
  type CameraPlan,
} from "@/lib/kerstspel/cameras";
import { OBJECT_NAAR_DOEL, type PuzzelPunten } from "@/lib/kerstspel/puzzelPunten";
import { HUP, type Besturing } from "./besturing";
import { maakGloedmateriaal, verwijderGloed, voegGloedToe } from "./gloed";
import { laadModellen, type Modellen } from "./laden";
import Placeholder from "./Placeholder";
import { useStore, type SpelStore } from "./store";
import styles from "./spel.module.css";

// Hoe ver mag een tik van het doel af liggen en toch tellen (css-px, straal)?
const TIKZONE_PX = 48;
const OVERGANG_S = 1.0;
const OVERGANG_INTRO_S = 0.45;
// Gloeddikte in schermpixels (rustig, hint).
const GLOED_PX = 4;
const GLOED_PX_HINT = 6.5;

const geenRaycast = () => undefined;

function perspectiefRechts(cam: PerspectiveCamera) {
  return cam.matrixWorld;
}

function voorwerpNaam(object: Object3D): string | undefined {
  for (let o: Object3D | null = object; o; o = o.parent) if (o.name in OBJECT_NAAR_DOEL) return o.name;
  return undefined;
}

function figuurNaam(object: Object3D): FiguurId | undefined {
  for (let o: Object3D | null = object; o; o = o.parent) {
    if (o.userData.figuur) return o.userData.figuur as FiguurId;
  }
  return undefined;
}

// Net boven het hoofd van een figuur (waar het sokje hangt).
function boven(pos: readonly number[], hoogte: number): Vec3 {
  return [pos[0], pos[1] + hoogte + 0.03, pos[2]];
}

// Benoemde knopen in wereld.glb. Het kussen kantelt ±35° rond de lokale as langs
// de rugleuning (pivot op de achterrand); as en teken zijn hier makkelijk te wijzigen.
const KUSSEN_NAAM = "spel_zitkussen_chaise";
const SOK_NAAM = "spel_sok_wolleke";
const KUSSEN_AS: "x" | "y" | "z" = "x";
const KUSSEN_KANTEL = (-35 * Math.PI) / 180;
const KOEL = new Color("#c9d6ff");
const WARM = new Color("#ffe0b0");
const NACHT = new Color("#0b0f1a");
const OCHTEND = new Color("#2a2233");

export interface WereldProps {
  besturing: Besturing;
  cameras: CameraPlan;
  bestanden: Record<string, string>;
  store: SpelStore;
  onVoortgang: (fractie: number) => void;
  onKlaar: () => void;
}

export default function Wereld(props: WereldProps) {
  const start = props.cameras.beats.intro_wijd;
  return (
    <div className={styles.canvas}>
      <Canvas
        dpr={[1, 2]}
        shadows={false}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 50, near: 0.05, far: 50, position: [...start.pos] }}
      >
        <Inhoud {...props} />
      </Canvas>
    </div>
  );
}

function Inhoud({ besturing, bestanden, cameras, store, onVoortgang, onKlaar }: WereldProps) {
  const gl = useThree((s) => s.gl);
  const [modellen, setModellen] = useState<Modellen | null>(null);

  // Modellen laden; zonder bestanden is dit meteen klaar (placeholders).
  useEffect(() => {
    let weg = false;
    laadModellen(gl, bestanden, (f) => !weg && onVoortgang(0.15 + f * 0.7)).then((m) => {
      if (!weg) setModellen(m);
    });
    return () => {
      weg = true;
    };
  }, [gl, bestanden, onVoortgang]);

  if (!modellen) return null;
  return <Wereldinhoud besturing={besturing} cameras={cameras} store={store} modellen={modellen} onVoortgang={onVoortgang} onKlaar={onKlaar} />;
}

interface CameraToestand {
  naam: CameraNaam | "";
  t: number;
  duur: number;
  van: { pos: Vector3; doel: Vector3; fov: number };
}

function Wereldinhoud({
  besturing,
  cameras,
  store,
  modellen,
  onVoortgang,
  onKlaar,
}: {
  besturing: Besturing;
  cameras: CameraPlan;
  store: SpelStore;
  modellen: Modellen;
  onVoortgang: (f: number) => void;
  onKlaar: () => void;
}) {
  const { gl, scene, camera: hoofdCamera } = useThree();
  const punten: PuzzelPunten = store.getState().puzzel.punten;
  const hoogte = cameras.figuurHoogte;

  const gloed = useMemo(() => maakGloedmateriaal(), []);
  // Gloedmeshes per doel-id (voorwerp of figuur), plus de knopen voor de tikzone.
  const gloeden = useRef(new Map<string, Mesh[]>());
  const doelKnopen = useRef(new Map<string, Object3D[]>());
  const demoMeshes = useRef(new Map<string, Mesh>());
  const lichamen = useRef<Partial<Record<FiguurId, Group | null>>>({});
  const groepen = useRef<Partial<Record<FiguurId, Group | null>>>({});
  const ringen = useRef<Partial<Record<FiguurId, Mesh | null>>>({});
  const sok = useRef<Mesh>(null);
  const markering = useRef<Mesh>(null);
  const markeringMat = useRef<MeshBasicMaterial>(null);
  const handje = useRef<Group>(null);
  const ambient = useRef<AmbientLight>(null);
  const zon = useRef<DirectionalLight>(null);
  const kleinerBewegen = useRef(false);
  const voorcompileren = useRef(true);
  const kussenBasis = useRef<{ knoop: Object3D; hoek: number } | null>(null);
  const sokBasis = useRef<{ knoop: Object3D; pos: Vector3 } | null>(null);
  const warmte = useRef(0);
  const cam = useRef<CameraToestand>({ naam: "", t: 1, duur: OVERGANG_S, van: { pos: new Vector3(), doel: new Vector3(), fov: 60 } });
  const basis = useRef({ pos: new Vector3(), doel: new Vector3(), fov: 60 });
  const volgOffset = useRef({ pos: new Vector3(), doel: new Vector3() });
  const volgt = useRef(false);
  const schuiven = useRef({ wolleke: new Vector3(), maurice: new Vector3(), marcel: new Vector3(), rudy: new Vector3() });
  const tmp = useRef({ f: new Vector3(), a: new Vector3(), b: new Vector3(), c: new Vector3(), d: new Vector3(), box: new Box3(), ndc: new Vector2() });
  const raycaster = useMemo(() => new Raycaster(), []);

  useEffect(() => {
    kleinerBewegen.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Gloedmeshes en doelknopen opbouwen. Layout-effect: vóór het voorcompileren.
  useLayoutEffect(() => {
    const aangemaakt: Mesh[] = [];
    const registreer = (id: string, wortel: Object3D | null | undefined) => {
      if (!wortel) return;
      const lijst = voegGloedToe(wortel, gloed.mat);
      aangemaakt.push(...lijst);
      gloeden.current.set(id, [...(gloeden.current.get(id) ?? []), ...lijst]);
    };
    const wereld = modellen.wereld;
    if (wereld) {
      for (const [naam, doel] of Object.entries(OBJECT_NAAR_DOEL)) {
        const knoop = wereld.getObjectByName(naam);
        if (!knoop) continue;
        registreer(doel, knoop);
        doelKnopen.current.set(doel, [...(doelKnopen.current.get(doel) ?? []), knoop]);
      }
      const kussen = wereld.getObjectByName(KUSSEN_NAAM);
      if (kussen) kussenBasis.current = { knoop: kussen, hoek: kussen.rotation[KUSSEN_AS] };
      const sokKnoop = wereld.getObjectByName(SOK_NAAM);
      if (sokKnoop) sokBasis.current = { knoop: sokKnoop, pos: sokKnoop.position.clone() };
    } else {
      for (const [id, mesh] of demoMeshes.current) {
        registreer(id, mesh);
        doelKnopen.current.set(id, [mesh]);
      }
    }
    for (const f of FIGUREN) registreer(f, lichamen.current[f]);
    const lijsten = gloeden.current;
    const knopen = doelKnopen.current;
    return () => {
      verwijderGloed(aangemaakt);
      lijsten.clear();
      knopen.clear();
    };
  }, [modellen, gloed]);

  // Waar staat het doel in de wereld? (Voor de handje, de tikzone en de camera.)
  function doelPositie(id: string, uit: Vector3): Vector3 | null {
    if ((FIGUREN as readonly string[]).includes(id)) {
      const w = besturing.weergave[id as FiguurId];
      return uit.set(w.pos[0], w.pos[1] + hoogte[id as FiguurId] * 0.6, w.pos[2]);
    }
    const knopen = doelKnopen.current.get(id);
    if (knopen) {
      const box = tmp.current.box.makeEmpty();
      for (const k of knopen) box.expandByObject(k);
      if (!box.isEmpty()) return box.getCenter(uit);
    }
    // Zonder object: het punt waar de figuur voor dit doel naartoe loopt.
    const punt = {
      kussen: punten.chaise,
      sok: punten.onderKussen,
      kast: punten.kastTop,
      maurice_plek: punten.mauricePlek,
      guirlande: punten.guirlandeTop,
      haakje: punten.haakje,
    }[id];
    const p = punt ? besturing.index.punten.get(punt) : undefined;
    return p ? uit.set(p.pos[0], p.pos[1] + 0.05, p.pos[2]) : null;
  }

  useFrame(({ camera, clock, size }, dtRuw) => {
    const dt = Math.min(dtRuw, 0.1);
    const nu = performance.now();
    besturing.update(dt, nu);
    const staat = store.getState();
    const puzzel = staat.puzzel;
    const beat = huidigeBeat(puzzel);
    const reduced = kleinerBewegen.current;
    const t = clock.elapsedTime;
    const perspectief = camera as PerspectiveCamera;
    const { a, b, c } = tmp.current;

    // Figuren: positie, richting, platheid, hupje en wiebelen uit de besturing.
    for (const f of FIGUREN) {
      const g = groepen.current[f];
      const w = besturing.weergave[f];
      if (g) {
        // Staan twee figuren op hetzelfde punt, dan schuift de volgende opzij (naar rechts in beeld).
        let n = 0;
        for (const andere of FIGUREN) {
          if (andere === f) break;
          const o = besturing.weergave[andere].pos;
          if (Math.hypot(o[0] - w.pos[0], o[1] - w.pos[1], o[2] - w.pos[2]) < 0.08) n += 1;
        }
        const schuif = schuiven.current[f];
        schuif.lerp(a.set(0, 0, 0).setX(n * (hoogte[f] + hoogte.maurice) * 0.45), reduced ? 1 : 1 - Math.exp(-dt * 6));
        b.setFromMatrixColumn(perspectiefRechts(perspectief), 0).setY(0).normalize().multiplyScalar(schuif.x);
        g.position.set(w.pos[0] + b.x, w.pos[1], w.pos[2] + b.z);
        g.rotation.y = w.hoek;
        g.scale.y = w.platheid;
      }
      const lichaam = lichamen.current[f];
      if (lichaam) {
        const hup = HUP[f];
        lichaam.position.y = w.loopt && !reduced ? Math.abs(Math.sin(w.loopTijd * hup.frequentie)) * hup.hoogte : 0;
        lichaam.rotation.z = staat.hint === f && !reduced ? Math.sin(t * 14) * 0.2 : 0;
      }
      const ring = ringen.current[f];
      if (ring) ring.visible = staat.actief === f && puzzel.fase === "nacht";
    }

    // Gloed: alleen het doel van deze beat, en niet terwijl iemand loopt.
    const ids = new Set(!staat.bezig && puzzel.fase === "nacht" ? gloeiIds(beat) : []);
    const hint = staat.hint !== null;
    const puls = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(t * (hint ? 8 : 4));
    const px = (hint ? GLOED_PX_HINT : GLOED_PX) * (reduced ? 1 : 0.8 + 0.4 * puls);
    gloed.uniformen.uDikte.value = (px * 2) / size.height;
    gloed.uniformen.uAspect.value = size.width / size.height;
    gloed.mat.opacity = hint ? 0.75 + 0.25 * puls : 0.55 + 0.3 * puls;
    for (const [id, lijst] of gloeden.current) {
      const aan = voorcompileren.current || ids.has(id);
      for (const g of lijst) g.visible = aan;
    }

    // Tikmarkering op de grond: ring die uitdijt en vervaagt.
    const m = markering.current;
    const mk = besturing.markering;
    if (m && markeringMat.current) {
      const leeftijd = mk ? (nu - mk.t0) / 700 : 2;
      m.visible = !!mk && leeftijd < 1;
      if (mk && leeftijd < 1) {
        m.position.set(mk.pos[0], mk.pos[1] + 0.01, mk.pos[2]);
        m.scale.setScalar(0.5 + leeftijd * 1.5);
        markeringMat.current.opacity = 1 - leeftijd;
        markeringMat.current.color.set(mk.onmogelijk ? "#ffb0a0" : "#ffffff");
      }
    }

    // Het sokje volgt degene die het draagt. Zonder positie: het blijft waar het ligt.
    const v = puzzel.vlaggen;
    const P = puzzel.punten;
    const pn = besturing.index.punten;
    let sokPos: Vec3 | null = null;
    if (v.sok_opgehangen) {
      const h = pn.get(P.haakje)!.pos;
      sokPos = [h[0], h[1] - 0.04, h[2]];
    } else if (v.wolleke_op_kast) sokPos = boven(besturing.weergave.wolleke.pos, hoogte.wolleke);
    else if (v.sok_aan_kast) {
      const k = pn.get(P.kastVoet)!.pos;
      sokPos = [k[0], k[1] + 0.03, k[2]];
    } else if (v.sok_bij_rudy) sokPos = boven(besturing.weergave.rudy.pos, hoogte.rudy);
    else if (v.sok_gevonden) sokPos = boven(besturing.weergave.wolleke.pos, hoogte.wolleke);
    const sokGlb = sokBasis.current;
    if (sokGlb) {
      if (sokPos && sokGlb.knoop.parent) {
        sokGlb.knoop.position.copy(sokGlb.knoop.parent.worldToLocal(a.set(sokPos[0], sokPos[1], sokPos[2])));
      } else if (!sokPos) {
        sokGlb.knoop.position.copy(sokGlb.pos);
      }
    } else if (sok.current) {
      sok.current.visible = !!sokPos;
      if (sokPos) sok.current.position.set(sokPos[0], sokPos[1], sokPos[2]);
    }

    // Het kussen kantelt open rond zijn pivot (achterrand).
    const kussen = kussenBasis.current;
    if (kussen) {
      const doelHoek = kussen.hoek + (v.kussen_open ? KUSSEN_KANTEL : 0);
      const huidig = kussen.knoop.rotation[KUSSEN_AS];
      const stap = reduced ? 1 : 1 - Math.exp(-dt * 6);
      kussen.knoop.rotation[KUSSEN_AS] = huidig + (doelHoek - huidig) * stap;
    }

    // Ochtend: het licht wordt warmer.
    const warmDoel = puzzel.fase === "ochtend" || puzzel.fase === "foto" ? 1 : 0;
    warmte.current += (warmDoel - warmte.current) * (reduced ? 1 : 1 - Math.exp(-dt * 1.2));
    ambient.current?.color.lerpColors(KOEL, WARM, warmte.current);
    zon.current?.color.lerpColors(KOEL, WARM, warmte.current);
    (scene.background as Color | null)?.lerpColors(NACHT, OCHTEND, warmte.current);

    // Camera: de camera van deze beat (of van de intro-tijdlijn), zachte overgang,
    // horizontale fov constant. Bij verminderde beweging een harde cut.
    const naam: CameraNaam =
      puzzel.fase === "intro"
        ? introStand(besturing.introTijd() ?? 0).camera
        : puzzel.fase === "ochtend"
          ? slotCamera(besturing.ochtendTijd())
          : (beat.camera ?? "p1_kussen");
    const stand = cameras.beats[naam];
    const toestand = cam.current;
    const bs = basis.current;
    if (toestand.naam !== naam) {
      const eerste = toestand.naam === "";
      toestand.van.pos.copy(eerste ? a.set(...stand.pos) : bs.pos);
      toestand.van.doel.copy(eerste ? b.set(...stand.doel) : bs.doel);
      toestand.van.fov = eerste ? stand.fovH : bs.fov;
      toestand.naam = naam;
      toestand.t = eerste || reduced ? 1 : 0;
      toestand.duur = naam.startsWith("intro_") ? OVERGANG_INTRO_S : OVERGANG_S;
    }
    toestand.t = Math.min(1, toestand.t + dt / toestand.duur);
    besturing.status.camT = toestand.t;
    const e = gladstrijken(toestand.t);
    bs.pos.lerpVectors(toestand.van.pos, a.set(...stand.pos), e);
    bs.doel.lerpVectors(toestand.van.doel, b.set(...stand.doel), e);
    bs.fov = toestand.van.fov + (stand.fovH - toestand.van.fov) * e;
    const ov = besturing.camOverride.huidig;
    if (ov) {
      bs.pos.set(...ov.pos);
      bs.doel.set(...ov.doel);
      bs.fov = ov.fovH;
    }
    const fovV = verticaleFov(bs.fov, perspectief.aspect);

    // Volgcamera: zelfde kijkrichting, positie en doel schuiven mee met de figuur
    // die loopt, op een afstand waarop ze
    // minstens 15% van de beeldhoogte vult.
    const mover =
      puzzel.fase !== "nacht"
        ? null
        : beat.figuur && besturing.beweegt(beat.figuur)
          ? beat.figuur
          : besturing.beweegt(staat.actief)
            ? staat.actief
            : null;
    const f = tmp.current.f;
    let focusHoogte = 0;
    let heeftFocus = false;
    if (!mover) volgt.current = false;
    else if (beat.volg) volgt.current = true;
    else if (!volgt.current) {
      const w = besturing.weergave[mover];
      c.set(w.pos[0], w.pos[1] + hoogte[mover] / 2, w.pos[2]).project(perspectief);
      if (Math.abs(c.x) > 0.9 || Math.abs(c.y) > 0.9 || c.z > 1) volgt.current = true;
    }
    if (volgt.current && mover) {
      const w = besturing.weergave[mover];
      f.set(w.pos[0], w.pos[1] + hoogte[mover] / 2, w.pos[2]); // figuurmidden
      focusHoogte = hoogte[mover];
      heeftFocus = true;
    }
    const offs = volgOffset.current;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3);
    if (heeftFocus) {
      a.subVectors(bs.doel, bs.pos);
      const afstand0 = a.length();
      a.normalize(); // kijkrichting van de beatcamera
      const afstand = Math.min(afstand0, maxAfstandVoorFiguur(focusHoogte, fovV));
      // Gewenste positie en doel, als verschil met de beatcamera.
      tmp.current.d.copy(f).addScaledVector(a, -afstand).sub(bs.pos);
      offs.pos.lerp(tmp.current.d, k);
      tmp.current.d.copy(f).sub(bs.doel);
      offs.doel.lerp(tmp.current.d, k);
    } else {
      offs.pos.lerp(a.set(0, 0, 0), k);
      offs.doel.lerp(a.set(0, 0, 0), k);
    }
    perspectief.position.copy(bs.pos).add(offs.pos);
    perspectief.lookAt(a.copy(bs.doel).add(offs.doel));
    if (Math.abs(perspectief.fov - fovV) > 0.001) {
      perspectief.fov = fovV;
      perspectief.updateProjectionMatrix();
    }

    // Het doel op het scherm (css-px): de ruime tikzone en het handje.
    perspectief.updateMatrixWorld();
    const doelId = beat.doel?.id;
    const hand = handje.current;
    const w = doelId ? doelPositie(doelId, a) : null;
    if (w) {
      if (hand) hand.position.copy(w);
      const ndc = c.copy(w).project(perspectief);
      const breed = gl.domElement.clientWidth;
      const hoog = gl.domElement.clientHeight;
      besturing.scherm.doel = ndc.z < 1 ? { x: (ndc.x * 0.5 + 0.5) * breed, y: (-ndc.y * 0.5 + 0.5) * hoog } : null;
    } else {
      besturing.scherm.doel = null;
    }
  });

  // Meting voor de rooktest: waar staat een figuur of doel op het scherm?
  useEffect(() => {
    const box = new Box3();
    const hoek = new Vector3();
    const punt = new Vector3();
    const rc = new Raycaster();
    besturing.registreerMeter((wie) => {
      const isFiguur = (FIGUREN as readonly string[]).includes(wie);
      const wortels = isFiguur ? [lichamen.current[wie as FiguurId]] : doelKnopen.current.get(wie);
      if (!wortels || wortels.some((x) => !x)) return null;
      hoofdCamera.updateMatrixWorld();
      box.makeEmpty();
      for (const x of wortels) box.expandByObject(x!);
      if (box.isEmpty()) return null;
      const W = gl.domElement.clientWidth;
      const H = gl.domElement.clientHeight;
      const bruikbaarW = W - 84; // de HUD-kolom rechts telt niet mee
      let binnen = true;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let k = 0; k < 8; k++) {
        hoek.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(hoofdCamera);
        const px = (hoek.x * 0.5 + 0.5) * W;
        const py = (-hoek.y * 0.5 + 0.5) * H;
        if (hoek.z > 1 || px < 0 || px > bruikbaarW || py < 0 || py > H) binnen = false;
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
      }
      box.getCenter(punt);
      const m = punt.clone().project(hoofdCamera);
      const mx = (m.x * 0.5 + 0.5) * W;
      const my = (-m.y * 0.5 + 0.5) * H;
      const middenBinnen = m.z < 1 && mx >= 0 && mx <= bruikbaarW && my >= 0 && my <= H;
      // Zichtbaar: een straal van de camera naar het midden (of vier punten rond het midden) raakt eerst het ding zelf.
      const maat = box.getSize(new Vector3());
      const samples = [[0, 0, 0], [0.3, 0, 0], [-0.3, 0, 0], [0, 0.3, 0], [0, -0.3, 0]].map(([x, y, z]) =>
        new Vector3(punt.x + x * maat.x, punt.y + y * maat.y, punt.z + z * maat.z),
      );
      let zichtbaar = false;
      for (const doel of samples) {
        const dir = doel.clone().sub(hoofdCamera.position);
        const afstand = dir.length();
        rc.set(hoofdCamera.position, dir.normalize());
        rc.far = afstand + 0.5;
        for (const h of rc.intersectObjects(scene.children, true)) {
          const o = h.object;
          if (o.userData.isGloed || o.userData.geenZicht) continue;
          let van = false;
          for (let p: Object3D | null = o; p; p = p.parent) if (wortels.includes(p as Group)) van = true;
          zichtbaar = van || h.distance >= afstand - 0.05;
          break;
        }
        if (zichtbaar) break;
      }
      return { binnen, middenBinnen, hoogteFractie: (maxY - minY) / H, zichtbaar, midden: [punt.x, punt.y, punt.z] as Vec3 };
    });
  }, [besturing, gl, scene, hoofdCamera]);

  // Tikken: één eigen afhandeling voor het hele canvas (raycast), geen R3F-events.
  useEffect(() => {
    const el = gl.domElement;
    const ndc = new Vector2();
    function opKlik(ev: MouseEvent) {
      const staat = store.getState();
      const fase = staat.puzzel.fase;
      if (fase === "intro") {
        besturing.slaIntroOver();
        return;
      }
      if (fase !== "nacht") return;

      const rect = el.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const beat = huidigeBeat(staat.puzzel);
      const doelId = beat.doel?.id;
      const gloeit = new Set(gloeiIds(beat));

      ndc.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, hoofdCamera);
      const treffers = raycaster.intersectObjects(scene.children, true);

      let punt: Vec3 | undefined;
      let voorwerp: string | undefined;
      let figuur: FiguurId | undefined;
      for (const h of treffers) {
        if (h.object.userData.isGloed || h.object.userData.geenTik) continue;
        const f = figuurNaam(h.object);
        const n = voorwerpNaam(h.object);
        punt ??= [h.point.x, h.point.y, h.point.z];
        if (f && !figuur) figuur = f;
        if (n && !voorwerp) voorwerp = OBJECT_NAAR_DOEL[n];
        if (demoDoel(h.object) && !voorwerp) voorwerp = demoDoel(h.object);
      }

      // 1. De ruime tikzone om het gloeiende doel, of het doel zelf geraakt.
      const d = besturing.scherm.doel;
      const inZone = !!d && Math.hypot(d.x - x, d.y - y) <= TIKZONE_PX;
      if (doelId && (inZone || (voorwerp && gloeit.has(voorwerp)) || (figuur && gloeit.has(figuur)))) {
        besturing.tikDoel(doelId, punt);
        return;
      }
      // 2. Een andere figuur: die wordt de actieve.
      if (figuur) {
        besturing.kies(figuur);
        return;
      }
      // 3. Een voorwerp dat nu niet kan, of niets: 🤔.
      if (voorwerp || !punt) {
        besturing.onmogelijk(punt);
        return;
      }
      // 4. De vloer: de actieve figuur loopt erheen.
      besturing.tikVloer(punt);
    }
    el.addEventListener("click", opKlik);
    return () => el.removeEventListener("click", opKlik);
  }, [gl, scene, hoofdCamera, besturing, store, raycaster]);

  const echteWereld = !!modellen.wereld;

  return (
    <>
      <color attach="background" args={["#0b0f1a"]} />
      <ambientLight ref={ambient} intensity={1.1} />
      <directionalLight ref={zon} position={[2, 4, 3]} intensity={1.6} />

      {/* Demo-vloer: tikken = loop erheen. In de echte wereld zit de vloer in wereld.glb. */}
      {!echteWereld && (
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[DEMO_VLOER.breedte * 1.5, DEMO_VLOER.diepte * 1.5]} />
          <meshStandardMaterial color="#1b2236" />
        </mesh>
      )}

      {modellen.wereld ? (
        <primitive object={modellen.wereld} />
      ) : (
        DEMO_DOZEN.map((d) => (
          <mesh
            key={d.id}
            name={d.interactief ? `demo:${d.interactief}` : d.id}
            position={d.pos}
            ref={(m) => {
              if (m && d.interactief) demoMeshes.current.set(d.interactief, m);
            }}
          >
            <boxGeometry args={d.maat} />
            <meshStandardMaterial color={d.kleur} />
          </mesh>
        ))
      )}

      {FIGUREN.map((f) => (
        <group key={f} userData={{ figuur: f }} ref={(g) => { groepen.current[f] = g; }}>
          <group ref={(g) => { lichamen.current[f] = g; }}>
            <FiguurModel figuur={f} hoogte={hoogte[f]} model={modellen.figuren[f]} />
          </group>
          {/* Onzichtbare, ruimere tikzone */}
          <mesh position={[0, hoogte[f] / 2, 0]} userData={{ geenGloed: true, geenZicht: true }}>
            <sphereGeometry args={[Math.max(0.1, hoogte[f] * 0.6), 8, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Witte ring op de grond onder de actieve figuur */}
          <mesh
            ref={(m) => { ringen.current[f] = m; }}
            rotation-x={-Math.PI / 2}
            position={[0, 0.004, 0]}
            visible={false}
            raycast={geenRaycast}
            userData={{ geenGloed: true, geenTik: true, geenZicht: true }}
          >
            <ringGeometry args={[Math.max(0.05, hoogte[f] * 0.5), Math.max(0.05, hoogte[f] * 0.5) + Math.max(0.008, hoogte[f] * 0.08), 28]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <Html position={[0, hoogte[f] + 0.09, 0]} center style={{ pointerEvents: "none" }}>
            <Ballon store={store} figuur={f} />
          </Html>
        </group>
      ))}

      <mesh ref={sok} visible={false} raycast={geenRaycast} userData={{ geenGloed: true, geenTik: true, geenZicht: true }}>
        <boxGeometry args={[0.04, 0.07, 0.03]} />
        <meshStandardMaterial color="#e5484d" emissive={new Color("#e5484d")} emissiveIntensity={0.3} />
      </mesh>

      <mesh ref={markering} rotation-x={-Math.PI / 2} visible={false} raycast={geenRaycast} userData={{ geenGloed: true, geenTik: true, geenZicht: true }}>
        <ringGeometry args={[0.05, 0.065, 28]} />
        <meshBasicMaterial ref={markeringMat} color="#ffffff" transparent depthWrite={false} />
      </mesh>

      <group ref={handje}>
        <Html center style={{ pointerEvents: "none" }}>
          <Handje store={store} />
        </Html>
      </group>

      <Voorcompileren onVoortgang={onVoortgang} onKlaar={onKlaar} gereed={() => { voorcompileren.current = false; }} />
    </>
  );
}

// Demo-dozen hebben de naam "demo:<doel>".
function demoDoel(object: Object3D): string | undefined {
  return object.name.startsWith("demo:") ? object.name.slice(5) : undefined;
}

// Een figuur: het echte model (geschaald naar haar hoogte, voeten op de grond) of een placeholder.
function FiguurModel({ figuur, hoogte, model }: { figuur: FiguurId; hoogte: number; model?: Object3D }) {
  const pas = useMemo(() => {
    if (!model) return null;
    const box = new Box3().setFromObject(model);
    const maat = box.getSize(new Vector3());
    if (!(maat.y > 0)) return null;
    const s = hoogte / maat.y;
    const midden = box.getCenter(new Vector3());
    return { s, pos: [-midden.x * s, -box.min.y * s, -midden.z * s] as Vec3 };
  }, [model, hoogte]);
  if (model && pas) {
    return (
      <group scale={pas.s} position={[...pas.pos]}>
        <primitive object={model} />
      </group>
    );
  }
  return <Placeholder figuur={figuur} hoogte={hoogte} />;
}

// Compileert alle shaders vóór het laadscherm verdwijnt, zodat er geen haperingen
// komen bij het eerste gebruik van een materiaal. Gloedmeshes staan hier nog aan,
// zodat hun shader meegaat; daarna gaan ze uit.
function Voorcompileren({
  onVoortgang,
  onKlaar,
  gereed,
}: {
  onVoortgang: (f: number) => void;
  onKlaar: () => void;
  gereed: () => void;
}) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let weg = false;
    onVoortgang(0.9);
    Promise.resolve(gl.compileAsync(scene, camera))
      .catch(() => gl.compile(scene, camera))
      .then(() => {
        if (weg) return;
        gereed();
        onVoortgang(1);
        onKlaar();
      });
    return () => {
      weg = true;
    };
  }, [gl, scene, camera, onVoortgang, onKlaar, gereed]);
  return null;
}

function Ballon({ store, figuur }: { store: SpelStore; figuur: FiguurId }) {
  const emoji = useStore(store, (s) => {
    if (s.tijdelijk?.figuur === figuur) return s.tijdelijk.emoji;
    if (s.puzzel.fase === "intro") return introStandVanStap(s.introStap).ballonnen[figuur] ?? "";
    const b = huidigeBeat(s.puzzel).ballon;
    return b?.figuur === figuur ? b.emoji : "";
  });
  if (!emoji) return null;
  return <div className={styles.ballon}>{emoji}</div>;
}

// Handje bij het allereerste doel en bij elke hint: een geanimeerde tik.
function Handje({ store }: { store: SpelStore }) {
  const toon = useStore(store, (s) => {
    const b = huidigeBeat(s.puzzel);
    if (!b.doel || s.bezig || s.puzzel.fase !== "nacht") return false;
    return s.hint !== null || (s.eersteHandje && b.naam === "p1_kussen");
  });
  if (!toon) return null;
  return (
    <div className={styles.handje} aria-hidden="true">
      <svg viewBox="0 0 32 40" width="40" height="50">
        <path
          d="M12 4a3 3 0 0 1 6 0v14l3-1.2a3 3 0 0 1 4 2.8l-.4 7.4c-.2 3-2.2 5.6-5.2 7.2L16 36l-7-4c-2-1.5-3-2.8-4-5l-2-5a2.8 2.8 0 0 1 4.8-2.6L10 21Z"
          fill="#fff"
          stroke="#222"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
