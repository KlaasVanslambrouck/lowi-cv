import type { Metadata } from "next";
import OudenaardeRoute from "@/components/lowi/oudenaarde/OudenaardeRoute";
import { oudenaardeMetadata } from "@/lib/localizedPages";

export const metadata: Metadata = oudenaardeMetadata("nl");

export default function OudenaardePage() {
  return <OudenaardeRoute language="nl" />;
}
