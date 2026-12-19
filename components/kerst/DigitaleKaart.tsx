"use client";

import { useEffect, useRef, useState } from "react";
import Bioscoop, { openFilm } from "./Bioscoop";
import Gamepad from "./Gamepad";
import Orbit from "./Orbit";
import { KAART_HERSTEL_ATTR, KAART_OPEN_VLAG as OPEN_VLAG } from "@/lib/kerstKaart";
import styles from "./DigitaleKaart.module.css";
import k from "./Knoppen.module.css";

// De digitale kerstkaart (/kerst/<code>/kaart), in de papieren stijl van de kerstpagina (en zo van
// de portfolio): gekleurd tekenpapier, Fredoka met handschrift, de fluo-markeerstift.
//
// De kaart is de pop-up uit de drukker, in CSS 3D (naar mockup_3d_v08 in kerstproject): een vloer,
// een achterwand die rond de vouw scharniert, en het gezin en de kerstboom die met de wand mee
// rechtop komen. Dicht kijk je van bovenaf op de voorkant (de buitenkant van de wand). Een tik
// kantelt de kaart naar je toe en vouwt de pop-up open; daarna kan je hem een stukje ronddraaien
// (Orbit, zoals het diorama van de kerstpagina). De tekst staat ernaast, en wisselt als de kaart
// open is. Bij prefers-reduced-motion wisselt alles zonder animatie.
//
// Toegankelijkheid: de scène is decoratief (Orbit zet aria-hidden); wat ze toont, staat als tekst
// voor schermlezers in de kolom. Echte knoppen en links; de focus volgt mee (titel bij openen, de
// knop bij dichtdoen). Een tik op "Open de kaart" gaat als beacon naar de cijferpagina.
//
// Open wijst de kaart meteen de weg: "Kijk onze kerstfilm" opent de bioscoop hier, op de kaart, in
// dezelfde tik (dus met geluid, ook op een iPhone). Zonder JS gaat de link naar ?film op de
// kerstpagina. "Speel het spelletje" gaat rechtstreeks naar het spel. Wie
// daarna terugkeert (terugknop), vindt de kaart open terug: de stand staat in history.state. Een
// klein script in de pagina verbergt de dichte kaart tot dan (KAART_HERSTEL_ATTR), zonder flits.

interface Beeld {
  webp: string;
  /** jpg voor browsers zonder webp; de knipfiguren (doorzichtige rand) bestaan enkel als webp. */
  terugval?: string;
}

interface DigitaleKaartProps {
  ondertekening: string | null;
  /** /kerst/<code>: de kerstpagina met de film en het spel. */
  kerstpagina: string;
  /** De film: `bron` speelt hier in de bioscoop, `pagina` (/kerst/<code>?film) is de terugval zonder JS. */
  film: { pagina: string; bron: string; licht: string | null; beeld: string | null } | null;
  /** /kerst/<code>/spel: rechtstreeks naar het spel, of null zonder spel. */
  spel: string | null;
  /** /kerst/<code>#kerstwensen, of null als de kerstwensen uit staan. */
  wensen: string | null;
  /** Waar de tik op "Open de kaart" gemeld wordt (POST, sendBeacon). */
  geopend: string;
  voorkant: Beeld;
  wand: Beeld;
  vloer: Beeld;
  gezin: Beeld;
  boom: Beeld;
}

type Stand = "dicht" | "opent" | "open";

// De pop-up vouwt open in 1,4 s (CSS); de tekst wisselt als hij bijna staat.
const OPENKLAPPEN_MS = 1000;

function zetVlag(open: boolean) {
  const rest = { ...((history.state as Record<string, unknown> | null) ?? {}) };
  if (open) rest[OPEN_VLAG] = true;
  else delete rest[OPEN_VLAG];
  history.replaceState(rest, "");
}

const BESCHRIJVING_DICHT = "Kerstkaart: ons huis in de sneeuw met het gezin ervoor en de tekst Zalig Kerstfeest.";
const BESCHRIJVING_OPEN =
  "De kaart is een pop-up: onze woonkamer op kerstavond met Marcel, Maurice en Rudy op de zetel en de tekst Een warm en gelukkig 2027. Ons gezin en de kerstboom komen rechtop als de kaart opengaat.";

function Foto({ beeld, className }: { beeld: Beeld; className?: string }) {
  return (
    <picture>
      {beeld.terugval ? <source srcSet={beeld.webp} type="image/webp" /> : null}
      <img src={beeld.terugval ?? beeld.webp} alt="" className={className} loading="eager" decoding="async" draggable={false} />
    </picture>
  );
}

