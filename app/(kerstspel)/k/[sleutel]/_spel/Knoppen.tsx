"use client";

import { FIGUREN, type FiguurId } from "@/lib/kerstspel/navGraaf";
import type { Besturing } from "./besturing";
import { useStore, type SpelStore } from "./store";
import styles from "./spel.module.css";

// Placeholder-gezichtjes: een cirkel in de kleur van de figuur met twee oogjes.
// Later vervangen door echte gezichten.
const KLEUR: Record<FiguurId, string> = {
  wolleke: "#f2e6c9",
  maurice: "#d9a441",
  marcel: "#6d4a33",
  rudy: "#8a4b3b",
};
const OOG: Record<FiguurId, string> = {
  wolleke: "#111",
  maurice: "#111",
  marcel: "#fff",
  rudy: "#fff",
};

// Vrij spelen: de vier knoppen staan in een kolom rechts. Nodig om verder te
// komen zijn ze nooit; tijdens intro en slot zijn ze gedimd en niet klikbaar.
export default function Knoppen({ store, besturing }: { store: SpelStore; besturing: Besturing }) {
  const actief = useStore(store, (s) => s.actief);
  const hint = useStore(store, (s) => s.hint);
  const gedimd = useStore(store, (s) => s.puzzel.fase !== "nacht");
  return (
    <nav className={`${styles.knoppen} ${gedimd ? styles.gedimd : ""}`} aria-hidden={gedimd}>
      {FIGUREN.map((f) => (
        <button
          key={f}
          type="button"
          aria-label={f}
          aria-pressed={actief === f}
          tabIndex={gedimd ? -1 : 0}
          className={`${styles.knop} ${actief === f ? styles.actief : ""} ${hint === f ? styles.hint : ""}`}
          style={{ background: KLEUR[f] }}
          onClick={() => besturing.kies(f)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="8.5" cy="10.5" r="1.8" fill={OOG[f]} />
            <circle cx="15.5" cy="10.5" r="1.8" fill={OOG[f]} />
          </svg>
        </button>
      ))}
    </nav>
  );
}
