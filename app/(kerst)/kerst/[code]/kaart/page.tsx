import { notFound } from "next/navigation";
import DigitaleKaart from "@/components/kerst/DigitaleKaart";
import { kerstCode, kerstOndertekening } from "@/lib/kerst";
import { kerstKaartBeschikbaar, kerstKaartVersie } from "@/lib/kerstKaart";

// /kerst/<code>/kaart: de digitale kerstkaart, de link die Klaas deelt via WhatsApp, Slack en mail.
// Dicht (de voorkant), een tik op "Open de kaart", en dan vouwt de pop-up open, met één knop naar de
// kerstpagina (film en spel). Zelfde poort als de kerstpagina: statisch voor precies één code,
// elke andere code geeft 404, noindex (layout). Zonder beelden (KERST_KAART) ook 404: nooit een
// kapot beeld. De beelden komen uit de privébucket via /kerst/<code>/kaart/<beeld>.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

// Letters en themakleur komen uit de kerstlayout (Fredoka, Caveat, #56658f): dezelfde papieren
// wereld als de kerstpagina.

export default function KaartPage() {
  const code = kerstCode();
  const versie = kerstKaartVersie();
  if (!code || !versie || !kerstKaartBeschikbaar()) notFound();

  const basis = `/kerst/${code}/kaart`;
  const beeld = (naam: string) => `${basis}/${naam}?${versie}`;
  return (
    <DigitaleKaart
      ondertekening={kerstOndertekening()}
      kerstpagina={`/kerst/${code}`}
      geopend={`${basis}/geopend`}
      voorkant={{ webp: beeld("voorkant.webp"), terugval: beeld("voorkant.jpg") }}
      wand={{ webp: beeld("wand.webp"), terugval: beeld("wand.jpg") }}
      vloer={{ webp: beeld("vloer.webp"), terugval: beeld("vloer.jpg") }}
      gezin={{ webp: beeld("gezin.webp"), terugval: beeld("gezin.png") }}
      boom={{ webp: beeld("boom.webp"), terugval: beeld("boom.png") }}
    />
  );
}
