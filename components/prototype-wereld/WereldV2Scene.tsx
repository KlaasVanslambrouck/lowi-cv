"use client";

// PROTOTYPE wereld v2 — wegwerpcode. Het schetsboek is opengevouwen tot een
// landschap (stijl D): terrein, rivier, meer, bossen en zes plekken op
// gloeiende plateaus. Bron: ~/Repo/portfolio-3d-bronnen/blender/wereld_v02.blend

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, TiltShift2, Vignette } from "@react-three/postprocessing";

export const GLB_V2 = "/prototype/wereld-v2.glb";
const DRACO = "/vendor/draco/";

export type PlekId = "jij" | "lowi" | "nidus" | "cases" | "ai" | "contact";
// Blender (x, y) → three (x, 0, -y)
export const PLEK_POS: Record<PlekId, [number, number, number]> = {
  jij: [0, 0.3, 0],
  lowi: [-5.0, 0.3, -2.8],
  nidus: [4.6, 0.3, -3.0],
  cases: [-5.6, 0.3, 4.2],
  ai: [5.4, 0.3, 2.6],
  contact: [0.8, 0.3, 5.8],
};

interface Props {
  /** Pad naar de wereld-GLB; standaard wereld v2. */
  glb?: string;
  nacht: boolean;
  actief: PlekId | null;
  onKies: (id: PlekId | null) => void;
  onStats: (s: { calls: number; tris: number; fps: number }) => void;
}

const SFEER = {
  nacht: {
    lucht: new THREE.Color("#6a6aa0"),
    mist: new THREE.Color("#8f8cc0"),
    hemiBoven: new THREE.Color("#d4d8ff"),
    hemiOnder: new THREE.Color("#6a6a9a"),
    hemi: 1.45,
    zon: new THREE.Color("#ffcfc4"),
    zonI: 1.5,
    gloed: 1,
  },
  dag: {
    lucht: new THREE.Color("#e9e1f0"),
    mist: new THREE.Color("#efe7f2"),
    hemiBoven: new THREE.Color("#fff6ea"),
    hemiOnder: new THREE.Color("#b8b0c8"),
    hemi: 1.7,
    zon: new THREE.Color("#fff1dc"),
    zonI: 2.6,
    gloed: 0.12,
  },
};

const GLOEI: Record<string, number> = { lamp: 7, gloedrand: 4, raam: 3.5, lampkap: 3, glas: 0.6 };

function plekVan(obj: THREE.Object3D | null): PlekId | null {
  for (let o = obj; o; o = o.parent) {
    const m = /^(plateau|gebouw|gloedrand)_([a-z]+)/.exec(o.name);
    if (m && m[2] in PLEK_POS) return m[2] as PlekId;
  }
  return null;
}