// Een knipfiguur op zijn trapje: voor het beeld, achter wit papier in dezelfde vorm (masker uit de
// doorzichtige rand), zodat je tijdens het openvouwen geen gespiegeld beeld ziet.
function Knipfiguur({ beeld, className }: { beeld: Beeld; className: string }) {
  const vorm = `url("${beeld.webp}")`;
  return (
    <div className={`${styles.figuur} ${className}`}>
      <div className={styles.figuurVoor}>
        <Foto beeld={beeld} className={styles.knip} />
      </div>
      <span className={styles.figuurAchter} style={{ maskImage: vorm, WebkitMaskImage: vorm }} />
    </div>
  );
}

function meld(url: string) {
  try {
    navigator.sendBeacon?.(url, "geopend");
  } catch {
    // tellen mag de kaart nooit hinderen
  }
}

export default function DigitaleKaart({ ondertekening, kerstpagina, film, spel, wensen, geopend, voorkant, wand, vloer, gezin, boom }: DigitaleKaartProps) {
  const [stand, setStand] = useState<Stand>("dicht");
  // Terug van de film of het spel: meteen open, zonder openvouwen en zonder de focus te verzetten.
  const [hersteld, setHersteld] = useState(false);
  const titel = useRef<HTMLHeadingElement>(null);
  const openKnop = useRef<HTMLButtonElement>(null);
  const gemeld = useRef(false);
  const vorige = useRef<Stand>("dicht");

  // De focus volgt de kaart: naar de titel als ze open is, terug naar de knop als ze dicht is.
  // De kaart werkt: het vangnet (gewone links, zie .reserve) mag weg.
  useEffect(() => {
    document.documentElement.setAttribute("data-kaart-klaar", "");
  }, []);

  // De server kent history.state niet: herstel daarom na de hydratatie, in de eerste frame.
  useEffect(() => {
    const html = document.documentElement;
    // Het herstelscript zette het attribuut al: na de terugknop, of bij ?film (de bioscoop haalt die
    // query zelf weg voor dit effect loopt, want zijn effect draait eerst).
    if (!(history.state as Record<string, unknown> | null)?.[OPEN_VLAG] && !html.hasAttribute(KAART_HERSTEL_ATTR)) {
      html.removeAttribute(KAART_HERSTEL_ATTR);
      return;
    }
    gemeld.current = true;
    // ?open (uit het spel) heeft zijn werk gedaan: uit de URL, zodat herladen of delen de dichte kaart geeft.
    const zoek = new URLSearchParams(window.location.search);
    if (zoek.has("open")) {
      zoek.delete("open");
      const rest = zoek.toString();
      history.replaceState(history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
    }
    const frame = requestAnimationFrame(() => {
      vorige.current = "open"; // geen focus verzetten: de bezoeker komt gewoon terug
      zetVlag(true);
      setHersteld(true);
      setStand("open");
    });
    // Na de render met de open kaart mag ze weer zichtbaar zijn.
    const zichtbaar = requestAnimationFrame(() => requestAnimationFrame(() => html.removeAttribute(KAART_HERSTEL_ATTR)));
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(zichtbaar);
      html.removeAttribute(KAART_HERSTEL_ATTR);
    };
  }, []);

  useEffect(() => {
    if (stand === "open" && vorige.current !== "open") titel.current?.focus({ preventScroll: true });
    if (stand === "dicht" && vorige.current === "open") openKnop.current?.focus({ preventScroll: true });
    vorige.current = stand;
  }, [stand]);

  useEffect(() => {
    if (stand !== "opent") return;
    const t = window.setTimeout(() => setStand("open"), OPENKLAPPEN_MS);
    return () => window.clearTimeout(t);
  }, [stand]);

  function open() {
    if (stand !== "dicht") return;
    if (!gemeld.current) {
      gemeld.current = true;
      meld(geopend);
    }
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    zetVlag(true);
    setStand(rustig ? "open" : "opent");
  }

  function dichtdoen() {
    zetVlag(false);
    setHersteld(false);
    setStand("dicht");
  }

  const isOpen = stand !== "dicht";

  return (
    <main className={`${styles.pagina} ${isOpen ? styles.isOpen : ""} ${hersteld ? styles.hersteld : ""}`}>
      <div className={styles.opbouw}>
        {/* Beide titels in hetzelfde vak (de andere onzichtbaar): breekt er een over twee regels,
            dan verspringt de kaart eronder niet als de tekst wisselt. */}
        <div className={styles.titels}>
          {stand === "open" ? (
            <h1 key="titel-open" id="kaart-titel" ref={titel} tabIndex={-1} className={`${styles.titel} ${styles.tekstIn}`}>
              Er is nog <span className={styles.fluo}>meer kerst</span>
            </h1>
          ) : (
            <p key="schaduw-open" className={`${styles.titel} ${styles.schaduw}`} aria-hidden="true">
              Er is nog <span className={styles.fluo}>meer kerst</span>
            </p>
          )}
          {stand === "open" ? (
            <p key="schaduw-dicht" className={`${styles.titel} ${styles.schaduw}`} aria-hidden="true">
              Er zit <span className={styles.fluo}>post</span> voor je in
            </p>
          ) : (
            <h1 key="titel-dicht" className={`${styles.titel} ${stand === "opent" ? styles.weg : ""}`}>
              Er zit <span className={styles.fluo}>post</span> voor je in
            </h1>
          )}
        </div>

        {/* De pop-up. Dicht opent een tik (muis en vinger) de kaart; de knop blijft de weg voor
            toetsenbord en schermlezer. Open kan je hem een stukje draaien. */}
        <Orbit className={styles.podium}>
          <div className={styles.kaart} onClick={open}>
            <div className={styles.vloer}>
              <Foto beeld={vloer} className={styles.vlak} />
              <span className={`${styles.schaduw} ${styles.schaduwGezin}`} />
              <span className={`${styles.schaduw} ${styles.schaduwBoom}`} />
            </div>
            <Knipfiguur beeld={gezin} className={styles.gezin} />
            <Knipfiguur beeld={boom} className={styles.boom} />
            <div className={styles.wand}>
              <div className={styles.wandBinnen}>
                <Foto beeld={wand} className={styles.vlak} />
              </div>
              <div className={styles.wandBuiten}>
                <Foto beeld={voorkant} className={styles.vlak} />
              </div>
            </div>
          </div>
        </Orbit>

        {stand === "open" ? (
          <div key="rest-open" className={`${styles.rest} ${styles.tekstIn}`}>
            <p className={styles.verborgen}>{BESCHRIJVING_OPEN}</p>
            <p>We maakten een kleine kerstfilm over ons gezin en Wolleke, en een spelletje met Marcel, Maurice en Rudy.</p>
            <p>Zalig kerstfeest en een warm en gelukkig 2027!</p>
            {ondertekening ? <p className={styles.namen}>{ondertekening}</p> : null}
            <div className={k.knoppen}>
              <a
                href={film?.pagina ?? kerstpagina}
                className={k.knop}
                data-filmknop={film ? "" : undefined}
                aria-haspopup={film ? "dialog" : undefined}
                onClick={(e) => {
                  if (!film) return;
                  e.preventDefault();
                  openFilm(e.currentTarget);
                }}
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <polygon points="7 4 20 12 7 20 7 4" />
                </svg>
                {film ? "Kijk onze kerstfilm" : "Naar onze kerstpagina"}
              </a>
              {film && spel ? (
                // Een gewone link: de route zet een cookie en stuurt door naar het spel.
                <a href={spel} className={`${k.knop} ${k.tweede}`}>
                  <Gamepad />
                  Speel het spelletje
                </a>
              ) : null}
            </div>
            <div className={k.verder}>
              {wensen ? (
                <a href={wensen} className={k.link}>
                  Schrijf een kerstwens
                </a>
              ) : null}
              <button type="button" className={k.link} onClick={dichtdoen}>
                Kaart weer dichtdoen
              </button>
            </div>
          </div>
        ) : (
          <div key="rest-dicht" className={`${styles.rest} ${stand === "opent" ? styles.weg : ""}`}>
            <p className={styles.verborgen}>{BESCHRIJVING_DICHT}</p>
            <p className={styles.van}>{ondertekening ? `Een kaartje van ${ondertekening}` : "Een kaartje voor jou"}</p>
            <div className={k.knoppen}>
              <button ref={openKnop} type="button" className={k.knop} onClick={open} aria-disabled={stand === "opent"}>
                Open de kaart
              </button>
            </div>
            {/* Vangnet: draait het script niet (heel oude browser, JavaScript uit), dan verschijnen
                na 4 s gewone links. Met een werkende kaart blijft dit verborgen. */}
            <p className={styles.reserve}>
              Gaat de kaart niet open?{" "}
              {film ? (
                <>
                  <a href={film.bron}>Kijk hier de film</a> of{" "}
                </>
              ) : null}
              <a href={kerstpagina}>ga naar de kerstpagina</a>.
            </p>
          </div>
        )}
      </div>
      {film ? <Bioscoop film={film.bron} licht={film.licht} beeld={film.beeld} spel={spel} /> : null}
    </main>
  );
}
