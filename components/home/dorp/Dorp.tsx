import Image from "next/image";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { OpDeVloer, Regio, Uitknip, Vloer } from "@/components/diorama/Kamer";
import { r2, u } from "@/components/diorama/maat";
import { INKT, PALET } from "@/components/diorama/papier";
import * as C from "@/components/lowi-cel/celVormen";
import { HuisMetInrichting } from "@/components/nidus/huis/Poppenhuis";
import styles from "./Dorp.module.css";

// De homepage als papieren dorp (feat/diorama-paginas). Op één eiland staan
// de plekken van de portfolio: het atelier van Klaas in het midden, achteraan
// de glazen serre van LOWI (met de papieren cel) en het poppenhuis van Nidus,
// en vooraan het loopbaanpad van mengtafel naar AI. De camera vliegt per
// kaartje naar een plek (DorpScene). Puur decoratief: de inhoud staat als
// HTML in de kaartjes.

// De rondleiding (bouwronde "de boodschap"): overzicht → studio (aanbod) →
// nidus (bewijs) → lowi (hoe ik werk) → pad (loopbaan) → post (contact).
export type DorpStand = "overzicht" | "studio" | "nidus" | "lowi" | "pad" | "post";

// [focus x, focus hoogte, focus z, rotateX, rotateY, zoom]
export const CAMERA: Record<DorpStand, readonly [number, number, number, number, number, number]> = {
  overzicht: [-10, 14, -24, -24, 8, 0.7],
  nidus: [104, 40, -72, -12, -24, 2.1],
  lowi: [-104, 34, -70, -16, 22, 2.35],
  studio: [6, 30, -8, -14, 8, 1.72],
  pad: [-74, 18, 96, -30, 30, 1.85],
  // de brievenbus van voren, met de bomen ernaast en de eilandrand als
  // horizon; het vervaagde dorp valt links achter het kaartje
  // 's nachts blijft alles onder de maan (78% van links, 16% van boven)
  post: [146, 31, 92, -18, 16, 2.85],
};

// Mobiele opstelling (scène in een strook boven het kaartje): daar staat het
// brandpunt hoger in beeld en is er geen maan, dus de brievenbus mag op het
// brandpunt zelf staan in plaats van eronder.
export const CAMERA_SMAL: Partial<typeof CAMERA> = {
  post: [148, 18, 100, -18, 16, 2.6],
};

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

// beginstand van de rig; useScrollCamera neemt het daarna over (vast object,
// zodat React de stijl bij een standwissel niet opnieuw schrijft)
const START: CSSProperties = { transform: rigTransform(CAMERA.overzicht) };

const lijn = { stroke: INKT, strokeWidth: 1.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/** Groep in de ruimte (positie, draai, schaal), kinderen in eigen coördinaten. */
function Groep({ x, z, draai = 0, schaal = 1, className, children }: { x: number; z: number; draai?: number; schaal?: number; className?: string; children: ReactNode }) {
  return (
    <div className={`${styles.groep} ${className ?? ""}`} style={{ transform: `translate3d(${u(x)}, 0, ${u(z)}) rotateY(${draai}deg) scale3d(${schaal}, ${schaal}, ${schaal})` }}>
      {children}
    </div>
  );
}

/** Vlak in de ruimte: linkerbovenhoek + extra transform. */
function Vlak({ x, y, z, w, h, na = "", className, children }: { x: number; y: number; z: number; w: number; h: number; na?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`${styles.vlak} ${className ?? ""}`} style={{ width: u(w), height: u(h), transform: `translate3d(${u(x)}, ${u(-y)}, ${u(z)}) ${na}` }}>
      {children}
    </div>
  );
}

// ---------- LOWI: glazen serre met de papieren cel ----------

