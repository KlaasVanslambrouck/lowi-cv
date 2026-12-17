"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { useBeweging } from "@/hooks/useBeweging";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import { celLabels, celStandTekst, celTekst } from "@/content/lowiCelTekst";
import { useLanguage } from "@/hooks/useLanguage";
import type { Bilingual } from "@/types/content";
import { CAMERA, isCelFase, isDeling, LABEL_ANKERS, laagOpaciteit, mitoTransformen, type CelFase } from "./celFasen";
import * as T from "./celVormen";
import celStyles from "./CelTekening.module.css";
import styles from "./PapierCel.module.css";

// De cel van LOWI als papieren diorama (feat/diorama-paginas).
//
// Hetzelfde concept als CelTekening: één cel, zeven blikken, scroll opent de
// cel. Dezelfde vormen (celVormen), dezelfde standen, camera en labels
// (celFasen). Alleen is de cel hier geen vlakke tekening maar een papercut in
// echte CSS-3D: membraan, cytoplasma, ER, organellen, kern en nucleolus zijn
// elk een vel papier op een eigen hoogte, met hun schaduw op het vel eronder.
//
// - Bij het laden ligt de cel plat (zoals de tekening) en vouwt ze open.
// - Per stand vliegt en kantelt de camera naar het organel; dat organel komt
//   omhoog uit het papier, de rest zakt weg (laagOpaciteit).
// - Labels staan als speldjes met een papieren vlaggetje in de cel.
// - De muis kantelt de cel licht (parallax); de pauzeknop zet alle beweging stil.
// Server-side en zonder JS: de vlakke cel in de meegegeven stand.

type Groep = "membraan" | "cytosol" | "ruwER" | "kern" | "mito" | "golgi" | "deling";

// Welk vel er omhoog komt in welke stand.
const FOCUS: Record<CelFase, Groep | null> = {
  overzicht: null,
  membraan: "membraan",
  cytoplasma: "cytosol",
  kern: "kern",
  ribosomen: "ruwER",
  mitochondrien: "mito",
  golgi: "golgi",
  deling1: "deling",
  deling2: "deling",
  deling3: "deling",
};

// Kanteling van de camera per stand: [rotateX, rotateZ, extra zoom].
const KANTEL: Record<CelFase, readonly [number, number, number]> = {
  overzicht: [50, -16, 0.86],
  membraan: [30, 10, 1],
  cytoplasma: [36, -8, 1],
  kern: [30, 12, 1],
  ribosomen: [38, -14, 1],
  mitochondrien: [32, 16, 1],
  golgi: [32, -12, 1],
  deling1: [40, 0, 0.9],
  deling2: [40, 0, 0.9],
  deling3: [40, 0, 0.9],
};

const SPREIDING: Record<"overzicht" | "dicht", number> = { overzicht: 3.2, dicht: 1.5 };
const LIFT = 26; // extra hoogte van het organel in beeld
const SPELD = 46; // hoogte van een speldje (modeleenheden, vóór zoom)

interface PapierCelProps {
  fase: CelFase;
  bijschrift: Bilingual;
  toonLabels?: boolean;
  toonKader?: boolean;
  /** zonder beweging en meteen opengevouwen (bv. de kleine cel bij de projecten) */
  stil?: boolean;
  /** container met [data-phase]-haltes: de camera volgt dan vloeiend de scroll */
  scrollContainer?: RefObject<HTMLElement | null>;
  className?: string;
}

// uitzoomen onderweg tussen twee organellen (afstand in eenheden van 800)
const BOOG = { positie: [0, 1], zoom: 2, perEenheid: 0.0012, max: 0.4 } as const;

// Camera: [brandpunt x, brandpunt y, zoom, rotateX, rotateZ].
function cameraVoor(fase: CelFase, open: boolean): number[] {
  const [cx, cy, schaal] = CAMERA[fase];
  const [rx, rz, extra] = open ? KANTEL[fase] : [0, 0, 1];
  return [cx, cy, schaal * extra, rx, rz];
}

// Brandpunt naar het midden, zoomen, kantelen. De speldjes lezen --rx, --rz
// en --zoom om naar de kijker te blijven draaien.
function zetRig(element: HTMLElement, [cx, cy, zoom, rx, rz]: readonly number[]) {
  element.style.transform = rigTransform([cx, cy, zoom, rx, rz]);
  element.style.setProperty("--rx", `${rx}deg`);
  element.style.setProperty("--rz", `${rz}deg`);
  element.style.setProperty("--zoom", String(zoom));
}

function rigTransform([cx, cy, zoom, rx, rz]: readonly number[]): string {
  return `translate(50%, 50%) scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateZ(${rz}deg) translate(${-cx / 8}%, ${-cy / 8}%)`;
}

