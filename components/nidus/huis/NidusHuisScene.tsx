"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import { SketchScope } from "@/components/sketch/SketchScope";
import {
  NIDUS_HIGHLIGHTS,
  NIDUS_LAYER_EYEBROW,
  NIDUS_STOPS as STOPS,
  nidusRedesignCopy as copy,
  nidusSceneCopy as TEKST,
} from "@/components/nidus/nidusRedesignCopy";
import { useLanguage } from "@/hooks/useLanguage";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import type { Bilingual } from "@/types/content";
import type { NidusCaseStudyContent } from "@/types/nidusCaseStudy";
import HuisPodium from "./HuisPodium";
import type { HuisStand } from "./Poppenhuis";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./NidusHuisScene.module.css";

// De bovenkant van de Nidus-pagina als één scène (feat/diorama-paginas):
// het papieren poppenhuis staat sticky over de volle breedte, en de kaartjes
// scrollen erover. Elk kaartje zet de camera op een laag van de architectuur
// (data-phase, zoals de cel op de LOWI-pagina). Vervangt NidusIntro en de
// vroegere architectuursectie: dezelfde inhoud, zelfde ankers
// (#nidus-intro, #nidus-architectuur) en sectie-id's. De tekst van de haltes
// staat in nidusRedesignCopy.ts, waar ook de Markdown-versie ze leest.

// "Nidus: case study" → "Nidus" groot, "case study" klein erboven.
function splitTitle(title: string): [string, string | null] {
  const index = title.indexOf(": ");
  return index === -1 ? [title, null] : [title.slice(0, index), title.slice(index + 2)];
}

// Mobiel: elk kaartje plakt op de hoogste plek waar het nog volledig in beeld
// past, maar nooit hoger dan 38 % van het scherm. Zo blijft het object van de
// halte zichtbaar boven het kaartje zolang je leest (review 17/12). De CSS
// (Scene.module.css, .plakKaarten) doet enkel iets op mobiel.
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

// De pitch per zin: op lage schermen valt de tweede zin visueel weg (en in
// landscape ook de derde), zodat het huis boven het titelkaartje zichtbaar
// blijft. De tekst blijft in de DOM, dus schermlezers en agents lezen alles.
const ZIN_KLASSE = [undefined, eigen.zinKort, eigen.zinLaag];
function Pitch({ tekst }: { tekst: string }) {
  const zinnen = tekst.split(/(?<=\.)\s+/);
  return (
    <p className={styles.pitch}>
      {zinnen.map((zin, i) => (
        <span key={i} className={ZIN_KLASSE[Math.min(i, 2)]}>
          {i > 0 ? " " : ""}
          {zin}
        </span>
      ))}
    </p>
  );
}

function Kaart({ fase, id, sectie, className, children }: {
  fase: HuisStand; id?: string; sectie?: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={styles.stop} data-phase={fase}>
      <article id={id} data-section-id={sectie} className={`${styles.kaart} ${className ?? ""}`}>
        {children}
      </article>
    </div>
  );
}

interface NidusHuisSceneProps {
  content: NidusCaseStudyContent;
  status?: Bilingual;
}

