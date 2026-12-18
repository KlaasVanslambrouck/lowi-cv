"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, memo, useRef } from "react";
import CtaLink from "@/components/CtaLink";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import MarginNote from "@/components/sketch/MarginNote";
import { SketchScope } from "@/components/sketch/SketchScope";
import { aanbodBewijs, aanbodBewijsZin } from "@/components/home/aanbodBewijs";
import { cvMaand } from "@/components/home/cvVersie";
import { rondleiding as copy, type AanbodPunt } from "@/components/home/rondleidingCopy";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { ROLE } from "@/content/role";
import { useLanguage } from "@/hooks/useLanguage";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import { experienceFor } from "@/lib/experience";
import { localizedPath } from "@/lib/site";
import type { PortfolioContent } from "@/types/content";
import scene from "@/components/diorama/Scene.module.css";
import ctaStyles from "@/components/CtaLink.module.css";
import DorpPodium from "./DorpPodium";
import KopieerAdres from "./KopieerAdres";
import LogLinks from "./LogLinks";
import Loopbaan from "./Loopbaan";
import Portret from "./Portret";
import Sitefilm from "./Sitefilm";
import styles from "./DorpScene.module.css";

// De homepage als rondleiding door het papieren dorp (bouwronde "de
// boodschap", 17/12). Zes haltes in de volgorde waarin een klant beslist:
// wie is dit → wat kan hij voor mij doen → bewijs → hoe werkt hij →
// loopbaan → contact. Elk kaartje zet de camera op een plek (data-phase).
// Alle inhoud is gewone HTML; de scène is decoratief.
//
// Twee bomen naast elkaar (ronde 1 van de wereldklasse-review):
// - DorpPodium bezit de stand, de bewegingsvoorkeur en de camera en rendert
//   enkel het dorp;
// - Kaarten is een stabiele boom die niet opnieuw rendert bij een nieuwe
//   halte of een klik op "Beweging".
// De wrapper hieronder is een gewone <div>: elk kaartje is een eigen regio
// in <main>, met zijn kop als naam.

interface DorpSceneProps {
  content: PortfolioContent;
}

function mailto(adres: string, onderwerp: string): string {
  return `mailto:${adres}?subject=${encodeURIComponent(onderwerp)}`;
}

/** Tekstlink met een pijl die buiten de onderlijning valt. */
function Pijl() {
  return (
    <span className={styles.pijl} aria-hidden="true">
      →
    </span>
  );
}

