"use client";

import { useEffect, useRef, type RefObject } from "react";
import ctaStyles from "@/components/CtaLink.module.css";
import type { ProjectPagina, StadStand } from "@/content/oudenaarde1550";
import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import Stad, { CAMERA, rigTransform } from "./Stad";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./Oudenaarde.module.css";

// De bovenkant van de projectpagina Oudenaarde 1550: de papieren stad staat
// sticky over de volle breedte, en de kaartjes scrollen erover. Elk kaartje
// zet de camera op een plek in de stad (data-phase). Daarna volgt het lange
// verhaal als leespagina (OudenaardeRoute). Zelfde opbouw als de kerstcase en
// de procespost (components/log).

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

// Rustig: onderweg hooguit 20 % uitzoomen.
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0016, max: 0.2 } as const;

const LEES_VERHAAL = { nl: "Lees het verhaal", en: "Read the story" } as const;

type SceneInhoud = Pick<ProjectPagina, "soort" | "titel" | "lead" | "scene" | "wereld" | "wereldPad">;

export default function StadScene({ inhoud }: { inhoud: SceneInhoud }) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as StadStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => {
      const c = CAMERA[fase as StadStand] ?? CAMERA.overzicht;
      // Mobiel: minder diep inzoomen, de strook boven het kaartje is klein.
      if (!window.matchMedia("(max-width: 760px)").matches) return c;
      const zoom = fase === "overzicht" ? 0.7 : 0.78;
      return [c[0], c[1], c[2], c[3], c[4], c[5] * zoom];
    },
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });
  const { haltes, brug } = inhoud.scene;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="project-titel">
      <div className={`${styles.podiumPlek} ${styles.podiumHoog}`}>
        <Stad stand={stand} rigRef={rigRef} />
      </div>

      <div className={`${styles.kaarten} ${styles.plakKaarten}`}>
        <div className={styles.stop} data-phase="overzicht">
          <header className={`${styles.kaart} ${styles.intro}`}>
            <p className={styles.eyebrow}>{t(inhoud.soort)}</p>
            <h1 id="project-titel" className={`${styles.titel} ${eigen.sceneTitel}`}>
              {t(inhoud.titel)}
            </h1>
            <p className={styles.pitch}>{t(inhoud.lead)}</p>
            <div className={eigen.acties}>
              {/* Gewone link, geen next/link: de wereld is een aparte app achter een rewrite. */}
              <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={inhoud.wereldPad}>
                {t(inhoud.wereld.knop)} <span aria-hidden="true">→</span>
              </a>
              <a className={`${eigen.verder} ${eigen.enkelBreed}`} href="#verhaal">
                {t(LEES_VERHAAL)} <span aria-hidden="true">↓</span>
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
              {t(brug.link)} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
