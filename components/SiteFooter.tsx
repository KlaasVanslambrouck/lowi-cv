"use client";

import Link from "next/link";
import { siteChrome } from "@/content/siteChrome";
import { useLanguage } from "@/hooks/useLanguage";
import { SITE_URL, localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import styles from "@/styles/siteChrome.module.css";

export type SitePage = "home" | "lowi" | "nidus" | "log";

interface SiteFooterProps {
  // De huidige pagina; de footer linkt naar de andere.
  current: SitePage;
}

const copy = {
  toTop: { nl: "Naar boven", en: "Back to top" },
  cv: { nl: "CV (PDF)", en: "CV (PDF)" },
  jarvis: { nl: "Vraag Jarvis", en: "Ask Jarvis" },
} satisfies Record<string, Bilingual>;

const PAGES: { id: SitePage; href: string; label: Bilingual }[] = [
  { id: "home", href: "/", label: { nl: "Home", en: "Home" } },
  { id: "lowi", href: "/lowi", label: { nl: "LOWI", en: "LOWI" } },
  { id: "nidus", href: "/nidus", label: { nl: "Nidus", en: "Nidus" } },
];

// Paginavoet op elke pagina: contact en CV staan er altijd (bouwronde "de
// boodschap", 17/12), zodat geen pagina doodloopt. Downloads telt
// AnalyticsObserver al.
export default function SiteFooter({ current }: SiteFooterProps) {
  const { language, t } = useLanguage();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerContact}>
        <span className={styles.footerName}>{siteChrome.name}</span>
        <a className={styles.footerMail} href={`mailto:${siteChrome.email}`}>
          {siteChrome.email}
        </a>
        {/* enkel op papier: waar deze pagina vandaan komt */}
        <span className={styles.footerPrintUrl}>{SITE_URL.replace(/^https?:\/\//, "")}</span>
        <p className={styles.footerNoot}>{t(siteChrome.analyticsTransparencyNote)}</p>
      </div>
      <nav className={styles.footerNav} aria-label="Footer">
        {/* #top = de SiteHeader */}
        <a className={styles.footerLink} href="#top">
          {t(copy.toTop)}
        </a>
        {PAGES.filter((page) => page.id !== current).map((page) => (
          <Link key={page.id} className={styles.footerLink} href={localizedPath(page.href, language)}>
            {t(page.label)}
          </Link>
        ))}
        {siteChrome.cvPdfAvailable ? (
          <a className={styles.footerLink} href={siteChrome.cvPdfUrl} download>
            {t(copy.cv)}
          </a>
        ) : null}
        {siteChrome.linkedinUrl ? (
          <a className={styles.footerLink} href={siteChrome.linkedinUrl} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        ) : null}
        {/* Enkel zichtbaar waar JarvisAsk gemount is (html[data-jarvis]). */}
        <button
          type="button"
          className={`${styles.footerLink} ${styles.jarvisIngang}`}
          onClick={(event) =>
            window.dispatchEvent(new CustomEvent("cv-jarvis-open", { detail: { terug: event.currentTarget } }))
          }
        >
          {t(copy.jarvis)}
        </button>
      </nav>
    </footer>
  );
}
