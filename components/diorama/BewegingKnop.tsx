"use client";

import { useLanguage } from "@/hooks/useLanguage";
import styles from "./Scene.module.css";

// Zichtbare knop om alle beweging van de scènes uit of aan te zetten
// (WCAG 2.2.2 pauzeren, 2.3.3 animatie door interactie). De keuze geldt voor
// alle pagina's en wordt onthouden (hooks/useBeweging).
// Toggle-knop: de naam blijft "Beweging", de stand zit in aria-pressed; het
// zichtbare "aan/uit" is voor wie kijkt en wordt niet extra voorgelezen.
export default function BewegingKnop({ aan, wissel }: { aan: boolean; wissel: () => void }) {
  const { t } = useLanguage();
  return (
    <button type="button" className={styles.bewegingKnop} aria-pressed={aan} onClick={wissel}>
      <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
        <path d={aan ? "M4 2 V12 M10 2 V12" : "M4 2 L12 7 L4 12 Z"} />
      </svg>
      {t({ nl: "Beweging", en: "Motion" })}
      <span className={styles.bewegingStand} aria-hidden="true">{aan ? t({ nl: "aan", en: "on" }) : t({ nl: "uit", en: "off" })}</span>
    </button>
  );
}