export default function NidusHuisScene({ content, status }: NidusHuisSceneProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const [introRef] = useSectionTracking<HTMLDivElement>("nidus-intro");
  const [archRef] = useSectionTracking<HTMLDivElement>("nidus-architectuur");
  const sketchState = useSketchReveal(introRef);
  const [titleMain, titleRest] = splitTitle(t(content.intro.title));
  const titels = content.sectionTitles;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="nidus-titel">
      <div className={`${styles.podiumPlek} ${styles.podiumHoog}`}>
        {/* de stand en de camera leven in HuisPodium: de kaartjes renderen niet mee */}
        <HuisPodium containerRef={containerRef} />
      </div>

      <div className={`${styles.kaarten} ${styles.plakKaarten}`}>
        <div ref={introRef} className={styles.stop} data-phase="overzicht">
          <header id="nidus-intro" data-section-id="nidus-intro" className={`${styles.kaart} ${styles.intro}`}>
            <SketchScope state={sketchState}>
              {/* "case study" staat als eyebrow boven "Nidus" (flex-volgorde),
                  maar blijft deel van de h1 */}
              <h1 id="nidus-titel" className={`${styles.titel} ${styles.titelMetEyebrow}`}>
                <span>{titleMain}</span>{" "}
                {titleRest ? <span className={styles.titelRest}>{titleRest}</span> : null}
              </h1>
              <p className={styles.ondertitel}>
                <HighlightPhrase text={t(content.intro.subtitle)} phrase={t(NIDUS_HIGHLIGHTS.introSubtitle)} delay={2} />
              </p>
              <Pitch tekst={t(content.intro.pitch)} />
              {status ? <p className={styles.status}>{t(status)}</p> : null}
              <nav className={`${styles.pageNav} ${eigen.introNav}`} aria-label={t(copy.pageNav)}>
                <a href="#nidus-architectuur">{t(titels.architecture)}</a>
                <a href="#nidus-screenshots">{t(copy.interface)}</a>
                <a href="#nidus-decision-log">{t(copy.decisions)}</a>
              </nav>
            </SketchScope>
          </header>
        </div>

        <div ref={archRef} className={styles.stop} data-phase="overzicht">
          <div id="nidus-architectuur" data-section-id="nidus-architectuur" className={`${styles.kaart} ${styles.tourKaart}`}>
            <p className={styles.eyebrow}>{t(NIDUS_LAYER_EYEBROW)}</p>
            <h2 className={styles.kop}>{t(titels.architecture)}</h2>
            <p className={styles.tekst}>
              <strong>{t(TEKST.tourKop)}.</strong> {t(TEKST.tourZin)}
            </p>
          </div>
        </div>

        {STOPS.map((stop) => {
          const delen = content.architecture.filter((c) => c.layer === stop.laag);
          return (
            <Kaart key={stop.laag} fase={stop.laag}>
              <p className={styles.eyebrow}>{stop.laag}</p>
              <h2 className={styles.kop}>{t(stop.titel)}</h2>
              <p className={styles.zin}>{t(stop.zin)}</p>
              <ul className={styles.delen}>
                {delen.map((deel) => (
                  <li key={deel.id}>
                    <h3 className={styles.deelNaam}>{deel.name}</h3>
                    <p className={styles.deelTech}>
                      {deel.tech} · {deel.hosting}
                    </p>
                    <p className={styles.tekst}>{t(deel.role)}</p>
                  </li>
                ))}
              </ul>
            </Kaart>
          );
        })}

        <Kaart fase="principes" className={styles.principesKaart}>
          <h2 className={styles.kop}>{t(TEKST.principes)}</h2>
          <p className={styles.zin}>{t(TEKST.principesZin)}</p>
          <ol className={styles.principes}>
            {content.principles.map((principe) => (
              <li key={principe.nl}>{t(principe)}</li>
            ))}
          </ol>
        </Kaart>

        {/* brug: de camera zoomt terug uit naar het hele huis, daarna schuift
            de scène weg en volgt de interface (review 17/12: geen abrupte breuk) */}
        <Kaart fase="overzicht">
          <p className={styles.eyebrow}>{t(TEKST.brugEyebrow)}</p>
          <h2 className={styles.kop}>{t(TEKST.brugKop)}</h2>
          <p className={styles.tekst}>{t(TEKST.brugZin)}</p>
          <nav className={styles.pageNav} aria-label={t(TEKST.brugKop)}>
            <a href="#nidus-screenshots">{t(copy.interface)}</a>
            <a href="#nidus-decision-log">{t(copy.decisions)}</a>
          </nav>
        </Kaart>
      </div>
    </section>
  );
}
