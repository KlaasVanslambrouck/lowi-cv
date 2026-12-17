"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { LogPost } from "@/content/logPosts";
import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import Kerstkamer, { CAMERA, rigTransform, type KamerStand } from "./Kerstkamer";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./KerstkamerScene.module.css";

// De bovenkant van de kerstcase (feat/kerstcase): de papieren woonkamer staat
// sticky over de volle breedte, en de kaartjes scrollen erover. Elk kaartje
// zet de camera op een stuk van het project (data-phase). Daarna volgt het
// lange verhaal als gewone leespagina (LogPostRoute).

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

const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.4 } as const;

export default function KerstkamerScene({ post }: { post: LogPost }) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as KamerStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => {
      const c = CAMERA[fase as KamerStand] ?? CAMERA.overzicht;
      // Mobiel: minder diep inzoomen bij de haltes (de strook boven het kaartje
      // is klein), maar het overzicht wel groot genoeg: geen lege band eronder.
      const zoom = 0.8;
      return window.matchMedia("(max-width: 760px)").matches ? [c[0], c[1], c[2], c[3], c[4], c[5] * zoom] : c;
    },
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });
  const [introRef] = useSectionTracking<HTMLDivElement>("kerst-intro");
  const rondleiding = post.rondleiding;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="log-titel">
      <div className={`${styles.podiumPlek} ${styles.podiumHoog} ${eigen.podium}`} data-stand={stand}>
        <Kerstkamer stand={stand} rigRef={rigRef} />
      </div>

      <div className={`${styles.kaarten} ${styles.plakKaarten}`}>
        <div ref={introRef} className={styles.stop} data-phase="overzicht">
          <header id="kerst-intro" data-section-id="kerst-intro" className={`${styles.kaart} ${styles.intro}`}>
            <p className={styles.eyebrow}>{t(post.soort)}</p>
            <h1 id="log-titel" className={`${styles.titel} ${eigen.titel}`}>
              {t(post.titel)}
            </h1>
            <p className={styles.pitch}>{t(post.lead)}</p>
          </header>
        </div>

        {rondleiding?.haltes.map((halte) => (
          <div key={halte.stand} className={styles.stop} data-phase={halte.stand}>
            <article className={styles.kaart}>
              <p className={styles.eyebrow}>{t(halte.eyebrow)}</p>
              <h2 className={styles.kop}>{t(halte.kop)}</h2>
              <p className={styles.tekst}>{t(halte.tekst)}</p>
            </article>
          </div>
        ))}

        {rondleiding ? (
          <div className={styles.stop} data-phase="slot">
            <div className={styles.kaart}>
              <p className={styles.eyebrow}>{t(rondleiding.brug.eyebrow)}</p>
              <h2 className={styles.kop}>{t(rondleiding.brug.kop)}</h2>
              <p className={styles.tekst}>{t(rondleiding.brug.tekst)}</p>
              <a className={eigen.verder} href="#verhaal">
                {t(rondleiding.brug.link)}
                {" "}
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
