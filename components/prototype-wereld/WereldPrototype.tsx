"use client";

// PROTOTYPE fase 0 — wegwerpcode.
// HTML eerst (ADR 0001): alle tekst staat hier in de DOM; de 3D-wereld
// is een laag erachter die meebeweegt met de scroll en het slepen.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { placeholderContent } from "@/content/placeholderContent";
import { PLEKKEN, type PlekId } from "./plekken";
import styles from "./prototype.module.css";

const WereldScene = dynamic(() => import("./WereldScene"), { ssr: false });

// ── Kleine externe stores (geen setState in effects) ──────────────────────

function abonneerHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
function leesActief(): PlekId | null {
  const id = window.location.hash.slice(1);
  return PLEKKEN.some((p) => p.id === id) ? (id as PlekId) : null;
}

function abonneerMotion(cb: () => void) {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}
let webglCache: boolean | null = null;
function kan3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (webglCache === null) {
    try {
      webglCache = Boolean(document.createElement("canvas").getContext("webgl2"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
}

function sluitPlek() {
  history.replaceState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// ──────────────────────────────────────────────────────────────────────────

export default function WereldPrototype() {
  const hero = placeholderContent.hero;
  const actief = useSyncExternalStore(abonneerHash, leesActief, () => null);
  const ondersteund = useSyncExternalStore(abonneerMotion, kan3D, () => false);

  const [nacht, setNacht] = useState(false);
  const [kleur, setKleur] = useState(true);
  const [rustig, setRustig] = useState(false);
  const [klaar, setKlaar] = useState(false);

  const voortgang = useRef(0);
  const draai = useRef(0);
  const invoer = useMemo(() => ({ voortgang, draai }), []);
  const toon3D = ondersteund && !rustig;

  // Scroll → voortgang in "stops" (elke sectie is één schermhoogte).
  useEffect(() => {
    const opScroll = () => {
      voortgang.current = window.scrollY / window.innerHeight;
    };
    opScroll();
    window.addEventListener("scroll", opScroll, { passive: true });
    window.addEventListener("resize", opScroll);
    return () => {
      window.removeEventListener("scroll", opScroll);
      window.removeEventListener("resize", opScroll);
    };
  }, []);

  // Escape sluit het paneel.
  useEffect(() => {
    if (!actief) return;
    const opToets = (e: KeyboardEvent) => e.key === "Escape" && sluitPlek();
    window.addEventListener("keydown", opToets);
    return () => window.removeEventListener("keydown", opToets);
  }, [actief]);

  // Horizontaal slepen draait de wereld; verticaal blijft gewoon scrollen.
  const sleep = useRef<{ x: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    sleep.current = { x: e.clientX };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!sleep.current) return;
    draai.current += (e.clientX - sleep.current.x) * 0.008;
    sleep.current.x = e.clientX;
  };
  const stopSlepen = () => {
    sleep.current = null;
  };

  const kies = useCallback((id: PlekId) => {
    window.location.hash = id;
  }, []);

  const plek = PLEKKEN.find((p) => p.id === actief) ?? null;

  return (
    <div className={`${styles.root} ${nacht ? styles.nacht : ""} ${toon3D ? styles.met3D : styles.rustig}`}>
      {toon3D && (
        <div
          className={`${styles.canvas} ${klaar ? styles.zichtbaar : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stopSlepen}
          onPointerCancel={stopSlepen}
          onPointerLeave={stopSlepen}
          aria-hidden="true"
        >
          <WereldScene
            invoer={invoer}
            nacht={nacht}
            kleur={kleur}
            actief={actief}
            onKies={kies}
            onKlaar={() => setKlaar(true)}
          />
        </div>
      )}
      {toon3D && !klaar && <p className={styles.laden}>Het schetsboek gaat open…</p>}

      <header className={styles.balk}>
        <span className={styles.label}>Prototype fase 0</span>
        <a className={styles.knop} href="#cv-samenvatting" onClick={() => window.scrollTo({ top: 0 })}>
          CV
        </a>
        <button className={styles.knop} type="button" onClick={() => setNacht((n) => !n)} aria-pressed={nacht}>
          {nacht ? "☾ Nacht" : "☀ Dag"}
        </button>
        <button className={styles.knop} type="button" onClick={() => setKleur((k) => !k)} aria-pressed={kleur}>
          {kleur ? "Kleur" : "Grijs"}
        </button>
        <button className={styles.knop} type="button" onClick={() => setRustig((r) => !r)} aria-pressed={rustig}>
          {rustig ? "Toon wereld" : "Rustige weergave"}
        </button>
      </header>

      <main className={styles.secties}>
        <section id="cv-samenvatting" className={styles.sectie}>
          <div className={`${styles.kaart} ${styles.cvKaart}`}>
            <p className={styles.boven}>{hero.currentRole.nl}</p>
            <h1 className={styles.titel}>{hero.name}</h1>
            <p>{hero.thesis.nl}</p>
            <ul className={styles.tags}>
              {hero.focusAreas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className={styles.acties}>
              <a href="/cv.pdf">Download CV (PDF)</a> · <a href="#contact">Contact</a>
            </p>
            {toon3D && <p className={styles.hint}>Scroll om het schetsboek te openen ↓</p>}
          </div>
        </section>

        <section className={styles.sectie}>
          <div className={styles.kaart}>
            <h2>Zes plekken</h2>
            <p>Scroll voor de rondleiding, sleep opzij om de wereld te draaien, en tik op een plek om ze te openen.</p>
          </div>
        </section>

        {PLEKKEN.map((p) => (
          <section key={p.id} id={`plek-${p.id}`} className={styles.sectie}>
            <div className={styles.kaart}>
              <p className={styles.boven}>{p.vorm}</p>
              <h2 style={{ textDecorationColor: p.kleur }} className={styles.plekNaam}>
                {p.naam}
              </h2>
              <p>{p.kort}</p>
              <button className={styles.open} type="button" onClick={() => kies(p.id)}>
                Open {p.naam}
              </button>
            </div>
          </section>
        ))}
      </main>

      {plek && (
        <aside className={styles.paneel} aria-label={plek.naam} role="dialog">
          <button className={styles.sluit} type="button" onClick={sluitPlek} aria-label="Sluiten">
            ×
          </button>
          <p className={styles.boven}>{plek.vorm}</p>
          <h2 className={styles.plekNaam} style={{ textDecorationColor: plek.kleur }}>
            {plek.naam}
          </h2>
          <p>{plek.kort}</p>
          <p className={styles.todo}>TODO concept-copy: korte versie van deze plek (fase 1).</p>
          <Link href={plek.href}>Naar de volledige pagina →</Link>
        </aside>
      )}
    </div>
  );
}
