import { memo, type CSSProperties, type ReactNode, type RefObject } from "react";
import { OpDeVloer, Regio, Vloer } from "@/components/diorama/Kamer";
import { u } from "@/components/diorama/maat";
import { INKT } from "@/components/diorama/papier";
import type { StadStand } from "@/content/oudenaarde1550";
import { CAMERA } from "./stadCamera";
import styles from "./Stad.module.css";

// Oudenaarde rond 1550 als papieren stad in CSS-3D, naar het dorp op de home
// en de kerstkamer. Een rond eiland met de kaart op de vloer: de Schelde
// stroomt van vooraan rechts (het zuiden) naar achteraan (het noorden), met
// de ommuurde stad op de linkeroever, Pamele op de rechteroever, achteraan
// links Eine en rechts de abdij van Ename met het veer. Puur decoratief
// (aria-hidden): alle inhoud staat als HTML in de kaartjes (StadScene). Geen
// woorden in de tekeningen.

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

// Het palet van 1550 (onderzoeksrapport, "Materialen en kleurenpalet"),
// iets zachter gezet voor papier.
const STEEN = {
  doornik: "#7b8086",
  doornikDonker: "#5d6268",
  zandsteen: "#d9be85",
  baksteen: "#b0664a",
  wit: "#ece3cf",
  lei: "#4a4f58",
  pannen: "#b4573b",
  stro: "#c4ab72",
  goud: "#d9b23f",
  hout: "#8a6a4a",
  water: "#7fb0b8",
  waterDonker: "#5b93a0",
} as const;

