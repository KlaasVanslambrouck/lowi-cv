"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { GeslotenPost, WerkplaatsStand } from "@/content/gesloten/types";
import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";
import { MOBIEL, useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import Werkplaats, { CAMERA, rigTransform } from "./Werkplaats";
import { LogKruimel } from "@/components/log/LogKop";
import logStyles from "@/components/log/LogPost.module.css";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./Proces.module.css";

// De bovenkant van de gesloten log-post "proces in kaart": de papieren
// werkplaats staat sticky over de volle breedte, en de kaartjes scrollen
// erover. Elk kaartje zet de camera op een plek in de werkplaats
// (data-phase). Daarna volgt het lange verhaal als leespagina (ProcesRoute).
// Zelfde opbouw als de kerstcase (components/log/kerst/KerstkamerScene).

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

// Rustig: onderweg hooguit 20 % uitzoomen (review 17/12: 40 % pompte bij snel scrollen).
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0016, max: 0.2 } as const;

const MOBIEL_LAGER: Partial<Record<WerkplaatsStand, number>> = { partner: 14, model: 6 };

type SceneInhoud = Pick<GeslotenPost, "soort" | "titel" | "lead" | "scene">;

export default function ProcesScene({ inhoud }: { inhoud: SceneInhoud }) {
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as WerkplaatsStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => {
      const c = CAMERA[fase as WerkplaatsStand] ?? CAMERA.overzicht;
      // Mobiel: minder diep inzoomen, de strook boven het kaartje is klein,
      // en hoge dingen (de laptop op de statafel) iets lager in beeld.
      if (!window.matchMedia(MOBIEL).matches) return c;
      const zoom = fase === "overzicht" ? 0.66 : 0.8;
      return [c[0], c[1] + (MOBIEL_LAGER[fase as WerkplaatsStand] ?? 0), c[2], c[3], c[4], c[5] * zoom];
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
    <section ref={containerRef} className={styles.scene} aria-labelledby="log-titel">
      <div className={`${styles.podiumPlek} ${styles.podiumHoog}`}>
        <Werkplaats stand={stand} rigRef={rigRef} />
      </div>

      <div className={`${styles.kaarten} ${styles.plakKaarten}`}>
        <div className={styles.stop} data-phase="overzicht">
          <header className={`${styles.kaart} ${styles.intro}`}>
            <div className={logStyles.kopRegel}>
              <LogKruimel language={language} />
              <p className={styles.eyebrow}>{t(inhoud.soort)}</p>
            </div>
            <h1 id="log-titel" className={`${styles.titel} ${eigen.sceneTitel}`}>
              {t(inhoud.titel)}
            </h1>
            <p className={styles.pitch}>{t(inhoud.lead)}</p>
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
            <a className={eigen.verder} href="#verhaal">
              {t(brug.link)} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
