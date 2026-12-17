import type { Viewport } from "next";
import { Fraunces } from "next/font/google";
import { notFound } from "next/navigation";
import DigitaleKaart from "@/components/kerst/DigitaleKaart";
import { kerstCode, kerstOndertekening } from "@/lib/kerst";
import { kerstKaartBeschikbaar, kerstKaartVersie } from "@/lib/kerstKaart";

// /kerst/<code>/kaart: de digitale kerstkaart, de link die Klaas deelt via WhatsApp, Slack en mail.
// Dicht (de voorkant), een tik op "Open de kaart", en dan de binnenkant met één knop naar de
// kerstpagina (film en spel). Zelfde poort als de kerstpagina: statisch voor precies één code,
// elke andere code geeft 404, noindex (layout). Zonder beelden (KERST_KAART) ook 404: nooit een
// kapot beeld. De beelden komen uit de privébucket via /kerst/<code>/kaart/<beeld>.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

// De letter van de achterkant van de papieren kaart.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const viewport: Viewport = { themeColor: "#14233F" };

export default function KaartPage() {
  const code = kerstCode();
  const versie = kerstKaartVersie();
  if (!code || !versie || !kerstKaartBeschikbaar()) notFound();

  const basis = `/kerst/${code}/kaart`;
  const beeld = (naam: string) => `${basis}/${naam}?${versie}`;
  return (
    <DigitaleKaart
      lettertype={fraunces.className}
      ondertekening={kerstOndertekening()}
      kerstpagina={`/kerst/${code}`}
      geopend={`${basis}/geopend`}
      voorkant={{ webp: beeld("voorkant.webp"), jpg: beeld("voorkant.jpg") }}
      binnen={{ webp: beeld("binnen.webp"), jpg: beeld("binnen.jpg") }}
    />
  );
}
