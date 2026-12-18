"use client";

import Link from "next/link";
import PortfolioDesign from "@/components/PortfolioDesign";
import { StatusKaart, StatusKop } from "@/components/SiteStatus";
import { siteChrome } from "@/content/siteChrome";
import { useLanguage } from "@/hooks/useLanguage";
import { localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import cta from "@/components/CtaLink.module.css";
import styles from "@/styles/siteStatus.module.css";

const ERROR_COPY = {
  eyebrow: { nl: "Fout", en: "Error" },
  title: { nl: "Er ging iets mis.", en: "Something went wrong." },
  body: {
    nl: "Deze pagina kon niet volledig laden. Probeer opnieuw of ga terug naar de start.",
    en: "This page could not load completely. Try again or go back to the start.",
  },
  retry: { nl: "Opnieuw proberen", en: "Try again" },
  home: { nl: "Naar de start", en: "Back to start" },
  mail: { nl: "Mail me:", en: "Email me:" },
} satisfies Record<string, Bilingual>;

// Foutscherm voor de publieke pagina's; gebruikt door app/(nl)/error.tsx en
// app/(en)/en/error.tsx. Rendert binnen de root layout, dus de taal komt uit
// de route zoals overal en het thema staat al op <html> (inline script).
export default function RouteError({ reset }: { reset: () => void }) {
  const { language, t } = useLanguage();

  return (
    <PortfolioDesign className={styles.pagina}>
      <div className={styles.taal}>
        <StatusKop language={language} />
        <StatusKaart
          titleId="public-error-title"
          eyebrow={t(ERROR_COPY.eyebrow)}
          titel={t(ERROR_COPY.title)}
          tekst={t(ERROR_COPY.body)}
        >
          <div className={styles.acties}>
            <button type="button" className={`${cta.cta} ${cta.primary} ${styles.knop}`} onClick={reset}>
              {t(ERROR_COPY.retry)}
            </button>
            <Link className={styles.link} href={localizedPath("/", language)}>
              {t(ERROR_COPY.home)}
            </Link>
          </div>
          <p className={styles.tekst}>
            {t(ERROR_COPY.mail)}{" "}
            <a className={styles.link} href={`mailto:${siteChrome.email}`}>
              {siteChrome.email}
            </a>
          </p>
        </StatusKaart>
      </div>
    </PortfolioDesign>
  );
}
