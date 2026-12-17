"use client";

import { useEffect, useRef, useState } from "react";
import Orbit from "./Orbit";
import styles from "./DigitaleKaart.module.css";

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

interface Beeld {
  webp: string;
  /** jpg voor browsers zonder webp; de knipfiguren (doorzichtige rand) bestaan enkel als webp. */
  terugval?: string;
}

interface DigitaleKaartProps {
  ondertekening: string | null;
  /** /kerst/<code>: de kerstpagina met de film en het spel. */
  kerstpagina: string;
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

export default function DigitaleKaart({ ondertekening, kerstpagina, geopend, voorkant, wand, vloer, gezin, boom }: DigitaleKaartProps) {
  const [stand, setStand] = useState<Stand>("dicht");
  const titel = useRef<HTMLHeadingElement>(null);
  const openKnop = useRef<HTMLButtonElement>(null);
  const gemeld = useRef(false);
  const vorige = useRef<Stand>("dicht");

  // De focus volgt de kaart: naar de titel als ze open is, terug naar de knop als ze dicht is.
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
    setStand(rustig ? "open" : "opent");
  }

  const isOpen = stand !== "dicht";

  return (
    <main className={`${styles.pagina} ${isOpen ? styles.isOpen : ""}`}>
      <div className={styles.opbouw}>
        {stand === "open" ? (
          <h1 key="titel-open" id="kaart-titel" ref={titel} tabIndex={-1} className={`${styles.titel} ${styles.tekstIn}`}>
            Er is nog <span className={styles.fluo}>meer kerst</span>
          </h1>
        ) : (
          <h1 key="titel-dicht" className={`${styles.titel} ${stand === "opent" ? styles.weg : ""}`}>
            Er zit <span className={styles.fluo}>post</span> voor je in
          </h1>
        )}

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
            <a href={kerstpagina} className={styles.knop}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="7 4 20 12 7 20 7 4" />
              </svg>
              Bekijk de film en speel mee
            </a>
            <button type="button" className={styles.dichtdoen} onClick={() => setStand("dicht")}>
              Kaart weer dichtdoen
            </button>
          </div>
        ) : (
          <div key="rest-dicht" className={`${styles.rest} ${stand === "opent" ? styles.weg : ""}`}>
            <p className={styles.verborgen}>{BESCHRIJVING_DICHT}</p>
            <p className={styles.van}>{ondertekening ? `Een kaartje van ${ondertekening}` : "Een kaartje voor jou"}</p>
            <button ref={openKnop} type="button" className={styles.knop} onClick={open} aria-disabled={stand === "opent"}>
              Open de kaart
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
