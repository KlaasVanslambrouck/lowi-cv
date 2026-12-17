import type { Metadata } from "next";
import WereldV2Prototype from "@/components/prototype-wereld/WereldV2Prototype";

// PROTOTYPE wereld v2 van de 3D-redesign — wegwerproute, altijd noindex.
export const metadata: Metadata = {
  title: "Prototype — wereld v2",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <WereldV2Prototype />;
}
