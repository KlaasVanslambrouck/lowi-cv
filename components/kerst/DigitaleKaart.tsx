"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./DigitaleKaart.module.css";

// De digitale kerstkaart (/kerst/<code>/kaart), naar het ontwerp in kerstproject
// kaarten/kerstkaart/07_digitaal/Main.dc.html. Dicht: de voorkant op nachtblauw, licht gekanteld,
// met "Open de kaart". Een tik klapt de voorkant open rond de vouw (CSS 3D, ±0,8 s) en toont dan
// de binnenkant met één knop naar de kerstpagina (film en spel). Bij prefers-reduced-motion
// wisselt het gewoon, zonder animatie. Echte knoppen en links; de focus volgt mee (titel bij
// openen, de knop bij dichtdoen). Een tik op "Open de kaart" gaat als beacon naar de cijferpagina.

interface Beeld {
  webp: string;
  jpg: string;
}

interface DigitaleKaartProps {
  /** De className van Fraunces (next/font), gezet op de pagina. */
  lettertype: string;
  ondertekening: string | null;
  /** /kerst/<code>: de kerstpagina met de film en het spel. */
  kerstpagina: string;
  /** Waar de tik op "Open de kaart" gemeld wordt (POST, sendBeacon). */
  geopend: string;
  voorkant: Beeld;
  binnen: Beeld;
}

type Stand = "dicht" | "opent" | "open";

const OPENKLAPPEN_MS = 850;

// De bronbeelden zijn 1560 × 1104; de webversies 1200 × 849.
const BREEDTE = 1200;
const HOOGTE = 849;

const ALT_VOORKANT = "Kerstkaart: ons huis in de sneeuw met het gezin ervoor en de tekst Zalig Kerstfeest";
const ALT_BINNEN =
  "Binnenkant: onze woonkamer op kerstavond met het gezin, de kerstboom, Marcel, Maurice en Rudy op de zetel en de tekst Een warm en gelukkig 2027";

function Foto({ beeld, alt, className, eager }: { beeld: Beeld; alt: string; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source srcSet={beeld.webp} type="image/webp" />
      <img
        src={beeld.jpg}
        alt={alt}
        width={BREEDTE}
        height={HOOGTE}
        className={className}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </picture>
  );
}

function meld(url: string) {
  try {
    navigator.sendBeacon?.(url, "geopend");
  } catch {
    // tellen mag de kaart nooit hinderen
  }
}

export default function DigitaleKaart({ lettertype, ondertekening, kerstpagina, geopend, voorkant, binnen }: DigitaleKaartProps) {
  const [stand, setStand] = useState<Stand>("dicht");
  const titel = useRef<HTMLHeadingElement>(null);
  const openKnop = useRef<HTMLButtonElement>(null);
  const gemeld = useRef(false);
  const vorige = useRef<Stand>("dicht");

  // De focus volgt de kaart: naar de titel als ze open is, terug naar de knop als ze dicht is.
  useEffect(() => {
    if (stand === "open" && vorige.current !== "open") {
      window.scrollTo(0, 0);
      titel.current?.focus();
    }
    if (stand === "dicht" && vorige.current === "open") openKnop.current?.focus();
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

  return (
    <main className={`${styles.pagina} ${lettertype}`}>
      {stand === "open" ? (
        <article className={`${styles.binnen} ${styles.in}`} aria-labelledby="kaart-titel">
          <Foto beeld={binnen} alt={ALT_BINNEN} className={styles.binnenBeeld} eager />
          <div className={styles.tekst}>
            <h1 id="kaart-titel" ref={titel} tabIndex={-1} className={styles.titel}>
              Er is nog meer kerst
            </h1>
            <p>We maakten een kleine kerstfilm over ons gezin en Wolleke, en een spelletje met Marcel, Maurice en Rudy.</p>
            <p>Zalig kerstfeest en een warm en gelukkig 2027!</p>
            {ondertekening ? <p className={styles.namen}>{ondertekening}</p> : null}
            <div className={styles.vul} />
            <a href={kerstpagina} className={styles.verder}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="7 4 20 12 7 20 7 4" />
              </svg>
              Bekijk de film en speel mee
            </a>
            <button type="button" className={styles.dichtdoen} onClick={() => setStand("dicht")}>
              Kaart weer dichtdoen
            </button>
          </div>
        </article>
      ) : (
        <section className={`${styles.dicht} ${styles.in}`} aria-labelledby="kaart-post">
          <div className={styles.midden}>
            <p id="kaart-post" className={styles.post}>
              Er zit post voor je in
            </p>
            <div className={`${styles.kaart} ${stand === "opent" ? styles.opent : ""}`}>
              {/* De binnenkant ligt eronder en wordt zichtbaar als de voorkant openklapt. */}
              <div className={styles.onder} aria-hidden="true">
                <Foto beeld={binnen} alt="" className={styles.vlakBeeld} eager />
              </div>
              <div className={styles.klep}>
                <div className={styles.voorzijde}>
                  <Foto beeld={voorkant} alt={ALT_VOORKANT} className={styles.vlakBeeld} eager />
                </div>
                <div className={styles.achterzijde} aria-hidden="true" />
              </div>
            </div>
            <p className={styles.van}>{ondertekening ? `Een kaartje van ${ondertekening}` : "Een kaartje voor jou"}</p>
          </div>
          <button
            ref={openKnop}
            type="button"
            className={styles.openKnop}
            onClick={open}
            aria-disabled={stand === "opent"}
          >
            Open de kaart
          </button>
        </section>
      )}
    </main>
  );
}
