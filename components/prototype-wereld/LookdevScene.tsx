"use client";

// PROTOTYPE look-dev — wegwerpcode. Stijl D ("schemer + inkt") in de browser:
// het Nidus-diorama uit Blender, met contour (inverted hull uit de GLB),
// stippenraster als shader, gloeiende lampjes en dag/nacht.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";

const GLB = "/prototype/lookdev-nidus.glb";

interface Props {
  nacht: boolean;
  onStats: (s: { calls: number; tris: number; fps: number }) => void;
}

const SFEER = {
  nacht: {
    lucht: new THREE.Color("#5e6198"),
    tafel: new THREE.Color("#9d93b5"),
    hemiBoven: new THREE.Color("#d4d8ff"),
    hemiOnder: new THREE.Color("#4f5583"),
    hemi: 1.35,
    zon: new THREE.Color("#ffd2c6"),
    zonI: 1.3,
    gloed: 1,
  },
  dag: {
    lucht: new THREE.Color("#f3e6cc"),
    tafel: new THREE.Color("#d9ccb0"),
    hemiBoven: new THREE.Color("#fff6e4"),
    hemiOnder: new THREE.Color("#b9a98a"),
    hemi: 1.6,
    zon: new THREE.Color("#fff1dc"),
    zonI: 2.6,
    gloed: 0,
  },
};

// Stippenraster op het papier, berekend op wereldpositie (de Blender-kubussen
// hebben geen UV's). Zelfde raster als in de look-dev-render: 4 stippen/eenheid.
function metStippen(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWereld;")
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvWereld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWereld;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 c = abs(fract(vWereld.xz * 4.0) - 0.5);
        float stip = 1.0 - smoothstep(0.05, 0.07, length(c));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.50, 0.52), stip * 0.55);`,
      );
  };
  mat.needsUpdate = true;
}

function Diorama({ nachtRef }: { nachtRef: React.RefObject<number> }) {
  const { scene } = useGLTF(GLB);
  const gloeiRef = useRef<{ mat: THREE.MeshStandardMaterial; basis: number }[]>([]);
  const groepRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const gloei: { mat: THREE.MeshStandardMaterial; basis: number }[] = [];
    groepRef.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.name === "contour") {
        // Inktlijn: onverlicht, werpt geen schaduw.
        mesh.material = new THREE.MeshBasicMaterial({ color: "#14182e", side: THREE.FrontSide });
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mat.flatShading = true;
      if (mat.name === "blad") metStippen(mat);
      if (mat.name === "lamp" || mat.name === "raam") {
        mat.emissive = new THREE.Color(mat.name === "lamp" ? "#ffd89a" : "#ffc970");
        gloei.push({ mat, basis: mat.name === "lamp" ? 6 : 3.5 });
      }
      mat.needsUpdate = true;
    });
    gloeiRef.current = gloei;
  }, [scene]);

  useFrame(() => {
    for (const g of gloeiRef.current) g.mat.setValues({ emissiveIntensity: g.basis * nachtRef.current });
  });

  // Blender Z-up is door de exporter al naar Y-up omgezet.
  return (
    <group ref={groepRef}>
      <primitive object={scene} />
    </group>
  );
}

function Sfeer({ nacht, onStats }: Props) {
  const nachtRef = useRef(nacht ? 1 : 0);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const zonRef = useRef<THREE.DirectionalLight>(null);
  const gloedRef = useRef<THREE.PointLight>(null);
  const tafelRef = useRef<THREE.MeshStandardMaterial>(null);
  const luchtRef = useRef(SFEER.nacht.lucht.clone());
  const statRef = useRef({ t: 0, frames: 0 });
  const { get, size } = useThree();

  useEffect(() => {
    get().scene.background = luchtRef.current;
  }, [get]);

  // Portret: focus op het huisje, hoger en verder weg.
  useEffect(() => {
    const { camera, controls } = get();
    const cam = camera as THREE.PerspectiveCamera;
    const portret = size.width / size.height < 1;
    cam.fov = portret ? 40 : 26;
    if (portret) cam.position.set(4.6, 7.2, 9.6);
    else cam.position.set(6.2, 5.0, 7.4);
    cam.updateProjectionMatrix();
    const orbit = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (orbit) {
      if (portret) orbit.target.set(1.9, 0.5, -0.2);
      else orbit.target.set(1.0, 0.4, -0.1);
      orbit.update();
    }
  }, [get, size]);

  useFrame(({ gl }, dt) => {
    const n = (nachtRef.current = THREE.MathUtils.damp(nachtRef.current, nacht ? 1 : 0, 2.5, dt));
    const a = SFEER.dag;
    const b = SFEER.nacht;
    luchtRef.current.copy(a.lucht).lerp(b.lucht, n);
    tafelRef.current?.color.copy(a.tafel).lerp(b.tafel, n);
    if (hemiRef.current) {
      hemiRef.current.color.copy(a.hemiBoven).lerp(b.hemiBoven, n);
      hemiRef.current.groundColor.copy(a.hemiOnder).lerp(b.hemiOnder, n);
      hemiRef.current.intensity = THREE.MathUtils.lerp(a.hemi, b.hemi, n);
    }
    if (zonRef.current) {
      zonRef.current.color.copy(a.zon).lerp(b.zon, n);
      zonRef.current.intensity = THREE.MathUtils.lerp(a.zonI, b.zonI, n);
    }
    if (gloedRef.current) gloedRef.current.intensity = 2.2 * n;

    const s = statRef.current;
    s.t += dt;
    s.frames += 1;
    if (s.t > 1) {
      onStats({ calls: gl.info.render.calls, tris: gl.info.render.triangles, fps: Math.round(s.frames / s.t) });
      s.t = 0;
      s.frames = 0;
    }
    // info telt alle passes van het vorige frame (autoReset staat uit).
    gl.info.reset();
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} />
      <directionalLight
        ref={zonRef}
        position={[-6, 8, 6]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <pointLight ref={gloedRef} position={[2, 0.9, 0.4]} color="#ffc27a" distance={4} decay={2} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial ref={tafelRef} roughness={0.95} />
      </mesh>
      <Diorama nachtRef={nachtRef} />
    </>
  );
}

export default function LookdevScene(props: Props) {
  const klein = useMemo(() => typeof window !== "undefined" && window.innerWidth < 768, []);
  return (
    <Canvas
      shadows
      dpr={[1, klein ? 1.5 : 2]}
      // Blender-camera (6.2, -7.4, 5.0) Z-up → three (6.2, 5.0, 7.4)
      camera={{ position: [6.2, 5.0, 7.4], fov: 26, near: 0.1, far: 200 }}
      gl={{ antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.1 }}
      onCreated={({ gl }) => {
        gl.info.autoReset = false;
      }}
    >
      <Sfeer {...props} />
      <OrbitControls
        makeDefault
        target={[1.0, 0.4, -0.1]}
        enableDamping
        enablePan={false}
        minDistance={4}
        maxDistance={18}
        minPolarAngle={0.35}
        maxPolarAngle={1.25}
        autoRotate
        autoRotateSpeed={0.35}
      />
      <EffectComposer multisampling={klein ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.6} luminanceThreshold={1} luminanceSmoothing={0.2} />
      </EffectComposer>
    </Canvas>
  );
}

useGLTF.preload(GLB);
