import { notFound } from "next/navigation";
import DigitaleKaart from "@/components/kerst/DigitaleKaart";
import { kerstCode, kerstOndertekening, kerstSpelBeschikbaar } from "@/lib/kerst";
import { kerstFilmBeeldNaam, kerstFilmBeschikbaar, kerstFilmLichtNaam } from "@/lib/kerstFilm";
import { kerstWensenAan } from "@/lib/kerstspel/wensen";
import { KAART_HERSTEL_ATTR, KAART_OPEN_VLAG, kerstKaartBeschikbaar, kerstKaartVersie } from "@/lib/kerstKaart";

// /kerst/<code>/kaart: de digitale kerstkaart, de link die Klaas deelt via WhatsApp, Slack en mail.
// Dicht (de voorkant), een tik op "Open de kaart", en dan vouwt de pop-up open. Open start de kaart
// de film hier ter plaatse (de bioscoop, met geluid in dezelfde tik) en gaat ze naar het spel;
// zonder film of spel gaat de knop naar de kerstpagina. Zelfde poort als de kerstpagina: statisch voor precies één code,
// elke andere code geeft 404, noindex (layout). Zonder beelden (KERST_KAART) ook 404: nooit een
// kapot beeld. De beelden komen uit de privébucket via /kerst/<code>/kaart/<beeld>.
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

// Letters en themakleur komen uit de kerstlayout (Fredoka, Caveat, #56658f): dezelfde papieren
// wereld als de kerstpagina.

// Ook met ?film (de film vanuit het spel: de kaart staat open achter de bioscoop) en ?open ("←
// kerstkaart" vanuit het spel: je had de kaart al geopend).
const HERSTEL_SCRIPT = `try{if((history.state&&history.state.${KAART_OPEN_VLAG})||/[?&](film|open)(=|&|$)/.test(location.search))document.documentElement.setAttribute("${KAART_HERSTEL_ATTR}","")}catch(e){}`;

export default function KaartPage() {
  const code = kerstCode();
  const versie = kerstKaartVersie();
  if (!code || !versie || !kerstKaartBeschikbaar()) notFound();

  const basis = `/kerst/${code}/kaart`;
  const beeld = (naam: string) => `${basis}/${naam}?${versie}`;
  const kerstpagina = `/kerst/${code}`;
  // Zelfde voorwaarden als de kerstpagina: enkel een knop als film of spel hier ingesteld is.
  // De film speelt hier (bron); de link naar ?film op de kerstpagina is de terugval zonder JS.
  const film = kerstFilmBeschikbaar()
    ? {
        pagina: `${kerstpagina}?film`,
        bron: `${kerstpagina}/film`,
        licht: kerstFilmLichtNaam() ? `${kerstpagina}/film?licht` : null,
        beeld: kerstFilmBeeldNaam() ? `${kerstpagina}/film?beeld` : null,
      }
    : null;
  const wensen = kerstWensenAan() ? `${kerstpagina}#kerstwensen` : null;
  // ?van=kaart: het spel brengt je daarna terug naar deze kaart, niet naar de kerstpagina.
  const spel = kerstSpelBeschikbaar() ? `${kerstpagina}/spel?van=kaart` : null;
  return (
    <>
      {/* Terug van de film of het spel: verberg de dichte kaart tot React hem open zet, zodat ze
          niet even dicht in beeld flitst (de server kent history.state niet). */}
      <script dangerouslySetInnerHTML={{ __html: HERSTEL_SCRIPT }} />
      <DigitaleKaart
      ondertekening={kerstOndertekening()}
      kerstpagina={kerstpagina}
      film={film}
      spel={spel}
      wensen={wensen}
      geopend={`${basis}/geopend`}
      voorkant={{ webp: beeld("voorkant.webp"), terugval: beeld("voorkant.jpg") }}
      wand={{ webp: beeld("wand.webp"), terugval: beeld("wand.jpg") }}
      vloer={{ webp: beeld("vloer.webp"), terugval: beeld("vloer.jpg") }}
      gezin={{ webp: beeld("gezin.webp") }}
      boom={{ webp: beeld("boom.webp") }}
      />
    </>
  );
}
