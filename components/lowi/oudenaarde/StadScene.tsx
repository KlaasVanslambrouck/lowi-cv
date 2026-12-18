"use client";

import { useEffect, useRef, type RefObject } from "react";
import ctaStyles from "@/components/CtaLink.module.css";
import type { ProjectPagina } from "@/content/oudenaarde1550";
import { useLanguage } from "@/hooks/useLanguage";
import StadPodium from "./StadPodium";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./Oudenaarde.module.css";

// De bovenkant van de projectpagina Oudenaarde 1550: de papieren stad staat
// sticky over de volle breedte, en de kaartjes scrollen erover. Elk kaartje
// zet de camera op een plek in de stad (data-phase). Daarna volgt het lange
// verhaal als leespagina (OudenaardeRoute). Zelfde opbouw als de kerstcase en
// de procespost (components/log). De stand en de camera zitten in StadPodium:
// dit component (de kaartjes) rendert niet opnieuw bij een nieuwe halte.

// Mobiel: elk kaartje plakt op de hoogste plek waar het nog volledig in beeld
// past, maar nooit hoger dan 38 % van het scherm (zoals op Nidus).
const HEADER = 76;
function usePlakHoogte(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const kaarten = [...container.querySelectorAll<HTMLElement>("[data-phase] > *")];
    function zet() {
      const vh = window.innerHeight;
      for (const kaart of kaarten) {
        const top = Math.max(HEADER + 8, Math.min(0.38 * vh, vh - kaart.offsetHeight - 0.03 * vh));
        kaart.style.setProperty("--plak-top", `${Math.round(top)}px`);
      }
    }
    zet();
    window.addEventListener("resize", zet);
    const resize = new ResizeObserver(zet);
    kaarten.forEach((kaart) => resize.observe(kaart));
    return () => {
      window.removeEventListener("resize", zet);
      resize.disconnect();
    };
  }, [containerRef]);
}

const LEES_VERHAAL = { nl: "Lees het verhaal", en: "Read the story" } as const;

type SceneInhoud = Pick<ProjectPagina, "soort" | "titel" | "lead" | "scene" | "wereld" | "wereldPad">;

export default function StadScene({ inhoud }: { inhoud: SceneInhoud }) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const { haltes, brug } = inhoud.scene;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="project-titel">
      <div className={`${styles.podiumPlek} ${styles.podiumHoog}`}>
        <StadPodium containerRef={containerRef} />
      </div>

      <div className={`${styles.kaarten} ${styles.plakKaarten} ${eigen.korteHaltes}`}>
        <div className={styles.stop} data-phase="overzicht">
          <header className={`${styles.kaart} ${styles.intro}`}>
            <p className={styles.eyebrow}>{t(inhoud.soort)}</p>
            <h1 id="project-titel" className={`${styles.titel} ${eigen.sceneTitel}`}>
              {t(inhoud.titel)}
            </h1>
            <p className={styles.pitch}>{t(inhoud.lead)}</p>
            {/* Naast de stad (breed scherm): eerst de wereld, dan het verhaal.
                Gewone link, geen next/link: de wereld is een aparte app achter
                een rewrite. */}
            <div className={`${eigen.acties} ${eigen.enkelBreed}`}>
              <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={inhoud.wereldPad}>
                {t(inhoud.wereld.knop)} <span aria-hidden="true">→</span>
              </a>
              <a className={eigen.verder} href="#verhaal">
                <span className={eigen.verderTekst}>{t(LEES_VERHAAL)}</span> <span aria-hidden="true">↓</span>
              </a>
            </div>
            {/* Mobiele opstelling: de wereld werkt het best op een computer,
                dus hier is het verhaal de eerste stap. Enkel een van de twee
                rijen bestaat voor de bezoeker (display: none). */}
            <div className={`${eigen.acties} ${eigen.enkelSmal}`}>
              <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href="#verhaal">
                {t(LEES_VERHAAL)} <span aria-hidden="true">↓</span>
              </a>
              <a className={eigen.verder} href={inhoud.wereldPad}>
                <span className={eigen.verderTekst}>{t(inhoud.wereld.knop)}</span> <span aria-hidden="true">→</span>
              </a>
            </div>
            <p className={eigen.noot}>{t(inhoud.wereld.kort)}</p>
          </header>
        </div>

        {haltes.map((halte, index) => (
          <div key={halte.stand} className={styles.stop} data-phase={halte.stand}>
            <article className={styles.kaart} aria-labelledby={`halte-${halte.stand}`}>
              <p className={styles.eyebrow}>
                <span className={eigen.halteNummer}>{String(index + 1).padStart(2, "0")}</span>
                {t(halte.eyebrow)}
              </p>
              <h2 id={`halte-${halte.stand}`} className={styles.kop}>
                {t(halte.kop)}
              </h2>
              <p className={styles.tekst}>{t(halte.tekst)}</p>
            </article>
          </div>
        ))}

        <div className={styles.stop} data-phase="overzicht">
          <div className={styles.kaart}>
            <p className={styles.eyebrow}>{t(brug.eyebrow)}</p>
            <h2 className={styles.kop}>{t(brug.kop)}</h2>
            <p className={styles.tekst}>{t(brug.tekst)}</p>
            <a className={eigen.verder} href="#werkwijze">
              <span className={eigen.verderTekst}>{t(brug.link)}</span> <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
