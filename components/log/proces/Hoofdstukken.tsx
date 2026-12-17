"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import type { Bilingual } from "@/types/content";
import styles from "./Proces.module.css";

// Een rustige inhoudstafel naast het verhaal (enkel op brede schermen). Het
// hoofdstuk dat je leest, staat gemarkeerd (aria-current). Gewone links naar
// ankers: werkt ook zonder JavaScript.

/** Compact (onder 1240px): een uitklaplijst die dichtgaat na een keuze. */
export function HoofdstukkenKlein({ hoofdstukken }: { hoofdstukken: readonly { id: string; kop: Bilingual }[] }) {
  const { t } = useLanguage();
  return (
    <details className={styles.inhoudKlein}>
      <summary>{t({ nl: "In dit verhaal", en: "In this story" })}</summary>
      <ol>
        {hoofdstukken.map(({ id, kop }, index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => {
                // eerst dichtklappen, dan springen: anders schuift het doel weg
                event.preventDefault();
                event.currentTarget.closest("details")?.removeAttribute("open");
                document.getElementById(id)?.scrollIntoView();
                history.replaceState(null, "", `#${id}`);
              }}
            >
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              {t(kop)}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

export default function Hoofdstukken({ hoofdstukken }: { hoofdstukken: readonly { id: string; kop: Bilingual }[] }) {
  const { t } = useLanguage();
  const [actief, setActief] = useState<string | null>(null);

  useEffect(() => {
    const secties = hoofdstukken.map(({ id }) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    let frame = 0;
    function meet() {
      frame = 0;
      const lijn = window.innerHeight * 0.35;
      let huidig: string | null = null;
      for (const sectie of secties) if (sectie.getBoundingClientRect().top < lijn) huidig = sectie.id;
      setActief(huidig);
    }
    function plan() {
      if (!frame) frame = requestAnimationFrame(meet);
    }
    plan();
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
    };
  }, [hoofdstukken]);

  return (
    <nav className={styles.hoofdstukken} aria-label={t({ nl: "Hoofdstukken", en: "Chapters" })}>
      <div className={styles.hoofdstukkenBinnen}>
      <p className={styles.hoofdstukkenKop}>{t({ nl: "In dit verhaal", en: "In this story" })}</p>
      <ol>
        {hoofdstukken.map(({ id, kop }, index) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={actief === id ? "location" : undefined}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              {t(kop)}
            </a>
          </li>
        ))}
      </ol>
      </div>
    </nav>
  );
}
