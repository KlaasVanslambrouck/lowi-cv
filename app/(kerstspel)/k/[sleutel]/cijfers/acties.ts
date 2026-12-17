"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { maakLimiet } from "@/lib/kerstspel/scores";
import { wensOpslag } from "@/lib/kerstspel/wensOpslag";
import { leesWensId } from "@/lib/kerstspel/wensen";
import {
  CIJFERS_COOKIE,
  CIJFERS_LEVENSDUUR_S,
  cijfersCookieOpties,
  cijfersEnv,
  cijfersGeheim,
  clientIp,
  heeftCijferToegang,
  klaptMetEnv,
  maakToken,
  sleutelKlopt,
} from "@/lib/kerstspel/toegang";
import type { WachtwoordStaat } from "../actions";

// Eigen teller, los van het wachtwoord van het spel: 5 pogingen per IP per 10 minuten.
const magProberen = maakLimiet(5, 10 * 60 * 1000);
const MAX_LENGTE = 256;

// Zoals bij het spel: één generiek antwoord voor alles wat mislukt.
export async function probeerCijferWachtwoord(sleutel: string, vorig: WachtwoordStaat, formData: FormData): Promise<WachtwoordStaat> {
  const mislukt = { fout: vorig.fout + 1 };
  const env = cijfersEnv();
  if (!sleutelKlopt(sleutel) || !env) return mislukt;
  if (!magProberen(clientIp(await headers()))) return mislukt;

  const invoer = formData.get("w");
  if (typeof invoer !== "string" || invoer.length > MAX_LENGTE) return mislukt;
  if (!klaptMetEnv(invoer, env.wachtwoord)) return mislukt;

  const token = maakToken(cijfersGeheim(env.wachtwoord, env.geheim), Date.now(), CIJFERS_LEVENSDUUR_S);
  (await cookies()).set(CIJFERS_COOKIE, token, cijfersCookieOpties(sleutel));
  redirect(`/k/${sleutel}/cijfers`);
}

export async function meldAf(sleutel: string): Promise<void> {
  if (!sleutelKlopt(sleutel)) return;
  (await cookies()).delete({ name: CIJFERS_COOKIE, path: `/k/${sleutel}/cijfers` });
  redirect(`/k/${sleutel}/cijfers`);
}

/**
 * Toont of verbergt een kerstwens op de muur. Enkel met het cookie van de cijferpagina: een
 * server action is ook zonder de pagina aan te roepen, dus de toegang wordt hier opnieuw nagekeken.
 */
async function zetWens(sleutel: string, status: "getoond" | "verborgen", formData: FormData): Promise<void> {
  if (!sleutelKlopt(sleutel) || !cijfersEnv()) return;
  if (!heeftCijferToegang((await cookies()).get(CIJFERS_COOKIE)?.value)) return;
  const id = leesWensId(formData.get("id"));
  const opslag = wensOpslag();
  if (!id || !opslag) return;
  await opslag.zetStatus(id, status);
  revalidatePath(`/k/${sleutel}/cijfers`);
}

export async function toonWens(sleutel: string, formData: FormData): Promise<void> {
  await zetWens(sleutel, "getoond", formData);
}

export async function verbergWens(sleutel: string, formData: FormData): Promise<void> {
  await zetWens(sleutel, "verborgen", formData);
}
