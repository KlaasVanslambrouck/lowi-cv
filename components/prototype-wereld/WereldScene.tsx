"use client";

// PROTOTYPE fase 0 — wegwerpcode. Een ruwe pop-up-wereld om gevoel,
// navigatie en kleur te testen. Geen echte modellen: enkel blokken.

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import { PLEKKEN, type Plek, type PlekId } from "./plekken";

export interface WereldInvoer {
  // Scroll in "stops": 0 = boek dicht, 1 = overzicht, 2..7 = plekken.
  voortgang: RefObject<number>;
  // Doelrotatie van de wereld rond de y-as, gezet door slepen.
  draai: RefObject<number>;
}

interface Props {
  invoer: WereldInvoer;
  nacht: boolean;
  kleur: boolean;
  actief: PlekId | null;
  onKies: (id: PlekId) => void;
  onKlaar: () => void;
}

const INKT = "#1d3f4e";
const GRIJS = "#bdb6a6";
const PAPIER_DAG = new THREE.Color("#f4ecda");
const PAPIER_NACHT = new THREE.Color("#102d38");

interface Materialen {
  verloop: THREE.DataTexture;
  raamRef: RefObject<THREE.MeshToonMaterial>;
  kleur: boolean;
}
const MateriaalContext = createContext<Materialen | null>(null);
function useMaterialen() {
  const m = useContext(MateriaalContext);
  if (!m) throw new Error("MateriaalContext ontbreekt");
  return m;
}

function smooth(t: number) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

// ── Bouwstenen ────────────────────────────────────────────────────────────

type Geo =
  | { box: [number, number, number] }
  | { cyl: [number, number, number, number?] }
  | { cone: [number, number, number] }
  | { bol: number }
  | { capsule: [number, number] }
  | { torus: [number, number] };

function Geometrie({ geo }: { geo: Geo }) {
  if ("box" in geo) return <boxGeometry args={geo.box} />;
  if ("cyl" in geo) return <cylinderGeometry args={[geo.cyl[0], geo.cyl[1], geo.cyl[2], geo.cyl[3] ?? 16]} />;
  if ("cone" in geo) return <coneGeometry args={geo.cone} />;
  if ("bol" in geo) return <sphereGeometry args={[geo.bol, 20, 14]} />;
  if ("capsule" in geo) return <capsuleGeometry args={[geo.capsule[0], geo.capsule[1], 6, 12]} />;
  return <torusGeometry args={[geo.torus[0], geo.torus[1], 8, 16]} />;
}

function Blok({
  geo,
  kleur,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  lijn = 0.045,
  accent = true,
}: {
  geo: Geo;
  kleur: string;
  pos?: [number, number, number];
  rot?: [number, number, number];
  lijn?: number;
  accent?: boolean; // false = kleur blijft ook in grijsmodus
}) {
  const m = useMaterialen();
  const kleurNu = accent && !m.kleur ? GRIJS : kleur;
  return (
    <mesh position={pos} rotation={rot}>
      <Geometrie geo={geo} />
      <meshToonMaterial color={kleurNu} gradientMap={m.verloop} />
      {lijn > 0 && <Outlines thickness={lijn} color={INKT} />}
    </mesh>
  );
}

function Raam({ pos, maat = [0.16, 0.18, 0.02] }: { pos: [number, number, number]; maat?: [number, number, number] }) {
  const m = useMaterialen();
  return (
    <mesh position={pos} material={m.raamRef.current}>
      <boxGeometry args={maat} />
    </mesh>
  );
}

// ── De zes plekken als grijze blokken ─────────────────────────────────────

