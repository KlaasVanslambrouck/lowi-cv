import type { CSSProperties, ReactNode } from "react";
import Orbit from "./Orbit";
import styles from "./Diorama.module.css";

// De voorkant van de kerstkaart als papieren diorama in echte CSS-3D: een
// ronde sneeuwvloer, een gebogen nachtlucht en rechtopstaande uitknipsels
// (het witte huis, het buurhuis, de kale boom, de haag met lichtjes, het
// boompje met lantaarns en het gezin). Bovenaan hangt de gebreide slinger.
// Bij het laden klappen de uitknipsels recht (pop-up); daarna wiegt de kamer
// zacht en kan je ze met je vinger een stukje ronddraaien (Orbit).
// Geen three.js, geen afbeeldingen: SVG voor de vormen, CSS voor de ruimte.
// De figuurtjes zijn bewust eenvoudige papieren poppetjes, geen portretten.
// Maten in "u": 1u = 1/400 van de breedte van de bühne.

const u = (n: number) => `calc(${n} * var(--u))`;

type Stijl = CSSProperties & Record<`--${string}`, string | number>;

/** Een rechtopstaand uitknipsel op vloerpositie (x, z), met schaduw. */
function Uitknip({
  x,
  z,
  w,
  h,
  vertraging,
  tik,
  schaduw = true,
  children,
}: {
  x: number;
  z: number;
  w: number;
  h: number;
  vertraging: number;
  tik?: string;
  schaduw?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      {schaduw ? (
        <div
          className={styles.vloerschaduw}
          style={{
            width: u(w * 1.1),
            height: u(Math.min(w * 0.5, 40)),
            transform: `translate3d(${u(x - w * 0.55)}, ${u(-Math.min(w * 0.25, 20) - 1)}, ${u(z)}) rotateX(90deg)`,
          }}
        />
      ) : null}
      <div
        className={styles.uitknip}
        style={{ width: u(w), height: u(h), transform: `translate3d(${u(x - w / 2)}, ${u(-h)}, ${u(z)})` }}
      >
        <div className={styles.recht} style={{ "--op": `${vertraging}ms` } as Stijl} data-tik={tik}>
          {children}
        </div>
      </div>
    </>
  );
}

/** Een plat stuk op de vloer (lichtvlek, pootjes), middelpunt op (x, z). */
function OpDeVloer({ x, z, w, d, className, children }: {
  x: number; z: number; w: number; d: number; className: string; children?: ReactNode;
}) {
  return (
    <div
      className={className}
      style={{ width: u(w), height: u(d), transform: `translate3d(${u(x - w / 2)}, ${u(-d / 2 - 1.5)}, ${u(z)}) rotateX(90deg)` }}
    >
      {children}
    </div>
  );
}

// ---------- gedeelde patronen (baksteen, breisel) ----------

