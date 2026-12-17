"use client";

import type { UILabels } from "@/types/content";
import { useLanguage } from "@/hooks/useLanguage";
import { useAnalyticsSession } from "@/hooks/useAnalyticsSession";
import { useXray } from "@/hooks/useXray";
import { trackEvent } from "@/lib/analytics/trackEvent";
import {
  controlStackToggleClasses,
  type ToggleClasses,
} from "@/components/toggleClasses";

interface XrayToggleProps {
  labels: UILabels;
  classes?: ToggleClasses;
  /** compacte icoonknop (header), met tooltip in data-tip */
  compact?: boolean;
  className?: string;
}

// Schakelt de globale X-ray modus.
export default function XrayToggle({
  labels,
  classes = controlStackToggleClasses("xrayToggle"),
  compact = false,
  className,
}: XrayToggleProps) {
  const { t } = useLanguage();
  const { xrayActive, toggleXray } = useXray();
  const sessionId = useAnalyticsSession();

  function handleToggleXray() {
    const nextXrayActive = !xrayActive;
    toggleXray();

    if (sessionId) {
      trackEvent({
        sessionId,
        eventType: "interaction",
        eventData: {
          interactionId: "xray_toggle",
          value: nextXrayActive ? "on" : "off",
        },
      });
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        className={className}
        onClick={handleToggleXray}
        aria-pressed={xrayActive}
        aria-label={t(labels.xrayToggleAria)}
        data-tip={xrayActive ? labels.xrayActiveLabel : labels.xrayNormalLabel}
      >
        {/* blauwdrukraster */}
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <rect x="3" y="3" width="14" height="14" rx="1.5" fill="none" strokeWidth="1.8" />
          <path d="M3 8 H17 M3 12.5 H17 M8 3 V17 M12.5 3 V17" fill="none" strokeWidth="1.1" />
        </svg>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={classes.root}
      onClick={handleToggleXray}
      aria-pressed={xrayActive}
      aria-label={t(labels.xrayToggleAria)}
    >
      <span className={xrayActive ? classes.option : classes.optionActive}>
        {labels.xrayNormalLabel}
      </span>
      <span className={classes.divider} aria-hidden="true">
        /
      </span>
      <span className={xrayActive ? classes.optionActive : classes.option}>
        {labels.xrayActiveLabel}
      </span>
    </button>
  );
}