function PlekVorm({ plek }: { plek: Plek }) {
  const k = plek.kleur;
  switch (plek.id) {
    case "jij":
      return (
        <>
          <Blok geo={{ box: [1.0, 0.08, 0.55] }} kleur={k} pos={[0, 0.5, 0]} />
          <Blok geo={{ box: [0.08, 0.46, 0.08] }} kleur="#8a7a5c" accent={false} pos={[-0.42, 0.23, -0.2]} />
          <Blok geo={{ box: [0.08, 0.46, 0.08] }} kleur="#8a7a5c" accent={false} pos={[0.42, 0.23, -0.2]} />
          <Blok geo={{ box: [0.08, 0.46, 0.08] }} kleur="#8a7a5c" accent={false} pos={[-0.42, 0.23, 0.2]} />
          <Blok geo={{ box: [0.08, 0.46, 0.08] }} kleur="#8a7a5c" accent={false} pos={[0.42, 0.23, 0.2]} />
          <Blok geo={{ box: [0.32, 0.22, 0.03] }} kleur={INKT} accent={false} pos={[0, 0.66, -0.12]} lijn={0} />
          <Blok geo={{ capsule: [0.16, 0.4] }} kleur="#f4ecda" accent={false} pos={[0, 0.5, 0.5]} />
          <Blok geo={{ bol: 0.15 }} kleur="#f4ecda" accent={false} pos={[0, 0.98, 0.5]} />
        </>
      );
    case "lowi":
      return (
        <>
          <Blok geo={{ box: [1.1, 0.6, 0.8] }} kleur={k} pos={[0, 0.3, 0]} />
          <Blok geo={{ cone: [0.82, 0.5, 4] }} kleur="#dff0e0" accent={false} pos={[0, 0.85, 0]} rot={[0, Math.PI / 4, 0]} />
          <Raam pos={[-0.25, 0.32, 0.41]} />
          <Raam pos={[0.25, 0.32, 0.41]} />
          <Blok geo={{ bol: 0.26 }} kleur="#a8d5a0" accent={false} pos={[0.85, 0.26, 0.25]} />
        </>
      );
    case "nidus":
      return (
        <>
          <Blok geo={{ box: [0.8, 0.7, 0.8] }} kleur={k} pos={[0, 0.35, 0]} />
          <Blok geo={{ cone: [0.68, 0.55, 4] }} kleur={INKT} accent={false} pos={[0, 0.97, 0]} rot={[0, Math.PI / 4, 0]} />
          <Raam pos={[0, 0.42, 0.41]} />
          <Blok geo={{ torus: [0.28, 0.07] }} kleur="#b88a4a" accent={false} pos={[0.7, 0.1, 0.2]} rot={[Math.PI / 2, 0, 0]} />
        </>
      );
    case "cases":
      return (
        <>
          <Blok geo={{ box: [1.3, 0.55, 0.8] }} kleur={k} pos={[0, 0.275, 0]} />
          {[-0.42, 0, 0.42].map((x) => (
            <Blok key={x} geo={{ box: [0.42, 0.06, 0.82] }} kleur={INKT} accent={false} pos={[x, 0.66, 0]} rot={[0, 0, 0.45]} />
          ))}
          <Raam pos={[-0.35, 0.3, 0.41]} />
          <Raam pos={[0.35, 0.3, 0.41]} />
        </>
      );
    case "ai":
      return (
        <>
          <Blok geo={{ box: [0.9, 0.6, 0.9] }} kleur={k} pos={[0, 0.3, 0]} />
          <Blok geo={{ cyl: [0.1, 0.12, 0.6] }} kleur={INKT} accent={false} pos={[0.28, 0.85, -0.2]} />
          <Blok geo={{ torus: [0.24, 0.07] }} kleur="#f0b233" accent={false} pos={[0, 0.88, 0.1]} />
          <Raam pos={[-0.2, 0.32, 0.46]} />
          <Raam pos={[0.2, 0.32, 0.46]} />
        </>
      );
    case "contact":
      return (
        <>
          <Blok geo={{ box: [0.08, 0.6, 0.08] }} kleur="#8a7a5c" accent={false} pos={[0, 0.3, 0]} />
          <Blok geo={{ cyl: [0.24, 0.24, 0.55] }} kleur={k} pos={[0, 0.75, 0]} rot={[Math.PI / 2, 0, 0]} />
          <Blok geo={{ box: [0.04, 0.3, 0.04] }} kleur="#c9461f" accent={false} pos={[0.27, 0.9, 0.1]} />
          <Blok geo={{ box: [0.16, 0.1, 0.02] }} kleur="#c9461f" accent={false} pos={[0.35, 1.0, 0.1]} lijn={0} />
        </>
      );
  }
}

