"use client";

import { useRef } from "react";
import CtaLink from "@/components/CtaLink";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import NidusCta from "@/components/NidusCta";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import MarginNote from "@/components/sketch/MarginNote";
import { SketchScope } from "@/components/sketch/SketchScope";
import Stamp from "@/components/sketch/Stamp";
import { HOME_HIGHLIGHTS, homeRedesignCopy as copy } from "@/components/home/homeRedesignCopy";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import { experienceFor } from "@/lib/experience";
import type { Bilingual, PortfolioContent } from "@/types/content";
import scene from "@/components/diorama/Scene.module.css";
import BewegingKnop from "@/components/diorama/BewegingKnop";
import { useBeweging } from "@/hooks/useBeweging";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import Dorp, { CAMERA, rigTransform, type DorpStand } from "./Dorp";
import styles from "./DorpScene.module.css";

// De bovenkant van de homepage als één scène (feat/diorama-paginas): het
// papieren dorp staat sticky over de volle breedte en de kaartjes scrollen
// erover. Elk kaartje zet de camera op een plek (data-phase). Vervangt de
// hero, het duo Nidus | LOWI, "Wie ik ben" en "Ervaring": dezelfde inhoud,
// dezelfde ankers (#about, #experience) en sectie-id's (hero, duo, about,
// experience).

interface DorpSceneProps {
  content: PortfolioContent;
  ctaLabels: { hero: Bilingual; about: Bilingual };
}

const TEKST = {
  nidusPlek: { nl: "Rechts achteraan: het huis met het nest", en: "Back right: the house with the nest" },
  lowiPlek: { nl: "Links achteraan: de serre met de cel", en: "Back left: the greenhouse with the cell" },
  nu: { nl: "nu", en: "now" },
} satisfies Record<string, Bilingual>;

// "01" en "02 · Ervaring", zoals de sectienummers op de rest van de pagina.
function numbered(number: string, title?: Bilingual): Bilingual {
  return title ? { nl: `${number} · ${title.nl}`, en: `${number} · ${title.en}` } : { nl: number, en: number };
}

// uitzoomen onderweg: positie = x, hoogte, z (in u), zoom = index 5
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.45 } as const;

