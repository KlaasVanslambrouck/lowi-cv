import type { CSSProperties, ReactNode, RefObject } from "react";
import { OpDeVloer, Regio, Uitknip, Vloer, Wand, WandSter } from "@/components/diorama/Kamer";
import { u } from "@/components/diorama/maat";
import { INKT, PALET } from "@/components/diorama/papier";
import styles from "./Kerstkamer.module.css";

// De kerstcase als papieren woonkamer in CSS-3D (feat/kerstcase).
// Dezelfde hoek als in de film en het spel, gestileerd: het raam met sneeuw
// achter de zetel, links de platenkast met de sokken, rechts de kerstboom,
// vooraan de camera op een statief. Elke stand zet de camera op het stuk van
// het project waar het kaartje over gaat (KerstkamerScene). Puur decoratief:
// alle inhoud staat als HTML in de kaartjes.

// "slot" = het overzicht na de laatste halte: Wolleke slaapt dan in de vijfde sok.
export type KamerStand = "overzicht" | "kaart" | "film" | "spel" | "sokken" | "slot";

// [focus x, focus hoogte, focus z, rotateX, rotateY, zoom]
export const CAMERA: Record<KamerStand, readonly [number, number, number, number, number, number]> = {
  overzicht: [0, 46, -40, -15, -14, 1.02],
  kaart: [10, 24, 6, -26, -8, 2.5],
  // achter het statief, over de camera heen naar de zetel: de kerstfoto
  film: [16, 34, -6, -12, -6, 1.6],
  spel: [-54, 12, -16, -7, 14, 2.9],
  sokken: [-104, 44, -84, -9, 24, 2.35],
  slot: [0, 46, -40, -15, -14, 1.02],
};

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

const lijn = { stroke: INKT, strokeWidth: 1.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
// De beginstand van de rig; daarna schrijft useScrollCamera de transform zelf.
// Eén vast object: React raakt de stijl dan niet meer aan bij een standwissel.
const RIG_START: CSSProperties = { transform: rigTransform(CAMERA.overzicht) };
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

// Wolleke: turquoise met strepen in koraal, mosterd, appelgroen, roze en crème.
const WOL = {
  turkoois: "#3fb3b8",
  koraal: "#e0574b",
  mosterd: "#e7b334",
  groen: "#8cb547",
  roze: "#ef9aa6",
  creme: "#f3e6cc",
  magenta: "#b8236a",
} as const;

// ---------- de kamer ----------

function Raam() {
  return (
    <svg viewBox="0 0 120 90" style={svgVol}>
      <rect x="1" y="1" width="118" height="88" fill="#2b4a6b" {...lijn} strokeWidth="2.4" />
      <rect className={styles.buitenlucht} x="4" y="4" width="112" height="82" />
      {/* besneeuwde tuin */}
      <path d="M4 66 Q30 58 60 64 T116 60 V86 H4 Z" fill="#eef3f6" />
      <path d="M18 64 l6 -16 l6 16 Z M92 62 l5 -12 l5 12 Z" fill="#5d7f78" />
      {[
        [16, 14], [34, 28], [52, 10], [70, 24], [88, 12], [104, 30], [26, 44], [62, 40], [96, 46], [44, 52],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1.1} fill="#fbf6ea" />
      ))}
      {/* zwarte kaders */}
      <path d="M60 2 V88 M2 45 H118" stroke="#1d2a33" strokeWidth="2.6" />
    </svg>
  );
}

