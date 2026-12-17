import Aankondiging from "@/components/kerst/Aankondiging";
import { kerstCode, kerstOndertekening } from "@/lib/kerst";
import { kerstFilmNaam } from "@/lib/kerstFilm";
import { lokaleMap } from "@/lib/kerstspel/lokaleAssets";

// /kerst/<code>: de URL op de kerstkaart. Ze mag nooit veranderen.
// Statisch gegenereerd voor precies één code (KERST_CODE, gelezen tijdens de
// build); elke andere code geeft 404, net als /kerst zelf.
// Film en spel hangen aan de aankondiging: enkel de inhoud hieronder wijzigt,
// route en layout blijven. Het spel gaat via /kerst/<code>/spel (zet de cookie,
// geen wachtwoord) naar /k/<sleutel>; de film komt via /kerst/<code>/film.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

export default function KerstPage() {
  const code = kerstCode();
  // Enkel een link als het spel op deze omgeving ingesteld is; anders "binnenkort".
  const spel = code && process.env.KERSTSPEL_SLEUTEL && process.env.KERSTSPEL_GEHEIM ? `/kerst/${code}/spel` : null;
  // De film enkel met een bestandsnaam (KERST_FILM) én een plek om hem te halen; anders "binnenkort".
  const film = code && kerstFilmNaam() && (process.env.KERSTSPEL_BUCKET || lokaleMap()) ? `/kerst/${code}/film` : null;
  return <Aankondiging ondertekening={kerstOndertekening()} spel={spel} film={film} />;
}