function PlekObject({
  plek,
  index,
  openRef,
  actief,
  onKies,
}: {
  plek: Plek;
  index: number;
  openRef: RefObject<number>;
  actief: boolean;
  onKies: (id: PlekId) => void;
}) {
  const scharnierRef = useRef<THREE.Group>(null);
  const hoverRef = useRef(false);

  useFrame((_, dt) => {
    const g = scharnierRef.current;
    if (!g) return;
    // Pop-up: elke plek klapt na de vorige recht, als in een pop-upboek.
    const o = smooth((openRef.current - 0.25 - index * 0.07) / 0.45);
    g.rotation.x = -(Math.PI / 2) * (1 - o);
    const doel = Math.max(0.001, o) * (hoverRef.current || actief ? 1.08 : 1);
    const s = THREE.MathUtils.damp(g.scale.y, doel, 12, dt);
    g.scale.setScalar(s);
    g.visible = o > 0.001;
  });

  const kies = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 8) return; // dit was slepen, geen tik
    onKies(plek.id);
  };

  return (
    <group position={[plek.pos[0], 0.12, plek.pos[1]]}>
      <group
        ref={scharnierRef}
        onClick={kies}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverRef.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hoverRef.current = false;
          document.body.style.cursor = "";
        }}
      >
        <PlekVorm plek={plek} />
      </group>
    </group>
  );
}

// ── Boek, tafel, lucht ────────────────────────────────────────────────────

function Boek({ openRef }: { openRef: RefObject<number> }) {
  const linkerHelftRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!linkerHelftRef.current) return;
    const o = smooth(openRef.current / 0.6);
    linkerHelftRef.current.rotation.z = -Math.PI * (1 - o);
  });
  const kaft = "#256f7b";
  const blad = "#faf4e6";
  return (
    <group>
      {/* rechterhelft ligt plat */}
      <Blok geo={{ box: [4.1, 0.04, 5.7] }} kleur={kaft} accent={false} pos={[2.05, 0.0, 0]} lijn={0.02} />
      <Blok geo={{ box: [4, 0.1, 5.6] }} kleur={blad} accent={false} pos={[2.0, 0.07, 0]} lijn={0.02} />
      {/* linkerhelft draait rond de rug */}
      <group ref={linkerHelftRef} position={[0, 0.13, 0]}>
        <Blok geo={{ box: [4.1, 0.04, 5.7] }} kleur={kaft} accent={false} pos={[-2.05, -0.13, 0]} lijn={0.02} />
        <Blok geo={{ box: [4, 0.1, 5.6] }} kleur={blad} accent={false} pos={[-2.0, -0.06, 0]} lijn={0.02} />
        {/* etiket en elastiek: zitten aan de buitenkant, dus zichtbaar als het boek dicht is */}
        <Blok geo={{ box: [2.2, 0.02, 1.1] }} kleur="#f0b233" accent={false} pos={[-2.1, -0.16, -0.9]} lijn={0.02} />
        <Blok geo={{ box: [1.5, 0.02, 0.12] }} kleur={INKT} accent={false} pos={[-2.1, -0.175, -0.75]} lijn={0} />
        <Blok geo={{ box: [1.1, 0.02, 0.12] }} kleur={INKT} accent={false} pos={[-2.3, -0.175, -1.05]} lijn={0} />
        <Blok geo={{ box: [0.1, 0.02, 5.72] }} kleur="#c9461f" accent={false} pos={[-3.4, -0.165, 0]} lijn={0} />
      </group>
      {/* rug */}
      <Blok geo={{ cyl: [0.06, 0.06, 5.7, 8] }} kleur={kaft} accent={false} pos={[0, 0.06, 0]} rot={[Math.PI / 2, 0, 0]} lijn={0} />
    </group>
  );
}

