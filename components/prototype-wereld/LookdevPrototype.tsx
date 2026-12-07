"use client";

// PROTOTYPE look-dev — wegwerpcode.

import dynamic from "next/dynamic";
import { useState } from "react";
import styles from "./prototype.module.css";

const LookdevScene = dynamic(() => import("./LookdevScene"), {
  ssr: false,
  loading: () => <p className={styles.laden}>Het schetsboek gaat open…</p>,
});

export default function LookdevPrototype() {
  const [nacht, setNacht] = useState(true);
  const [stats, setStats] = useState({ calls: 0, tris: 0, fps: 0 });

  return (
    <div className={`${styles.root} ${nacht ? styles.nacht : ""}`}>
      <div className={styles.canvas + " " + styles.zichtbaar} style={{ touchAction: "none" }}>
        <LookdevScene nacht={nacht} onStats={setStats} />
      </div>
      <header className={styles.balk}>
        <span className={styles.label}>Look-dev · stijl D</span>
        <button className={styles.knop} type="button" onClick={() => setNacht((n) => !n)} aria-pressed={nacht}>
          {nacht ? "☾ Nacht" : "☀ Dag"}
        </button>
      </header>
      <p className={styles.meter} aria-live="off">
        {stats.fps} fps · {stats.calls} draw calls · {Math.round(stats.tris / 1000)}k driehoeken · GLB 304 KB
      </p>
    </div>
  );
}
