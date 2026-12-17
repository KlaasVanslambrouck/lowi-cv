"use client";

import Image from "next/image";
import { useRef } from "react";
import CtaLink from "@/components/CtaLink";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import MarginNote from "@/components/sketch/MarginNote";
import { SketchScope } from "@/components/sketch/SketchScope";
import { rondleiding as copy } from "@/components/home/rondleidingCopy";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import type { PortfolioContent } from "@/types/content";
import scene from "@/components/diorama/Scene.module.css";
import ctaStyles from "@/components/CtaLink.module.css";
import { useBeweging } from "@/hooks/useBeweging";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import Dorp, { CAMERA, rigTransform, type DorpStand } from "./Dorp";
import LogLinks from "./LogLinks";
import Loopbaan from "./Loopbaan";
import Portret from "./Portret";
import styles from "./DorpScene.module.css";

// De homepage als rondleiding door het papieren dorp (bouwronde "de
// boodschap", 17/12). Zes haltes in de volgorde waarin een klant beslist:
// wie is dit → wat kan hij voor mij doen → bewijs → hoe werkt hij →
// loopbaan → contact. Elk kaartje zet de camera op een plek (data-phase).
// Alle inhoud is gewone HTML; de scène is decoratief.

interface DorpSceneProps {
  content: PortfolioContent;
}

// uitzoomen onderweg: positie = x, hoogte, z (in u), zoom = index 5
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.45 } as const;

