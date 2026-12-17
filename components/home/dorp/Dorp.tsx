import type { CSSProperties, ReactNode, RefObject } from "react";
import { OpDeVloer, RuimteTekst, Uitknip, Vloer, Wand, WandSter } from "@/components/diorama/Kamer";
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

export type DorpStand = "overzicht" | "nidus" | "lowi" | "atelier" | "pad";

// [focus x, focus hoogte, focus z, rotateX, rotateY, zoom]
export const CAMERA: Record<DorpStand, readonly [number, number, number, number, number, number]> = {
  overzicht: [34, 34, -24, -24, 8, 0.62],
  nidus: [104, 40, -72, -12, -24, 2.1],
  lowi: [-104, 34, -70, -16, 22, 2.35],
  atelier: [2, 26, 30, -14, 10, 2.5],
  pad: [-74, 18, 96, -30, 30, 1.85],
};

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

const lijn = { stroke: INKT, strokeWidth: 1.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/** Groep in de ruimte (positie, draai, schaal), kinderen in eigen coördinaten. */
function Groep({ x, z, draai = 0, schaal = 1, children }: { x: number; z: number; draai?: number; schaal?: number; children: ReactNode }) {
  return (
    <div className={styles.groep} style={{ transform: `translate3d(${u(x)}, 0, ${u(z)}) rotateY(${draai}deg) scale3d(${schaal}, ${schaal}, ${schaal})` }}>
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
      <Uitknip x={0} z={-6} w={56} h={18} vertraging={700}>
        <svg viewBox="0 0 56 18" style={svgVol}>
          <rect x="2" y="0" width="52" height="5" rx="1" fill="#a77b52" {...lijn} strokeWidth="1.1" />
          <path d="M8 5 V18 M48 5 V18" stroke="#7d5838" strokeWidth="2.6" />
        </svg>
      </Uitknip>
      <Uitknip x={0} z={-8} y={18} w={44} h={40} vertraging={860} tik="cel" beweging="hup" schaduw={false}>
        <div className={styles.celKaart}><Cel /></div>
      </Uitknip>
      <Uitknip x={-34} z={18} w={14} h={18} vertraging={900}><Plantje /></Uitknip>
      <Uitknip x={32} z={20} w={12} h={16} vertraging={940}><Plantje kleur="#7eae7c" /></Uitknip>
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
  // eenvoudig papieren poppetje, geen portret
  return (
    <svg viewBox="0 0 30 64" style={svgVol}>
      <rect x="9" y="40" width="5" height="22" fill="#2f3b55" />
      <rect x="16" y="40" width="5" height="22" fill="#2f3b55" />
      <rect x="7.5" y="60" width="7.5" height="4" rx="1.5" fill="#5a3a26" />
      <rect x="15" y="60" width="7.5" height="4" rx="1.5" fill="#5a3a26" />
      <path d="M5 26 Q5 20 11 19 H19 Q25 20 25 26 L26 44 H4 Z" fill={PALET.teal} {...lijn} strokeWidth="1.1" />
      <circle cx="15" cy="11" r="8" fill="#f2cba8" {...lijn} strokeWidth="1" />
      <path d="M7 10 Q7 2 15 2 Q23 2 23 10 Q20 6 15 6 Q10 6 7 10 Z" fill="#6b4a33" />
      <circle cx="12" cy="11.5" r="1" fill={INKT} />
      <circle cx="18" cy="11.5" r="1" fill={INKT} />
      <path d="M12.5 14.5 Q15 16.5 17.5 14.5" fill="none" stroke="#7a3f33" strokeWidth="0.9" strokeLinecap="round" />
      {/* potlood achter het oor */}
      <path d="M21 4 L26 0" stroke={PALET.fluo} strokeWidth="2" strokeLinecap="round" />
    </svg>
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

function Wolk() {
  return (
    <svg viewBox="0 0 60 30" style={svgVol}>
      <path className={styles.wolk} d="M8 28 Q0 28 2 21 Q4 15 11 16 Q12 6 23 7 Q30 0 39 6 Q48 4 50 13 Q59 13 58 21 Q58 28 50 28 Z" {...lijn} strokeWidth="1.2" />
    </svg>
  );
}

const STERREN: [number, number, number][] = [[0, 30, 20], [1, 70, 35], [2, 40, 14], [4, 25, 24], [5, 60, 10], [6, 72, 18], [8, 30, 30], [9, 60, 12], [10, 45, 26], [11, 20, 16]];

export default function Dorp({ stand, jaren, rigRef }: {
  stand: DorpStand;
  jaren: { mengtafel: string; podium: string; analyse: string; nu: string };
  rigRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={{ transform: rigTransform(CAMERA.overzicht) }}>
          <Wand r={226} h={320} bereik={250} segmenten={13} inhoud={(i) => STERREN.filter(([s]) => s === i).map(([, l, b], j) => <WandSter key={j} links={l} boven={b} />)} />
          <Vloer r={214} dikte={12} />
          <OpDeVloer x={0} z={0} w={300} d={220} className={styles.gloed} />
          <OpDeVloer x={-86} z={88} w={200} d={160}><Pad /></OpDeVloer>

          {[{ x: -170, z: -150, y: 200, b: 60 }, { x: 40, z: -190, y: 240, b: 76 }, { x: 170, z: -120, y: 180, b: 50 }].map((w, i) => (
            <Uitknip key={i} x={w.x} z={w.z} y={w.y} w={w.b} h={w.b * 0.5} vertraging={300 + i * 60} schaduw={false}><Wolk /></Uitknip>
          ))}
          <Uitknip x={-60} z={-210} y={230} w={44} h={44} vertraging={260} schaduw={false}>
            <svg viewBox="0 0 44 44" style={svgVol}>
              <circle className={styles.hemellicht} cx="22" cy="22" r="19" {...lijn} />
              <path className={styles.maanschaduw} d="M30 6 A19 19 0 1 0 30 38 A15 15 0 1 1 30 6 Z" />
            </svg>
          </Uitknip>

          {/* LOWI: de serre, links achteraan */}
          <Groep x={-104} z={-70} draai={14}>
            <Serre />
          </Groep>

          {/* Nidus: het poppenhuis, rechts achteraan, verkleind */}
          <Groep x={104} z={-72} draai={-14} schaal={0.42}>
            <HuisMetInrichting />
          </Groep>

          {/* In The Pocket achter het atelier */}
          <Uitknip x={6} z={-34} w={92} h={66} vertraging={640} tik="studio"><Studio /></Uitknip>

          {/* het atelier van Klaas */}
          <Uitknip x={-4} z={34} w={70} h={39} vertraging={820} tik="atelier"><Bureau /></Uitknip>
          <Uitknip x={30} z={44} w={18} h={38} vertraging={900} tik="klaas" beweging="hup"><Klaas /></Uitknip>
          <Uitknip x={-46} z={40} w={18} h={20} vertraging={940}><Boeken /></Uitknip>

          {/* het loopbaanpad: mengtafel → podium → analyse → atelier */}
          <Uitknip x={-168} z={150} w={36} h={25} vertraging={1000} tik="pad"><Mengtafel /></Uitknip>
          <Uitknip x={-126} z={104} w={38} h={35} vertraging={1060} tik="pad"><Podium /></Uitknip>
          <Uitknip x={-58} z={84} w={32} h={35} vertraging={1120} tik="pad"><Analysebord /></Uitknip>
          <RuimteTekst x={-168} z={150} y={34} kleur={PALET.oranjerood} grootte={13}>{jaren.mengtafel}</RuimteTekst>
          <RuimteTekst x={-126} z={104} y={44} kleur={PALET.oranjerood} grootte={13}>{jaren.podium}</RuimteTekst>
          <RuimteTekst x={-66} z={84} y={46} kleur={PALET.oranjerood} grootte={13}>{jaren.analyse}</RuimteTekst>
          <RuimteTekst x={30} z={44} y={48} kleur={PALET.oranjerood} grootte={13}>{jaren.nu}</RuimteTekst>

          {/* contact en bomen */}
          <Uitknip x={150} z={110} w={16} h={28} vertraging={1160} tik="post" beweging="hup"><Brievenbus /></Uitknip>
          <Uitknip x={-196} z={-30} w={30} h={54} vertraging={560}><Boom kleur="#5f9a6e" /></Uitknip>
          <Uitknip x={186} z={-10} w={28} h={48} vertraging={600}><Boom kleur="#7eae7c" /></Uitknip>
          <Uitknip x={120} z={150} w={22} h={36} vertraging={620}><Boom kleur="#4f8a5e" /></Uitknip>
          <Uitknip x={-20} z={-150} w={26} h={44} vertraging={580}><Boom kleur="#6a9f6f" /></Uitknip>
        </div>
      </div>
    </div>
  );
}

