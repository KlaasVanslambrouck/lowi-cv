import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { kerstKaartPath, kerstPath, THUIS_COOKIE } from "@/lib/kerst";
import { kerstKaartBeschikbaar } from "@/lib/kerstKaart";
import { kerstFilmBeschikbaar } from "@/lib/kerstFilm";
import { COOKIE_NAAM, heeftToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";
import Spel from "./_spel/Spel";
import Wachtwoordscherm from "./_toegang/Wachtwoordscherm";

// Altijd dynamisch: de inhoud hangt af van de cookie.
export const dynamic = "force-dynamic";

export default async function KerstspelPagina({
  params,
}: Readonly<{ params: Promise<{ sleutel: string }> }>) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel)) notFound();

  const koekjes = await cookies();
  const cookie = koekjes.get(COOKIE_NAAM)?.value;
  if (!heeftToegang(cookie)) return <Wachtwoordscherm sleutel={sleutel} />;
  // De weg terug naar de kerstkaart en de film (navigatie_v01.md). Hier op de server gemaakt:
  // de kerstcode staat enkel in de env, nooit in de client-bundle. Enkel na de toegangscheck.
  // Kwam je via de digitale kaart (THUIS_COOKIE), dan is die kaart "thuis"; anders de kerstpagina.
  const viaKaart = koekjes.get(THUIS_COOKIE)?.value === "kaart" && kerstKaartBeschikbaar();
  const kaart = viaKaart ? kerstKaartPath() : kerstPath();
  // Terug naar de kaart: ?open, want die had je al geopend (ze vouwt niet opnieuw open).
  const uitwegen = {
    kaart: kaart && viaKaart ? `${kaart}?open` : kaart,
    film: kaart && kerstFilmBeschikbaar() ? `${kaart}?film` : null,
  };
  return <Spel sleutel={sleutel} uitwegen={uitwegen} />;
}
