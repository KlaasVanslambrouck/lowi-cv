import type { Metadata } from "next";
import WereldV2Prototype from "@/components/prototype-wereld/WereldV2Prototype";

// PROTOTYPE wereld v3 van de 3D-redesign — wegwerproute, altijd noindex.
// Wereld v2 met de held-objecten uit Higgsfield (fase 0d).
export const metadata: Metadata = {
  title: "Prototype — wereld v3",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <WereldV2Prototype glb="/prototype/wereld-v3.glb" label="Wereld v3 · held-objecten" glbKb={632} />;
}
