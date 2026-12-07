"use client";

import type { FiguurId } from "@/lib/kerstspel/navGraaf";

// Placeholder-figuren op schaal: een kapsel in de kleur van de figuur met twee
// oogjes vooraan (+z is voor). Later vervangen door echte modellen.
const LOOK: Record<FiguurId, { kleur: string; straal: number; accent: string }> = {
  wolleke: { kleur: "#f2e6c9", straal: 0.3, accent: "#d6409f" },
  rudy: { kleur: "#8a4b3b", straal: 0.3, accent: "#d43c3c" },
  maurice: { kleur: "#d9a441", straal: 0.3, accent: "#b9822a" },
  marcel: { kleur: "#6d4a33", straal: 0.3, accent: "#4f3523" },
};

export default function Placeholder({ figuur, hoogte }: { figuur: FiguurId; hoogte: number }) {
  const { kleur, straal, accent } = LOOK[figuur];
  const r = hoogte * straal;
  const lengte = Math.max(0.001, hoogte - 2 * r);
  const oogR = r * 0.16;
  return (
    <group>
      <mesh position={[0, hoogte / 2, 0]}>
        <capsuleGeometry args={[r, lengte, 6, 14]} />
        <meshStandardMaterial color={kleur} />
      </mesh>
      {[-1, 1].map((kant) => (
        <mesh key={kant} position={[kant * r * 0.42, hoogte * 0.68, r * 0.88]} userData={{ geenGloed: true }}>
          <sphereGeometry args={[oogR, 10, 8]} />
          <meshBasicMaterial color="#111111" />
        </mesh>
      ))}
      {figuur === "wolleke" && (
        <mesh position={[0, hoogte * 0.5, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r * 1.02, r * 0.14, 8, 20]} />
          <meshStandardMaterial color={accent} />
        </mesh>
      )}
      {figuur === "rudy" &&
        [-1, 1].map((kant) => (
          <mesh key={kant} position={[kant * r * 0.7, hoogte + r * 0.25, 0]} rotation-z={-kant * 0.5}>
            <coneGeometry args={[r * 0.18, r * 1.1, 6]} />
            <meshStandardMaterial color="#c9a16a" />
          </mesh>
        ))}
      {figuur === "rudy" && (
        <mesh position={[0, hoogte * 0.58, r * 1.0]} userData={{ geenGloed: true }}>
          <sphereGeometry args={[oogR * 1.1, 8, 8]} />
          <meshBasicMaterial color={accent} />
        </mesh>
      )}
      {figuur === "maurice" &&
        [-1, 1].map((kant) => (
          <mesh key={kant} position={[kant * r * 0.6, hoogte + r * 0.1, 0]}>
            <coneGeometry args={[r * 0.3, r * 0.7, 4]} />
            <meshStandardMaterial color={accent} />
          </mesh>
        ))}
    </group>
  );
}
