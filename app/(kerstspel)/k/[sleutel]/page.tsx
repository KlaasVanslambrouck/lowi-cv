import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { kerstPath } from "@/lib/kerst";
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

  const cookie = (await cookies()).get(COOKIE_NAAM)?.value;
  if (!heeftToegang(cookie)) return <Wachtwoordscherm sleutel={sleutel} />;
  // De weg terug naar de kerstkaart en de film (navigatie_v01.md). Hier op de server gemaakt:
  // de kerstcode staat enkel in de env, nooit in de client-bundle. Enkel na de toegangscheck.
  const kaart = kerstPath();
  const uitwegen = { kaart, film: kaart && kerstFilmBeschikbaar() ? `${kaart}?film` : null };
  return <Spel sleutel={sleutel} uitwegen={uitwegen} />;
}
