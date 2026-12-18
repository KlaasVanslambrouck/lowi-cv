"use client";

import { useRef } from "react";
import type { NidusDecisionLogEntry } from "@/types/nidusCaseStudy";
import { SketchScope } from "@/components/sketch/SketchScope";
import Strike from "@/components/sketch/Strike";
import { NIDUS_DECISION_STRIKES } from "@/components/nidus/nidusRedesignCopy";
import { formatLongDate } from "@/content/role";
import { useLanguage } from "@/hooks/useLanguage";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import type { Bilingual } from "@/types/content";
import styles from "@/styles/nidus.module.css";

const LES_LABEL: Bilingual = { nl: "Voor een organisatie:", en: "For an organisation:" };

interface NidusDecisionLogProps {
  entries: NidusDecisionLogEntry[];
}

// Elke beslissing tekent haar eigen accenten wanneer ze in beeld komt.
function DecisionEntry({ entry }: { entry: NidusDecisionLogEntry }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLLIElement>(null);
  const sketchState = useSketchReveal(ref);
  const description = t(entry.description);
  const strike = NIDUS_DECISION_STRIKES[entry.title.nl];

  return (
    <li ref={ref} className={styles.decision}>
      <SketchScope state={sketchState}>
        <div className={styles.decisionMeta}>
          <time className={styles.decisionDate} dateTime={entry.date}>
            {/* voluit per taal; dateTime houdt de ISO-waarde */}
            {t(formatLongDate(entry.date))}
          </time>
          {strike ? (
            <Strike
              className={styles.decisionStrike}
              delay={2}
              to={
                <>
                  <span aria-hidden="true">→ </span>
                  {strike.to}
                </>
              }
            >
              {strike.from}
            </Strike>
          ) : null}
        </div>
        <div className={styles.decisionBody}>
          <h3 className={styles.decisionTitle}>{t(entry.title)}</h3>
          <p className={styles.decisionDescription}>
            {/* geen markeerstift per beslissing: één markering per pagina (review 17/12) */}
            {description}
          </p>
          {entry.les ? (
            <p className={styles.decisionLes}>
              <strong>{t(LES_LABEL)}</strong> {t(entry.les)}
            </p>
          ) : null}
        </div>
      </SketchScope>
    </li>
  );
}

export default function NidusDecisionLog({ entries }: NidusDecisionLogProps) {
  return (
    <ol className={styles.decisionLog}>
      {entries.map((entry, index) => (
        // date is niet gegarandeerd uniek (meerdere beslissingen per dag),
        // dus combineren met index voor een stabiele key.
        <DecisionEntry key={`${entry.date}-${index}`} entry={entry} />
      ))}
    </ol>
  );
}
