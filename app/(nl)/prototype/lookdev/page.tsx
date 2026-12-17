import type { Metadata } from "next";
import LookdevPrototype from "@/components/prototype-wereld/LookdevPrototype";

// PROTOTYPE look-dev van de 3D-redesign — wegwerproute, altijd noindex.
export const metadata: Metadata = {
  title: "Prototype — look-dev",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LookdevPrototype />;
}
