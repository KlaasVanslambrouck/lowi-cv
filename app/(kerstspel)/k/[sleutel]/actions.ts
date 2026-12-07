"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  COOKIE_NAAM,
  clientIp,
  cookieOpties,
  klaptMetEnv,
  maakToken,
  registreerPoging,
  sleutelKlopt,
} from "@/lib/kerstspel/toegang";

export interface WachtwoordStaat {
  // Telt op bij elke mislukte poging; de client herstart er de schudanimatie mee.
  fout: number;
}

const MAX_LENGTE = 256;

// Bewust één generiek antwoord voor "fout wachtwoord", "te veel pogingen" en
// "niet geconfigureerd": de client mag het verschil niet zien.
export async function probeerWachtwoord(
  sleutel: string,
  vorig: WachtwoordStaat,
  formData: FormData,
): Promise<WachtwoordStaat> {
  const mislukt = { fout: vorig.fout + 1 };
  if (!sleutelKlopt(sleutel)) return mislukt;

  // De teller loopt op vóór de vergelijking, zodat ook misvormde pogingen tellen.
  if (!registreerPoging(clientIp(await headers()))) return mislukt;

  const invoer = formData.get("w");
  if (typeof invoer !== "string" || invoer.length > MAX_LENGTE) return mislukt;
  if (!klaptMetEnv(invoer, process.env.KERSTSPEL_WACHTWOORD)) return mislukt;

  const geheim = process.env.KERSTSPEL_GEHEIM;
  if (!geheim) return mislukt;

  (await cookies()).set(COOKIE_NAAM, maakToken(geheim), cookieOpties(sleutel));
  redirect(`/k/${sleutel}`);
}
