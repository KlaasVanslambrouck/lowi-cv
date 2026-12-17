import type { CSSProperties, ReactNode, RefObject } from "react";
import { OpDeVloer, Regio, Uitknip, Vloer, Wand, WandSter } from "@/components/diorama/Kamer";
import { u } from "@/components/diorama/maat";
import { INKT, PALET } from "@/components/diorama/papier";
import type { WerkplaatsStand } from "@/content/gesloten/types";
import styles from "./Werkplaats.module.css";

// De gesloten log-post "proces in kaart" als papieren werkplaats in CSS-3D,
// naar de kerstkamer (feat/kerstcase). Achteraan twee A1-posters (de praktijk
// en het systeemontwerp), links de tafel voor de deep dives, in het midden
// het bureau met de explorer, rechts de wand met stickers en vooraan de
// laptop met de agent. Puur decoratief: alle inhoud staat als HTML in de
// kaartjes (ProcesScene). Geen woorden in de tekeningen.

// [focus x, focus hoogte, focus z, rotateX, rotateY, zoom]
export const CAMERA: Record<WerkplaatsStand, readonly [number, number, number, number, number, number]> = {
  overzicht: [0, 48, -34, -15, -12, 1.02],
  werkelijkheid: [-32, 76, -140, -5, 10, 1.8],
  gesprek: [-84, 24, 26, -18, 18, 2.55],
  model: [-4, 38, -42, -11, -4, 2.45],
  wand: [90, 46, -82, -7, -22, 2.15],
  partner: [72, 36, 40, -14, -18, 3.1],
};

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

