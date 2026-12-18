"use client";

import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";

// Knop om alle beweging van de scènes uit of aan te zetten (WCAG 2.2.2
// pauzeren, 2.3.3 animatie door interactie). De keuze geldt voor alle
// pagina's en wordt onthouden (hooks/useBeweging).
// Toggle-knop: de naam is enkel "Beweging", de stand zit in aria-pressed.
// - "icoon": compact in de header. Uit = doorstreept golfje én een gevulde
//   knop (twee kenmerken, geen tooltip die je niet kunt sluiten);
// - "tekst": in het mobiele menu, met het woord en de stand erbij.
export default function BewegingKnop({ className, variant = "icoon" }: { className?: string; variant?: "icoon" | "tekst" }) {
  const { t } = useLanguage();
  const [aan, wissel] = useBeweging();
  const naam = t({ nl: "Beweging", en: "Motion" });
  const stand = aan ? t({ nl: "aan", en: "on" }) : t({ nl: "uit", en: "off" });

  return (
    <button
      type="button"
      className={className}
      aria-pressed={aan}
      aria-label={naam}
      title={variant === "icoon" ? `${naam}: ${stand}` : undefined}
      onClick={wissel}
    >
      {/* golfje = beweging; doorgestreept = uit */}
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M2 10 C4.5 5 7 5 9.5 10 S14.5 15 18 10" fill="none" strokeWidth="2" strokeLinecap="round" />
        {aan ? null : <path d="M4 16 L16 4" strokeWidth="2" strokeLinecap="round" />}
      </svg>
      {variant === "tekst" ? (
        <span aria-hidden="true">
          {naam} · {stand}
        </span>
      ) : null}
    </button>
  );
}
