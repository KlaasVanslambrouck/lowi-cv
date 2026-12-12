import Aankondiging from "@/components/kerst/Aankondiging";
import { kerstCode, kerstOndertekening } from "@/lib/kerst";

// /kerst/<code>: de URL op de kerstkaart. Ze mag nooit veranderen.
// Statisch gegenereerd voor precies één code (KERST_CODE, gelezen tijdens de
// build); elke andere code geeft 404, net als /kerst zelf.
// Later vervangen film en spel de aankondiging: enkel de inhoud hieronder
// wijzigt, route en layout blijven.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

export default function KerstPage() {
  return <Aankondiging ondertekening={kerstOndertekening()} />;
}