function Patronen() {
  return (
    <svg className={styles.patronen} aria-hidden="true">
      <defs>
        <pattern id="kerst-witsteen" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#eceaf0" />
          <path d="M0 5.6 H12 M6 0 V2.8 M0 2.8 H12 M0 2.8 V5.6 M12 2.8 V5.6" stroke="#d6d4de" strokeWidth="0.6" />
        </pattern>
        <pattern id="kerst-rodesteen" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#a24a3b" />
          <path d="M0 5.6 H12 M6 0 V2.8 M0 2.8 H12 M0 2.8 V5.6 M12 2.8 V5.6" stroke="#8a3c30" strokeWidth="0.7" />
        </pattern>
        <pattern id="kerst-brei" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0 L2 3 L4 0" fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="0.7" />
        </pattern>
        <radialGradient id="kerst-raamlicht" cx="50%" cy="60%" r="70%">
          <stop offset="0" stopColor="#ffe2a0" />
          <stop offset="1" stopColor="#f2a64a" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// ---------- vormen ----------

function Huis() {
  const lichtjes = Array.from({ length: 19 }, (_, i) => 50 + i * 8);
  return (
    <svg viewBox="0 0 210 150" className={styles.svg}>
      {/* hoofdgevel en dak */}
      <rect x="40" y="48" width="166" height="102" fill="url(#kerst-witsteen)" />
      <path d="M36 50 L62 16 L206 16 L208 50 Z" fill="#dfe6f2" />
      <path d="M36 50 L62 16 L206 16" fill="none" stroke="#f8fafd" strokeWidth="4" strokeLinejoin="round" />
      <rect x="150" y="26" width="18" height="8" rx="1" fill="#b9c4da" />
      <rect x="176" y="28" width="16" height="7" rx="1" fill="#b9c4da" />
      <path d="M36 49 Q50 55 64 50 Q80 56 96 50 Q112 56 128 50 Q144 56 160 50 Q176 56 192 50 Q200 54 208 50 L208 47 L36 47 Z" fill="#f8fafd" />
      {/* lichtjes onder de dakrand */}
      <path d="M44 54 Q125 58 204 54" fill="none" stroke="#3a3530" strokeWidth="0.6" />
      {lichtjes.map((x, i) => (
        <circle key={x} className={styles.lichtje} style={{ "--lichtje": `${(i % 3) * 0.45}s` } as Stijl} cx={x} cy={55.5 + Math.sin(i) * 0.8} r="1.7" fill="#ffd36b" />
      ))}
      {/* groot raam boven */}
      <rect x="70" y="62" width="112" height="34" rx="1" fill="#3a2a22" />
      {[73, 100.5, 128, 155.5].map((x, i) => (
        <rect key={x} className={i === 2 ? undefined : styles.raam} x={x} y="65" width="24.5" height="28" fill={i === 2 ? "#2b3047" : "url(#kerst-raamlicht)"} />
      ))}
      <rect x="67" y="96" width="118" height="4" rx="1" fill="#f8fafd" />
      {/* garagepoort met latten */}
      <rect x="92" y="104" width="52" height="46" fill="#6b4a33" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${95 + i * 4} 104 V150`} stroke="#563a28" strokeWidth="1" />
      ))}
      {/* voordeur met krans en warm licht */}
      <rect x="150" y="100" width="27" height="50" fill="#5b3b2a" />
      <rect className={styles.raam} x="153" y="103" width="21" height="47" fill="url(#kerst-raamlicht)" />
      <circle cx="163.5" cy="116" r="6" fill="none" stroke="#3f7a4c" strokeWidth="3.2" />
      <path d="M160 121 L163.5 118.5 L167 121 L163.5 123 Z" fill="#c8443a" />
      <circle cx="191" cy="114" r="7" fill="url(#kerst-raamlicht)" stroke="#8a6a50" strokeWidth="1.6" />
      {/* zijgevel links met puntdak */}
      <path d="M0 150 V42 L22 12 L44 42 V150 Z" fill="url(#kerst-witsteen)" />
      <path d="M0 150 V42 L22 12 L44 42 V150 Z" fill="rgba(60,70,110,0.14)" />
      <path d="M-2 43 L22 8 L46 43 L42 46 L22 15 L2 46 Z" fill="#f8fafd" />
      <rect className={styles.raam} x="15" y="52" width="14" height="24" fill="url(#kerst-raamlicht)" />
      <rect className={styles.raam} x="15" y="100" width="14" height="28" fill="url(#kerst-raamlicht)" />
      <rect x="0" y="146" width="208" height="4" fill="#f8fafd" />
    </svg>
  );
}

function Buurhuis() {
  return (
    <svg viewBox="0 0 70 130" className={styles.svg}>
      <rect x="0" y="30" width="70" height="100" fill="url(#kerst-rodesteen)" />
      <path d="M-2 32 L10 10 L72 10 L72 32 Z" fill="#dfe6f2" />
      <path d="M-2 31 Q12 36 26 31 Q40 36 54 31 Q64 35 72 31 L72 29 L-2 29 Z" fill="#f8fafd" />
      <rect x="12" y="44" width="26" height="22" fill="#e9c58a" />
      <path d="M12 52 H38" stroke="#ffffff" strokeWidth="1.4" />
      <rect x="10" y="66" width="30" height="3" fill="#f8fafd" />
      <rect x="40" y="84" width="20" height="46" fill="#ece8e0" />
      <rect x="42.5" y="92" width="15" height="38" fill="#2d4069" />
      <path d="M42 87 H58" stroke="#e9c58a" strokeWidth="3" />
    </svg>
  );
}

function KaleBoom() {
  const takken: [number, number, number, number, number][] = [
    [45, 96, 20, 62, 3.6], [45, 86, 72, 56, 3.6], [45, 76, 26, 36, 3], [45, 70, 64, 30, 3],
    [20, 62, 6, 48, 2.2], [72, 56, 86, 42, 2.2], [26, 36, 18, 16, 2], [64, 30, 72, 10, 2],
    [45, 66, 46, 12, 2.6], [20, 62, 24, 44, 1.8], [72, 56, 66, 40, 1.8], [46, 30, 34, 18, 1.6], [46, 26, 58, 14, 1.6],
  ];
  return (
    <svg viewBox="0 0 92 150" className={styles.svg}>
      <path d="M40 150 Q42 120 43 96 L47 96 Q48 120 52 150 Z" fill="#6b4a35" />
      {takken.map(([x1, y1, x2, y2, w], i) => (
        <g key={i}>
          <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#6b4a35" strokeWidth={w} strokeLinecap="round" />
          <path d={`M${x1} ${y1 - w * 0.4} L${x2} ${y2 - w * 0.4}`} stroke="#f6f8fc" strokeWidth={w * 0.55} strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

function Struiken() {
  return (
    <svg viewBox="0 0 70 44" className={styles.svg}>
      {[[14, 22, 13], [36, 16, 16], [58, 24, 12]].map(([cx, cy, r], i) => (
        <g key={i}>
          <rect x={cx - 1.2} y={cy + r - 4} width="2.4" height={44 - cy - r + 4} fill="#7a6656" />
          <circle cx={cx} cy={cy} r={r} fill="#c7d3ea" />
          <path d={`M${cx - r * 0.8} ${cy - r * 0.2} Q${cx} ${cy - r * 1.1} ${cx + r * 0.8} ${cy - r * 0.2}`} fill="none" stroke="#f6f8fc" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

function Haag() {
  return (
    <svg viewBox="0 0 124 36" className={styles.svg}>
      <path d="M2 36 V16 Q8 6 18 10 Q26 2 38 8 Q48 2 58 9 Q70 2 80 9 Q92 3 102 10 Q114 5 122 14 V36 Z" fill="#3f5a45" />
      <path d="M2 16 Q8 6 18 10 Q26 2 38 8 Q48 2 58 9 Q70 2 80 9 Q92 3 102 10 Q114 5 122 14 L122 18 Q112 10 102 14 Q92 7 80 13 Q70 6 58 13 Q48 6 38 12 Q26 6 18 14 Q8 10 2 20 Z" fill="#f6f8fc" />
      {Array.from({ length: 13 }, (_, i) => (
        <circle key={i} className={styles.lichtje} style={{ "--lichtje": `${(i % 4) * 0.4}s` } as Stijl} cx={8 + i * 9.2} cy={22 + (i % 2) * 5} r="1.8" fill="#ffd36b" />
      ))}
    </svg>
  );
}

function Kerstboompje() {
  return (
    <svg viewBox="0 0 30 54" className={styles.svg}>
      <path d="M9 42 H21 L19 54 H11 Z" fill="#c9743f" />
      <path d="M15 4 L26 42 H4 Z" fill="#3f6b4a" />
      <path d="M15 4 L22 26 Q15 23 8 26 Z" fill="#4c7d58" />
      {[[15, 12], [11, 20], [19, 22], [9, 31], [15, 29], [21, 33], [12, 38], [19, 39]].map(([x, y], i) => (
        <circle key={i} className={styles.lichtje} style={{ "--lichtje": `${(i % 3) * 0.5}s` } as Stijl} cx={x} cy={y} r="1.4" fill="#ffd36b" />
      ))}
      <path d="M15 0 L16.4 3 L19.5 3.3 L17 5.3 L17.8 8.4 L15 6.8 L12.2 8.4 L13 5.3 L10.5 3.3 L13.6 3 Z" fill="#ffd36b" />
    </svg>
  );
}

function Lantaarn() {
  return (
    <svg viewBox="0 0 14 26" className={styles.svg}>
      <path d="M7 0 V3" stroke="#3a3530" strokeWidth="1.2" />
      <path d="M2 6 L7 2 L12 6 Z" fill="#4a4038" />
      <rect x="2" y="6" width="10" height="16" rx="1" fill="#4a4038" />
      <rect className={styles.raam} x="3.5" y="7.5" width="7" height="13" fill="url(#kerst-raamlicht)" />
      <rect x="1" y="22" width="12" height="4" rx="1" fill="#4a4038" />
    </svg>
  );
}

// Eenvoudige papieren poppetjes, geen portretten.
function Gezicht({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#f2cba8" />
      <circle cx={cx - r * 0.36} cy={cy - r * 0.05} r={r * 0.11} fill="#3a2e2a" />
      <circle cx={cx + r * 0.36} cy={cy - r * 0.05} r={r * 0.11} fill="#3a2e2a" />
      <path d={`M${cx - r * 0.32} ${cy + r * 0.32} Q${cx} ${cy + r * 0.62} ${cx + r * 0.32} ${cy + r * 0.32}`} fill="none" stroke="#7a3f33" strokeWidth={r * 0.1} strokeLinecap="round" />
      <circle cx={cx - r * 0.55} cy={cy + r * 0.3} r={r * 0.16} fill="#e79a8c" opacity="0.6" />
      <circle cx={cx + r * 0.55} cy={cy + r * 0.3} r={r * 0.16} fill="#e79a8c" opacity="0.6" />
    </g>
  );
}

function Gezin() {
  return (
    <svg viewBox="0 0 100 112" className={styles.svg}>
      {/* papa: groene parka */}
      <rect x="19" y="74" width="8" height="30" fill="#2f3b55" />
      <rect x="29" y="74" width="8" height="30" fill="#2f3b55" />
      <rect x="17" y="102" width="11" height="8" rx="2.5" fill="#6b4630" />
      <rect x="28" y="102" width="11" height="8" rx="2.5" fill="#6b4630" />
      <path d="M14 42 Q14 34 22 33 H34 Q42 34 42 42 L43 78 H13 Z" fill="#5f7a3a" />
      <path d="M17 34 Q28 26 39 34 L36 38 Q28 33 20 38 Z" fill="#4e6830" />
      <path d="M28 40 V76" stroke="#4e6830" strokeWidth="1" />
      <Gezicht cx={28} cy={23} r={10} />
      <path d="M18 21 Q18 11 28 11 Q38 11 38 21 Q36 15 28 15 Q20 15 18 21 Z" fill="#5a3a26" />
      <path d="M20 26 Q28 36 36 26 Q35 32 28 33 Q21 32 20 26 Z" fill="#5a3a26" />
      {/* mama: donkere jas, groene sjaal, lang haar */}
      <path d="M48 26 Q46 46 50 50 H66 Q70 46 68 26 Z" fill="#5a3a26" />
      <rect x="50" y="94" width="7" height="10" fill="#2a2730" />
      <rect x="59" y="94" width="7" height="10" fill="#2a2730" />
      <rect x="48.5" y="100" width="10" height="10" rx="2.5" fill="#b07a4a" />
      <rect x="57.5" y="100" width="10" height="10" rx="2.5" fill="#b07a4a" />
      <path d="M46 44 Q46 36 54 35 H62 Q70 36 70 44 L72 96 H44 Z" fill="#2f2b33" />
      <path d="M50 36 Q58 42 66 36 L65 41 Q58 46 51 41 Z" fill="#a9c79b" />
      <path d="M53 41 L52 62 L57 62 L57 42 Z" fill="#a9c79b" />
      <Gezicht cx={58} cy={25} r={9.5} />
      <path d="M48 27 Q47 13 58 13 Q69 13 68 27 Q66 18 58 18 Q50 18 48 27 Z" fill="#5a3a26" />
      {/* kleine meid op mama's arm: roze jas, muts met pompon */}
      <path d="M68 46 Q68 40 75 40 Q82 40 82 47 L82 60 H68 Z" fill="#e9a3b0" />
      <rect x="69" y="58" width="5" height="8" rx="1.5" fill="#d9d2c6" />
      <rect x="75" y="58" width="5" height="8" rx="1.5" fill="#d9d2c6" />
      <path d="M64 56 Q72 52 80 56" stroke="#2f2b33" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <Gezicht cx={75} cy={32} r={7} />
      <path d="M67.5 31 Q67 22 75 22 Q83 22 82.5 31 Z" fill="#8a5a78" />
      <circle cx="75" cy="21" r="2.6" fill="#b98aa8" />
      {/* zoon vooraan: blauwe jas, grijze muts */}
      <rect x="37" y="94" width="6.5" height="10" fill="#2f3b55" />
      <rect x="45.5" y="94" width="6.5" height="10" fill="#2f3b55" />
      <rect x="35.5" y="102" width="9" height="8" rx="2.5" fill="#7a4e32" />
      <rect x="44.5" y="102" width="9" height="8" rx="2.5" fill="#7a4e32" />
      <path d="M34 76 Q34 70 40 69 H49 Q55 70 55 76 L56 96 H33 Z" fill="#3c5d93" />
      <path d="M37 70 Q44.5 75 52 70 L51 74 Q44.5 78 38 74 Z" fill="#8ea3bf" />
      <Gezicht cx={44.5} cy={61} r={8} />
      <path d="M36 60 Q36 50 44.5 50 Q53 50 53 60 Z" fill="#7c8796" />
      <path d="M36 60 H53" stroke="#6a7484" strokeWidth="2" />
      <circle cx="44.5" cy="49" r="2.6" fill="#9aa4b2" />
    </svg>
  );
}

function Pootjes() {
  // pootjesspoor van de voordeur naar voren, zoals op de kaart
  const stappen = Array.from({ length: 9 }, (_, i) => ({ x: 20 + i * 11 + (i % 2) * 4, y: 8 + i * 13 + (i % 2 ? 3 : -3) }));
  return (
    <svg viewBox="0 0 130 130" className={styles.svg}>
      {stappen.map(({ x, y }, i) => (
        <g key={i} fill="#9db0d2">
          <ellipse cx={x} cy={y} rx="2.6" ry="2.2" />
          <circle cx={x - 2.4} cy={y - 2.8} r="0.9" />
          <circle cx={x} cy={y - 3.6} r="0.9" />
          <circle cx={x + 2.4} cy={y - 2.8} r="0.9" />
        </g>
      ))}
    </svg>
  );
}

function Vlok() {
  return (
    <svg viewBox="-22 -22 44 44" className={styles.svg}>
      <g stroke="#fbfaf6" strokeWidth="2" strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 0 V-19" />
            <path d="M0 -8 L-5 -12 M0 -8 L5 -12 M0 -14 L-3.5 -17 M0 -14 L3.5 -17" strokeWidth="1.6" />
          </g>
        ))}
      </g>
      <circle r="3.2" fill="#fbfaf6" />
    </svg>
  );
}

// De gebreide slinger "Zalig Kerstfeest", zoals bovenaan op de kaart.
const GROET = "Zalig Kerstfeest";
const SLINGER_B = 340;
const doorhang = (x: number) => 8 + 16 * (1 - ((x - SLINGER_B / 2) / (SLINGER_B / 2)) ** 2);

function Slinger() {
  let x = 22;
  const letters = [...GROET].map((teken, i) => {
    const breed = teken === " " ? 12 : /[iIl]/.test(teken) ? 12 : 21;
    const plek = { teken, x: x + breed / 2, i };
    x += breed;
    return plek;
  });
  return (
    <svg viewBox={`0 0 ${SLINGER_B} 64`} className={styles.svg}>
      <path d={`M0 8 Q${SLINGER_B / 2} 40 ${SLINGER_B} 8`} fill="none" stroke="#b58a5a" strokeWidth="1.4" />
      {[60, 120, 170, 220, 280].map((lx, i) => (
        <circle key={lx} className={styles.lichtje} style={{ "--lichtje": `${(i % 3) * 0.5}s` } as Stijl} cx={lx} cy={doorhang(lx) + 1.5} r="2" fill="#ffd36b" />
      ))}
      {letters
        .filter((l) => l.teken !== " ")
        .map(({ teken, x: lx, i }) => {
          const y = doorhang(lx);
          const kleur = i % 2 ? "#c9553f" : "#f3e6cf";
          return (
            <g key={i} className={styles.letter} style={{ "--letter": `${(i % 5) * 0.35}s` } as Stijl}>
              <rect x={lx - 1.6} y={y - 3} width="3.2" height="7" rx="0.8" fill="#9a6a3f" />
              <text x={lx} y={y + 27} textAnchor="middle" className={styles.letterTekst} fill={kleur} stroke="rgba(60,30,20,0.35)" strokeWidth="0.8">
                {teken}
              </text>
              <text x={lx} y={y + 27} textAnchor="middle" className={styles.letterTekst} fill="url(#kerst-brei)">
                {teken}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

// ---------- de kamer ----------

const R = 172; // straal van vloer en wand
const WAND_H = 215;
const SEGMENTEN = Array.from({ length: 11 }, (_, i) => -110 + (i * 220) / 10);
const SEG_B = 2 * R * Math.sin(((220 / 10) * Math.PI) / 360) + 2;

const HANGERS = [
  { x: -150, y: -150, z: 40, draad: 240, schaal: 0.7, wieg: 0 },
  { x: 152, y: -140, z: 30, draad: 230, schaal: 0.6, wieg: 1.2 },
];

const STERREN = [[0, 30, 20], [1, 70, 55], [3, 40, 35], [4, 65, 20], [6, 25, 50], [7, 60, 30], [9, 35, 18], [10, 55, 45]];

const VALLEND = Array.from({ length: 14 }, (_, i) => ({
  links: (i * 37 + 11) % 100,
  grootte: 4 + ((i * 7) % 5),
  duur: 8 + ((i * 13) % 6),
  vertraging: -((i * 1.7) % 9),
  zwaai: 6 + ((i * 5) % 10),
}));

export default function Diorama() {
  return (
    <Orbit className={styles.buhne}>
      <Patronen />
      <div className={styles.camera}>
        <div className={styles.draai}>
          <div className={styles.wereld}>
            {/* vloer: drie schijven geven papierdikte */}
            {[14, 7, 0].map((dy, i) => (
              <div
                key={dy}
                className={`${styles.schijf} ${styles[`schijf${i}`]}`}
                style={{ width: u(R * 2), height: u(R * 2), transform: `translate3d(${u(-R)}, ${u(dy - R)}, 0) rotateX(90deg)` }}
              />
            ))}
            <OpDeVloer x={30} z={-55} w={250} d={120} className={styles.lichtvlek} />
            <OpDeVloer x={95} z={0} w={130} d={130} className={styles.pootjes}>
              <Pootjes />
            </OpDeVloer>

            {/* gebogen nachtlucht */}
            {SEGMENTEN.map((hoek, i) => (
              <div
                key={hoek}
                className={styles.wand}
                style={{
                  width: u(SEG_B),
                  height: u(WAND_H),
                  "--licht": `${Math.round(30 + 7 * Math.cos((hoek * Math.PI) / 180))}%`,
                  transform: `translate3d(${u(-SEG_B / 2)}, ${u(-WAND_H)}, 0) rotateY(${hoek}deg) translateZ(${u(-R)})`,
                } as Stijl}
              >
                <svg viewBox="0 0 40 30" preserveAspectRatio="none" className={styles.pegels}>
                  <path d={`M0 0 H40 V2 L${34 - (i % 3) * 3} ${16 + (i % 4) * 4} L30 2 L${22 + (i % 2) * 3} ${10 + (i % 3) * 5} L18 2 L10 ${18 - (i % 3) * 4} L6 2 L0 3 Z`} fill="#fbfaf6" />
                </svg>
                {STERREN.filter(([seg]) => seg === i).map(([, left, top], j) => (
                  <span key={j} className={styles.wandster} style={{ left: `${left}%`, top: `${top}%` }} />
                ))}
              </div>
            ))}

            {/* uitknipsels, van achter naar voor */}
            <Uitknip x={-140} z={-112} w={70} h={44} vertraging={620} schaduw={false}><Struiken /></Uitknip>
            <Uitknip x={128} z={-112} w={70} h={130} vertraging={660}><Buurhuis /></Uitknip>
            <Uitknip x={-118} z={-78} w={92} h={150} vertraging={700}><KaleBoom /></Uitknip>
            <Uitknip x={4} z={-95} w={210} h={150} vertraging={760} tik="huis"><Huis /></Uitknip>
            <Uitknip x={80} z={-62} w={28} h={50} vertraging={880} tik="boompje"><Kerstboompje /></Uitknip>
            <Uitknip x={100} z={-58} w={12} h={22} vertraging={900} schaduw={false}><Lantaarn /></Uitknip>
            <Uitknip x={113} z={-48} w={12} h={22} vertraging={920} schaduw={false}><Lantaarn /></Uitknip>
            <Uitknip x={-108} z={-28} w={124} h={36} vertraging={960}><Haag /></Uitknip>
            <Uitknip x={-38} z={20} w={100} h={112} vertraging={1060} tik="gezin"><Gezin /></Uitknip>

            {/* hangende kanten sneeuwvlokjes */}
            {HANGERS.map((h, i) => (
              <div
                key={i}
                className={styles.hanger}
                style={{
                  width: u(44 * h.schaal),
                  height: u(44 * h.schaal),
                  transform: `translate3d(${u(h.x - 22 * h.schaal)}, ${u(h.y)}, ${u(h.z)})`,
                  "--draad": u(h.draad),
                  "--wieg": `${h.wieg}s`,
                } as Stijl}
              >
                <div className={styles.slinger}>
                  <Vlok />
                </div>
              </div>
            ))}

            {/* gebreide slinger "Zalig Kerstfeest" */}
            <div
              className={styles.groet}
              style={{ width: u(SLINGER_B), height: u(64), transform: `translate3d(${u(-SLINGER_B / 2)}, ${u(-205)}, ${u(-60)})` }}
            >
              <Slinger />
            </div>
          </div>
        </div>
      </div>

      {/* vallende papieren sneeuw, plat over de kamer */}
      <div className={styles.vlokken}>
        {VALLEND.map((v, i) => (
          <span
            key={i}
            className={styles.valvlok}
            style={{ "--links": `${v.links}%`, "--grootte": u(v.grootte), "--duur": `${v.duur}s`, "--vertraging": `${v.vertraging}s`, "--zwaai": u(v.zwaai) } as Stijl}
          />
        ))}
      </div>

      <p className={styles.hint} aria-hidden="true">sleep om rond te kijken</p>
    </Orbit>
  );
}
