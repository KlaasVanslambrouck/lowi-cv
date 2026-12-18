"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import type { Bilingual } from "@/types/content";
import styles from "./Proces.module.css";

// De inhoudstafel van een lange leespagina, in twee vormen:
// - Hoofdstukken: een rustige lijst naast het verhaal (vanaf 1240px);
// - HoofdstukkenKlein: één regel die onder de site-header plakt, met het
//   hoofdstuk dat je leest erbij, en die openklapt bij tikken (daaronder).
// Beide markeren het huidige hoofdstuk (aria-current="location") via
// useActiefHoofdstuk. Gewone links naar ankers: werkt ook zonder JavaScript.

type HoofdstukLijst = readonly { id: string; kop: Bilingual }[];

/** Een hoofdstuk "gaat in" zodra zijn bovenrand deze lijn passeert (deel van de vensterhoogte). */
export const LEESLIJN = 0.35;

/** Het laatste hoofdstuk waarvan de bovenrand boven de lijn ligt; null vóór het eerste. */
export function actiefHoofdstuk(bovenranden: readonly { id: string; top: number }[], lijn: number): string | null {
  let huidig: string | null = null;
  for (const { id, top } of bovenranden) if (top < lijn) huidig = id;
  return huidig;
}

/**
 * Het hoofdstuk dat de lezer nu leest. Meet per animatieframe, en enkel
 * wanneer de tafel zelf zichtbaar is (de andere vorm staat dan op display: none).
 */
function useActiefHoofdstuk(hoofdstukken: HoofdstukLijst, zichtbaarRef: RefObject<HTMLElement | null>): string | null {
  const [actief, setActief] = useState<string | null>(null);

  useEffect(() => {
    const secties = hoofdstukken.map(({ id }) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    let frame = 0;
    function meet() {
      frame = 0;
      if (zichtbaarRef.current && zichtbaarRef.current.getClientRects().length === 0) return;
      setActief(
        actiefHoofdstuk(
          secties.map((sectie) => ({ id: sectie.id, top: sectie.getBoundingClientRect().top })),
          window.innerHeight * LEESLIJN,
        ),
      );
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
  }, [hoofdstukken, zichtbaarRef]);

  return actief;
}

const nummer = (index: number) => String(index + 1).padStart(2, "0");

/** Compact (onder 1240px): plakt onder de header, toont het huidige hoofdstuk en gaat dicht na een keuze. */
export function HoofdstukkenKlein({ hoofdstukken }: { hoofdstukken: HoofdstukLijst }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDetailsElement>(null);
  const actief = useActiefHoofdstuk(hoofdstukken, ref);
  const actiefIndex = hoofdstukken.findIndex(({ id }) => id === actief);

  // Dicht bij Escape en bij een tik buiten de tafel: ze ligt over de tekst.
  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    function toets(event: KeyboardEvent) {
      if (event.key !== "Escape" || !details?.open) return;
      details.open = false;
      details.querySelector("summary")?.focus();
    }
    function buiten(event: PointerEvent) {
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
    }
    document.addEventListener("keydown", toets);
    document.addEventListener("pointerdown", buiten);
    return () => {
      document.removeEventListener("keydown", toets);
      document.removeEventListener("pointerdown", buiten);
    };
  }, []);

  return (
    <details ref={ref} className={styles.inhoudKlein}>
      <summary>
        <span className={styles.inhoudKleinLabel}>{t({ nl: "In dit verhaal", en: "In this story" })}</span>
        {actiefIndex >= 0 ? (
          <span className={styles.inhoudKleinNu}>
            <span aria-hidden="true">{nummer(actiefIndex)} · </span>
            {t(hoofdstukken[actiefIndex].kop)}
          </span>
        ) : null}
      </summary>
      <nav aria-label={t({ nl: "Hoofdstukken", en: "Chapters" })}>
        <ol>
          {hoofdstukken.map(({ id, kop }, index) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={actief === id ? "location" : undefined}
                onClick={(event) => {
                  // eerst dichtklappen, dan springen: anders schuift het doel weg
                  event.preventDefault();
                  event.currentTarget.closest("details")?.removeAttribute("open");
                  const doel = document.getElementById(id);
                  doel?.scrollIntoView();
                  // de focus gaat mee, zodat Tab verdergaat in het hoofdstuk
                  if (doel) {
                    doel.tabIndex = -1;
                    doel.focus({ preventScroll: true });
                  }
                  history.replaceState(null, "", `#${id}`);
                }}
              >
                <span aria-hidden="true">{nummer(index)}</span>
                {t(kop)}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}

export default function Hoofdstukken({ hoofdstukken }: { hoofdstukken: HoofdstukLijst }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const actief = useActiefHoofdstuk(hoofdstukken, ref);

  return (
    <nav ref={ref} className={styles.hoofdstukken} aria-label={t({ nl: "Hoofdstukken", en: "Chapters" })}>
      <div className={styles.hoofdstukkenBinnen}>
      <p className={styles.hoofdstukkenKop}>{t({ nl: "In dit verhaal", en: "In this story" })}</p>
      <ol>
        {hoofdstukken.map(({ id, kop }, index) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={actief === id ? "location" : undefined}>
              <span aria-hidden="true">{nummer(index)}</span>
              {t(kop)}
            </a>
          </li>
        ))}
      </ol>
      </div>
    </nav>
  );
}
