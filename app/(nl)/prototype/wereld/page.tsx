import type { Metadata } from "next";
import WereldPrototype from "@/components/prototype-wereld/WereldPrototype";

// PROTOTYPE fase 0 van de 3D-redesign — wegwerproute.
// Niet in PUBLIC_ROUTES (dus niet in sitemap of llms.txt), niet in de
// proxy-matcher (geen analytics) en altijd noindex.
export const metadata: Metadata = {
  title: "Prototype — pop-up-wereld",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <WereldPrototype />;
}
