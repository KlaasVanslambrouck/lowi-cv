import { cookies } from "next/headers";
import { notFound } from "next/navigation";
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
  return <Spel sleutel={sleutel} />;
}