function rigStijl(camera: readonly number[]): CSSProperties {
  const [, , zoom, rx, rz] = camera;
  return { transform: rigTransform(camera), "--rx": `${rx}deg`, "--rz": `${rz}deg`, "--zoom": zoom } as CSSProperties;
}

function Vel({
  z,
  opacity,
  className,
  zweef = 0,
  children,
}: {
  z: number;
  opacity: number;
  className?: string;
  zweef?: number;
  children: ReactNode;
}) {
  return (
    <svg
      className={`${styles.vel} ${className ?? ""}`}
      viewBox="0 0 800 800"
      aria-hidden="true"
      focusable="false"
      style={{ "--z": z.toFixed(2), opacity, "--zweef": `${zweef}s` } as CSSProperties}
    >
      {children}
    </svg>
  );
}

export default function PapierCel({ fase, bijschrift, toonLabels = true, toonKader = true, stil = false, scrollContainer, className }: PapierCelProps) {
  const { t } = useLanguage();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (naam: string) => `${naam}-${uid}`;
  const ref = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(stil);
  const [vouwt, setVouwt] = useState(!stil);
  const [beweging, wisselBeweging] = useBeweging();
  const gepauzeerd = !beweging;
  const [breedte, setBreedte] = useState(560);

  // Eerst de vlakke tekening tonen, dan openvouwen (pop-upboek). Tijdens het
  // openvouwen krijgt de rig een overgang; daarna volgt hij de scroll.
  useEffect(() => {
    if (stil) return;
    const open = window.setTimeout(() => setOpen(true), beweging ? 450 : 0);
    const klaar = window.setTimeout(() => setVouwt(false), beweging ? 1800 : 0);
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(klaar);
    };
  }, [stil, beweging]);

  useScrollCamera(scrollContainer, {
    camera: (halte) => cameraVoor(isCelFase(halte) ? halte : "overzicht", open),
    schrijf: (camera) => {
      if (rigRef.current) zetRig(rigRef.current, camera);
    },
    beweging,
    sleutel: open,
    boog: BOOG,
  });

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setBreedte(width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function kijk(e: PointerEvent<HTMLDivElement>) {
    if (stil || gepauzeerd || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - box.left) / box.width - 0.5;
    const dy = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.setProperty("--kijk-x", `${(dx * 10).toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--kijk-y", `${(-dy * 8).toFixed(2)}deg`);
  }

  function rust(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty("--kijk-x", "0deg");
    e.currentTarget.style.setProperty("--kijk-y", "0deg");
  }

  const o = laagOpaciteit(fase);
  const mitos = mitoTransformen(fase);
  const focus = FOCUS[fase];
  const spreid = open ? (fase === "overzicht" || isDeling(fase) ? SPREIDING.overzicht : SPREIDING.dicht) : 0;
  const lift = (groep: Groep) => (open && focus === groep ? LIFT : 0);
  const h = (basis: number, groep?: Groep) => basis * spreid + (groep ? lift(groep) : 0);
  // Gedimd vel = minder hoog, zodat het organel in beeld echt boven de rest uitsteekt.
  const dimHoogte = (basis: number, groep: Groep) => (focus && focus !== groep && open ? basis * spreid * 0.7 : h(basis, groep));

  const kleinBeeld = breedte < 360;
  const stand = t(celStandTekst[isDeling(fase) ? "deling" : fase]);
  const ankers = toonLabels && open ? LABEL_ANKERS[fase] : [];

  // Hoogte van het bovenste vel bij een anker: daar prikt het speldje in.
  const topVoor = (): number => {
    if (focus === "kern") return h(44, "kern");
    if (focus === "ruwER") return h(22, "ruwER");
    if (focus === "mito") return h(24, "mito");
    if (focus === "golgi") return h(26, "golgi");
    if (focus === "membraan") return h(8, "membraan");
    if (focus === "deling") return h(30, "deling");
    return h(14, "cytosol");
  };

  const membraanVorm = o.membraanInsnoering ? T.MEMBRAAN_INSNOERING : o.membraanOvaal ? T.MEMBRAAN_OVAAL : T.MEMBRAAN;
  const membraanRand = o.membraanInsnoering || o.membraanOvaal ? membraanVorm : T.MEMBRAAN_LIJN;

  const rootClassName = [celStyles.cel, styles.papierCel, scrollContainer ? styles.volgt : null, vouwt ? styles.vouwt : null, breedte < 420 ? styles.compact : null, open ? styles.open : null, gepauzeerd || stil ? styles.stil : null, kleinBeeld ? celStyles.klein : null, className]
    .filter(Boolean)
    .join(" ");

  // Met scrollContainer schrijft useScrollCamera de rig; de stijl hier blijft
  // dan constant, zodat React hem bij een nieuwe stand niet terugzet.
  const rig = rigStijl(scrollContainer ? cameraVoor("overzicht", false) : cameraVoor(fase, open));

  return (
    <div ref={ref} className={rootClassName} data-fase={fase} onPointerMove={kijk} onPointerLeave={rust}>
      <div className={styles.licht} aria-hidden="true" />
      <div className={styles.ruimte} role="img" aria-label={`${t(bijschrift)} — ${stand}`}>
        <div className={styles.kijk}>
          <div ref={rigRef} className={styles.rig} style={rig}>
            {/* slagschaduw van de hele cel op de ondergrond */}
            <Vel z={-2} opacity={1} className={styles.celSchaduw}>
              <path d={membraanVorm} />
            </Vel>

            {/* membraan: dik teal vel met de dubbele rand */}
            <Vel z={h(0, "membraan")} opacity={1} className={styles.membraanVel}>
              <path className={styles.membraanBuiten} d={membraanRand} />
            </Vel>

            {/* cytoplasma */}
            <Vel z={dimHoogte(7, "cytosol")} opacity={1} className={styles.cytosolVel}>
              <defs>
                <radialGradient id={id("cyto")} cx="45%" cy="40%" r="62%">
                  <stop offset="0%" stopColor="#fbf4e3" />
                  <stop offset="78%" stopColor="#f0e3c6" />
                  <stop offset="100%" stopColor="#e3cfa6" />
                </radialGradient>
              </defs>
              <path d={membraanVorm} style={{ fill: `url(#${id("cyto")})` }} className={styles.cytosol} />
            </Vel>

            <Vel z={dimHoogte(12, "cytosol")} opacity={Math.max(o.cytoskelet, o.vrij)} className={styles.detailVel}>
              <g className={styles.cytoskelet} style={{ opacity: o.cytoskelet }}>
                {T.CYTOSKELET.map((d) => <path key={d} d={d} />)}
              </g>
              <g className={styles.vrij} style={{ opacity: o.vrij }}>
                {T.VRIJE_RIBOSOMEN.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" />)}
              </g>
              <g className={styles.gladER} style={{ opacity: o.gladER }}>
                {T.GLAD_ER.map((d) => <path key={d} d={d} />)}
              </g>
            </Vel>

            {/* schaduwen van de organellen op het cytoplasma */}
            <Vel z={dimHoogte(12.5, "cytosol")} opacity={open ? 1 : 0} className={styles.organelSchaduw}>
              <g style={{ opacity: o.kern }}><path d={T.KERN_BUITEN} /></g>
              <g style={{ opacity: o.ruwER }}>{T.RUW_ER.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.golgi }}>{T.GOLGI.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.mito }}>
                {mitos.map((transform, i) => (
                  <path key={i} d={T.MITO_BUITEN} style={{ transform }} className={styles.mitoPlaats} />
                ))}
              </g>
              <g style={{ opacity: o.deling3 }}>{T.DELING3_KERNEN.map((d) => <path key={d} d={d} />)}</g>
            </Vel>

            {/* blaasjes en lysosomen */}
            <Vel z={dimHoogte(18, "cytosol")} opacity={o.blaasjes} className={styles.blaasjesVel} zweef={-1}>
              {T.BLAASJES.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 1} className={styles.blaasje} />)}
              {T.LYSOSOMEN.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className={styles.lysosoom} />)}
              {T.TRANSPORTBLAASJES.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 0.5} className={styles.transport} />)}
            </Vel>

            {/* ruw ER met ribosomen */}
            <Vel z={dimHoogte(22, "ruwER")} opacity={o.ruwER} className={styles.ruwERVel} zweef={-2}>
              <g className={styles.ruwER}>{T.RUW_ER.map((d) => <path key={d} d={d} />)}</g>
              <path className={styles.ruwERAansluiting} d={T.RUW_ER_AANSLUITING} />
              <g className={styles.ribosomen}>{T.RUW_ER_RIBOSOMEN.map((d) => <path key={d} d={d} />)}</g>
            </Vel>

            {/* mitochondriën */}
            <Vel z={dimHoogte(24, "mito")} opacity={o.mito} className={styles.mitoVel} zweef={-3}>
              {mitos.map((transform, i) => (
                <g key={i} className={styles.mitoPlaats} style={{ transform }}>
                  <path className={styles.mitoBuiten} d={T.MITO_BUITEN} />
                  <path className={styles.mitoBinnen} d={T.MITO_BINNEN} />
                  <g className={styles.cristae}>{T.MITO_CRISTAE.map((d) => <path key={d} d={d} />)}</g>
                </g>
              ))}
            </Vel>

            {/* golgi */}
            <Vel z={dimHoogte(26, "golgi")} opacity={o.golgi} className={styles.golgiVel} zweef={-4}>
              {T.GOLGI.map((d, i) => <path key={d} d={d} className={i % 2 ? styles.golgiDonker : styles.golgi} />)}
            </Vel>

            {/* kern: buitenste membraan, binnenkant, nucleolus, elk een vel hoger */}
            <Vel z={dimHoogte(28, "kern")} opacity={o.kern} className={styles.kernVel}>
              <path className={styles.kernBuiten} d={T.KERN_BUITEN} />
              {T.KERNPORIEN.map(([x, y, hoek]) => (
                <rect key={`${x}-${y}`} className={styles.porie} x="-3" y="-7" width="6" height="14" rx="3" transform={`translate(${x} ${y}) rotate(${hoek})`} />
              ))}
            </Vel>
            <Vel z={dimHoogte(36, "kern")} opacity={o.kern} className={styles.kernVel}>
              <path className={styles.kernBinnen} d={T.KERN_BINNEN} />
              <g className={styles.chromatine}>{T.CHROMATINE.map((d) => <path key={d} d={d} />)}</g>
            </Vel>
            <Vel z={dimHoogte(44, "kern")} opacity={o.kern} className={styles.kernVel}>
              <ellipse {...T.NUCLEOLUS} className={styles.nucleolus} />
              <ellipse cx={T.NUCLEOLUS.cx - 8} cy={T.NUCLEOLUS.cy - 7} rx="9" ry="6" className={styles.nucleolusGlans} />
            </Vel>

            {/* deling: spoel, chromosomen, twee kernen */}
            <Vel z={h(22, "deling")} opacity={Math.max(o.deling1, o.deling2)} className={styles.spoelVel}>
              <g style={{ opacity: o.deling1 }}>{T.DELING1_SPOEL.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.deling2 }}>
                {T.DELING2_SPOEL.map((d) => <path key={d} d={d} />)}
                <path d={T.DELING2_EVENAAR} strokeDasharray="6 6" />
              </g>
            </Vel>
            <Vel z={h(28, "deling")} opacity={o.deling3} className={styles.kernVel}>
              {T.DELING3_KERNEN.map((d) => <path key={d} className={styles.kernBuiten} d={d} />)}
            </Vel>
            <Vel z={h(34, "deling")} opacity={Math.max(o.deling1, o.deling2, o.deling3)} className={styles.chromosoomVel}>
              <g style={{ opacity: o.deling1 }}>{T.DELING1_CHROMOSOMEN.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.deling2 }}>{T.DELING2_CHROMOSOMEN.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.deling3 }} className={styles.chromatineDeling}>{T.DELING3_CHROMATINE.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: o.deling3 }} className={styles.insnoering}>{T.DELING3_INSNOERING.map((d) => <path key={d} d={d} />)}</g>
              <g style={{ opacity: Math.max(o.deling1, o.deling2) }} className={styles.pool}>
                {(o.deling1 ? T.DELING1_POLEN : T.DELING2_POLEN).map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" />)}
              </g>
            </Vel>

            {/* speldjes met vlaggetjes: de labels van deze stand */}
            {ankers.map((anker, i) => {
              const z = topVoor();
              return (
                <div
                  key={`${fase}-${anker.id}`}
                  className={`${styles.speld} ${anker.primair ? styles.primair : ""}`}
                  style={{ left: `${anker.x / 8}%`, top: `${anker.y / 8}%`, "--z": z.toFixed(2), "--speld": SPELD, "--vertraging": `${300 + i * 140}ms` } as CSSProperties}
                >
                  <span className={styles.naald} />
                  <span className={styles.vlagDrager}>
                    <span className={styles.kopje} />
                    <span className={`${styles.vlag} ${anker.kant === "l" ? styles.vlagLinks : ""}`}>{t(celLabels[anker.id])}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {toonKader ? (
        <>
          <div className={celStyles.kop} aria-hidden="true">
            <span className={celStyles.stand}>{stand}</span>
            {isDeling(fase) ? <span className={celStyles.stempel}>{t(celTekst.vereenvoudigd)}</span> : null}
          </div>
          <p className={celStyles.bijschrift}>{t(bijschrift)}</p>
          {!kleinBeeld ? (
            <button type="button" className={celStyles.pauze} aria-pressed={gepauzeerd} onClick={wisselBeweging}>
              <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                <path d={gepauzeerd ? "M4 2 L12 7 L4 12 Z" : "M4 2 V12 M10 2 V12"} />
              </svg>
              {t(gepauzeerd ? celTekst.hervat : celTekst.pauzeer)}
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