function Cel() {
  return (
    <svg viewBox="40 80 730 650" style={svgVol}>
      <path d={C.MEMBRAAN_LIJN} fill="#2f7f8a" stroke={INKT} strokeWidth="6" />
      <path d={C.MEMBRAAN} fill="#f1e4c6" stroke="#9cc8cf" strokeWidth="5" />
      {C.RUW_ER.map((d) => <path key={d} d={d} fill="#a9cbd6" stroke={INKT} strokeWidth="3" />)}
      {C.GOLGI.map((d) => <path key={d} d={d} fill="#f0c46a" stroke={INKT} strokeWidth="3" />)}
      {["translate(215 250) rotate(30) scale(1.2)", "translate(585 555) rotate(-20) scale(1.3)", "translate(170 470) rotate(80)", "translate(430 640) rotate(10)"].map((t) => (
        <g key={t} transform={t}>
          <path d={C.MITO_BUITEN} fill="#e99a72" stroke={INKT} strokeWidth="3" />
          <path d={C.MITO_BINNEN} fill="#f7cfb6" />
        </g>
      ))}
      <path d={C.KERN_BUITEN} fill="#a9a9d0" stroke={INKT} strokeWidth="4" />
      <path d={C.KERN_BINNEN} fill="#cfcfe8" />
      <ellipse {...C.NUCLEOLUS} fill="#7e7fa8" stroke={INKT} strokeWidth="3" />
    </svg>
  );
}

function Plantje({ kleur = "#5f9a6e" }: { kleur?: string }) {
  return (
    <svg viewBox="0 0 24 30" style={svgVol}>
      <path d="M6 20 H18 L16 30 H8 Z" fill={PALET.oranjerood} {...lijn} strokeWidth="1.1" />
      <path d="M12 20 C4 16 2 8 6 4 C10 8 12 14 12 20 C12 12 16 4 20 2 C22 10 18 16 12 20 Z" fill={kleur} {...lijn} strokeWidth="1.1" />
    </svg>
  );
}

/** Oudenaarde 1550 als kleine maquette op een tafeltje in de serre: een
 *  LOWI-project in uitvoering (de projectpagina /lowi/oudenaarde-1550). */
function Maquette() {
  // Van voren gezien, zoals de camera ze ziet: gracht, muur met torens en een
  // poort, daarachter de daken, het belfort met de gouden kroon en de toren
  // van Sint-Walburga. Op een sokkel op een tafeltje.
  const steen = "#b0664a";
  const lei = "#4a4f58";
  return (
    <svg viewBox="0 0 48 40" style={svgVol}>
      {/* het tafeltje */}
      <rect x="3" y="30" width="42" height="3.4" rx="1" fill="#a77b52" {...lijn} strokeWidth="1" />
      <path d="M8 33.4 V40 M40 33.4 V40" stroke="#7d5838" strokeWidth="2" />
      {/* sokkel met de gracht */}
      <rect x="5" y="26" width="38" height="4" fill="#c9dcb4" stroke={INKT} strokeWidth="0.8" />
      <path d="M5 28.4 H43" stroke="#7fb0b8" strokeWidth="2" />
      {/* daken en gevels achter de muur */}
      {[9, 13, 30, 34, 38].map((x, i) => (
        <path key={x} d={`M${x} 20 V${13 - (i % 2) * 2} L${x + 2} ${10.6 - (i % 2) * 2} L${x + 4} ${13 - (i % 2) * 2} V20 Z`} fill={i % 2 ? "#d9be85" : steen} stroke={INKT} strokeWidth="0.5" />
      ))}
      {/* het stadhuis met belfort en gouden kroon */}
      <rect x="17" y="12" width="9" height="8" fill="#ece3cf" stroke={INKT} strokeWidth="0.5" />
      <path d="M16.4 12 L21.5 9.6 L26.6 12 Z" fill={lei} />
      <rect x="20.4" y="4" width="2.2" height="6" fill="#ece3cf" stroke={INKT} strokeWidth="0.5" />
      <path d="M20 4 L21.5 1.8 L23 4 Z" fill={lei} />
      <circle cx="21.5" cy="1.2" r="1" fill="#d9b23f" />
      {/* Sint-Walburga: een brede toren zonder spits */}
      <rect x="26.6" y="6" width="3.6" height="14" fill="#d9be85" stroke={INKT} strokeWidth="0.5" />
      <path d="M26.4 6 L28.4 4.8 L30.4 6 Z" fill={lei} />
      {/* de muur met kantelen, twee torens en een poort */}
      <rect x="6" y="19" width="36" height="7" fill={steen} stroke={INKT} strokeWidth="0.7" />
      <path d="M6 19 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2 v-1.2 h2 v1.2 h2" fill="none" stroke={INKT} strokeWidth="0.5" />
      {[7, 37].map((x) => (
        <g key={x}>
          <rect x={x - 1} y="15" width="6" height="11" fill={steen} stroke={INKT} strokeWidth="0.7" />
          <path d={`M${x - 1.6} 15 L${x + 2} 11.8 L${x + 5.6} 15 Z`} fill={lei} stroke={INKT} strokeWidth="0.5" />
        </g>
      ))}
      <path d="M21.4 26 V22.6 Q23 20.6 24.6 22.6 V26 Z" fill="#3d3a35" />
    </svg>
  );
}

