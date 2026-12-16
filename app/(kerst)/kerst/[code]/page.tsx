import Aankondiging from "@/components/kerst/Aankondiging";
import { kerstCode, kerstOndertekening } from "@/lib/kerst";

// /kerst/<code>: de URL op de kerstkaart. Ze mag nooit veranderen.
// Statisch gegenereerd voor precies één code (KERST_CODE, gelezen tijdens de
// build); elke andere code geeft 404, net als /kerst zelf.
// Later vervangen film en spel de aankondiging: enkel de inhoud hieronder
// wijzigt, route en layout blijven. Het spel staat er al: de knop gaat via
// /kerst/<code>/spel (zet de cookie, geen wachtwoord) naar /k/<sleutel>.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

export default function KerstPage() {
  const code = kerstCode();
  // Enkel een link als het spel op deze omgeving ingesteld is; anders "binnenkort".
  const spel = code && process.env.KERSTSPEL_SLEUTEL && process.env.KERSTSPEL_GEHEIM ? `/kerst/${code}/spel` : null;
  return <Aankondiging ondertekening={kerstOndertekening()} spel={spel} />;
}