const Kaarten = memo(function Kaarten({ content }: DorpSceneProps) {
  const { language, t } = useLanguage();
  const [heroRef] = useSectionTracking<HTMLDivElement>("hero");
  const [aanbodRef] = useSectionTracking<HTMLDivElement>("aanbod");
  const [werkRef] = useSectionTracking<HTMLDivElement>("werk");
  const [werkwijzeRef] = useSectionTracking<HTMLDivElement>("werkwijze");
  const [cvRef] = useSectionTracking<HTMLDivElement>("experience");
  const [contactRef] = useSectionTracking<HTMLDivElement>("contact");
  const heroState = useSketchReveal(heroRef);
  const hero = content.hero;
  const contact = content.contact;
  const [firstName, ...lastNames] = hero.name.split(" ");
  const nidus = content.lowi.projects.find((project) => project.caseStudyPath === "/nidus");
  // "rol · werkgever": op smalle schermen breekt de eyebrow op het middelpunt
  const [rol, werkgever] = t(hero.targetRole).split(" · ");
  // "Eerst begrijpen. Dan bouwen.": breekt enkel op de zinsgrens
  const handtekening = t(copy.handtekening).split(/(?<=\.)\s+/);
  const bewijs = aanbodBewijs(experienceFor(), language);
  const proces = GESLOTEN_TEASERS.find((teaser) => teaser.slug === "proces-in-kaart");

  function bewijsLink(punt: AanbodPunt) {
    if (!punt.bewijs) return null;
    if (punt.bewijs.naar === "nidus") {
      return (
        <Link className={styles.aanbodLink} href={localizedPath("/nidus", language)}>
          {t(punt.bewijs.label)}
        </Link>
      );
    }
    // de gesloten post: nofollow en geen prefetch, zoals in LogLinks
    return proces ? (
      <Link className={styles.aanbodLink} href={localizedPath(proces.basePath, language)} rel="nofollow" prefetch={false}>
        {t(punt.bewijs.label)}
      </Link>
    ) : null;
  }

  return (
    <div className={scene.kaarten}>
      {/* 1 · overzicht: wie, wat en de eerste stap, meteen leesbaar */}
      <div ref={heroRef} className={`${scene.stop} ${styles.halte}`} data-phase="overzicht" data-section-id="hero">
        <section className={`${scene.kaart} ${scene.intro} ${styles.hero}`} aria-labelledby="hero-naam">
          <Portret alt={`${t(copy.fotoVan)} ${hero.name}`} />
          <SketchScope state={heroState}>
            <p className={`${scene.eyebrow} ${styles.rol}`}>
              <span>{rol}</span>
              {werkgever ? (
                <>
                  <span className={styles.rolPunt}> · </span>
                  <span>{werkgever}</span>
                </>
              ) : null}
            </p>
            <h1 id="hero-naam" className={styles.naam}>
              {firstName} <br />
              {lastNames.join(" ")}
            </h1>
            <p className={styles.stelling}>
              <HighlightPhrase text={t(copy.stelling)} phrase={t(copy.stellingAccent)} delay={2} />
            </p>
            <MarginNote as="p" className={styles.handtekening} rotate={-2} delay={3}>
              {handtekening.map((zin, index) => (
                <Fragment key={zin}>
                  {index > 0 ? " " : null}
                  <span className={styles.zin}>{zin}</span>
                </Fragment>
              ))}
            </MarginNote>
            <div className={`${styles.acties} ${styles.geenPrint}`}>
              <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={mailto(contact.email, t(copy.mailOnderwerpHero))}>
                {t(copy.mailMe)}
              </a>
              <a className={styles.tekstLink} href="#cv">
                <span>{t(copy.bekijkCv)}</span>
              </a>
            </div>
            {/* de film: klein en ondergeschikt aan de mail-knop; enkel als hij online staat */}
            <Sitefilm mailHref={mailto(contact.email, t(copy.mailOnderwerpFilm))} mailLabel={t(copy.mailMe)} />
            {/* enkel op papier: de contactregel van een CV, onder de naam */}
            <p className={styles.enkelPrint}>
              {contact.email}
              {contact.linkedinUrl ? ` · ${contact.linkedinUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}` : ""}
              {` · ${t(contact.location)}`}
            </p>
          </SketchScope>
        </section>
      </div>

      {/* 2 · de studio: waarmee je bij mij terecht kunt */}
      <div ref={aanbodRef} className={`${scene.stop} ${styles.halte}`} data-phase="studio">
        <section id="aanbod" data-section-id="aanbod" className={scene.kaart} aria-labelledby="aanbod-titel">
          <p className={scene.eyebrow}>{t(copy.aanbodEyebrow)}</p>
          <h2 id="aanbod-titel" className={scene.kop}>{t(copy.aanbodKop)}</h2>
          <ul className={styles.aanbod}>
            {copy.aanbod.map((punt: AanbodPunt) => (
              <li key={punt.kop.nl}>
                <strong className={styles.aanbodKop}>{t(punt.kop)}</strong>{" "}
                <span className={styles.aanbodTekst}>{t(punt.tekst)}</span>{" "}
                {bewijsLink(punt)}
              </li>
            ))}
          </ul>
          {/* bewijs op de plek zelf: de rol en de jaren ervoor, uit de loopbaan */}
          {bewijs ? (
            <p className={styles.klein}>
              {t(aanbodBewijsZin(bewijs))}{" "}
              <a className={`${styles.aanbodLink} ${styles.geenPrint}`} href="#cv">
                {t(copy.bekijkCv)}
              </a>
            </p>
          ) : null}
          <a className={`${styles.tekstLink} ${styles.geenPrint}`} href="#contact">
            <span>{t(copy.aanbodVervolg)}</span>
            <Pijl />
          </a>
        </section>
      </div>

      {/* 3 · het huis: het bewijs */}
      <div ref={werkRef} className={`${scene.stop} ${styles.halte} ${styles.geenPrint}`} data-phase="nidus">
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
          <LogLinks kop={copy.logKop} alle={copy.allePosts} />
        </section>
      </div>

      {/* 4 · de serre: hoe ik werk, met LOWI als lab */}
      <div ref={werkwijzeRef} className={`${scene.stop} ${styles.halte} ${styles.geenPrint}`} data-phase="lowi">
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
      <div ref={cvRef} className={`${scene.stop} ${styles.halte} ${styles.lang}`} data-phase="pad">
        <Loopbaan content={content} />
      </div>

      {/* 6 · de brievenbus: contact */}
      <div ref={contactRef} className={`${scene.stop} ${styles.halte} ${styles.geenPrint}`} data-phase="post">
        <section id="contact" data-section-id="contact" className={`${scene.kaart} ${styles.contactKaart}`} aria-labelledby="contact-titel">
          {/* de echte foto, ook aan het einde: wie je mailt, zie je */}
          <Image
            className={styles.contactFoto}
            src="/portret/klaas-foto.webp"
            width={480}
            height={480}
            sizes="(max-width: 760px) 96px, (max-width: 1023px) and (orientation: portrait) 96px, 120px"
            alt={`${t(copy.fotoVan)} ${hero.name}`}
          />
          <p className={scene.eyebrow}>{t(copy.contactEyebrow)}</p>
          <h2 id="contact-titel" className={scene.kop}>{t(copy.contactKop)}</h2>
          <p className={scene.tekst}>{t(copy.contactTekst)}</p>
          {/* de relatie met het bureau hoort bij de vraag "wie mail ik?" */}
          <p className={scene.tekst}>{metWerkgeverLink(t(copy.contactBureau))}</p>
          <div className={styles.mailRij}>
            <a id="contact-adres" className={styles.mail} href={mailto(contact.email, t(copy.mailOnderwerpContact))}>
              {contact.email}
            </a>
            <KopieerAdres adres={contact.email} doelId="contact-adres" />
          </div>
          <p className={styles.klein}>{t(copy.contactAntwoord)}</p>
          <div className={styles.acties}>
            {contact.linkedinUrl ? (
              <a className={styles.tekstLink} href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">
                <span>LinkedIn</span>
              </a>
            ) : null}
            {contact.cvPdfAvailable ? (
              <a className={styles.tekstLink} href={contact.cvPdfUrl} download>
                <span>{t(copy.cvPdf)}</span>
              </a>
            ) : null}
          </div>
          <p className={styles.klein}>
            {t(contact.location)}
            {contact.cvPdfAvailable ? ` · ${t(copy.cvBijgewerkt)} ${t(cvMaand())}` : ""}
          </p>
        </section>
      </div>
    </div>
  );
});

// de eerste vermelding van de werkgever in een zin wordt een link naar zijn site
function metWerkgeverLink(zin: string) {
  const { name, url } = ROLE.employer;
  const i = zin.indexOf(name);
  if (i === -1 || !url) return zin;
  return (
    <>
      {zin.slice(0, i)}
      <a className={styles.aanbodLink} href={url} target="_blank" rel="noopener noreferrer">
        {name}
      </a>
      {zin.slice(i + name.length)}
    </>
  );
}

export default function DorpScene({ content }: DorpSceneProps) {
  // de container met alle [data-phase]-haltes: het podium leest er de stand
  // en de camera uit (useScrollVoortgang, useScrollCamera)
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={containerRef} className={scene.scene}>
      <div className={scene.podiumPlek}>
        <DorpPodium containerRef={containerRef} />
      </div>
      <Kaarten content={content} />
    </div>
  );
}
