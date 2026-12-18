"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { SITEFILM, SITEFILM_REGELS } from "@/content/sitefilm";
import { useAnalyticsSession } from "@/hooks/useAnalyticsSession";
import { useLanguage } from "@/hooks/useLanguage";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { sitefilmBronnen, sitefilmOndertitelPad } from "@/lib/sitefilm";
import styles from "./Sitefilm.module.css";

// De sitefilm in het eerste kaartje van de home: een klein knopje met een
// still, dat een speler opent. Bewust geen hero-video die vanzelf loopt: de
// scène is het dorp, en de site belooft "geen eindeloze animaties". De film
// start pas na een klik, met geluid (de bezoeker vroeg erom). Escape, de
// sluitknop en een klik naast de film sluiten de speler; de focus keert
// terug naar het knopje (native <dialog>). Wat de stem zegt, staat als HTML
// in de speler en als ondertitels (content/sitefilm.ts).

interface SitefilmProps {
  /** href van de mail-knop van de hero, voor de stap na de film */
  mailHref: string;
  mailLabel: string;
}

export default function Sitefilm({ mailHref, mailLabel }: SitefilmProps) {
  const { language, t } = useLanguage();
  const sessionId = useAnalyticsSession();
  const dialoog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [gedaan, setGedaan] = useState(false);
  const [fout, setFout] = useState(false);
  // begon de druk op het donker naast de film? (zie onClick van de dialog)
  const drukOpBackdrop = useRef(false);
  const bronnen = sitefilmBronnen();
  if (!bronnen) return null;

  function meld(interactionId: "sitefilm_open" | "sitefilm_einde") {
    if (sessionId) trackEvent({ sessionId, eventType: "interaction", eventData: { interactionId } });
  }

  function open() {
    const d = dialoog.current;
    const v = video.current;
    if (!d || !v) return;
    d.showModal();
    meld("sitefilm_open");
    // Binnen de klik: de browser laat de film dan met geluid starten. Lukt
    // dat toch niet, dan staan de bedieningsknoppen er.
    if (v.ended) v.currentTime = 0;
    setGedaan(false);
    v.play().catch(() => {});
  }

  function sluit() {
    dialoog.current?.close();
  }

  return (
    <>
      <button type="button" className={styles.knop} onClick={open} aria-haspopup="dialog">
        <span className={styles.still}>
          <Image src={SITEFILM.poster} width={1280} height={720} sizes="112px" alt="" />
          <span className={styles.speel} aria-hidden="true" />
        </span>
        <span className={styles.label}>
          <span className={styles.labelKop}>{t(SITEFILM.knop)}</span>
          <span className={styles.labelMeta}>{t(SITEFILM.knopMeta)}</span>
        </span>
      </button>

      <dialog
        ref={dialoog}
        className={styles.dialoog}
        aria-labelledby="sitefilm-titel"
        onClose={() => video.current?.pause()}
        onPointerDown={(e) => {
          drukOpBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          // Een klik naast de film (op het donker) sluit, net als Escape. Enkel
          // als ook de druk daar begon: wie tekst selecteert en buiten de
          // lijst loslaat, sluit de speler niet per ongeluk.
          if (e.target === e.currentTarget && drukOpBackdrop.current) sluit();
          drukOpBackdrop.current = false;
        }}
      >
        <div className={styles.lijst}>
          <div className={styles.balk}>
            <h2 id="sitefilm-titel" className={styles.titel}>
              {t(SITEFILM.titel)}
            </h2>
            <button type="button" className={styles.sluit} onClick={sluit}>
              {t(SITEFILM.sluiten)}
              <span aria-hidden="true"> ×</span>
            </button>
          </div>

          <video
            ref={video}
            className={styles.film}
            aria-labelledby="sitefilm-titel"
            poster={SITEFILM.poster}
            controls
            playsInline
            preload="none"
            width={1920}
            height={1080}
            onEnded={() => {
              setGedaan(true);
              meld("sitefilm_einde");
            }}
            onPlay={() => {
              setGedaan(false);
              setFout(false);
            }}
          >
            <source src={bronnen.groot} type="video/mp4" media="(min-width: 900px)" />
            {/* een fout op de laatste bron = geen enkele bron werkte */}
            <source src={bronnen.klein} type="video/mp4" onError={() => setFout(true)} />
            <track kind="captions" src={sitefilmOndertitelPad("en")} srcLang="en" label="English" />
            <track kind="subtitles" src={sitefilmOndertitelPad("nl")} srcLang="nl" label="Nederlands" />
          </video>

          {fout ? (
            <p className={styles.fout} role="alert">
              {t(SITEFILM.fout)}
            </p>
          ) : null}

          <div className={styles.onder}>
            <details className={styles.tekst} open={fout || undefined}>
              <summary>{t(SITEFILM.tekstVanDeFilm)}</summary>
              <p className={styles.beschrijving}>{t(SITEFILM.beschrijving)}</p>
              <ol className={styles.regels}>
                {SITEFILM_REGELS.map((regel) => (
                  <li key={regel.start}>
                    {regel.beeld ? <span className={styles.beeld}>{t(regel.beeld)}</span> : null}
                    <span className={styles.gezegd}>{regel[language]}</span>
                    {/* op de NL-pagina ook de Engelse zin zoals hij in de film klinkt */}
                    {language === "nl" ? (
                      <span className={styles.origineel} lang="en">
                        {regel.en}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
              <p className={styles.vertaling}>{t(SITEFILM.ondertitels)}</p>
            </details>
            {/* de live region staat er altijd, zodat schermlezers de inhoud voorlezen */}
            <p className={styles.na} role="status">
              {gedaan ? (
                <>
                  {t(SITEFILM.naDeFilm)}{" "}
                  <a className={styles.mail} href={mailHref}>
                    {mailLabel}
                  </a>
                </>
              ) : null}
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
