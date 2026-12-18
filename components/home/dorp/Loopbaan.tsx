"use client";

import { useEffect, useRef } from "react";
import { cvMaand } from "@/components/home/cvVersie";
import { rondleiding as copy } from "@/components/home/rondleidingCopy";
import { useLanguage } from "@/hooks/useLanguage";
import { experienceFor, type TimelineExperience } from "@/lib/experience";
import type { Bilingual, PortfolioContent } from "@/types/content";
import scene from "@/components/diorama/Scene.module.css";
import ctaStyles from "@/components/CtaLink.module.css";
import styles from "./Loopbaan.module.css";

// Halte 5 van de rondleiding: de loopbaan in het kort (nieuwste eerst) en de
// volledige CV in een <details>. Klanten willen ook de CV zien, dus die staat
// met één klik open, en zonder JavaScript blijft alles in de DOM (SEO, agents).
// Anker #cv (header) en sectie-id "experience" (analytics) blijven vast.
// Afdrukken: de home drukt af als CV, dus de <details> gaat open bij
// "beforeprint" en keert na het afdrukken terug naar hoe ze stond. De korte
// lijst verdwijnt dan op papier (Loopbaan.module.css), anders staat de
// loopbaan er twee keer.

function periode(entry: TimelineExperience, nu: string, t: (b: Bilingual) => string): string {
  if (entry.isCurrent) return `${entry.startDate.slice(0, 4)}–${nu}`;
  return entry.periodLabel ? t(entry.periodLabel) : entry.period;
}

export default function Loopbaan({ content }: { content: PortfolioContent }) {
  const { t } = useLanguage();
  const loopbaan = [...experienceFor()].reverse();
  const contact = content.contact;
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    let wasOpen: boolean | null = null;
    function voor() {
      const details = detailsRef.current;
      if (!details || wasOpen !== null) return;
      wasOpen = details.open;
      details.open = true;
    }
    function na() {
      const details = detailsRef.current;
      if (details && wasOpen !== null) details.open = wasOpen;
      wasOpen = null;
    }
    window.addEventListener("beforeprint", voor);
    window.addEventListener("afterprint", na);
    return () => {
      window.removeEventListener("beforeprint", voor);
      window.removeEventListener("afterprint", na);
    };
  }, []);

  return (
    <section id="cv" data-section-id="experience" className={`${scene.kaart} ${styles.kaart}`} aria-labelledby="cv-titel">
      {/* oud anker: links naar /#experience blijven werken */}
      <span id="experience" className={styles.anker} aria-hidden="true" />
      <p className={scene.eyebrow}>{t(copy.cvEyebrow)}</p>
      <h2 id="cv-titel" className={scene.kop}>{t(copy.cvKop)}</h2>
      <p className={`${scene.tekst} ${styles.geenPrint}`}>{t(copy.cvIntro)}</p>

      <ol className={`${styles.kort} ${styles.geenPrint}`}>
        {loopbaan.map((entry) => (
          <li key={`${entry.company}-${entry.startDate}`} className={styles.rij}>
            <span className={styles.jaren}>{periode(entry, t(copy.nu), t)}</span>
            <span className={styles.rol}>
              {t(entry.role)}
              <span className={styles.bedrijf}> · {entry.company}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* opleiding en talen in één regel: recruiters zoeken ze meteen */}
      <dl className={`${styles.feiten} ${styles.geenPrint}`}>
        <div>
          <dt>{t(copy.opleidingKort)}</dt>
          <dd>
            {content.education.map((entry) => `${t(entry.degree)} (${entry.institution.split(" (")[0]}, ${entry.period})`).join(" · ")}
          </dd>
        </div>
        <div>
          <dt>{t(copy.talenKort)}</dt>
          <dd>{content.languageSkills.map((skill) => `${t(skill.language)} (${t(skill.level).toLowerCase()})`).join(" · ")}</dd>
        </div>
      </dl>

      {contact.cvPdfAvailable ? (
        <div className={`${styles.acties} ${styles.geenPrint}`}>
          <a className={`${ctaStyles.cta} ${ctaStyles.outline}`} href={contact.cvPdfUrl} download>
            {t(copy.cvPdf)}
          </a>
          <span className={styles.versie}>
            {t(copy.cvBijgewerkt)} {t(cvMaand())}
          </span>
        </div>
      ) : null}

      <details ref={detailsRef} className={styles.volledig}>
        <summary className={styles.summary}>
          <span className={styles.open}>{t(copy.volledigeCv)}</span>
          <span className={styles.dicht}>{t(copy.volledigeCvSluiten)}</span>
        </summary>

        <div className={styles.cv}>
          <h3 className={styles.cvKop}>{t(copy.ervaring)}</h3>
          <ol className={styles.lijst}>
            {loopbaan.map((entry) => (
              <li key={`${entry.company}-${entry.startDate}`}>
                <p className={styles.jaren}>{periode(entry, t(copy.nu), t)}</p>
                <p className={styles.rol}>
                  {t(entry.role)}
                  <span className={styles.bedrijf}>
                    {" · "}
                    {entry.companyNote ? `${entry.company} (${t(entry.companyNote)})` : entry.company}
                  </span>
                </p>
                <p className={styles.uitleg}>{t(entry.description)}</p>
              </li>
            ))}
          </ol>

          <h3 className={styles.cvKop}>{t(copy.opleiding)}</h3>
          <ul className={styles.lijst}>
            {content.education.map((entry) => (
              <li key={`${entry.institution}-${entry.startDate}`}>
                <p className={styles.jaren}>{entry.period}</p>
                <p className={styles.rol}>
                  {t(entry.degree)}
                  <span className={styles.bedrijf}> · {entry.institution}</span>
                </p>
              </li>
            ))}
          </ul>

          <h3 className={styles.cvKop}>{t(copy.talen)}</h3>
          <ul className={styles.talen}>
            {content.languageSkills.map((skill) => (
              <li key={skill.language.nl}>
                <span className={styles.rol}>{t(skill.language)}</span> <span className={styles.bedrijf}>{t(skill.level)}</span>
              </li>
            ))}
          </ul>

          <h3 className={styles.cvKop}>{t(copy.watIkBouw)}</h3>
          <p className={styles.noot}>{t(copy.watIkBouwNoot)}</p>
          <ul className={styles.lijst}>
            {content.skillsSection.clusters.map((cluster) => (
              <li key={cluster.id}>
                <p className={styles.rol}>{t(cluster.title)}</p>
                <p className={styles.uitleg}>{t(cluster.context)}</p>
                <p className={styles.chips}>{cluster.items.map((item) => t(item)).join(" · ")}</p>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  );
}