function Sterren({ nachtRef }: { nachtRef: RefObject<number> }) {
  const matRef = useRef<THREE.PointsMaterial>(null);
  const geo = useMemo(() => {
    const n = 500;
    const p = new Float32Array(n * 3);
    // Deterministische spreiding (geen Math.random in render).
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618034) % 1;
      const v = ((i * 0.414214) % 1) * 0.45 + 0.08;
      const th = u * Math.PI * 2;
      const ph = Math.acos(1 - v);
      const r = 40;
      p[i * 3] = r * Math.sin(ph) * Math.cos(th);
      p[i * 3 + 1] = r * Math.cos(ph);
      p[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useFrame(() => {
    if (matRef.current) matRef.current.opacity = nachtRef.current;
  });
  return (
    <points geometry={geo}>
      <pointsMaterial ref={matRef} color="#f4ecda" size={0.18} sizeAttenuation transparent opacity={0} depthWrite={false} />
    </points>
  );
}

// ── Camera, licht en wereld ───────────────────────────────────────────────

const OFFSET_PLEK = new THREE.Vector3(0, 2.7, 4.1);
const OFFSET_ACTIEF = new THREE.Vector3(0, 2.0, 3.2);
const TAFEL_DAG = new THREE.Color("#e3d3b0");
const TAFEL_NACHT = new THREE.Color("#1f4553");

function Regie({
  invoer,
  nacht,
  actief,
  wereldRef,
  openRef,
  nachtRef,
  tafelRef,
}: {
  invoer: WereldInvoer;
  nacht: boolean;
  actief: PlekId | null;
  wereldRef: RefObject<THREE.Group | null>;
  openRef: RefObject<number>;
  nachtRef: RefObject<number>;
  tafelRef: RefObject<THREE.MeshToonMaterial | null>;
}) {
  const { size, get } = useThree();
  const klein = size.width < 768;
  // Alle three-objecten die per frame veranderen, zitten in één ref.
  const werkRef = useRef({
    doelPos: new THREE.Vector3(),
    doelKijk: new THREE.Vector3(),
    kijk: new THREE.Vector3(),
    tmpA: new THREE.Vector3(),
    tmpB: new THREE.Vector3(),
    achtergrond: PAPIER_DAG.clone(),
  });
  const ambRef = useRef<THREE.AmbientLight>(null);
  const zonRef = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    get().scene.background = werkRef.current.achtergrond;
  }, [get]);

  // Schuif het beeld opzij zodat de HTML-kaart er niet over valt:
  // desktop → wereld naar rechts, mobiel → wereld naar boven.
  useEffect(() => {
    const cam = get().camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = size;
    if (klein) cam.setViewOffset(w, h, 0, h * 0.16, w, h);
    else cam.setViewOffset(w, h, -w * 0.17, 0, w, h);
    cam.fov = klein ? 50 : 40;
    cam.updateProjectionMatrix();
  }, [get, size, klein]);

  useFrame(({ camera }, dt) => {
    const w = wereldRef.current;
    if (!w) return;
    const { doelPos, doelKijk, kijk, tmpA, tmpB, achtergrond } = werkRef.current;
    const v = invoer.voortgang.current;
    const afstand = klein ? 1.35 : 1;
    // Portret: het hele boek moet in de breedte passen.
    const aspect = size.width / size.height;
    const totaal = aspect < 1 ? Math.min(2.4, Math.max(1.3, 0.85 / aspect)) : 1;

    // Camera-stop i in wereldcoördinaten.
    const stop = (i: number, pos: THREE.Vector3, doel: THREE.Vector3) => {
      if (i <= 0) {
        doel.set(1.6, 0, 0);
        pos.set(1.6, 6.5 * totaal, 6.5 * totaal);
      } else if (i === 1) {
        doel.set(0, 0, 0);
        pos.set(0, 7.2 * totaal, 7.6 * totaal);
      } else {
        const plek = PLEKKEN[Math.min(PLEKKEN.length - 1, i - 2)];
        doel.set(plek.pos[0], 0.55, plek.pos[1]);
        w.localToWorld(doel);
        pos.copy(doel).addScaledVector(OFFSET_PLEK, afstand);
      }
    };

    // Wereld draaien richting de sleep-doelrotatie.
    w.rotation.y = THREE.MathUtils.damp(w.rotation.y, invoer.draai.current, 6, dt);
    w.updateMatrixWorld();

    // Boek opent tussen stop 0 en 1.
    openRef.current = THREE.MathUtils.damp(openRef.current, Math.min(1, Math.max(0, v)), 8, dt);

    // Dag ↔ nacht laten overvloeien.
    nachtRef.current = THREE.MathUtils.damp(nachtRef.current, nacht ? 1 : 0, 3, dt);
    const n = nachtRef.current;
    achtergrond.copy(PAPIER_DAG).lerp(PAPIER_NACHT, n);
    tafelRef.current?.color.copy(TAFEL_DAG).lerp(TAFEL_NACHT, n);
    if (ambRef.current) {
      ambRef.current.intensity = THREE.MathUtils.lerp(1.1, 0.55, n);
      ambRef.current.color.setRGB(1 - n * 0.35, 0.96 - n * 0.22, 0.9 - n * 0.02);
    }
    if (zonRef.current) {
      zonRef.current.intensity = THREE.MathUtils.lerp(2.2, 0.9, n);
      zonRef.current.color.setRGB(1 - n * 0.3, 0.95 - n * 0.12, 0.85 + n * 0.15);
    }

    // Camera: actieve plek wint van de scroll-tour.
    if (actief) {
      const plek = PLEKKEN.find((p) => p.id === actief)!;
      doelKijk.set(plek.pos[0], 0.55, plek.pos[1]);
      w.localToWorld(doelKijk);
      doelPos.copy(doelKijk).addScaledVector(OFFSET_ACTIEF, klein ? 1.3 : 1);
    } else {
      const a = Math.floor(v);
      const f = smooth(v - a);
      stop(a, doelPos, doelKijk);
      stop(a + 1, tmpA, tmpB);
      doelPos.lerp(tmpA, f);
      doelKijk.lerp(tmpB, f);
    }
    const k = 4;
    const t = 1 - Math.exp(-k * dt);
    camera.position.lerp(doelPos, t);
    kijk.lerp(doelKijk, t);
    camera.lookAt(kijk);
  });

  return (
    <>
      <ambientLight ref={ambRef} intensity={1.1} color="#fff6e6" />
      <directionalLight ref={zonRef} position={[5, 9, 6]} intensity={2.2} />
    </>
  );
}

