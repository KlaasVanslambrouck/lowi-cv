"use client";

import { useEffect, useRef, useState } from "react";
import { rondleiding as copy } from "@/components/home/rondleidingCopy";
import { useLanguage } from "@/hooks/useLanguage";
import styles from "./DorpScene.module.css";

// Kopieerknop naast het mailadres op het contactkaartje: wie geen
// mailprogramma heeft ingesteld (webmail op een werklaptop), kan het adres zo
// meenemen. De bevestiging komt in een aria-live-regio. Lukt kopiëren niet,
// dan wordt het adres geselecteerd zodat Ctrl/Cmd+C werkt.

type Stand = "rust" | "gekopieerd" | "mislukt";

async function kopieer(tekst: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(tekst);
    return true;
  } catch {
    // geen clipboard-API (oude browser, geen https): terugval hieronder
  }
  try {
    const veld = document.createElement("textarea");
    veld.value = tekst;
    veld.setAttribute("readonly", "");
    veld.style.position = "fixed";
    veld.style.opacity = "0";
    document.body.appendChild(veld);
    veld.select();
    const gelukt = document.execCommand("copy");
    veld.remove();
    return gelukt;
  } catch {
    return false;
  }
}

export default function KopieerAdres({ adres, doelId }: { adres: string; doelId: string }) {
  const { t } = useLanguage();
  const [stand, setStand] = useState<Stand>("rust");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function klik() {
    const gelukt = await kopieer(adres);
    if (!gelukt) {
      const doel = document.getElementById(doelId);
      if (doel) window.getSelection()?.selectAllChildren(doel);
    }
    setStand(gelukt ? "gekopieerd" : "mislukt");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStand("rust"), 4000);
  }

  return (
    <>
      <button type="button" className={styles.kopieer} onClick={klik}>
        {t(copy.kopieerAdres)}
      </button>
      <span className={styles.kopieerStatus} role="status" aria-live="polite">
        {stand === "gekopieerd" ? t(copy.gekopieerd) : stand === "mislukt" ? t(copy.kopierenMislukt) : ""}
      </span>
    </>
  );
}