function Platenkast() {
  // 4 vakken breed, 3 hoog, licht hout, met platen, boeken en manden
  const vak = (x: number, y: number, inhoud: ReactNode, key: number) => (
    <g key={key} transform={`translate(${x} ${y})`}>
      <rect width="18" height="18" fill="#efe0c0" />
      {inhoud}
    </g>
  );
  const platen = <path d="M2 18 V3 M4.5 18 V2 M7 18 V3.5 M9.5 18 V2.5 M12 18 V3 M14.5 18 V2" stroke={INKT} strokeWidth="1.6" />;
  const boeken = (
    <>
      <rect x="2" y="5" width="3" height="13" fill={PALET.teal} />
      <rect x="5.5" y="3" width="3" height="15" fill={PALET.oranjerood} />
      <rect x="9" y="6" width="2.6" height="12" fill={PALET.fluo} />
      <path d="M12 18 L16 7 L17.6 7.6 L13.8 18 Z" fill={PALET.groen} />
    </>
  );
  const mand = <path d="M2 8 H16 L15 18 H3 Z" fill="#c9a36b" stroke="#8a6a4a" strokeWidth="0.8" />;
  const inhoud = [platen, boeken, mand, platen, mand, platen, boeken, platen, boeken, mand, platen, mand];
  return (
    <svg viewBox="0 0 84 66" style={svgVol}>
      <rect x="1" y="1" width="82" height="64" fill="#e2c999" {...lijn} />
      {inhoud.map((ding, i) => vak(3 + (i % 4) * 20, 3 + Math.floor(i / 4) * 20, ding, i))}
    </svg>
  );
}

function Platenspeler() {
  return (
    <svg viewBox="0 0 30 12" style={svgVol}>
      <rect x="1" y="4" width="28" height="7" rx="1" fill="#3b3f44" {...lijn} />
      <ellipse cx="12" cy="4.4" rx="9" ry="2" fill="#16191c" stroke={INKT} strokeWidth="0.8" />
      <circle cx="12" cy="4.2" r="1.6" fill={PALET.oranjerood} />
      <path d="M24 2 L20 5" stroke="#c7ccd2" strokeWidth="1.2" />
    </svg>
  );
}

/** Een gebreide sok met een lusje; de punt wijst naar links. */
function Sok({ kleur, streep }: { kleur: string; streep: string }) {
  return (
    <svg viewBox="0 0 20 30" style={svgVol}>
      <path d="M9 0 V4" stroke="#8a6a4a" strokeWidth="1" />
      <path d="M5 4 H16 V19 Q16 28 8 28 H4 Q1 28 1 25 Q1 22 5 21 Z" fill={kleur} {...lijn} strokeWidth="1.1" />
      <rect x="4" y="4" width="13" height="5" rx="1" fill={PALET.papier} {...lijn} strokeWidth="1.1" />
      <path d="M5 14 H16 M5 17 H16" stroke={streep} strokeWidth="1.6" />
    </svg>
  );
}

/** De kleinste sok, met Wolleke erin te slapen (enkel bij de laatste stand). */
function KleineSok() {
  return (
    <svg viewBox="0 0 16 26" style={svgVol}>
      <path d="M7 0 V3" stroke="#8a6a4a" strokeWidth="1" />
      {/* kuif van wolslierten */}
      <g className={styles.slaapt}>
        <path d="M5 6 Q3 0 1 1 M7 5 Q7 -1 6 -2 M9 5 Q11 -1 13 0 M11 6 Q14 3 15 4" fill="none" strokeWidth="1.4" strokeLinecap="round" stroke={WOL.koraal} />
        <path d="M6 5 Q5 1 3.5 -1 M10 5 Q10 1 11 -1" fill="none" strokeWidth="1.4" strokeLinecap="round" stroke={WOL.mosterd} />
        <ellipse cx="8" cy="7" rx="5" ry="3.4" fill={WOL.turkoois} {...lijn} strokeWidth="0.9" />
        <path d="M5.4 7.4 q1 0.8 2 0 M8.6 7.4 q1 0.8 2 0" fill="none" stroke={INKT} strokeWidth="0.7" />
      </g>
      <path d="M3 7 H13 V17 Q13 24 7 24 H3.5 Q1 24 1 21.5 Q1 19 4 18 Z" fill={WOL.turkoois} {...lijn} strokeWidth="1" />
      <rect x="2.6" y="6.5" width="11" height="4" rx="1" fill={WOL.creme} {...lijn} strokeWidth="0.9" />
      <path d="M3 13 H13 M3 15.5 H13" stroke={WOL.koraal} strokeWidth="1.3" />
    </svg>
  );
}

