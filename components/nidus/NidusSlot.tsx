"use client";

import { nidusRedesignCopy as copy } from "@/components/nidus/nidusRedesignCopy";
import { placeholderContent } from "@/content/placeholderContent";
import { useLanguage } from "@/hooks/useLanguage";
import ctaStyles from "@/components/CtaLink.module.css";
import styles from "@/styles/nidus.module.css";

// Slot van de Nidus-pagina: in plaats van "Code: binnenkort beschikbaar"
// een uitnodiging en een mailknop (bouwronde "de boodschap", 17/12).
export default function NidusSlot() {
  const { t } = useLanguage();
  const email = placeholderContent.contact.email;

  return (
    <div className={styles.slot}>
      <p className={styles.placeholder}>{t(copy.slotTekst)}</p>
      <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={`mailto:${email}`}>
        {t(copy.slotMail)}
      </a>
    </div>
  );
}