function Landschap({
  glb,
  nachtRef,
  onKies,
}: {
  glb: string;
  nachtRef: React.RefObject<number>;
  onKies: Props["onKies"];
}) {
  const { scene } = useGLTF(glb, DRACO);
  const groepRef = useRef<THREE.Group>(null);
  const gloeiRef = useRef<{ mat: THREE.MeshStandardMaterial; basis: number }[]>([]);

  useEffect(() => {
    const gloei: { mat: THREE.MeshStandardMaterial; basis: number }[] = [];
    const inkt = new THREE.MeshBasicMaterial({ color: "#14182e" });
    groepRef.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.name === "contour") {
        mesh.material = inkt;
        mesh.castShadow = false;
        return;
      }
      const isGrond = mat.name === "sneeuw" || mat.name === "water";
      mesh.castShadow = !isGrond;
      mesh.receiveShadow = true;
      mat.flatShading = mat.name !== "sneeuw" && mat.name !== "water";
      if (mat.name === "water") {
        mat.roughness = 0.12;
        mat.metalness = 0.1;
      }
      const basis = GLOEI[mat.name];
      if (basis !== undefined) gloei.push({ mat, basis });
      mat.needsUpdate = true;
    });
    gloeiRef.current = gloei;
  }, [scene]);

  useFrame(() => {
    const n = nachtRef.current;
    for (const g of gloeiRef.current) {
      g.mat.setValues({ emissiveIntensity: g.basis * THREE.MathUtils.lerp(SFEER.dag.gloed, 1, n) });
    }
  });

  const kies = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return; // slepen, geen tik
    const id = plekVan(e.object);
    if (id) {
      e.stopPropagation();
      onKies(id);
    }
  };

  return (
    <group
      ref={groepRef}
      onClick={kies}
      onPointerOver={(e) => {
        if (plekVan(e.object)) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <primitive object={scene} />
    </group>
  );
}

function Regie({
  nacht,
  actief,
  onStats,
  portret,
  nachtRef,
}: Omit<Props, "onKies"> & { portret: boolean; nachtRef: React.RefObject<number> }) {
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const zonRef = useRef<THREE.DirectionalLight>(null);
  const werkRef = useRef({
    lucht: SFEER.nacht.lucht.clone(),
    mist: new THREE.Fog(SFEER.nacht.mist.clone(), 24, 60),
    doel: new THREE.Vector3(),
    camDoel: new THREE.Vector3(),
    t: 0,
    frames: 0,
  });
  const { get } = useThree();

  useEffect(() => {
    const s = get().scene;
    s.background = werkRef.current.lucht;
    s.fog = werkRef.current.mist;
  }, [get]);

  useFrame(({ gl, camera, controls }, dt) => {
    const w = werkRef.current;
    const n = (nachtRef.current = THREE.MathUtils.damp(nachtRef.current, nacht ? 1 : 0, 2.5, dt));
    const a = SFEER.dag;
    const b = SFEER.nacht;
    w.lucht.copy(a.lucht).lerp(b.lucht, n);
    w.mist.color.copy(a.mist).lerp(b.mist, n);
    if (hemiRef.current) {
      hemiRef.current.color.copy(a.hemiBoven).lerp(b.hemiBoven, n);
      hemiRef.current.groundColor.copy(a.hemiOnder).lerp(b.hemiOnder, n);
      hemiRef.current.intensity = THREE.MathUtils.lerp(a.hemi, b.hemi, n);
    }
    if (zonRef.current) {
      zonRef.current.color.copy(a.zon).lerp(b.zon, n);
      zonRef.current.intensity = THREE.MathUtils.lerp(a.zonI, b.zonI, n);
    }

    // Camera naar de gekozen plek, of terug naar het overzicht.
    const orbit = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (orbit) {
      if (actief) {
        const [x, y, z] = PLEK_POS[actief];
        w.doel.set(x, y, z);
        // vanuit de huidige kijkrichting, maar dichterbij
        w.camDoel.copy(camera.position).sub(orbit.target).setLength(portret ? 9 : 7).add(w.doel);
        w.camDoel.y = Math.max(w.camDoel.y, w.doel.y + 3.2);
        camera.position.lerp(w.camDoel, 1 - Math.exp(-3 * dt));
      } else {
        w.doel.set(0, 0, 1.5);
      }
      orbit.target.lerp(w.doel, 1 - Math.exp(-3 * dt));
      orbit.update();
    }

    w.t += dt;
    w.frames += 1;
    if (w.t > 1) {
      onStats({ calls: gl.info.render.calls, tris: gl.info.render.triangles, fps: Math.round(w.frames / w.t) });
      w.t = 0;
      w.frames = 0;
    }
    gl.info.reset();
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} />
      <directionalLight
        ref={zonRef}
        position={[-10, 14, -6]}
        castShadow
        shadow-mapSize={portret ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}

function Inhoud(props: Props & { portret: boolean }) {
  const nachtRef = useRef(props.nacht ? 1 : 0);
  return (
    <>
      <Regie {...props} nachtRef={nachtRef} />
      <Landschap glb={props.glb ?? GLB_V2} nachtRef={nachtRef} onKies={props.onKies} />
    </>
  );
}

export default function WereldV2Scene(props: Props) {
  const portret = useMemo(() => typeof window !== "undefined" && window.innerWidth < window.innerHeight, []);
  return (
    <Canvas
      shadows
      dpr={portret ? [1, 1.5] : [1, 2]}
      // Blender-camera (2, -24, 10.5) → three (2, 10.5, 24)
      camera={{ position: portret ? [1, 19, 19] : [2, 10.5, 24], fov: portret ? 52 : 30, near: 0.5, far: 150 }}
      gl={{ antialias: false, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.05, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.info.autoReset = false;
      }}
      onPointerMissed={() => props.onKies(null)}
    >
      <Inhoud {...props} portret={portret} />
      <OrbitControls
        makeDefault
        target={[0, 0, 1.5]}
        enableDamping
        enablePan={false}
        minDistance={6}
        maxDistance={30}
        minPolarAngle={0.55}
        maxPolarAngle={1.2}
        autoRotate={!props.actief}
        autoRotateSpeed={0.25}
      />
      <EffectComposer multisampling={portret ? 0 : 4}>
        {portret ? <></> : <N8AO halfRes aoRadius={1.2} intensity={2.2} distanceFalloff={0.6} color="#2a2850" />}
        <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.9} luminanceSmoothing={0.25} />
        <TiltShift2 blur={portret ? 0.12 : 0.18} />
        <Vignette offset={0.3} darkness={0.35} />
      </EffectComposer>
    </Canvas>
  );
}

useGLTF.preload(GLB_V2, DRACO);