export default function DorpScene({ content }: DorpSceneProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as DorpStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => CAMERA[fase as DorpStand] ?? CAMERA.overzicht,
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });
  const [heroRef] = useSectionTracking<HTMLDivElement>("hero");
  const [aanbodRef] = useSectionTracking<HTMLDivElement>("aanbod");
  const [werkRef] = useSectionTracking<HTMLDivElement>("werk");
  const [werkwijzeRef] = useSectionTracking<HTMLDivElement>("werkwijze");
  const [cvRef] = useSectionTracking<HTMLDivElement>("experience");
  const [contactRef] = useSectionTracking<HTMLDivElement>("contact");
  const heroState = useSketchReveal(heroRef);
  const hero = content.hero;
  const contact = content.contact;
  const mailto = `mailto:${contact.email}`;
  const [firstName, ...lastNames] = hero.name.split(" ");
  const nidus = content.lowi.projects.find((project) => project.caseStudyPath === "/nidus");

  return (
    <section ref={containerRef} className={scene.scene} aria-labelledby="hero-naam">
      <div className={scene.podiumPlek}>
        <Dorp stand={stand} rigRef={rigRef} />
      </div>

      <div className={scene.kaarten}>
        {/* 1 · overzicht: wie, wat en de eerste stap, meteen leesbaar */}
        <div ref={heroRef} className={scene.stop} data-phase="overzicht" data-section-id="hero">
          <header className={`${scene.kaart} ${scene.intro} ${styles.hero}`}>
            <Portret alt={`${t(copy.fotoVan)} ${hero.name}`} />
            <SketchScope state={heroState}>
              <p className={scene.eyebrow}>{t(hero.targetRole)}</p>
              <h1 id="hero-naam" className={styles.naam}>
                {firstName} <br />
                {lastNames.join(" ")}
              </h1>
              <p className={styles.stelling}>
                <HighlightPhrase text={t(copy.stelling)} phrase={t(copy.stellingAccent)} delay={2} />
              </p>
              <MarginNote as="p" className={styles.handtekening} rotate={-2} delay={3}>
                {t(copy.handtekening)}
              </MarginNote>
              <div className={styles.acties}>
                <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={mailto}>
                  {t(copy.mailMe)}
                </a>
                <a className={styles.tekstLink} href="#cv">
                  {t(copy.bekijkCv)}
                </a>
              </div>
            </SketchScope>
          </header>
        </div>

        {/* 2 · de studio: waarmee je bij mij terecht kunt */}
        <div ref={aanbodRef} className={scene.stop} data-phase="studio">
          <section id="aanbod" data-section-id="aanbod" className={`${scene.kaart} ${styles.breed}`} aria-labelledby="aanbod-titel">
            <p className={scene.eyebrow}>{t(copy.aanbodEyebrow)}</p>
            <h2 id="aanbod-titel" className={scene.kop}>{t(copy.aanbodKop)}</h2>
            <ul className={styles.aanbod}>
              {copy.aanbod.map((punt) => (
                <li key={punt.kop.nl}>
                  <strong className={styles.aanbodKop}>{t(punt.kop)}</strong>{" "}
                  <span className={styles.aanbodTekst}>{t(punt.tekst)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.klein}>{t(copy.contactBureau)}</p>
            <a className={styles.tekstLink} href="#contact">
              {t(copy.aanbodVervolg)}
              {"\u00a0"}
              <span aria-hidden="true">→</span>
            </a>
          </section>
        </div>

        {/* 3 · het huis: het bewijs */}
        <div ref={werkRef} className={scene.stop} data-phase="nidus">
          <section id="werk" data-section-id="werk" className={scene.kaart} aria-labelledby="werk-titel">
            <p className={scene.eyebrow}>{t(copy.werkEyebrow)}</p>
            <h2 id="werk-titel" className={scene.kop}>{t(copy.werkKop)}</h2>
            {nidus ? (
              <div className={styles.bewijs}>
                <h3 className={styles.bewijsNaam}>{nidus.name}</h3>
                <p className={scene.tekst}>{t(copy.nidusTagline)}</p>
                <CtaLink href="/nidus" interactionId="nidus_cta_duo" variant="link" arrow>
                  {t(copy.nidusLink)}
                </CtaLink>
              </div>
            ) : null}
            <div className={styles.bewijs}>
              <h3 className={styles.bewijsNaam}>{t(copy.kerstNaam)}</h3>
              <p className={scene.tekst}>{t(copy.kerstTagline)}</p>
              <CtaLink href="/log/een-kerst-in-wol" interactionId="kerst_case_cta" variant="link" arrow>
                {t(copy.kerstLink)}
              </CtaLink>
            </div>
            <LogLinks kop={copy.logKop} />
          </section>
        </div>

        {/* 4 · de serre: hoe ik werk, met LOWI als lab */}
        <div ref={werkwijzeRef} className={scene.stop} data-phase="lowi">
          <section id="werkwijze" data-section-id="werkwijze" className={scene.kaart} aria-labelledby="werkwijze-titel">
            <p className={scene.eyebrow}>{t(copy.werkwijzeEyebrow)}</p>
            <h2 id="werkwijze-titel" className={scene.kop}>{t(copy.werkwijzeKop)}</h2>
            <p className={scene.zin}>{t(copy.werkwijze)}</p>
            <p className={scene.tekst}>{t(copy.lowiZin)}</p>
            <CtaLink href={content.lowi.celPath} interactionId="lowi_cta_duo" variant="link" arrow>
              {t(copy.lowiLink)}
            </CtaLink>
            {/* klein en ondergeschikt: wat er nu in het lab loopt (de maquette in de serre) */}
            <div className={styles.bewijs}>
              <p className={scene.eyebrow}>{t(copy.labNuEyebrow)}</p>
              <h3 className={styles.bewijsNaam}>{t(copy.oudenaardeNaam)}</h3>
              <p className={`${scene.tekst} ${styles.nietMobiel}`}>{t(copy.oudenaardeTagline)}</p>
              <CtaLink href="/lowi/oudenaarde-1550" interactionId="oudenaarde_cta_home" variant="link" arrow>
                {t(copy.oudenaardeLink)}
              </CtaLink>
            </div>
          </section>
        </div>

        {/* 5 · het pad: de loopbaan, met de volledige CV uitklapbaar */}
        <div ref={cvRef} className={`${scene.stop} ${styles.lang}`} data-phase="pad">
          <Loopbaan content={content} />
        </div>

        {/* 6 · de brievenbus: contact */}
        <div ref={contactRef} className={scene.stop} data-phase="post">
          <section id="contact" data-section-id="contact" className={scene.kaart} aria-labelledby="contact-titel">
            {/* de echte foto, ook aan het einde: wie je mailt, zie je */}
            <Image
              className={styles.contactFoto}
              src="/portret/klaas-foto.webp"
              width={480}
              height={480}
              sizes="(max-width: 760px) 96px, 120px"
              alt={`${t(copy.fotoVan)} ${hero.name}`}
            />
            <p className={scene.eyebrow}>{t(copy.contactEyebrow)}</p>
            <h2 id="contact-titel" className={scene.kop}>{t(copy.contactKop)}</h2>
            <p className={scene.tekst}>{t(copy.contactTekst)}</p>
            <a className={styles.mail} href={mailto}>
              {contact.email}
            </a>
            <div className={styles.acties}>
              {contact.linkedinUrl ? (
                <a className={styles.tekstLink} href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              ) : null}
              {contact.cvPdfAvailable ? (
                <a className={styles.tekstLink} href={contact.cvPdfUrl} download>
                  {t(copy.cvPdf)}
                </a>
              ) : null}
            </div>
            <p className={styles.klein}>{t(contact.location)}</p>
          </section>
        </div>
      </div>
    </section>
  );
}
