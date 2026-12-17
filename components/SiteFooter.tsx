"use client";

import Link from "next/link";
import { placeholderContent } from "@/content/placeholderContent";
import { useLanguage } from "@/hooks/useLanguage";
import { localizedPath } from "@/lib/site";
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
  contact: { nl: "Contact", en: "Contact" },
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
  const contact = placeholderContent.contact;

  return (
    <footer className={styles.footer}>
      <div className={styles.footerContact}>
        <span className={styles.footerName}>{placeholderContent.hero.name}</span>
        <a className={styles.footerMail} href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
        <p className={styles.footerNoot}>{t(placeholderContent.uiLabels.analyticsTransparencyNote)}</p>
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
        {contact.cvPdfAvailable ? (
          <a className={styles.footerLink} href={contact.cvPdfUrl} download>
            {t(copy.cv)}
          </a>
        ) : null}
        {contact.linkedinUrl ? (
          <a className={styles.footerLink} href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        ) : null}
      </nav>
    </footer>
  );
}