function Serre() {
  const W = 92;
  const D = 64;
  const H = 54;
  const nok = 24;
  const L = r2(Math.hypot(W / 2, nok));
  const hoek = r2((Math.atan2(nok, W / 2) * 180) / Math.PI);
  return (
    <>
      {/* glazen wanden: achter, links, rechts, en een halve voorkant */}
      <Vlak x={-W / 2} y={H + nok} z={-D / 2} w={W} h={H + nok} className={styles.gevel} />
      {[-1, 1].map((k) => (
        <Vlak key={k} x={k * (W / 2) - D / 2} y={H} z={0} w={D} h={H} na={`rotateY(${k * 90}deg)`} className={styles.glas} />
      ))}
      <Vlak x={-W / 2} y={H} z={D / 2} w={W} h={H} className={`${styles.glas} ${styles.voorglas}`} />
      <Vlak x={-L} y={H + nok + (D + 6) / 2} z={0} w={L} h={D + 6} na={`rotateZ(${-hoek}deg) rotateX(90deg)`} className={`${styles.glas} ${styles.glasdak} ${styles.oorsprongRechts}`} />
      <Vlak x={0} y={H + nok + (D + 6) / 2} z={0} w={L} h={D + 6} na={`rotateZ(${hoek}deg) rotateX(90deg)`} className={`${styles.glas} ${styles.glasdak} ${styles.oorsprongLinks}`} />
      {/* tafel met de cel erop, op een standaard */}
      <Uitknip x={0} z={-6} w={56} h={18}>
        <svg viewBox="0 0 56 18" style={svgVol}>
          <rect x="2" y="0" width="52" height="5" rx="1" fill="#a77b52" {...lijn} strokeWidth="1.1" />
          <path d="M8 5 V18 M48 5 V18" stroke="#7d5838" strokeWidth="2.6" />
        </svg>
      </Uitknip>
      <Uitknip x={0} z={-8} y={18} w={44} h={40} tik="cel" beweging="hup" schaduw={false}>
        <div className={styles.celKaart}><Cel /></div>
      </Uitknip>
      <Uitknip x={-34} z={18} w={14} h={18}><Plantje /></Uitknip>
      <Uitknip x={36} z={-20} w={12} h={16}><Plantje kleur="#7eae7c" /></Uitknip>
      {/* een project in uitvoering: Oudenaarde 1550 */}
      <Uitknip x={22} z={24} w={34} h={28.3} tik="oudenaarde"><Maquette /></Uitknip>
    </>
  );
}

// ---------- het atelier van Klaas ----------

function Bureau() {
  return (
    <svg viewBox="0 0 90 50" style={svgVol}>
      <rect x="4" y="24" width="82" height="5" rx="1" fill="#a77b52" {...lijn} />
      <path d="M10 29 V50 M80 29 V50" stroke="#7d5838" strokeWidth="3" />
      {/* open schetsboek met fluo */}
      <path d="M20 23 L38 19 L39 24 L21 26 Z" fill="#fbf6ea" {...lijn} strokeWidth="1" />
      <path d="M39 24 L40 19 L58 22 L57 26 Z" fill="#fbf6ea" {...lijn} strokeWidth="1" />
      <path d="M24 23 L34 21" stroke={PALET.fluo} strokeWidth="2.4" />
      <path d="M43 21 L54 23" stroke={INKT} strokeWidth="0.8" />
      {/* laptop */}
      <path d="M60 23 L64 10 H82 L80 23 Z" fill="#2d4f5c" {...lijn} strokeWidth="1.1" />
      <path className={styles.scherm} d="M65 12 H80 L78.5 21 H62.5 Z" />
      {/* lamp */}
      <path d="M12 23 V8 L20 4" fill="none" stroke={INKT} strokeWidth="1.6" />
      <path d="M17 2 L26 6 L22 11 Z" fill={PALET.oranjerood} {...lijn} strokeWidth="1.1" />
      <circle className={styles.lamplicht} cx="23" cy="12" r="6" />
    </svg>
  );
}

