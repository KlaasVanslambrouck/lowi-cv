"use client";

import { useActionState } from "react";
import { probeerWachtwoord, type WachtwoordStaat } from "../actions";
import { probeerCijferWachtwoord } from "../cijfers/acties";
import styles from "./Wachtwoordscherm.module.css";

// Wachtwoordscherm zonder zichtbare tekst: slotje, invoerveld, pijlknop.
// Een fout wachtwoord geeft een schudanimatie (de key herstart de animatie).
// Voor het spel, of (voor = "cijfers") voor de cijferpagina, met een eigen wachtwoord.
export default function Wachtwoordscherm({ sleutel, voor = "spel" }: { sleutel: string; voor?: "spel" | "cijfers" }) {
  const [staat, actie, bezig] = useActionState<WachtwoordStaat, FormData>(
    (voor === "cijfers" ? probeerCijferWachtwoord : probeerWachtwoord).bind(null, sleutel),
    { fout: 0 },
  );

  return (
    <main className={styles.scherm}>
      <svg className={styles.slot} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <form
        action={actie}
        key={staat.fout}
        className={`${styles.formulier} ${staat.fout > 0 ? styles.schud : ""}`}
      >
        <input
          className={styles.veld}
          name="w"
          type="password"
          autoComplete="current-password"
          autoFocus
          maxLength={256}
          aria-label="wachtwoord"
        />
        <button className={styles.knop} type="submit" disabled={bezig} aria-label="verder">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </main>
  );
}