function Kerstboom() {
  const lichtjes = [
    [24, 22], [18, 34], [30, 38], [14, 50], [26, 54], [36, 58], [10, 66], [22, 70], [34, 72], [42, 70],
  ];
  return (
    <svg viewBox="0 0 50 100" style={svgVol}>
      <rect x="21" y="82" width="8" height="10" fill="#7d5838" {...lijn} />
      <path d="M8 92 H42 L38 100 H12 Z" fill="#c9a36b" {...lijn} />
      <path d="M25 6 L40 36 H32 L46 62 H36 L50 84 H0 L14 62 H4 L18 36 H10 Z" fill="#3f7a55" {...lijn} />
      <path d="M12 40 Q25 46 38 38 M8 64 Q26 72 44 62" fill="none" stroke="#8a6a4a" strokeWidth="0.8" />
      {lichtjes.map(([x, y], i) => (
        <circle key={i} className={styles.lichtje} cx={x} cy={y} r="1.9" />
      ))}
      <path d="M25 0 l1.8 4 4.2 0.4 -3.2 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.2 -2.8 4.2 -0.4 Z" fill={PALET.fluo} {...lijn} strokeWidth="1" />
    </svg>
  );
}

function Zetel() {
  // grijze hoekzetel met chaise rechts, van voren
  return (
    <svg viewBox="0 0 150 50" style={svgVol}>
      <rect x="2" y="4" width="146" height="26" rx="6" fill="#8e959b" {...lijn} />
      <rect x="2" y="26" width="104" height="20" rx="4" fill="#a3aab0" {...lijn} />
      <rect x="104" y="24" width="44" height="22" rx="4" fill="#9aa1a7" {...lijn} />
      <path d="M36 28 V44 M70 28 V44" stroke="#7b8288" strokeWidth="1.2" />
      {/* plaid */}
      <path d="M118 6 H138 V30 L128 34 L118 30 Z" fill={PALET.oranjerood} {...lijn} strokeWidth="1.1" />
      <path d="M118 12 H138 M118 18 H138 M118 24 H138" stroke={PALET.papier} strokeWidth="1" />
      <rect x="4" y="46" width="6" height="4" fill="#3b3f44" />
      <rect x="140" y="46" width="6" height="4" fill="#3b3f44" />
    </svg>
  );
}

/** Kattenkussen in de vorm van een broodje met een geborduurd gezichtje. */
function Kattenkussen({ lijf, accent, naad = false }: { lijf: string; accent: string; naad?: boolean }) {
  return (
    <svg viewBox="0 0 40 24" style={svgVol}>
      <path d="M8 6 L10 0 L15 5 M25 5 L30 0 L32 6" fill={lijf} {...lijn} strokeWidth="1.1" />
      <path d="M9.5 2.5 L10.5 0.8 L13 4 M27 4 L29.5 0.8 L30.5 2.5" fill={accent} stroke="none" />
      <rect x="2" y="4" width="36" height="19" rx="9.5" fill={lijf} {...lijn} strokeWidth="1.2" />
      <path d="M16 6 V9 M20 5.5 V9 M24 6 V9" stroke={accent} strokeWidth="1.1" />
      {naad ? <path d="M12 7 l2 1.4 m-1 -1.8 l0 2.4" stroke={INKT} strokeWidth="0.6" /> : null}
      <circle cx="16" cy="13" r="0.9" fill={INKT} />
      <circle cx="24" cy="13" r="0.9" fill={INKT} />
      <path d="M19 15 L20 16 L21 15 M18.4 17.4 Q20 16.4 21.6 17.4" fill="none" stroke={INKT} strokeWidth="0.6" />
      <path d="M11 15 H6 M11 16.6 L6.4 18 M29 15 H34 M29 16.6 L33.6 18" stroke={INKT} strokeWidth="0.45" />
      <path d="M12 22.6 Q14 20 16 22.6 M24 22.6 Q26 20 28 22.6" fill={accent} stroke="none" />
    </svg>
  );
}