function Klaas() {
  // Klaas in wol als papieren standee: zijn merkbeeld (het wollen medaillon,
  // hoofd boven de rand) op een kartonnen voetje. Papier en wol samen.
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <svg viewBox="0 0 24 40" style={{ ...svgVol, position: "absolute", inset: 0 }}>
        {/* steun en voetje, karton */}
        <path d="M12 22 V37" stroke="#b58a5c" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M5 38.4 H19" stroke="#8e6a45" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <Image
        src="/portret/klaas-wol.webp"
        width={480}
        height={559}
        sizes="160px"
        alt=""
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "auto",
          // uitgeknipt uit karton: een witte snijrand, zoals de rest van het dorp
          filter: "drop-shadow(0 0 1.2px #fbf6ec) drop-shadow(0 0 1.2px #fbf6ec) drop-shadow(0 0 1px #fbf6ec) drop-shadow(0 1px 1px rgb(10 30 40 / 0.25))",
        }}
      />
    </div>
  );
}

function Boeken() {
  // opleiding en talen: vier ruggen met NL, EN, FR, RU
  const ruggen = [
    { k: PALET.teal, t: "NL" },
    { k: PALET.oranjerood, t: "EN" },
    { k: PALET.postblauw, t: "FR" },
    { k: PALET.groen, t: "RU" },
  ];
  return (
    <svg viewBox="0 0 30 34" style={svgVol}>
      {ruggen.map((r, i) => (
        <g key={r.t}>
          <rect x={2 + (i % 2)} y={26 - i * 8} width="26" height="7.5" rx="1" fill={r.k} {...lijn} strokeWidth="1" />
          <text x="15" y={31.4 - i * 8} textAnchor="middle" fontSize="5" fill="#fbf6ea" style={{ fontFamily: "var(--font-body)", fontWeight: 800 }}>{r.t}</text>
        </g>
      ))}
    </svg>
  );
}

function Studio() {
  // In The Pocket: een werkplaats met zaagtanddak en grote ramen (geen logo)
  return (
    <svg viewBox="0 0 96 70" style={svgVol}>
      <path d="M4 26 L20 12 V26 L36 12 V26 L52 12 V26 L68 12 V26 L84 12 V26 H92 V70 H4 Z" fill="#fbf6ea" {...lijn} />
      {[20, 36, 52, 68, 84].map((x) => <path key={x} d={`M${x} 12 V26`} stroke={INKT} strokeWidth="1.2" />)}
      {[10, 32, 54, 76].map((x) => <rect key={x} className={styles.raam} x={x} y="34" width="16" height="20" rx="1" {...lijn} strokeWidth="1.1" />)}
      <rect x="40" y="56" width="16" height="14" fill={PALET.teal} {...lijn} strokeWidth="1.1" />
      <path d="M10 62 H34 M62 62 H86" stroke={PALET.postblauw} strokeWidth="2.4" />
    </svg>
  );
}

// ---------- het loopbaanpad ----------

