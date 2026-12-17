"use client";

// PROTOTYPE wereld v2 — wegwerpcode.

import dynamic from "next/dynamic";
import { useState } from "react";
import { PLEKKEN } from "./plekken";
import type { PlekId } from "./WereldV2Scene";
import styles from "./prototype.module.css";

const WereldV2Scene = dynamic(() => import("./WereldV2Scene"), {
  ssr: false,
  loading: () => <p className={styles.laden}>Het schetsboek gaat open…</p>,
});

interface Props {
  /** Pad naar de wereld-GLB; standaard wereld v2. */
  glb?: string;
  label?: string;
  glbKb?: number;
}

export default function WereldV2Prototype({ glb, label = "Wereld v2 · stijl D", glbKb = 531 }: Props) {
  const [nacht, setNacht] = useState(true);
  const [actief, setActief] = useState<PlekId | null>(null);
  const [stats, setStats] = useState({ calls: 0, tris: 0, fps: 0 });
  const plek = PLEKKEN.find((p) => p.id === actief) ?? null;

  return (
    <div className={`${styles.root} ${nacht ? styles.nacht : ""}`}>
      <div className={`${styles.canvas} ${styles.zichtbaar}`} style={{ touchAction: "none" }}>
        <WereldV2Scene glb={glb} nacht={nacht} actief={actief} onKies={setActief} onStats={setStats} />
      </div>
      <header className={styles.balk}>
        <span className={styles.label}>{label}</span>
        <button className={styles.knop} type="button" onClick={() => setNacht((n) => !n)} aria-pressed={nacht}>
          {nacht ? "☾ Nacht" : "☀ Dag"}
        </button>
      </header>
      {plek && (
        <aside className={styles.paneel} role="dialog" aria-label={plek.naam}>
          <button className={styles.sluit} type="button" onClick={() => setActief(null)} aria-label="Terug naar overzicht">
            ×
          </button>
          <p className={styles.boven}>{plek.vorm}</p>
          <h2 className={styles.plekNaam} style={{ textDecorationColor: plek.kleur }}>
            {plek.naam}
          </h2>
          <p>{plek.kort}</p>
        </aside>
      )}
      <p className={styles.meter}>
        {stats.fps} fps · {stats.calls} draw calls · {Math.round(stats.tris / 1000)}k driehoeken · GLB {glbKb} KB
      </p>
    </div>
  );
}