function Rudy() {
  return (
    <svg viewBox="0 0 22 26" style={svgVol}>
      <path d="M7 6 L4 1 M5 3 L2 3 M15 6 L18 1 M17 3 L20 3" stroke="#4a3123" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="11" cy="20" rx="7" ry="5.6" fill="#c73a32" {...lijn} strokeWidth="1" />
      <path d="M5 16.5 Q11 19 17 16.5 L17 18.6 Q11 21 5 18.6 Z" fill={PALET.papier} {...lijn} strokeWidth="0.8" />
      <path d="M7 17.4 l1 2 M10 18.2 l1 2 M13.4 18 l1 2" stroke="#c73a32" strokeWidth="0.9" />
      <ellipse cx="11" cy="10" rx="5.6" ry="5" fill="#c48a52" {...lijn} strokeWidth="1" />
      <ellipse cx="11" cy="12.6" rx="3" ry="2" fill="#f1e2c6" />
      <circle cx="11" cy="11.6" r="1.4" fill="#d92b2b" />
      <circle cx="9" cy="9" r="0.7" fill={INKT} />
      <circle cx="13" cy="9" r="0.7" fill={INKT} />
    </svg>
  );
}

function Salontafel() {
  return (
    <svg viewBox="0 0 64 18" style={svgVol}>
      <path d="M4 4 Q2 0 10 1 Q16 -1 24 1 Q34 -1 42 1 Q52 -1 58 2 Q64 4 60 7 H4 Q0 6 4 4 Z" fill="#f6f2ea" {...lijn} />
      <path d="M6 7 V17 M58 7 V17" stroke="#d8d1c3" strokeWidth="4" />
      <path d="M6 17 H10 M54 17 H58" stroke={INKT} strokeWidth="1" />
    </svg>
  );
}

/** De gedrukte kerstkaart, rechtopgezet: een huisje in de sneeuw en de QR-code. */
function Kerstkaart() {
  // vast patroon dat op een QR-code lijkt; leidt nergens naartoe
  const cellen = [
    "1110111", "1010010", "1110101", "0001010", "1101111", "0100101", "1110111",
  ];
  return (
    <svg viewBox="0 0 24 32" style={svgVol}>
      <rect x="1" y="1" width="22" height="30" rx="1" fill="#1f3550" {...lijn} />
      <path d="M1 22 Q8 19 23 21 V31 H1 Z" fill="#eef3f6" />
      <path d="M7 19 V13 L12 9 L17 13 V19 Z" fill="#b5533c" {...lijn} strokeWidth="0.8" />
      <rect className={styles.lichtje} x="10.6" y="14" width="2.8" height="3" />
      {[[4, 5], [19, 4], [14, 3], [6, 10], [20, 11]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="0.6" fill="#fbf6ea" />
      ))}
      <g transform="translate(15.5 23)">
        <rect x="-0.6" y="-0.6" width="7.4" height="7.4" fill="#fbf6ea" />
        {cellen.flatMap((rij, y) =>
          [...rij].map((c, x) => (c === "1" ? <rect key={`${x}-${y}`} x={x * 0.9} y={y * 0.9} width="0.9" height="0.9" fill={INKT} /> : null)),
        )}
      </g>
    </svg>
  );
}

function Statief() {
  return (
    <svg viewBox="0 0 26 60" style={svgVol}>
      <path d="M13 22 L3 60 M13 22 L23 60 M13 22 V60" stroke="#2f3337" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="3" y="8" width="20" height="14" rx="2" fill="#2f3337" {...lijn} />
      <rect x="7" y="4" width="8" height="5" rx="1" fill="#2f3337" {...lijn} strokeWidth="1" />
      <circle cx="13" cy="15" r="4.6" fill="#55606a" stroke={INKT} strokeWidth="1" />
      <circle className={styles.timer} cx="20" cy="11" r="1.3" />
    </svg>
  );
}