function Mengtafel() {
  return (
    <svg viewBox="0 0 44 30" style={svgVol}>
      <path d="M2 14 L42 10 V28 H2 Z" fill="#3c4c58" {...lijn} />
      {[8, 14, 20, 26, 32, 38].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 15 V26`} stroke="#8fa4ae" strokeWidth="1" />
          <rect x={x - 1.6} y={18 + (i % 3) * 2.5} width="3.2" height="2.4" fill={PALET.fluo} />
        </g>
      ))}
      <path d="M4 6 Q8 0 12 6 T20 6 T28 6 T36 6 T44 6" fill="none" stroke={PALET.oranjerood} strokeWidth="1.6" />
    </svg>
  );
}

function Podium() {
  return (
    <svg viewBox="0 0 50 46" style={svgVol}>
      <path className={styles.spot} d="M8 6 L-2 40 H22 Z" />
      <path className={styles.spot} d="M42 6 L28 40 H52 Z" />
      <rect x="2" y="34" width="46" height="12" fill="#3c4c58" {...lijn} />
      <path d="M2 2 H48" stroke={INKT} strokeWidth="2" />
      <circle cx="8" cy="5" r="3" fill={PALET.fluo} {...lijn} strokeWidth="1" />
      <circle cx="42" cy="5" r="3" fill={PALET.fluo} {...lijn} strokeWidth="1" />
      {[10, 18, 26, 34, 42].map((x, i) => <circle key={x} cx={x} cy={44 - (i % 2)} r="3.2" fill="#2f3b55" />)}
    </svg>
  );
}

function Analysebord() {
  return (
    <svg viewBox="0 0 44 48" style={svgVol}>
      <rect x="2" y="2" width="40" height="30" rx="1.5" fill="#fbf6ea" {...lijn} />
      <rect x="6" y="6" width="10" height="7" fill="#d9e6e9" {...lijn} strokeWidth="0.9" />
      <rect x="28" y="6" width="10" height="7" fill="#d9e6e9" {...lijn} strokeWidth="0.9" />
      <path d="M17 18 L22 14 L27 18 L22 22 Z" fill={PALET.fluo} {...lijn} strokeWidth="0.9" />
      <rect x="17" y="24" width="10" height="6" fill="#d9e6e9" {...lijn} strokeWidth="0.9" />
      <path d="M16 10 H28 M11 13 L18 18 M33 13 L26 18 M22 22 V24" stroke={INKT} strokeWidth="0.9" />
      <path d="M10 32 L6 48 M34 32 L38 48 M22 32 V44" stroke="#7d5838" strokeWidth="2" />
    </svg>
  );
}

function Pad() {
  return (
    <svg viewBox="0 0 200 160" style={svgVol}>
      <path d="M10 150 C40 140 40 110 70 100 C100 90 110 70 150 58 C170 52 180 40 190 20" fill="none" stroke="#e7dcbf" strokeWidth="16" strokeLinecap="round" />
      <path d="M10 150 C40 140 40 110 70 100 C100 90 110 70 150 58 C170 52 180 40 190 20" fill="none" stroke="#b6a47c" strokeWidth="1.2" strokeDasharray="5 5" />
    </svg>
  );
}

/** Het laatste stuk van het pad: van het atelier naar de brievenbus. Zo volgt
 *  de camera tussen loopbaan en contact een lijn in plaats van een leeg veld. */
function PadNaarPost() {
  // begint waar het loopbaanpad eindigt (bij het atelier)
  const d = "M6 6 C44 4 62 52 104 68 C124 76 136 82 146 90";
  return (
    <svg viewBox="0 0 160 100" style={svgVol}>
      <path d={d} fill="none" stroke="#e7dcbf" strokeWidth="16" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#b6a47c" strokeWidth="1.2" strokeDasharray="5 5" />
    </svg>
  );
}

function Brievenbus() {
  return (
    <svg viewBox="0 0 26 44" style={svgVol}>
      <rect x="11" y="18" width="4" height="26" fill="#7d5838" />
      <path d="M3 18 V8 Q3 2 13 2 Q23 2 23 8 V18 Z" fill={PALET.postblauw} {...lijn} />
      <path d="M23 8 L26 8 L26 0 L21 0" fill={PALET.oranjerood} {...lijn} strokeWidth="1" />
      <rect x="7" y="9" width="12" height="2.4" rx="1" fill={INKT} />
    </svg>
  );
}

function Boom({ kleur }: { kleur: string }) {
  return (
    <svg viewBox="0 0 40 70" style={svgVol}>
      <rect x="17" y="38" width="6" height="32" fill="#7d5838" />
      <circle cx="20" cy="24" r="18" fill={kleur} {...lijn} />
      <path d="M10 22 Q16 14 24 16" fill="none" stroke="#fbf6ea" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// Alles wat niet van de stand afhangt, staat als vaste elementen buiten het
// component. React slaat een deelboom over als het element hetzelfde object
// is, dus een standwissel raakt enkel de --vaag-variabelen van de regio's
// (meting ronde 1: een volledige render kostte 60 tot 130 ms bij 4x CPU).
const GROND = (
  <>
    <Vloer r={214} dikte={12} />
    <OpDeVloer x={0} z={0} w={300} d={220} className={styles.gloed} />
  </>
);

const PAD = <OpDeVloer x={-86} z={88} w={200} d={160} className={styles.padVlak}><Pad /></OpDeVloer>;

// LOWI: de serre, links achteraan
const SERRE = (
  <Groep x={-104} z={-70} draai={14}>
    <Serre />
  </Groep>
);

// Nidus: het poppenhuis, rechts achteraan, verkleind
const HUIS = (
  <Groep x={104} z={-72} draai={-14} schaal={0.42} className={styles.huisPlek}>
    <HuisMetInrichting />
  </Groep>
);

// het atelier van Klaas, met In The Pocket erachter: "wat ik doe"
const STUDIO = (
  <>
    <Uitknip x={6} z={-34} w={92} h={66} tik="studio"><Studio /></Uitknip>
    <Uitknip x={-4} z={34} w={70} h={39} tik="atelier"><Bureau /></Uitknip>
    <Uitknip x={35} z={44} w={27} h={45} tik="klaas" beweging="hup"><Klaas /></Uitknip>
    <Uitknip x={-46} z={40} w={18} h={20}><Boeken /></Uitknip>
  </>
);

// het loopbaanpad: mengtafel → podium → analyse → atelier
// (de jaartallen staan in het kaartje, niet in de scène)
const LOOPBAAN = (
  <>
    <Uitknip x={-168} z={150} w={36} h={25} tik="pad"><Mengtafel /></Uitknip>
    <Uitknip x={-126} z={104} w={38} h={35} tik="pad"><Podium /></Uitknip>
    <Uitknip x={-58} z={84} w={32} h={35} tik="pad"><Analysebord /></Uitknip>
  </>
);

const PAD_NAAR_POST = <OpDeVloer x={78} z={72} w={160} d={100} className={styles.padVlak}><PadNaarPost /></OpDeVloer>;

// de brievenbus: contact, de laatste halte
const POST = <Uitknip x={150} z={110} w={16} h={28} tik="post" beweging="hup"><Brievenbus /></Uitknip>;

// bomen: decor, scherp in het overzicht en rond de brievenbus
// (anders is de laatste halte 's nachts een leeg plateau)
const BOMEN = (
  <>
    <Uitknip x={-196} z={-30} w={30} h={54}><Boom kleur="#5f9a6e" /></Uitknip>
    <Uitknip x={188} z={44} w={28} h={48}><Boom kleur="#7eae7c" /></Uitknip>
    <Uitknip x={120} z={150} w={22} h={36}><Boom kleur="#4f8a5e" /></Uitknip>
    <Uitknip x={-20} z={-150} w={26} h={44}><Boom kleur="#6a9f6f" /></Uitknip>
  </>
);

export default function Dorp({ stand, rigRef }: { stand: DorpStand; rigRef?: RefObject<HTMLDivElement | null> }) {
  // Eén plek tegelijk scherp: de rest gaat uit focus (behalve in het overzicht).
  const vaag = (plek: DorpStand) => stand !== "overzicht" && stand !== plek;

  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={START}>
          {GROND}
          <Regio vaag={vaag("pad")}>{PAD}</Regio>
          <Regio vaag={vaag("pad") && vaag("post")}>{PAD_NAAR_POST}</Regio>
          <Regio vaag={vaag("lowi")}>{SERRE}</Regio>
          <Regio vaag={vaag("nidus")}>{HUIS}</Regio>
          <Regio vaag={vaag("studio")}>{STUDIO}</Regio>
          <Regio vaag={vaag("pad")}>{LOOPBAAN}</Regio>
          <Regio vaag={vaag("post")}>{POST}</Regio>
          <Regio vaag={stand !== "overzicht" && stand !== "post"}>{BOMEN}</Regio>
        </div>
      </div>
    </div>
  );
}