function RaamGloed({ raamRef, nachtRef }: { raamRef: RefObject<THREE.MeshToonMaterial>; nachtRef: RefObject<number> }) {
  useFrame(() => {
    raamRef.current.emissiveIntensity = nachtRef.current * 1.6;
  });
  return null;
}

function Wereld({ nacht, kleur, actief, onKies, invoer }: Omit<Props, "onKlaar">) {
  const wereldRef = useRef<THREE.Group>(null);
  const openRef = useRef(0);
  const nachtRef = useRef(nacht ? 1 : 0);
  const tafelRef = useRef<THREE.MeshToonMaterial>(null);

  const verloop = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  const raamRef = useRef(
    new THREE.MeshToonMaterial({ color: "#2b4a55", emissive: "#ffcf6b", emissiveIntensity: 0 }),
  );
  useEffect(() => {
    raamRef.current.gradientMap = verloop;
    raamRef.current.needsUpdate = true;
  }, [verloop]);
  const materialen = useMemo(() => ({ verloop, raamRef, kleur }), [verloop, kleur]);

  return (
    <MateriaalContext.Provider value={materialen}>
      <Regie invoer={invoer} nacht={nacht} actief={actief} wereldRef={wereldRef} openRef={openRef} nachtRef={nachtRef} tafelRef={tafelRef} />
      <RaamGloed raamRef={raamRef} nachtRef={nachtRef} />
      <Sterren nachtRef={nachtRef} />
      {/* tafel */}
      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[60, 60, 0.1, 64]} />
        <meshToonMaterial ref={tafelRef} color="#e3d3b0" gradientMap={verloop} />
      </mesh>
      <group ref={wereldRef}>
        <Boek openRef={openRef} />
        {PLEKKEN.map((p, i) => (
          <PlekObject key={p.id} plek={p} index={i} openRef={openRef} actief={actief === p.id} onKies={onKies} />
        ))}
      </group>
    </MateriaalContext.Provider>
  );
}

export default function WereldScene(props: Props): ReactNode {
  const { onKlaar, ...rest } = props;
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [1.6, 6.5, 6.5], fov: 40, near: 0.1, far: 120 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={() => onKlaar()}
    >
      <Wereld {...rest} />
    </Canvas>
  );
}