/** Wolleke op de vloer, met zijn krulstaart: het spel. */
function Wolleke() {
  return (
    <svg viewBox="0 0 30 30" style={svgVol}>
      <path d="M20 24 Q28 24 27 17 Q26 12 22 14 Q20 15 22 17" fill="none" stroke={WOL.magenta} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 6 Q6 0 3 1 M11 5 Q11 -1 10 -2 M14 5 Q16 -1 19 0 M16 6 Q19 3 21 4" fill="none" strokeWidth="1.8" strokeLinecap="round" stroke={WOL.koraal} />
      <path d="M9.5 5 Q8.4 1 7 -1 M15 5 Q15 1 16 -1" fill="none" strokeWidth="1.8" strokeLinecap="round" stroke={WOL.mosterd} />
      <ellipse cx="12" cy="16" rx="9" ry="11" fill={WOL.turkoois} {...lijn} strokeWidth="1.2" />
      <path d="M3.4 17 H20.6" stroke={WOL.mosterd} strokeWidth="2" />
      <path d="M3.2 20 H20.8" stroke={WOL.koraal} strokeWidth="2" />
      <path d="M4 23 H20" stroke={WOL.groen} strokeWidth="2" />
      <path d="M5.4 25.6 H18.6" stroke={WOL.roze} strokeWidth="1.8" />
      <circle cx="8.6" cy="11" r="3" fill="#fbf6ea" stroke={INKT} strokeWidth="0.8" />
      <circle cx="15.4" cy="11" r="3" fill="#fbf6ea" stroke={INKT} strokeWidth="0.8" />
      <circle cx="9" cy="11.4" r="1.4" fill={WOL.turkoois} />
      <circle cx="15" cy="11.4" r="1.4" fill={WOL.turkoois} />
      <circle cx="9" cy="11.4" r="0.6" fill={INKT} />
      <circle cx="15" cy="11.4" r="0.6" fill={INKT} />
      <path d="M10.4 14.6 Q12 15.6 13.6 14.6" fill="none" stroke={INKT} strokeWidth="0.7" />
      <ellipse cx="8" cy="27.4" rx="2.4" ry="1.4" fill={WOL.turkoois} {...lijn} strokeWidth="0.8" />
      <ellipse cx="16" cy="27.4" rx="2.4" ry="1.4" fill={WOL.turkoois} {...lijn} strokeWidth="0.8" />
    </svg>
  );
}

function Kerstbal({ kleur }: { kleur: string }) {
  return (
    <svg viewBox="0 0 10 11" style={svgVol}>
      <rect x="3.6" y="0" width="2.8" height="2" fill="#c7a046" />
      <circle cx="5" cy="6" r="4.4" fill={kleur} {...lijn} strokeWidth="0.8" />
      <path d="M3 4.4 Q4 3.4 5.4 3.6" fill="none" stroke="#fbf6ea" strokeOpacity="0.6" strokeWidth="0.8" />
    </svg>
  );
}

const SOKKEN = [
  { kleur: PALET.oranjerood, streep: PALET.papier },
  { kleur: PALET.groen, streep: PALET.fluo },
  { kleur: PALET.postblauw, streep: PALET.papier },
  { kleur: PALET.fluo, streep: PALET.oranjerood },
] as const;

// Platenkast: midden x, diepte z, gedraaid naar het midden van de kamer.
const KAST = { x: -104, z: -86, w: 84, h: 66, draai: 22 } as const;

const rad = (KAST.draai * Math.PI) / 180;
// een punt op de voorkant van de kast, op afstand d van het midden
const opKast = (d: number) => ({ x: KAST.x + d * Math.cos(rad), z: KAST.z - d * Math.sin(rad) + 2 });

// Alles wat niet van de stand afhangt, staat hier één keer als vast element.
// React slaat een element dat hetzelfde object blijft over, dus een
// standwissel tekent enkel de Regio's (data-vaag) en de twee Wollekes opnieuw,
// niet de tekeningen zelf.
const KAMER = (
  <>
    <div className={styles.vloer}>
      <Vloer r={182} dikte={12} />
    </div>
    <OpDeVloer x={0} z={-20} w={250} d={170} className={styles.tapijt} />
    <Wand
      r={160}
      h={118}
      bereik={200}
      segmenten={11}
      inhoud={(i) => (i % 2 === 0 ? <WandSter links={30 + (i % 3) * 20} boven={18 + (i % 4) * 12} /> : null)}
    />
    <OpDeVloer x={96} z={-80} w={90} d={60} className={styles.gloed} />
  </>
);

const RAAM = <Uitknip x={2} z={-138} y={14} w={116} h={86} schaduw={false}><Raam /></Uitknip>;
const BOOM = <Uitknip x={104} z={-92} w={50} h={100} draai={-18}><Kerstboom /></Uitknip>;