const lijn = { stroke: INKT, strokeWidth: 1, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/** Vaste pseudo-willekeur, zodat server en browser hetzelfde tekenen. */
function willekeur(zaad: number) {
  let s = zaad;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// ---------- de kaart op de vloer ----------

// De Schelde als één lint, in vloercoördinaten (x, z), van zuid naar noord.
const SCHELDE = "M150 200 C120 150 70 150 48 110 C30 78 10 64 16 34 C22 6 46 -6 40 -36 C34 -70 -10 -70 -6 -104 C-2 -140 40 -150 24 -200";
// De armen door de stad: Burgschelde en Grachtschelde.
const ARMEN = ["M26 90 C4 82 -6 66 -2 50 C2 36 10 30 16 34", "M40 104 C14 104 -18 92 -22 70 C-26 50 -12 30 4 22"];
// De muur rond de linkeroeverstad en rond Pamele (twee ovalen die elkaar raken).
const MUUR_STAD = { cx: -48, cz: 52, rx: 62, rz: 46 };
const MUUR_PAMELE = { cx: 54, cz: 62, rx: 34, rz: 28 };

// Waterlijntjes: korte, licht gebogen golfjes, onregelmatig verspreid over
// de lengte en de breedte van de Schelde, in de stroomrichting. Bewust geen
// doorlopende lijn in het midden: die las als de middenstreep van een weg.
// [x, z, lengte, draaiing in graden], berekend op het lint zelf.
const GOLFJES: readonly (readonly [number, number, number, number])[] = (() => {
  const getallen = (SCHELDE.match(/-?\d+/g) ?? []).map(Number);
  const r = willekeur(19);
  const afgerond = (n: number) => Math.round(n * 10) / 10;
  const uit: [number, number, number, number][] = [];
  let [x0, z0] = getallen;
  for (let i = 2; i + 5 < getallen.length; i += 6) {
    const [x1, z1, x2, z2, x3, z3] = getallen.slice(i, i + 6);
    // drie golfjes per bocht, op onregelmatige afstand
    for (let k = 0; k < 3; k += 1) {
      const t = (k + 0.2 + r() * 0.6) / 3;
      const s = 1 - t;
      const x = s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3;
      const z = s * s * s * z0 + 3 * s * s * t * z1 + 3 * s * t * t * z2 + t * t * t * z3;
      const dx = 3 * s * s * (x1 - x0) + 6 * s * t * (x2 - x1) + 3 * t * t * (x3 - x2);
      const dz = 3 * s * s * (z1 - z0) + 6 * s * t * (z2 - z1) + 3 * t * t * (z3 - z2);
      const lang = Math.hypot(dx, dz) || 1;
      // naast de as: afwisselend links en rechts, nooit tegen de oever
      const opzij = (k % 2 ? 1 : -1) * (1.2 + r() * 1.8);
      uit.push([
        afgerond(x + (-dz / lang) * opzij),
        afgerond(z + (dx / lang) * opzij),
        afgerond(6.5 + r() * 3),
        afgerond((Math.atan2(dz, dx) * 180) / Math.PI + (r() - 0.5) * 8),
      ]);
    }
    [x0, z0] = [x3, z3];
  }
  return uit;
})();

function Golfje({ x, z, lengte, draai }: { x: number; z: number; lengte: number; draai: number }) {
  const h = lengte / 2;
  return (
    <path
      d={`M${-h} 0 q${h / 2} -1 ${h} 0 t${h} 0`}
      transform={`translate(${x} ${z}) rotate(${draai})`}
      className={styles.rimpel}
      strokeWidth="0.8"
      strokeLinecap="round"
      fill="none"
    />
  );
}

function Ovaal({ o, groei = 0, ...rest }: { o: typeof MUUR_STAD; groei?: number } & Record<string, unknown>) {
  return <ellipse cx={o.cx} cy={o.cz} rx={o.rx + groei} ry={o.rz + groei} {...rest} />;
}

const Kaart = memo(function Kaart() {
  const r = willekeur(7);
  // kouters: open akkers in stroken, op de hogere grond links en rechts achteraan
  const kouters: { x: number; z: number; w: number; d: number; draai: number }[] = [
    { x: -170, z: -40, w: 70, d: 46, draai: -8 },
    { x: -150, z: 10, w: 56, d: 40, draai: 6 },
    { x: 120, z: -20, w: 70, d: 50, draai: 10 },
    { x: 150, z: 40, w: 46, d: 40, draai: -4 },
    { x: -120, z: 130, w: 60, d: 40, draai: 4 },
  ];
  return (
    <svg viewBox="-190 -190 380 380" style={svgVol}>
      <defs>
        <clipPath id="stad-eiland">
          <circle cx="0" cy="0" r="188" />
        </clipPath>
        <pattern id="stad-kouter" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
          <rect width="6" height="6" className={styles.kouter} />
          <path d="M0 3 H6" className={styles.kouterLijn} strokeWidth="1.2" />
        </pattern>
        {/* slagschaduw van een uitknipsel (Schaduwen leest dit verloop) */}
        <radialGradient id="stad-schaduw">
          <stop offset="0" className={styles.schaduwStop} />
          <stop offset="1" className={styles.schaduwStop} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath="url(#stad-eiland)">
        {/* meersen: het natte dal langs de rivier */}
        <path d={SCHELDE} fill="none" className={styles.meers} strokeWidth="74" strokeLinecap="round" />
        {kouters.map((k, i) => (
          <rect
            key={i}
            x={k.x - k.w / 2}
            y={k.z - k.d / 2}
            width={k.w}
            height={k.d}
            rx="3"
            fill="url(#stad-kouter)"
            stroke={INKT}
            strokeOpacity="0.25"
            strokeWidth="0.6"
            transform={`rotate(${k.draai} ${k.x} ${k.z})`}
          />
        ))}
        {/* grachten in de meersen (evenwijdig, zoals op Ferraris) */}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${-70 + i * 9 + r() * 4} ${-150 + i * 4} l${18 + r() * 8} ${44 + r() * 10}`} className={styles.grachtje} strokeWidth="0.8" />
        ))}

        {/* de heirweg van de Einepoort naar Eine, de steenweg van de Bergpoort naar Ename en het pad naar het veer */}
        <path d="M-58 8 C-70 -30 -96 -60 -112 -100 C-120 -122 -126 -150 -132 -190" className={styles.weg} strokeWidth="4" fill="none" />
        <path d="M84 52 C110 20 116 -30 100 -66 C88 -92 70 -104 56 -112" className={styles.weg} strokeWidth="3.4" fill="none" />
        <path d="M-108 -100 C-80 -108 -40 -102 -12 -104" className={styles.pad} strokeWidth="1.6" strokeDasharray="3 3" fill="none" />

        {/* dubbele gracht, dan de muur */}
        {[MUUR_STAD, MUUR_PAMELE].map((o, i) => (
          <g key={i}>
            <Ovaal o={o} groei={9} className={styles.gracht} fill="none" strokeWidth="5" />
            <Ovaal o={o} groei={3.5} className={styles.gracht} fill="none" strokeWidth="3.4" />
            <Ovaal o={o} className={styles.binnen} stroke={INKT} strokeWidth="1.6" />
          </g>
        ))}
        {/* de Markt: een open plein van aarde */}
        <rect x="-62" y="36" width="30" height="20" rx="2" className={styles.plein} />
        {/* kerkhof van Sint-Walburga */}
        <ellipse cx="-84" cy="34" rx="14" ry="9" className={styles.kerkhof} />

        {/* de Schelde en haar armen */}
        <path d={SCHELDE} fill="none" className={styles.rivierRand} strokeWidth="16" strokeLinecap="round" />
        <path d={SCHELDE} fill="none" className={styles.rivier} strokeWidth="13" strokeLinecap="round" />
        {ARMEN.map((d) => (
          <path key={d} d={d} fill="none" className={styles.rivier} strokeWidth="5" strokeLinecap="round" />
        ))}
        {GOLFJES.map(([x, z, lengte, draai]) => (
          <Golfje key={`${x} ${z}`} x={x} z={z} lengte={lengte} draai={draai} />
        ))}
        {/* het veer: een pont op het water bij Ename */}
        <rect x="22" y="-108" width="12" height="6" rx="1" fill={STEEN.hout} stroke={INKT} strokeWidth="0.8" transform="rotate(-20 28 -105)" />
        <path d="M-8 -104 L58 -112" stroke={INKT} strokeWidth="0.5" strokeDasharray="1.5 1.5" />
      </g>
      <circle cx="0" cy="0" r="188" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="3" />
    </svg>
  );
});

// ---------- gebouwen ----------

/** Een rij diephuizen met de puntgevel naar de straat (trapgevels, soms hout). */
function HuizenRij({ aantal, zaad, landelijk = false }: { aantal: number; zaad: number; landelijk?: boolean }) {
  const r = willekeur(zaad);
  const gevels = landelijk ? [STEEN.wit, "#d8c7a4", STEEN.wit] : [STEEN.baksteen, STEEN.zandsteen, STEEN.wit, STEEN.baksteen];
  const daken = landelijk ? [STEEN.stro] : [STEEN.pannen, STEEN.pannen, STEEN.lei];
  const breedte = 10;
  const vb = aantal * breedte;
  return (
    <svg viewBox={`0 0 ${vb} 34`} style={svgVol}>
      {Array.from({ length: aantal }, (_, i) => {
        const x = i * breedte;
        const hoog = landelijk ? 10 + r() * 3 : 13 + Math.floor(r() * 3) * 3;
        const top = 34 - hoog;
        const nok = top - (landelijk ? 9 : 8 + r() * 3);
        const gevel = gevels[Math.floor(r() * gevels.length)];
        const dak = daken[Math.floor(r() * daken.length)];
        const trap = !landelijk && r() > 0.35;
        // trapgevel: vijf treden naar de nok; anders een rechte puntgevel
        const silhouet = trap
          ? `M${x} 34 V${top} H${x + 1.2} V${top - 2} H${x + 2.4} V${top - 4} H${x + 3.6} V${nok + 1} H${x + 6.4} V${top - 4} H${x + 7.6} V${top - 2} H${x + 8.8} V${top} H${x + 10} V34 Z`
          : `M${x} 34 V${top} L${x + 5} ${nok} L${x + 10} ${top} V34 Z`;
        return (
          <g key={i}>
            {/* het dak achter de gevel, zichtbaar als een strook */}
            {!trap ? <path d={`M${x - 0.6} ${top + 0.6} L${x + 5} ${nok - 0.8} L${x + 10.6} ${top + 0.6}`} fill="none" stroke={dak} strokeWidth="2.4" /> : null}
            <path d={silhouet} fill={gevel} {...lijn} strokeWidth="0.7" />
            {trap ? <path d={`M${x + 3.6} ${nok + 1} H${x + 6.4}`} stroke={dak} strokeWidth="1.4" /> : null}
            {/* vensters en een deur */}
            <rect className={styles.raam} x={x + 2} y={top + 3} width="2" height="3" />
            <rect className={styles.raam} x={x + 6} y={top + 3} width="2" height="3" />
            {hoog > 15 ? <rect className={styles.raam} x={x + 4} y={top - 1} width="2" height="2.4" /> : null}
            <rect x={x + 4} y="29" width="2.2" height="5" fill={STEEN.hout} />
          </g>
        );
      })}
    </svg>
  );
}

/** Het stadhuis (1526-37): voorgevel in witte steen, zuilengalerij, belfort met gouden kroon. */
function Stadhuis() {
  return (
    <svg viewBox="0 0 60 80" style={svgVol}>
      {/* belfort in drie geledingen */}
      <rect x="25" y="14" width="10" height="30" fill={STEEN.wit} {...lijn} />
      <path d="M26 14 L27 6 H33 L34 14 Z" fill={STEEN.wit} {...lijn} />
      <path d="M27.5 6 L30 -2 L32.5 6 Z" fill={STEEN.lei} {...lijn} strokeWidth="0.8" />
      {/* de keizerskroon met Hanske de Krijger */}
      <path d="M27 -2 Q30 -8 33 -2 Z" fill={STEEN.goud} {...lijn} strokeWidth="0.8" />
      <path d="M30 -8 V-12 M28.6 -10.6 H31.4" stroke={STEEN.goud} strokeWidth="1.2" />
      {/* steil leien dak */}
      <path d="M4 44 L12 30 H48 L56 44 Z" fill={STEEN.lei} {...lijn} />
      {/* gevel met hoge spitsboogvensters en een opengewerkte borstwering */}
      <rect x="4" y="44" width="52" height="24" fill={STEEN.wit} {...lijn} />
      <path d="M4 44 H56" stroke={INKT} strokeWidth="1.6" strokeDasharray="1.6 1.4" />
      {[9, 16, 23, 37, 44, 51].map((x) => (
        <path key={x} className={styles.raam} d={`M${x - 2} 58 V51 Q${x} 47.5 ${x + 2} 51 V58 Z`} stroke={INKT} strokeWidth="0.5" />
      ))}
      <path className={styles.raam} d="M28 58 V50 Q30 46 32 50 V58 Z" stroke={INKT} strokeWidth="0.5" />
      {/* de zuilengalerij op de begane grond */}
      <rect x="2" y="66" width="56" height="14" fill={STEEN.wit} {...lijn} />
      {[2, 10, 18, 26, 34, 42, 50].map((x) => (
        <path key={x} d={`M${x + 1.5} 80 V72 Q${x + 4} 67.5 ${x + 6.5} 72 V80 Z`} fill="#6f6a5e" />
      ))}
    </svg>
  );
}

/** De lakenhalle: twee bouwlagen in Doornikse steen, kleine vensters, steil dak. */
function Lakenhalle() {
  return (
    <svg viewBox="0 0 40 30" style={svgVol}>
      <path d="M2 14 L20 2 L38 14 Z" fill={STEEN.lei} {...lijn} />
      <rect x="2" y="14" width="36" height="16" fill={STEEN.doornik} {...lijn} />
      {[7, 13, 19, 25, 31].map((x) => (
        <rect key={x} className={styles.raam} x={x} y="18" width="2.4" height="3" />
      ))}
    </svg>
  );
}

/** Sint-Walburga in 1550: nieuwe toren zonder bekroning, schip, oud koor in Doornikse steen. */
function Walburga() {
  return (
    <svg viewBox="0 0 70 70" style={svgVol}>
      {/* het koor achteraan, lager en grijs */}
      <path d="M44 34 L54 26 L64 34 Z" fill={STEEN.lei} {...lijn} />
      <rect x="44" y="34" width="20" height="36" fill={STEEN.doornik} {...lijn} />
      {/* het schip */}
      <path d="M18 36 L32 22 L48 36 Z" fill={STEEN.lei} {...lijn} />
      <rect x="18" y="36" width="30" height="34" fill={STEEN.zandsteen} {...lijn} />
      {[24, 31, 38].map((x) => (
        <path key={x} className={styles.raam} d={`M${x} 56 V46 Q${x + 2} 42 ${x + 4} 46 V56 Z`} stroke={INKT} strokeWidth="0.5" />
      ))}
      {/* de toren eindigt boven de klokkenverdieping, onder een laag dak */}
      <rect x="2" y="12" width="18" height="58" fill={STEEN.zandsteen} {...lijn} />
      <path d="M1 12 L11 5 L21 12 Z" fill={STEEN.lei} {...lijn} />
      <path className={styles.raam} d="M7 26 V18 Q11 14 15 18 V26 Z" stroke={INKT} strokeWidth="0.5" />
      <path d="M2 30 H20 M2 48 H20" stroke={INKT} strokeWidth="0.6" opacity="0.5" />
      <path d="M8 70 V62 Q11 58 14 62 V70 Z" fill={STEEN.hout} />
    </svg>
  );
}

/** Een poort: poortgebouw tussen twee U-vormige torens, met een brug ervoor. */
function Poort() {
  return (
    <svg viewBox="0 0 50 40" style={svgVol}>
      {/* muur links en rechts */}
      <rect x="0" y="16" width="50" height="16" fill={STEEN.baksteen} {...lijn} />
      <path d="M0 16 h3 v-2 h3 v2 h3 v-2 h3 v2 h3 v-2 h3 v2 M32 16 h3 v-2 h3 v2 h3 v-2 h3 v2 h3 v-2 h3 v2" fill="none" stroke={INKT} strokeWidth="0.7" />
      {[12, 38].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="8" width="12" height="24" fill={STEEN.baksteen} {...lijn} />
          <path d={`M${x - 7} 8 L${x} 0 L${x + 7} 8 Z`} fill={STEEN.lei} {...lijn} />
          <rect className={styles.raam} x={x - 1} y="14" width="2" height="3" />
        </g>
      ))}
      <rect x="18" y="12" width="14" height="20" fill="#9a563d" {...lijn} />
      <path d="M17 12 L25 5 L33 12 Z" fill={STEEN.lei} {...lijn} />
      <path d="M21 32 V24 Q25 19 29 24 V32 Z" fill="#3d3a35" />
      {/* de brug over de gracht */}
      <path d="M8 40 Q25 30 42 40" fill="none" stroke={STEEN.hout} strokeWidth="3" />
    </svg>
  );
}

/** Een ronde muurtoren. */
function Toren() {
  return (
    <svg viewBox="0 0 12 26" style={svgVol}>
      <rect x="1" y="7" width="10" height="19" fill={STEEN.baksteen} {...lijn} />
      <path d="M0 7 L6 0 L12 7 Z" fill={STEEN.lei} {...lijn} />
      <rect className={styles.raam} x="5" y="12" width="2" height="3" />
    </svg>
  );
}

/** De Pamelekerk: Scheldegotiek in Doornikse steen, achtkantige vieringtoren. */
function Pamelekerk() {
  return (
    <svg viewBox="0 0 54 56" style={svgVol}>
      <path d="M2 30 L16 18 L52 18 L52 30 Z" fill={STEEN.lei} {...lijn} />
      <rect x="2" y="30" width="50" height="26" fill={STEEN.doornik} {...lijn} />
      {[8, 16, 36, 44].map((x) => (
        <path key={x} className={styles.raam} d={`M${x} 48 V38 Q${x + 2} 34 ${x + 4} 38 V48 Z`} stroke={INKT} strokeWidth="0.5" />
      ))}
      {/* de vieringtoren */}
      <rect x="21" y="8" width="12" height="22" fill={STEEN.doornik} {...lijn} />
      <path d="M24 8 V30 M30 8 V30" stroke={INKT} strokeWidth="0.5" opacity="0.6" />
      <path d="M20 8 L27 -4 L34 8 Z" fill={STEEN.lei} {...lijn} />
      <path className={styles.raam} d="M25 18 V13 Q27 10.5 29 13 V18 Z" />
    </svg>
  );
}

/** De oversteek naar Pamele: een stenen brug met bogen en een watermolen ernaast. */
function Brug() {
  return (
    <svg viewBox="0 0 56 26" style={svgVol}>
      <path d="M0 12 H56 V18 H0 Z" fill={STEEN.zandsteen} {...lijn} />
      <path d="M0 12 h4 v-2 h4 v2 h4 v-2 h4 v2 h4 v-2 h4 v2 h4 v-2 h4 v2 h4 v-2 h4 v2 h4 v-2 h4 v2 h4" fill="none" stroke={INKT} strokeWidth="0.6" />
      {[6, 22, 38].map((x) => (
        <path key={x} d={`M${x} 26 V22 Q${x + 6} 14 ${x + 12} 22 V26`} fill={STEEN.waterDonker} stroke={INKT} strokeWidth="0.8" />
      ))}
      <path d="M0 18 V26 M56 18 V26" stroke={INKT} strokeWidth="1" />
    </svg>
  );
}

function Watermolen() {
  return (
    <svg viewBox="0 0 30 30" style={svgVol}>
      <path d="M4 12 L14 4 L24 12 Z" fill={STEEN.pannen} {...lijn} />
      <rect x="4" y="12" width="20" height="14" fill={STEEN.wit} {...lijn} />
      <rect className={styles.raam} x="9" y="16" width="3" height="4" />
      <circle cx="25" cy="23" r="6" fill="none" stroke={STEEN.hout} strokeWidth="1.6" />
      {[0, 45, 90, 135].map((h) => (
        <path key={h} d="M19 23 H31" stroke={STEEN.hout} strokeWidth="1" transform={`rotate(${h} 25 23)`} />
      ))}
    </svg>
  );
}

/** De abdij van Ename: romaanse kruisbasiliek van 1139 met een spits, en het pand. */
function Abdij() {
  return (
    <svg viewBox="0 0 80 70" style={svgVol}>
      {/* het pand: lange vleugels achter de kerk */}
      <path d="M44 38 L52 32 H80 V38 Z" fill={STEEN.lei} {...lijn} />
      <rect x="44" y="38" width="36" height="32" fill={STEEN.doornik} {...lijn} />
      {[50, 58, 66, 74].map((x) => (
        <rect key={x} className={styles.raam} x={x} y="46" width="2.4" height="4" />
      ))}
      {/* het schip en het koor */}
      <path d="M2 40 L14 28 H48 L56 40 Z" fill={STEEN.lei} {...lijn} />
      <rect x="2" y="40" width="54" height="30" fill={STEEN.doornikDonker} {...lijn} />
      {[8, 16, 40, 48].map((x) => (
        <path key={x} className={styles.raam} d={`M${x} 56 V48 Q${x + 2} 45 ${x + 4} 48 V56 Z`} />
      ))}
      {/* de kruisingstoren met een hoge spits (Van Deventer, blad Ename) */}
      <rect x="23" y="16" width="12" height="24" fill={STEEN.doornikDonker} {...lijn} />
      <path d="M23 16 L29 -18 L35 16 Z" fill={STEEN.lei} {...lijn} />
      <path className={styles.raam} d="M27 28 V22 Q29 19 31 22 V28 Z" />
    </svg>
  );
}

/** De kerk van Eine: romaanse basiliek met een vieringtoren. */
function Einekerk() {
  return (
    <svg viewBox="0 0 44 46" style={svgVol}>
      <path d="M2 24 L12 16 H42 V24 Z" fill={STEEN.lei} {...lijn} />
      <rect x="2" y="24" width="40" height="22" fill={STEEN.doornik} {...lijn} />
      {[7, 14, 28, 35].map((x) => (
        <rect key={x} className={styles.raam} x={x} y="30" width="2.4" height="4" />
      ))}
      <rect x="17" y="8" width="10" height="16" fill={STEEN.doornik} {...lijn} />
      <path d="M17 8 L22 -10 L27 8 Z" fill={STEEN.lei} {...lijn} />
    </svg>
  );
}

/** Een knotwilg in de meersen. */
function Knotwilg() {
  return (
    <svg viewBox="0 0 16 22" style={svgVol}>
      <rect x="6" y="10" width="4" height="12" fill={STEEN.hout} />
      <path d="M8 11 C1 10 0 3 4 2 C5 -1 11 -1 12 2 C16 3 15 10 8 11 Z" className={styles.wilg} {...lijn} strokeWidth="0.8" />
    </svg>
  );
}

/** Een boom (hakhout, boomgaard). */
function Boom({ donker = false }: { donker?: boolean }) {
  return (
    <svg viewBox="0 0 20 30" style={svgVol}>
      <rect x="8.5" y="16" width="3" height="14" fill={STEEN.hout} />
      <circle cx="10" cy="11" r="9" className={donker ? styles.boomDonker : styles.boom} {...lijn} strokeWidth="0.9" />
    </svg>
  );
}

// ---------- de uitknipsels op hun plek ----------

// Een rechtopstaand uitknipsel op vloerpositie (x, z). Eén element per
// uitknipsel (de bouwsteen Uitknip uit components/diorama gebruikt er drie:
// schaduw, houder en tekening), want elk 3D-element is een eigen laag voor
// de GPU en deze scène telt meer dan vijftig uitknipsels.
interface Stuk {
  x: number;
  z: number;
  w: number;
  h: number;
  /** draai rond de verticale as, in graden */
  draai?: number;
  teken: ReactNode;
}

function Knip({ stuk }: { stuk: Stuk }) {
  const { x, z, w, h, draai } = stuk;
  return (
    <div
      className={styles.knip}
      style={{ width: u(w), height: u(h), transform: `translate3d(${u(x - w / 2)}, ${u(-h)}, ${u(z)})${draai ? ` rotateY(${draai}deg)` : ""}` }}
    >
      {stuk.teken}
    </div>
  );
}

// De slagschaduwen van een plek: één plat vel net boven de kaart, met een
// zachte ellips onder elk uitknipsel (zelfde maat als de schaduw van Uitknip).
function Schaduwen({ stukken }: { stukken: readonly Stuk[] }) {
  const ellipsen = stukken.map(({ x, z, w }) => ({ x, z, rx: w * 0.55, rz: Math.min(w * 0.25, 20) }));
  const x0 = Math.floor(Math.min(...ellipsen.map((e) => e.x - e.rx)));
  const x1 = Math.ceil(Math.max(...ellipsen.map((e) => e.x + e.rx)));
  const z0 = Math.floor(Math.min(...ellipsen.map((e) => e.z - e.rz)));
  const z1 = Math.ceil(Math.max(...ellipsen.map((e) => e.z + e.rz)));
  const breed = x1 - x0;
  const diep = z1 - z0;
  return (
    <div
      className={styles.schaduwen}
      style={{ width: u(breed), height: u(diep), transform: `translate3d(${u(x0)}, ${u(-diep / 2 - 1)}, ${u((z0 + z1) / 2)}) rotateX(90deg)` }}
    >
      <svg viewBox={`${x0} ${z0} ${breed} ${diep}`} style={svgVol}>
        {ellipsen.map((e) => (
          <ellipse key={`${e.x} ${e.z}`} cx={e.x} cy={e.z} rx={e.rx} ry={e.rz} fill="url(#stad-schaduw)" />
        ))}
      </svg>
    </div>
  );
}

/** Alle uitknipsels van één plek, met hun schaduwen. */
function plek(stukken: readonly Stuk[]): ReactNode {
  return (
    <>
      <Schaduwen stukken={stukken} />
      {stukken.map((stuk) => (
        <Knip key={`${stuk.x} ${stuk.z}`} stuk={stuk} />
      ))}
    </>
  );
}

function opOvaal(o: typeof MUUR_STAD, hoek: number) {
  const rad = (hoek * Math.PI) / 180;
  return { x: o.cx + o.rx * Math.cos(rad), z: o.cz + o.rz * Math.sin(rad) };
}

// Torens langs de muur van de linkeroeverstad (hoek in graden op het ovaal).
const TORENS_STAD = [-160, -120, -60, -20, 20, 60, 120, 160];
const TORENS_PAMELE = [-120, -40, 30, 100];

// De inhoud van elke plek staat vast (ze hangt niet af van de stand): React
// tekent ze één keer en slaat ze over wanneer de camera van halte wisselt.

// de muur met torens en de Einepoort (noordkant van de stad)
const MUUR = plek([
  ...TORENS_STAD.map((hoek) => ({ ...opOvaal(MUUR_STAD, hoek), w: 6, h: 13, teken: <Toren /> })),
  { x: -58, z: 6, w: 30, h: 24, teken: <Poort /> },
  // de Eindries: een voorstad langs de heirweg buiten de poort
  { x: -74, z: -22, w: 22, h: 10, teken: <HuizenRij aantal={6} zaad={41} /> },
]);

// de Markt, het stadhuis, de lakenhalle en Sint-Walburga
const MARKT = plek([
  { x: -25, z: 40, w: 20, h: 15, teken: <Lakenhalle /> },
  { x: -84, z: 30, w: 30, h: 30, teken: <Walburga /> },
  { x: -47, z: 46, w: 24, h: 32, teken: <Stadhuis /> },
  { x: -96, z: 62, w: 34, h: 11, teken: <HuizenRij aantal={9} zaad={3} /> },
  { x: -24, z: 64, w: 30, h: 11, teken: <HuizenRij aantal={8} zaad={5} /> },
  { x: -64, z: 80, w: 38, h: 11, teken: <HuizenRij aantal={10} zaad={11} /> },
  { x: -22, z: 22, w: 22, h: 10, teken: <HuizenRij aantal={6} zaad={13} /> },
  { x: -100, z: 88, w: 20, h: 10, teken: <HuizenRij aantal={5} zaad={17} /> },
]);

// de oversteek naar Pamele en Pamele zelf
const SCHELDE_PLEK = plek([
  { x: 12, z: 58, w: 22, h: 10, draai: -28, teken: <Brug /> },
  { x: -6, z: 44, w: 10, h: 10, teken: <Watermolen /> },
  { x: 56, z: 56, w: 26, h: 27, teken: <Pamelekerk /> },
  { x: 44, z: 80, w: 26, h: 10, teken: <HuizenRij aantal={7} zaad={23} /> },
  { x: 72, z: 40, w: 18, h: 9, teken: <HuizenRij aantal={5} zaad={29} /> },
  ...TORENS_PAMELE.map((hoek) => ({ ...opOvaal(MUUR_PAMELE, hoek), w: 5, h: 11, teken: <Toren /> })),
]);

// Ename: de abdij, het dorp en het Bos t'Ename op de helling
const ENAME = plek([
  { x: 46, z: -124, w: 34, h: 30, teken: <Abdij /> },
  { x: 84, z: -104, w: 22, h: 8, teken: <HuizenRij aantal={6} zaad={31} landelijk /> },
  ...[
    [96, -140],
    [108, -122],
    [82, -154],
    [116, -100],
    [70, -162],
  ].map(([x, z]) => ({ x, z, w: 9, h: 13, teken: <Boom donker /> })),
]);

// Eine: decor, scherp in het overzicht en bij de muur
const EINE = plek([
  { x: -114, z: -112, w: 18, h: 19, teken: <Einekerk /> },
  { x: -136, z: -94, w: 18, h: 7, teken: <HuizenRij aantal={5} zaad={37} landelijk /> },
]);

// het landschap: knotwilgen in de meersen en bomen op de kouters
const LANDSCHAP = plek([
  ...[
    [-34, -60],
    [-48, -82],
    [-20, -132],
    [62, 6],
    [76, -40],
    [98, 120],
    [116, 150],
    [-60, -126],
  ].map(([x, z]) => ({ x, z, w: 6, h: 8, teken: <Knotwilg /> })),
  ...[
    [-160, 60],
    [-150, 90],
    [150, 80],
    [-30, 150],
    [-160, -70],
  ].map(([x, z]) => ({ x, z, w: 9, h: 13, teken: <Boom /> })),
]);

const VLOER = (
  <>
    <Vloer r={196} dikte={12} />
    <OpDeVloer x={0} z={0} w={380} d={380}>
      <Kaart />
    </OpDeVloer>
  </>
);

export default function Stad({ stand, rigRef }: { stand: StadStand; rigRef?: RefObject<HTMLDivElement | null> }) {
  // Eén plek tegelijk scherp: de rest gaat uit focus (behalve in het overzicht).
  const vaag = (plek: StadStand) => stand !== "overzicht" && stand !== plek;

  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={{ transform: rigTransform(CAMERA.overzicht) }}>
          {VLOER}
          <Regio vaag={vaag("muur")}>{MUUR}</Regio>
          <Regio vaag={vaag("markt")}>{MARKT}</Regio>
          <Regio vaag={vaag("schelde")}>{SCHELDE_PLEK}</Regio>
          <Regio vaag={vaag("ename")}>{ENAME}</Regio>
          <Regio vaag={stand !== "overzicht" && stand !== "muur"}>{EINE}</Regio>
          <Regio vaag={stand !== "overzicht"}>{LANDSCHAP}</Regio>
        </div>
      </div>
    </div>
  );
}
