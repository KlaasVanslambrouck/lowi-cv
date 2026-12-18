"use client";

import { nidusRedesignCopy as copy } from "@/components/nidus/nidusRedesignCopy";
import { useLanguage } from "@/hooks/useLanguage";
import ctaStyles from "@/components/CtaLink.module.css";
import styles from "@/styles/nidus.module.css";

// Slot van de Nidus-pagina: in plaats van "Code: binnenkort beschikbaar"
// een uitnodiging en een mailknop (bouwronde "de boodschap", 17/12).
// Het mailadres komt als prop van de servercomponent (NidusRoute): zo komt
// content/placeholderContent.ts niet mee in de client-bundel.
export default function NidusSlot({ email }: { email: string }) {
  const { t } = useLanguage();
  const href = `mailto:${email}?subject=${encodeURIComponent(t(copy.slotOnderwerp))}`;

  return (
    <div className={styles.slot}>
      <p className={styles.placeholder}>{t(copy.slotTekst)}</p>
      <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={href}>
        {t(copy.slotMail)}
      </a>
    </div>
  );
}
