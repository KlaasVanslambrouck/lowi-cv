import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteChrome } from "@/content/siteChrome";
import { localizedPath } from "@/lib/site";
import type { Language } from "@/types/content";
import styles from "@/styles/siteStatus.module.css";

// Gedeelde opbouw van de 404 (SiteNotFound) en het foutscherm (RouteError):
// een eenvoudige kop met het beeldmerk en de vaste links, en een papieren
// kaartje. Geen hooks en geen providers: dit rendert ook buiten de layouts.

const NAV: { href: `/${string}`; label: Record<Language, string> }[] = [
  { href: "/#werk", label: { nl: "Werk", en: "Work" } },
  { href: "/lowi", label: { nl: "LOWI", en: "LOWI" } },
  { href: "/nidus", label: { nl: "Nidus", en: "Nidus" } },
  { href: "/#cv", label: { nl: "CV", en: "CV" } },
];

export function StatusKop({ language }: { language: Language }) {
  return (
    <header className={styles.kop}>
      <Link className={styles.merk} href={localizedPath("/", language)}>
        {/* Klaas in wol, zijn merkbeeld; decoratief naast de naam */}
        <span className={styles.merkBeeld}>
          <Image src="/portret/klaas-wol.webp" width={480} height={559} sizes="46px" alt="" />
        </span>
        <span className={styles.merkNaam}>{siteChrome.name}</span>
      </Link>
      <nav className={styles.nav} aria-label={language === "nl" ? "Hoofdnavigatie" : "Main navigation"}>
        {NAV.map((item) => (
          <Link key={item.href} className={styles.navLink} href={localizedPath(item.href, language)}>
            {item.label[language]}
          </Link>
        ))}
      </nav>
    </header>
  );
}

interface StatusKaartProps {
  titleId: string;
  eyebrow: string;
  titel: string;
  tekst: string;
  children: ReactNode;
}

export function StatusKaart({ titleId, eyebrow, titel, tekst, children }: StatusKaartProps) {
  return (
    <main className={styles.main}>
      <section className={styles.kaart} aria-labelledby={titleId}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 id={titleId} className={styles.titel}>
          {titel}
        </h1>
        <p className={styles.tekst}>{tekst}</p>
        {children}
      </section>
    </main>
  );
}