const lijn = { stroke: INKT, strokeWidth: 1.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/** Stickerkleuren, gedeeld met de figuur in het verhaal (Figuren.tsx). */
export const STICKER = {
  houdt: PALET.groen,
  breekt: PALET.oranjerood,
  ontbreekt: PALET.fluo,
  kans: PALET.teal,
} as const;

const POSTIT = ["#f6d86b", "#f2a7b5", "#9fd3c7", "#f6d86b"] as const;
const WIT = "#fbf8f1";

// ---------- de posters ----------

/** Een vakje in een diagram. */
function Vak({ x, y, w = 11, h = 6, vul = WIT }: { x: number; y: number; w?: number; h?: number; vul?: string }) {
  return <rect x={x} y={y} width={w} height={h} rx="1.4" fill={vul} stroke={INKT} strokeWidth="0.7" />;
}

function Pijl({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={INKT} strokeWidth="0.55" markerEnd="url(#pijlpunt)" />;
}

/** De praktijk: BPMN met swimlanes, post-its en markeringen (pijnpunt, vraag, aanname). */
function PosterPraktijk() {
  const banen = [10, 22, 34, 46];
  return (
    <svg viewBox="0 0 84 60" style={svgVol}>
      <defs>
        <marker id="pijlpunt" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 Z" fill={INKT} />
        </marker>
      </defs>
      <rect x="0.5" y="0.5" width="83" height="59" fill={WIT} {...lijn} />
      <rect x="3" y="3" width="30" height="3" rx="1" fill={PALET.teal} />
      {banen.map((y, i) => (
        <g key={y}>
          <rect x="3" y={y} width="5" height="12" fill={[PALET.teal, PALET.postblauw, PALET.groen, PALET.koraal][i]} opacity="0.85" />
          <path d={`M3 ${y + 12} H81`} stroke={INKT} strokeWidth="0.35" opacity="0.5" />
        </g>
      ))}
      <path d="M3 10 H81" stroke={INKT} strokeWidth="0.35" opacity="0.5" />
      <circle cx="12" cy="16" r="2" fill={WIT} stroke={INKT} strokeWidth="0.7" />
      <Vak x={17} y={13} />
      <Vak x={33} y={25} />
      <path d="M53 22 l4 4 -4 4 -4 -4 Z" fill={PALET.fluo} stroke={INKT} strokeWidth="0.7" />
      <Vak x={62} y={13} />
      <Vak x={62} y={37} />
      <Vak x={40} y={49} w={12} />
      <circle cx="76" cy="52" r="2" fill={WIT} stroke={INKT} strokeWidth="1.4" />
      <Pijl d="M14 16 H17" />
      <Pijl d="M28 16 H30 V28 H33" />
      <Pijl d="M44 28 H49" />
      <Pijl d="M53 22 V16 H62" />
      <Pijl d="M53 30 V40 H62" />
      <Pijl d="M67 43 V52 H52" />
      <Pijl d="M52 52 H74" />
      {/* post-its en markeringen */}
      {[
        [24, 6, -6, 0], [46, 33, 5, 1], [70, 21, -4, 2], [30, 41, 4, 3], [12, 46, -3, 1],
      ].map(([x, y, r, k], i) => (
        <rect key={i} x={x} y={y} width="6.5" height="6.5" fill={POSTIT[k]} stroke={INKT} strokeWidth="0.3" transform={`rotate(${r} ${x + 3} ${y + 3})`} />
      ))}
      <circle cx="31" cy="23" r="1.9" fill={PALET.oranjerood} />
      <path d="M31 21.9 V23.4 M31 24.2 V24.4" stroke={WIT} strokeWidth="0.6" />
      <circle cx="61" cy="34" r="1.9" fill={PALET.postblauw} />
      <circle cx="61" cy="34" r="0.7" fill={WIT} />
      <path d="M74 33 l2 3.4 h-4 Z" fill={PALET.fluo} stroke={INKT} strokeWidth="0.3" />
      {/* tape */}
      <rect x="6" y="-2" width="10" height="4" fill="#efe6cf" opacity="0.9" transform="rotate(-8 11 0)" />
      <rect x="68" y="-2" width="10" height="4" fill="#efe6cf" opacity="0.9" transform="rotate(7 73 0)" />
    </svg>
  );
}

/** Het systeemontwerp van IT: proper, blauw, zonder post-its. */
function PosterOntwerp() {
  return (
    <svg viewBox="0 0 84 60" style={svgVol}>
      <rect x="0.5" y="0.5" width="83" height="59" fill={WIT} {...lijn} />
      <rect x="3" y="3" width="24" height="3" rx="1" fill={PALET.postblauw} />
      {[
        [8, 14], [30, 14], [52, 14], [8, 34], [30, 34], [52, 34],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="16" height="10" rx="1.6" fill={i % 3 === 1 ? "#dfe8f5" : WIT} stroke={PALET.postblauw} strokeWidth="0.8" />
      ))}
      <rect x="72" y="12" width="8" height="34" rx="1.4" fill="#dfe8f5" stroke={PALET.postblauw} strokeWidth="0.8" />
      <path d="M24 19 H30 M46 19 H52 M24 39 H30 M46 39 H52 M68 19 H72 M68 39 H72 M16 24 V34" stroke={PALET.postblauw} strokeWidth="0.7" strokeDasharray="1.6 1" />
      {[10, 14, 18].map((y) => (
        <path key={y} d={`M8 ${48 + y / 3} H${40 + y}`} stroke={INKT} strokeWidth="0.5" opacity="0.35" />
      ))}
      {/* het enige verschil dat we erop markeerden: een vraag */}
      <circle cx="48" cy="30" r="2.6" fill={PALET.oranjerood} stroke={WIT} strokeWidth="0.6" />
      <rect x="6" y="-2" width="10" height="4" fill="#efe6cf" opacity="0.9" transform="rotate(6 11 0)" />
      <rect x="68" y="-2" width="10" height="4" fill="#efe6cf" opacity="0.9" transform="rotate(-6 73 0)" />
    </svg>
  );
}

// ---------- de tafel voor de deep dives ----------

function Tafel() {
  return (
    <svg viewBox="0 0 46 26" style={svgVol}>
      <ellipse cx="23" cy="4" rx="22" ry="3.4" fill="#efe3c8" {...lijn} />
      <path d="M1 4 V6 Q23 11 45 6 V4" fill="#d9c7a0" {...lijn} />
      <path d="M22 8 V23 M24 8 V23" stroke={PALET.houtDonker} strokeWidth="1.6" />
      <ellipse cx="23" cy="24" rx="9" ry="1.8" fill="#3b3f44" />
    </svg>
  );
}

function Stoel({ spiegel = false }: { spiegel?: boolean }) {
  return (
    <svg viewBox="0 0 20 32" style={svgVol}>
      <g transform={spiegel ? "translate(20 0) scale(-1 1)" : undefined}>
        <path d="M3 2 Q3 0 5 0 H8 Q10 0 10 2 V17" fill="none" stroke={INKT} strokeWidth="1.2" />
        <rect x="2.5" y="1" width="7" height="13" rx="2" fill={PALET.koraal} {...lijn} strokeWidth="0.9" />
        <rect x="2" y="15" width="16" height="4" rx="1.4" fill={PALET.koraal} {...lijn} strokeWidth="0.9" />
        <path d="M4 19 L3 32 M16 19 L17 32" stroke="#3b3f44" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Een capture op een klembord: beweringen met een gekleurde kolom "basis". */
function Capture() {
  const basis = [PALET.teal, PALET.groen, PALET.koraal, PALET.postblauw, PALET.teal, PALET.koraal];
  return (
    <svg viewBox="0 0 18 24" style={svgVol}>
      <rect x="0.5" y="1.5" width="17" height="22" rx="1.2" fill="#b98b5e" {...lijn} strokeWidth="0.7" />
      <rect x="2" y="3.5" width="14" height="18.5" fill={WIT} />
      <rect x="6" y="0.5" width="6" height="2.6" rx="0.8" fill="#8f96a0" stroke={INKT} strokeWidth="0.5" />
      {basis.map((kleur, i) => (
        <g key={i}>
          <path d={`M3.5 ${6 + i * 2.7} H${10 + ((i * 3) % 3)}`} stroke={INKT} strokeWidth="0.55" opacity="0.5" />
          <rect x="12.6" y={5.2 + i * 2.7} width="2.4" height="1.6" rx="0.4" fill={kleur} />
        </g>
      ))}
    </svg>
  );
}

function Kop({ kleur }: { kleur: string }) {
  return (
    <svg viewBox="0 0 8 7" style={svgVol}>
      <path d="M1 1 H6 V5 Q6 6.5 4.5 6.5 H2.5 Q1 6.5 1 5 Z" fill={kleur} stroke={INKT} strokeWidth="0.5" />
      <path d="M6 2 Q7.6 2 7.6 3.4 Q7.6 4.6 6 4.6" fill="none" stroke={INKT} strokeWidth="0.5" />
    </svg>
  );
}

// ---------- het bureau met de explorer ----------

function Bureau() {
  return (
    <svg viewBox="0 0 70 30" style={svgVol}>
      <rect x="1" y="1" width="68" height="4" rx="1" fill="#e9dcc0" {...lijn} />
      <path d="M5 5 V29 M65 5 V29" stroke="#3b3f44" strokeWidth="2" strokeLinecap="round" />
      <rect x="44" y="5" width="18" height="14" fill="#e2d2b0" {...lijn} strokeWidth="0.8" />
      <path d="M47 10 H59 M47 14 H59" stroke={INKT} strokeWidth="0.6" />
    </svg>
  );
}

/** Een scherm met de explorer: navigatie, het antwoord, een visual, de onderbouwing. */
function Scherm() {
  return (
    <svg viewBox="0 0 44 34" style={svgVol}>
      <path d="M19 26 L17 32 H27 L25 26" fill="#8f96a0" {...lijn} strokeWidth="0.8" />
      <rect x="0.8" y="0.8" width="42.4" height="26" rx="1.8" fill="#2f3337" {...lijn} />
      <rect className={styles.scherm} x="2.6" y="2.6" width="38.8" height="22.4" rx="0.6" />
      <rect x="2.6" y="2.6" width="8" height="22.4" fill={PALET.teal} opacity="0.18" />
      {[6, 9, 12, 15].map((y) => (
        <rect key={y} x="4" y={y} width={y === 9 ? 5 : 4} height="1.3" rx="0.4" fill={y === 9 ? PALET.teal : "#9aa4ad"} />
      ))}
      <rect x="13" y="5" width="18" height="2.2" rx="0.5" fill={INKT} opacity="0.8" />
      <rect x="13" y="8.4" width="25" height="1" rx="0.4" fill="#9aa4ad" />
      <rect x="13" y="10.2" width="21" height="1" rx="0.4" fill="#9aa4ad" />
      {/* de visual: stappen in een flow */}
      {[13, 20, 27, 34].map((x, i) => (
        <rect key={x} x={x} y="14" width="5" height="3.4" rx="0.6" fill={i === 2 ? PALET.fluo : "#ffffff"} stroke={INKT} strokeWidth="0.35" />
      ))}
      <path d="M18 15.7 H20 M25 15.7 H27 M32 15.7 H34" stroke={INKT} strokeWidth="0.35" />
      {/* de onderbouwing, ingeklapt */}
      <rect x="13" y="20" width="26" height="3.2" rx="0.6" fill="#e7eef0" stroke="#9aa4ad" strokeWidth="0.3" />
      <path d="M36 21 l1 1 1 -1" fill="none" stroke={INKT} strokeWidth="0.4" />
    </svg>
  );
}

/** Het evidence log, afgedrukt: een tabel. */
function Log() {
  return (
    <svg viewBox="0 0 14 18" style={svgVol}>
      <rect x="1.6" y="1.4" width="12" height="16" fill="#e9e3d4" stroke={INKT} strokeWidth="0.4" />
      <rect x="0.5" y="0.5" width="12" height="16" fill={WIT} stroke={INKT} strokeWidth="0.5" />
      <rect x="0.5" y="0.5" width="12" height="2.4" fill={PALET.groen} opacity="0.8" />
      {[4.6, 6.8, 9, 11.2, 13.4].map((y) => (
        <path key={y} d={`M0.5 ${y} H12.5`} stroke={INKT} strokeWidth="0.25" opacity="0.6" />
      ))}
      <path d="M4.5 0.5 V16.5 M8.5 0.5 V16.5" stroke={INKT} strokeWidth="0.25" opacity="0.6" />
    </svg>
  );
}

// ---------- de wand met stickers ----------

/** De systeemflow op A1 op een bord, met vier sporen en stickers bij de stappen. */
function Stickerbord() {
  const sporen = [16, 27, 38, 49];
  const stickers: [number, number, keyof typeof STICKER][] = [
    [22, 9, "houdt"], [36, 9, "houdt"], [50, 9, "kans"],
    [46, 14, "breekt"], [60, 25, "kans"], [74, 25, "houdt"], [62, 36, "ontbreekt"], [76, 36, "kans"],
    [58, 47, "breekt"], [84, 47, "houdt"], [90, 14, "ontbreekt"],
  ];
  return (
    <svg viewBox="0 0 110 84" style={svgVol}>
      <path d="M12 60 L6 84 M98 60 L104 84 M55 60 V84" stroke="#7d5838" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="1" y="1" width="108" height="60" rx="1.5" fill="#ece4d0" {...lijn} />
      <rect x="4" y="4" width="102" height="54" fill={WIT} stroke={INKT} strokeWidth="0.5" />
      {/* de ruggengraat, dan vier sporen */}
      {[8, 22, 36].map((x) => (
        <Vak key={x} x={x} y={10} w={10} h={5} />
      ))}
      <path d="M18 12.5 H22 M32 12.5 H36" stroke={INKT} strokeWidth="0.5" />
      <path d="M46 12.5 H50 V49 M50 16 H54 M50 27 H54 M50 38 H54 M50 49 H54" fill="none" stroke={INKT} strokeWidth="0.5" />
      {sporen.map((y, i) => (
        <g key={y}>
          <rect x="54" y={y - 2.5} width="48" height="8" rx="1" fill={[PALET.teal, PALET.postblauw, PALET.groen, PALET.koraal][i]} opacity="0.12" />
          {[56, 70, 84].map((x) => (
            <Vak key={x} x={x} y={y - 1} w={10} h={5} />
          ))}
          <path d={`M66 ${y + 1.5} H70 M80 ${y + 1.5} H84`} stroke={INKT} strokeWidth="0.5" />
        </g>
      ))}
      {stickers.map(([x, y, soort], i) => (
        <circle key={i} cx={x} cy={y} r="2.4" fill={STICKER[soort]} stroke={WIT} strokeWidth="0.6" />
      ))}
    </svg>
  );
}

// ---------- de laptop met de agent ----------

function Statafel() {
  return (
    <svg viewBox="0 0 60 40" style={svgVol}>
      <rect x="1" y="1" width="58" height="3.4" rx="1" fill="#e9dcc0" {...lijn} />
      <path d="M30 4.4 V37" stroke="#3b3f44" strokeWidth="2" />
      <path d="M19 39 H41" stroke="#3b3f44" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Een laptop: een document links, de agent in een zijpaneel rechts. */
function Laptop() {
  return (
    <svg viewBox="0 0 40 28" style={svgVol}>
      <rect x="3" y="0.8" width="34" height="22" rx="1.4" fill="#2f3337" {...lijn} />
      <rect className={styles.scherm} x="4.6" y="2.4" width="30.8" height="18.8" rx="0.4" />
      {[5, 7.4, 9.8, 12.2, 14.6].map((y, i) => (
        <rect key={y} x="6.4" y={y} width={i === 0 ? 10 : 16 - (i % 2) * 3} height="1" rx="0.4" fill={i === 0 ? INKT : "#9aa4ad"} />
      ))}
      <rect x="25" y="2.4" width="10.4" height="18.8" fill={PALET.teal} opacity="0.14" />
      <rect x="26.2" y="4.2" width="7.4" height="3.2" rx="1.2" fill="#ffffff" stroke={PALET.teal} strokeWidth="0.35" />
      <rect x="26.2" y="8.6" width="7.4" height="4.4" rx="1.2" fill={PALET.teal} opacity="0.85" />
      <rect x="26.2" y="14.2" width="5.4" height="2.6" rx="1.1" fill="#ffffff" stroke={PALET.teal} strokeWidth="0.35" />
      <path d="M0.6 23.6 H39.4 L37.6 27 H2.4 Z" fill="#8f96a0" {...lijn} strokeWidth="0.8" />
    </svg>
  );
}

/** De keten op een papiertje: transcript, capture, model, met een stempel. */
function Keten() {
  return (
    <svg viewBox="0 0 40 12" style={svgVol}>
      {[2, 15, 28].map((x, i) => (
        <g key={x}>
          <rect x={x} y="1.5" width="10" height="9" rx="0.8" fill={WIT} stroke={INKT} strokeWidth="0.5" />
          {i === 0 ? <path d="M4 6 l1 -2 1 4 1 -3 1 2 1 -1 1 1" fill="none" stroke={PALET.postblauw} strokeWidth="0.6" /> : null}
          {i === 1 ? <path d="M17 4 H22 M17 6 H21 M17 8 H22" stroke={INKT} strokeWidth="0.5" /> : null}
          {i === 1 ? <rect x="23" y="3.4" width="2" height="5.2" rx="0.4" fill={PALET.groen} /> : null}
          {i === 2 ? <path d="M31 8 L33 4 L36 7 L35 3" fill="none" stroke={PALET.teal} strokeWidth="0.7" /> : null}
          {i < 2 ? <path d={`M${x + 10.4} 6 H${x + 12.6}`} stroke={INKT} strokeWidth="0.6" markerEnd="url(#ketenpunt)" /> : null}
        </g>
      ))}
      <defs>
        <marker id="ketenpunt" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 Z" fill={INKT} />
        </marker>
      </defs>
      <circle cx="37" cy="2.6" r="2.4" fill={PALET.oranjerood} stroke={WIT} strokeWidth="0.5" transform="rotate(-12 37 2.6)" />
      <path d="M35.9 2.7 l0.8 0.8 1.5 -1.7" fill="none" stroke={WIT} strokeWidth="0.6" />
    </svg>
  );
}

// ---------- sfeer ----------

function Plant() {
  return (
    <svg viewBox="0 0 24 40" style={svgVol}>
      <path d="M12 26 Q4 18 3 6 Q10 12 12 22 Q13 10 20 2 Q20 16 12 26" fill={PALET.groen} {...lijn} strokeWidth="0.9" />
      <path d="M12 26 Q8 16 9 9 M12 26 Q16 17 17 9" fill="none" stroke="#3f7a55" strokeWidth="0.8" />
      <path d="M6 26 H18 L16 39 H8 Z" fill={PALET.oranjerood} {...lijn} strokeWidth="0.9" />
    </svg>
  );
}

function Lamp() {
  return (
    <svg viewBox="0 0 20 70" style={svgVol}>
      <path d="M10 14 V68 M4 69 H16" stroke="#2f3337" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 14 L6 2 H14 L17 14 Z" fill={PALET.fluo} {...lijn} strokeWidth="0.9" />
      <ellipse className={styles.lampLicht} cx="10" cy="14" rx="6" ry="1.4" />
    </svg>
  );
}

function Wandrooster() {
  // een kurken prikbord met drie kaartjes, links op de wand
  return (
    <svg viewBox="0 0 30 22" style={svgVol}>
      <rect x="0.5" y="0.5" width="29" height="21" rx="1" fill="#c9a36b" {...lijn} strokeWidth="0.8" />
      {[[3, 3, -4, 0], [12, 4, 3, 2], [20, 3, -2, 1], [6, 12, 5, 3], [17, 12, -3, 2]].map(([x, y, r, k], i) => (
        <rect key={i} x={x} y={y} width="7" height="6" fill={POSTIT[k]} stroke={INKT} strokeWidth="0.3" transform={`rotate(${r} ${x + 3.5} ${y + 3})`} />
      ))}
    </svg>
  );
}

// ---------- de kamer ----------

function Op({ x, z, y = 0, w, h, draai, schaduw, children }: { x: number; z: number; y?: number; w: number; h: number; draai?: number; schaduw?: boolean; children: ReactNode }) {
  return (
    <Uitknip x={x} z={z} y={y} w={w} h={h} draai={draai} schaduw={schaduw}>
      {children}
    </Uitknip>
  );
}

export default function Werkplaats({ stand, rigRef }: { stand: WerkplaatsStand; rigRef?: RefObject<HTMLDivElement | null> }) {
  const vaag = (deze: WerkplaatsStand) => stand !== "overzicht" && stand !== deze;

  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={{ transform: rigTransform(CAMERA.overzicht) }}>
          <Vloer r={182} dikte={12} />
          <OpDeVloer x={-6} z={-8} w={230} d={150} className={styles.tapijt} />
          <Wand
            r={160}
            h={124}
            bereik={200}
            segmenten={11}
            inhoud={(i) => (i % 2 === 1 ? <WandSter links={24 + (i % 3) * 22} boven={10 + (i % 4) * 8} /> : null)}
          />
          <OpDeVloer x={120} z={-16} w={80} d={60} className={styles.gloed} />

          {/* achteraan: de praktijk en het ontwerp, op A1 */}
          <Regio vaag={vaag("werkelijkheid")}>
            <Op x={-72} z={-136} y={50} w={70} h={50} draai={22} schaduw={false}><PosterPraktijk /></Op>
            <Op x={4} z={-152} y={50} w={70} h={50} draai={-1} schaduw={false}><PosterOntwerp /></Op>
            <Op x={-130} z={-88} y={56} w={30} h={22} draai={52} schaduw={false}><Wandrooster /></Op>
          </Regio>

          {/* rechts: de systeemflow met stickers */}
          <Regio vaag={vaag("wand")}>
            <Op x={92} z={-84} w={100} h={76} draai={-28}><Stickerbord /></Op>
          </Regio>

          {/* midden: het bureau met de explorer en het evidence log */}
          <Regio vaag={vaag("model")}>
            <Op x={-4} z={-44} w={70} h={30}><Bureau /></Op>
            <Op x={-12} z={-48} y={29} w={40} h={31} schaduw={false}><Scherm /></Op>
            <Op x={18} z={-42} y={29} w={11} h={14} draai={-12} schaduw={false}><Log /></Op>
          </Regio>

          {/* links vooraan: de deep dive, één op één */}
          <Regio vaag={vaag("gesprek")}>
            <Op x={-108} z={22} w={18} h={30} draai={30}><Stoel /></Op>
            <Op x={-62} z={26} w={18} h={30} draai={-30}><Stoel spiegel /></Op>
            <Op x={-84} z={28} w={44} h={25}><Tafel /></Op>
            <Op x={-86} z={26} y={22} w={12} h={16} draai={8} schaduw={false}><Capture /></Op>
            <Op x={-98} z={30} y={22} w={5} h={4.4} schaduw={false}><Kop kleur={PALET.papier} /></Op>
            <Op x={-72} z={30} y={22} w={5} h={4.4} schaduw={false}><Kop kleur={PALET.postblauw} /></Op>
          </Regio>

          {/* rechts vooraan: de laptop met de agent */}
          <Regio vaag={vaag("partner")}>
            <Op x={72} z={40} w={60} h={36}><Statafel /></Op>
            <Op x={62} z={38} y={34} w={30} h={21} draai={-10} schaduw={false}><Laptop /></Op>
            <Op x={88} z={40} y={34} w={22} h={6.6} draai={-16} schaduw={false}><Keten /></Op>
          </Regio>

          {/* sfeer, nooit in focus */}
          <Regio vaag={stand !== "overzicht"}>
            <Op x={-146} z={-40} w={20} h={34} draai={40}><Plant /></Op>
            <Op x={140} z={-12} w={16} h={64} draai={-40}><Lamp /></Op>
          </Regio>
        </div>
      </div>
    </div>
  );
}
