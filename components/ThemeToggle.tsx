"use client";

import { siteChrome } from "@/content/siteChrome";
import { useLanguage } from "@/hooks/useLanguage";
import { useAnalyticsSession } from "@/hooks/useAnalyticsSession";
import { useTheme } from "@/hooks/useTheme";
import { trackEvent } from "@/lib/analytics/trackEvent";
import type { Theme } from "@/context/ThemeContext";
import styles from "@/styles/siteChrome.module.css";

const OPTIES: { theme: Theme; label: keyof Pick<typeof siteChrome, "themeDarkLabel" | "themeLightLabel"> }[] = [
  { theme: "dark", label: "themeDarkLabel" },
  { theme: "light", label: "themeLightLabel" },
];

// Thema: twee knoppen "Donker" en "Licht" in één groep. De naam van elke knop
// is zijn zichtbare tekst (WCAG 2.5.3), de stand zit in aria-pressed.
// Welke helft er actief uitziet, volgt CSS op html[data-cv-theme]
// (data-thema hieronder), zodat het ook vóór hydratie klopt.
export default function ThemeToggle() {
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const sessionId = useAnalyticsSession();

  function kies(next: Theme) {
    if (next === theme) return;
    setTheme(next);

    if (sessionId) {
      trackEvent({
        sessionId,
        eventType: "interaction",
        eventData: { interactionId: "theme_toggle", value: next },
      });
    }
  }

  return (
    <div
      className={`${styles.seg} ${styles.jsNodig}`}
      role="group"
      aria-label={t({ nl: "Thema", en: "Theme" })}
    >
      {OPTIES.map((optie) => (
        <button
          key={optie.theme}
          type="button"
          className={styles.segOption}
          data-thema={optie.theme}
          aria-pressed={theme === optie.theme}
          onClick={() => kies(optie.theme)}
        >
          {t(siteChrome[optie.label])}
        </button>
      ))}
    </div>
  );
}
