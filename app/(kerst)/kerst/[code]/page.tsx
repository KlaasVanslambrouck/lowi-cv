import Aankondiging from "@/components/kerst/Aankondiging";
import { kerstCode, kerstOndertekening, kerstSpelBeschikbaar } from "@/lib/kerst";
import { kerstFilmBeeldNaam, kerstFilmBeschikbaar, kerstFilmLichtNaam } from "@/lib/kerstFilm";
import { kerstKaartBeschikbaar } from "@/lib/kerstKaart";
import { kerstWensenAan } from "@/lib/kerstspel/wensen";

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
  const spel = code && kerstSpelBeschikbaar() ? `/kerst/${code}/spel` : null;
  // De film enkel met een bestandsnaam (KERST_FILM) én een plek om hem te halen; anders "binnenkort".
  const film = code && kerstFilmBeschikbaar() ? `/kerst/${code}/film` : null;
  // De lichte versie voor een trage verbinding, als die er is.
  const filmLicht = film && kerstFilmLichtNaam() ? `${film}?licht` : null;
  const filmBeeld = film && kerstFilmBeeldNaam() ? `${film}?beeld` : null;
  // De digitale kaart (de gedeelde link) als papiertje, voor wie via de QR binnenkomt.
  const kaart = code && kerstKaartBeschikbaar() ? `/kerst/${code}/kaart` : null;
  // De kerstwensen onder de pagina, enkel met KERST_WENSEN=aan (na de migratie kerst_wensen).
  const wensen = code && kerstWensenAan() ? `/kerst/${code}/wens` : null;
  return <Aankondiging ondertekening={kerstOndertekening()} spel={spel} film={film} filmLicht={filmLicht} filmBeeld={filmBeeld} kaart={kaart} wensen={wensen} />;
}
