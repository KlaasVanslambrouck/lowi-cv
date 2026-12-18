"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";
import BewegingKnop from "@/components/diorama/BewegingKnop";
import { siteChrome } from "@/content/siteChrome";
import { useLanguage } from "@/hooks/useLanguage";
import { basePathOf, localizedPath } from "@/lib/site";
import type { Bilingual, UILabels } from "@/types/content";
import styles from "@/styles/siteChrome.module.css";

export type SiteNavItem = "work" | "lowi" | "nidus" | "cv" | "contact";

interface SiteHeaderProps {
  /** Niet meer nodig (de themalabels staan in content/siteChrome.ts); blijft aanvaard. */
  labels?: UILabels;
  // Welke link de huidige pagina is. Weggelaten: afgeleid uit het pad.
  current?: SiteNavItem;
  /** knop "Beweging" voor pagina's met een papieren scène (feat/diorama-paginas) */
  showBeweging?: boolean;
}

// Navigatie "Werk · LOWI · Nidus · CV · Contact". CV staat er vast, op elke
// pagina en ook op mobiel: klanten willen de CV met één klik zien (17/12).
const copy = {
  navLabel: { nl: "Hoofdnavigatie", en: "Main navigation" },
  work: { nl: "Werk", en: "Work" },
  contact: { nl: "Contact", en: "Contact" },
  menu: { nl: "Menu", en: "Menu" },
  menuClose: { nl: "Sluiten", en: "Close" },
  skip: { nl: "Naar de inhoud", en: "Skip to content" },
  jarvis: { nl: "Vraag Jarvis", en: "Ask Jarvis" },
} satisfies Record<string, Bilingual>;

const NAV_ITEMS: { id: SiteNavItem; href: string; label: Bilingual }[] = [
  { id: "work", href: "/#werk", label: copy.work },
  { id: "lowi", href: "/lowi", label: { nl: "LOWI", en: "LOWI" } },
  { id: "nidus", href: "/nidus", label: { nl: "Nidus", en: "Nidus" } },
  { id: "cv", href: "/#cv", label: { nl: "CV", en: "CV" } },
  { id: "contact", href: "/#contact", label: copy.contact },
];

// Het menu sluit zichzelf wanneer de bezoeker zo ver verder scrolt.
const SLUIT_NA_SCROLL = 40;

// Bij welke link hoort dit pad? /lowi/... hoort bij LOWI, /log/... bij Werk.
function navItemVoorPad(basisPad: string): SiteNavItem | undefined {
  if (basisPad === "/lowi" || basisPad.startsWith("/lowi/")) return "lowi";
  if (basisPad === "/nidus" || basisPad.startsWith("/nidus/")) return "nidus";
  if (basisPad === "/log" || basisPad.startsWith("/log/")) return "work";
  return undefined;
}

// Sticky kop van het redesign: naam, navigatie, taal en thema; op mobiel
// achter een menuknop. De schakelaars houden hun eigen logica.
export default function SiteHeader({ current, showBeweging = false }: SiteHeaderProps) {
  const { language, t } = useLanguage();
  const basisPad = basePathOf((usePathname() ?? "/").replace(/\/+$/, "") || "/");
  const actief = current ?? navItemVoorPad(basisPad);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Het beeldmerk op de home zelf: terug naar boven in plaats van niets.
  const naarBoven = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const zonderSlash = (pad: string) => pad.replace(/\/+$/, "") || "/";
      if (zonderSlash(window.location.pathname) !== zonderSlash(localizedPath("/", language))) return;
      event.preventDefault();
      const rustig = document.documentElement.dataset.beweging === "uit";
      window.scrollTo({ top: 0, behavior: rustig ? "auto" : "smooth" });
    },
    [language],
  );

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    // Het paneel ligt over de inhoud: wie verder scrolt, is klaar met het menu.
    const start = window.scrollY;
    const handleScroll = () => {
      if (Math.abs(window.scrollY - start) > SLUIT_NA_SCROLL) setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [menuOpen]);

  // Jarvis openen vanuit het menu (afspraak met JarvisAsk: window-event
  // "cv-jarvis-open"). Na het sluiten gaat de focus terug naar de menuknop,
  // want de ingang zelf is dan weer verborgen.
  function vraagJarvis() {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("cv-jarvis-open", { detail: { terug: menuButtonRef.current } }));
  }

  function navLinks(onNavigate?: () => void) {
    return NAV_ITEMS.map((item) => {
      const exact = item.href === basisPad;
      return (
        <Link
          key={item.id}
          className={styles.navLink}
          href={localizedPath(item.href, language)}
          // "page" enkel op de pagina zelf; een onderliggende pagina is "true"
          aria-current={item.id === actief ? (exact ? "page" : "true") : undefined}
          onClick={onNavigate}
        >
          {t(item.label)}
        </Link>
      );
    });
  }

  return (
    <>
      <a className={styles.skip} href="#inhoud">
        {t(copy.skip)}
      </a>
      <header id="top" className={styles.header}>
        <div className={styles.headerBinnen}>
          <Link className={styles.brand} href={localizedPath("/", language)} onClick={naarBoven}>
            {/* Beeldmerk: Klaas in wol, zijn merkbeeld. De cirkel is het vak,
                het hoofd steekt erboven uit. Decoratief: de naam ernaast is de
                linktekst. Geen preload: op mobiel is de hero-foto het LCP-beeld. */}
            <span className={styles.brandMark}>
              <Image
                className={styles.brandMarkBeeld}
                src="/portret/klaas-wol.webp"
                width={480}
                height={559}
                sizes="46px"
                alt=""
                loading="eager"
              />
            </span>
            <span className={styles.brandName}>{siteChrome.name}</span>
          </Link>

          <nav className={styles.nav} aria-label={t(copy.navLabel)}>
            {navLinks()}
          </nav>

          <div className={styles.controls}>
            <LanguageToggle />
            <ThemeToggle />
            {showBeweging ? <BewegingKnop className={`${styles.iconKnop} ${styles.jsNodig}`} /> : null}
          </div>

          {/* mobiel: CV blijft één tik ver, naast de menuknop */}
          <div className={styles.mobielActies}>
            <Link className={styles.snelLink} href={localizedPath("/#cv", language)}>
              CV
            </Link>
            {/* De naam blijft "Menu"; de stand zit in aria-expanded. */}
            <button
              ref={menuButtonRef}
              type="button"
              className={`${styles.menuButton} ${styles.jsNodig}`}
              aria-label={t(copy.menu)}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span aria-hidden="true">{t(menuOpen ? copy.menuClose : copy.menu)}</span>
            </button>
          </div>
        </div>
        {/* voortgang op leespagina's: enkel CSS (html:has(#verhaal)) */}
        <span className={styles.voortgang} aria-hidden="true" />
      </header>

      {menuOpen ? <div className={styles.menuScrim} onClick={closeMenu} aria-hidden="true" /> : null}
      <div id={menuId} className={styles.menuPanel} hidden={!menuOpen}>
        <nav className={styles.menuNav} aria-label={t(copy.navLabel)}>
          {navLinks(closeMenu)}
        </nav>
        <div className={styles.menuControls}>
          <LanguageToggle />
          <ThemeToggle />
          {showBeweging ? <BewegingKnop className={`${styles.tekstKnop} ${styles.jsNodig}`} variant="tekst" /> : null}
          <button type="button" className={`${styles.tekstKnop} ${styles.jarvisIngang}`} onClick={vraagJarvis}>
            {t(copy.jarvis)}
          </button>
        </div>
      </div>
    </>
  );
}
