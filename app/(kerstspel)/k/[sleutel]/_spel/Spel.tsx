"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { huidigeBeat } from "@/lib/kerstspel/beats";
import { startPunten } from "@/lib/kerstspel/navGraaf";
import { beginStaat } from "@/lib/kerstspel/puzzel";
import { kiesPunten } from "@/lib/kerstspel/puzzelPunten";
import { DEMO_CAMERAS } from "./camera";
import { maakBesturing, type Besturing } from "./besturing";
import Knoppen from "./Knoppen";
import Laadscherm from "./Laadscherm";
import { haalBron, type Bron } from "./laden";
import { maakStore, useStore, type SpelStore } from "./store";
import styles from "./spel.module.css";

// three en het canvas laden pas in de browser.
const Wereld = dynamic(() => import("./Wereld"), { ssr: false });

export default function Spel({ sleutel }: { sleutel: string }) {
  const [bron, setBron] = useState<Bron | null>(null);

  useEffect(() => {
    let weg = false;
    haalBron(sleutel).then((b) => {
      if (!weg) setBron(b);
    });
    return () => {
      weg = true;
    };
  }, [sleutel]);

  return bron ? <Sessie bron={bron} /> : <Laadscherm voortgang={0.05} klaar={false} />;
}

function Sessie({ bron }: { bron: Bron }) {
  const [store] = useState<SpelStore>(() => maakStore(beginStaat(startPunten(bron.graaf)!, kiesPunten(bron.graaf))));
  const [voortgang, setVoortgang] = useState(0.15);
  const [klaar, setKlaar] = useState(false);
  const meld = useCallback((f: number) => setVoortgang((v) => Math.max(v, f)), []);
  // Eén besturing, gedeeld door het canvas (tikken, beweging) en de knoppen.
  const [besturing] = useState<Besturing>(() => maakBesturing(bron.graaf, store));
  // De wereld is klaar: het laadscherm gaat weg en de intro begint.
  const gereed = useCallback(() => {
    setKlaar(true);
    besturing.startIntro();
  }, [besturing]);

  // Alleen in `next dev`: haakje voor de rooktest en schermafbeeldingen per beat (wordt uit de productiebuild gehaald).
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      (window as unknown as { __kerstspel?: unknown }).__kerstspel = {
        store,
        besturing,
        beat: () => huidigeBeat(store.getState().puzzel),
      };
    }
  }, [store, besturing]);

  return (
    <div className={styles.spel}>
      <Wereld besturing={besturing} bestanden={bron.bestanden} cameras={bron.cameras ?? DEMO_CAMERAS} store={store} onVoortgang={meld} onKlaar={gereed} />
      <Knoppen store={store} besturing={besturing} />
      <Fotokader store={store} />
      <DraaiIcoon />
      <Laadscherm voortgang={voortgang} klaar={klaar} />
    </div>
  );
}

// Slot: na de ochtend een fotokader 4:5 in het midden (placeholder).
function Fotokader({ store }: { store: SpelStore }) {
  const foto = useStore(store, (s) => s.puzzel.fase === "foto");
  return foto ? (
    <div className={styles.fotoWrap}>
      <div className={styles.foto}>🎄</div>
    </div>
  ) : null;
}

// Gsm rechtop: enkel een gsm die 90 graden draait, zonder tekst.
function DraaiIcoon() {
  return (
    <div className={styles.draai} aria-hidden="true">
      <svg viewBox="0 0 64 64" className={styles.draaiIcoon}>
        <g className={styles.draaiGsm}>
          <rect x="22" y="8" width="20" height="36" rx="4" fill="none" stroke="#fff" strokeWidth="3" />
          <circle cx="32" cy="38" r="1.8" fill="#fff" />
        </g>
        <path d="M14 54a26 26 0 0 0 36 0" fill="none" stroke="#ffd36b" strokeWidth="3" strokeLinecap="round" />
        <path d="M50 54l-1-8m1 8l-8-1" fill="none" stroke="#ffd36b" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}