const KAST_MET_SOKKEN = (
  <>
    <Uitknip x={KAST.x} z={KAST.z} w={KAST.w} h={KAST.h} draai={KAST.draai}><Platenkast /></Uitknip>
    <Uitknip x={opKast(-10).x} z={opKast(-10).z - 4} y={KAST.h} w={28} h={11} draai={KAST.draai} schaduw={false}><Platenspeler /></Uitknip>
    <Uitknip x={opKast(24).x} z={opKast(24).z - 4} y={KAST.h} w={18} h={21} draai={KAST.draai} schaduw={false}><Rudy /></Uitknip>
    {SOKKEN.map((sok, i) => {
      const p = opKast(-32 + i * 16);
      return (
        <Uitknip key={i} x={p.x} z={p.z} y={KAST.h - 28} w={13} h={20} draai={KAST.draai} schaduw={false}>
          <Sok kleur={sok.kleur} streep={sok.streep} />
        </Uitknip>
      );
    })}
  </>
);

const KLEINE_SOK = <KleineSok />;

const ZETEL = (
  <>
    <Uitknip x={0} z={-70} w={150} h={50}><Zetel /></Uitknip>
    <Uitknip x={-44} z={-62} y={20} w={30} h={18} schaduw={false}><Kattenkussen lijf="#e98a3a" accent="#f6e6c8" /></Uitknip>
    <Uitknip x={-12} z={-62} y={20} w={36} h={20} schaduw={false}><Kattenkussen lijf="#d8cdbc" accent="#4a4f55" naad /></Uitknip>
  </>
);

const WOLLEKE = <Uitknip x={-58} z={-22} w={14} h={15}><Wolleke /></Uitknip>;

const KERSTBALLEN = [
  { x: -38, z: -32, kleur: PALET.oranjerood },
  { x: -24, z: -26, kleur: PALET.fluo },
  { x: -78, z: -10, kleur: PALET.teal },
].map((bal, i) => (
  <Uitknip key={i} x={bal.x} z={bal.z} w={5} h={5.5} schaduw={false}><Kerstbal kleur={bal.kleur} /></Uitknip>
));

const TAFEL_MET_KAART = (
  <>
    <Uitknip x={8} z={0} w={64} h={18}><Salontafel /></Uitknip>
    <Uitknip x={14} z={2} y={16} w={14} h={18} draai={-10} schaduw={false}><Kerstkaart /></Uitknip>
  </>
);

const STATIEF = <Uitknip x={76} z={62} w={22} h={52} draai={-24}><Statief /></Uitknip>;

export default function Kerstkamer({ stand, rigRef }: { stand: KamerStand; rigRef?: RefObject<HTMLDivElement | null> }) {
  const overzicht = stand === "overzicht" || stand === "slot";
  const slaapt = stand === "sokken" || stand === "slot";
  const focus = (deze: KamerStand) => !overzicht && stand !== deze;

  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={RIG_START}>
          {KAMER}

          {/* achteraan: het raam met sneeuw, de boom in de hoek */}
          <Regio vaag={!overzicht}>{RAAM}</Regio>
          <Regio vaag={focus("sokken") && stand !== "spel"}>{BOOM}</Regio>

          {/* links: de platenkast met de sokken (en Rudy) */}
          <Regio vaag={focus("sokken")}>
            {KAST_MET_SOKKEN}
            {/* de vijfde, kleinste sok hangt lager */}
            <Uitknip x={opKast(34).x} z={opKast(34).z} y={KAST.h - 40} w={11} h={18} draai={KAST.draai} schaduw={false}>
              <div className={styles.kleineSok} data-wolleke={slaapt}>{KLEINE_SOK}</div>
            </Uitknip>
          </Regio>

          {/* midden: de zetel met Maurice en Marcel (ook het onderwerp van de foto) */}
          <Regio vaag={focus("spel") && stand !== "film"}>{ZETEL}</Regio>

          {/* het spel: Wolleke op de vloer, met kerstballetjes */}
          <Regio vaag={focus("spel")}>
            <div className={styles.wollekeVloer} data-weg={slaapt}>{WOLLEKE}</div>
            {KERSTBALLEN}
          </Regio>

          {/* vooraan: de salontafel met de kaart */}
          <Regio vaag={focus("kaart")}>{TAFEL_MET_KAART}</Regio>

          {/* de camera op het statief, gericht op de zetel */}
          <Regio vaag={focus("film")}>{STATIEF}</Regio>
        </div>
      </div>
    </div>
  );
}