export default function DorpScene({ content, ctaLabels }: DorpSceneProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as DorpStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging, wisselBeweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => CAMERA[fase as DorpStand] ?? CAMERA.overzicht,
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    boog: BOOG,
  });
  const [heroRef] = useSectionTracking<HTMLDivElement>("hero");
  const [duoRef] = useSectionTracking<HTMLDivElement>("duo");
  const [aboutRef] = useSectionTracking<HTMLDivElement>("about");
  const [experienceRef] = useSectionTracking<HTMLDivElement>("experience");
  const heroState = useSketchReveal(heroRef);
  const aboutState = useSketchReveal(aboutRef);
  const experienceState = useSketchReveal(experienceRef);
  const hero = content.hero;
  const [firstName, ...lastNames] = hero.name.split(" ");
  const nidus = content.lowi.projects.find((project) => project.caseStudyPath === "/nidus");

  return (
    <section ref={containerRef} className={scene.scene} aria-labelledby="hero-naam">
      <div className={scene.podiumPlek}>
        <Dorp stand={stand} rigRef={rigRef} jaren={{ mengtafel: "2010", podium: "2012", analyse: "2021", nu: `2026 · ${t(TEKST.nu)}` }} />
        <BewegingKnop aan={beweging} wissel={wisselBeweging} />
      </div>

      <div className={scene.kaarten}>
        {/* hero: wie, rol en de stelling, meteen leesbaar (recruiters) */}
        <div ref={heroRef} className={scene.stop} data-phase="overzicht" data-section-id="hero">
          <header className={`${scene.kaart} ${scene.intro} ${styles.hero}`}>
            <SketchScope state={heroState}>
              <p className={styles.rollen}>
                <span className={scene.eyebrow}>{t(hero.currentRole)}</span>{" "}
                <span className={styles.doel}>{t(hero.targetRole)}</span>
              </p>
              <h1 id="hero-naam" className={styles.naam}>
                {firstName} <br />
                {lastNames.join(" ")}
              </h1>
              <p className={styles.stelling}>
                <HighlightPhrase text={t(hero.thesis)} phrase={t(HOME_HIGHLIGHTS.thesis)} delay={2} />
              </p>
              <div className={styles.acties}>
                <NidusCta interactionId="nidus_cta_hero" variant="primary" arrow>
                  {t(ctaLabels.hero)}
                </NidusCta>
                <a className={styles.tekstLink} href="#about">
                  {t(copy.aboutShort)}
                </a>
                {hero.liveLabel ? <Stamp delay={4}>{t(hero.liveLabel)}</Stamp> : null}
              </div>
              <p className={scene.tekst}>{t(hero.identityLine)}</p>
              <ul className={styles.chips} aria-label="Focus areas">
                {hero.focusAreas.map((focusArea) => (
                  <li key={focusArea} className={styles.chip}>
                    {focusArea}
                  </li>
                ))}
              </ul>
            </SketchScope>
          </header>
        </div>

        {/* het duo: Nidus en LOWI, elk met een eigen plek in het dorp */}
        <div ref={duoRef} data-section-id="duo">
          {nidus ? (
            <div className={scene.stop} data-phase="nidus">
              <article className={scene.kaart}>
                <p className={scene.eyebrow}>{t(TEKST.nidusPlek)}</p>
                <h2 className={scene.kop}>{nidus.name}</h2>
                <p className={scene.zin}>{t(nidus.tagline)}</p>
                <CtaLink href="/nidus" interactionId="nidus_cta_duo" variant="link" arrow>
                  {t(nidus.caseStudyLinkLabel ?? content.uiLabels.caseStudyLinkLabel)}
                </CtaLink>
              </article>
            </div>
          ) : null}
          <div className={scene.stop} data-phase="lowi">
            <article className={scene.kaart}>
              <p className={scene.eyebrow}>{t(TEKST.lowiPlek)}</p>
              <h2 className={scene.kop}>LOWI</h2>
              <p className={scene.zin}>Lab of Wonder and Imagination</p>
              <CtaLink href={content.lowi.celPath} interactionId="lowi_cta_duo" variant="link" arrow>
                {t(content.lowi.celLinkLabel)}
              </CtaLink>
            </article>
          </div>
        </div>

        {/* wie ik ben: het atelier */}
        <div ref={aboutRef} className={scene.stop} data-phase="atelier">
          <section id="about" data-section-id="about" className={scene.kaart} aria-labelledby="about-titel">
            <SketchScope state={aboutState}>
              <p className={scene.eyebrow}>{t(numbered("01"))}</p>
              <h2 id="about-titel" className={scene.kop}>{t(content.aboutMe.heading)}</h2>
              <p className={scene.tekst}>
                <HighlightPhrase text={t(content.aboutMe.body)} phrase={t(HOME_HIGHLIGHTS.about)} delay={2} />
              </p>
              <NidusCta interactionId="nidus_cta_about" variant="link" arrow>
                {t(ctaLabels.about)}
              </NidusCta>
            </SketchScope>
          </section>
        </div>

        {/* ervaring: het loopbaanpad */}
        <div ref={experienceRef} className={`${scene.stop} ${styles.lang}`} data-phase="pad">
          <section id="experience" data-section-id="experience" className={`${scene.kaart} ${styles.ervaring}`} aria-labelledby="experience-titel">
            <SketchScope state={experienceState}>
              <p className={scene.eyebrow}>{t(numbered("02", content.sectionTitles.experience))}</p>
              <h2 id="experience-titel" className={scene.kop}>{t(copy.experienceHeading)}</h2>
              <p className={styles.route}>{t(copy.experienceRoute)}</p>
              <MarginNote as="p" rotate={-3} delay={2}>
                {t(copy.experienceNote)}
              </MarginNote>
              <ExperienceTimeline entries={experienceFor()} explainButtonLabel={content.uiLabels.jarvisExplainButton} />
            </SketchScope>
          </section>
        </div>
      </div>
    </section>
  );
}
