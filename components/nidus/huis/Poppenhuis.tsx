import { Fragment, memo, useMemo, type CSSProperties, type ReactNode, type RefObject } from "react";
import { OpDeVloer, Regio, Uitknip, Vloer, dioramaStijl } from "@/components/diorama/Kamer";
import { u, r2 } from "@/components/diorama/maat";
import { INKT, PALET } from "@/components/diorama/papier";
import styles from "./Poppenhuis.module.css";

// Nidus als papieren poppenhuis in echte CSS-3D (feat/diorama-paginas).
// Nidus betekent nest: op de nok ligt het nest met de AI. Het huis staat open
// zoals een poppenhuis en elke verdieping is een laag van de architectuur:
// zolder = client (schermen), eerste = api (de enige deur), gelijkvloers =
// data (Supabase, ML). In het tuinhuis draait de Raspberry Pi (edge).
// De camera vliegt per stand naar een laag (zie CAMERA). Puur decoratief:
// alle inhoud staat als HTML in de kaartjes ernaast (NidusHuisScene).

export type HuisStand = "overzicht" | "ai" | "client" | "api" | "data" | "edge" | "principes";
type Laag = "ai" | "client" | "api" | "data" | "edge";

// Maten in u (1u = 1/400 van de bühne).
const W = 150; // breedte huis
const D = 84; // diepte huis
const V = 45; // verdiepingshoogte
const GOOT = 3 * V; // dakgoot
const NOK = GOOT + 40; // nok

// [focus x, focus y (omhoog positief), focus z, rotateX, rotateY, zoom]
// - ai: het huis staat rechts van het kaartje en de dakrand begint voorbij de
//   papierwaas; het nest zit rond het midden van de rechterhelft.
// - api: bijna recht ervoor en op ooghoogte van de verdieping. Zo dekt de
//   vloer erboven het schakelbord niet af en staan het bord, de deur en het
//   label "api" vrij, met de zijmuur ruim naast het kaartje (review r1).
export const CAMERA: Record<HuisStand, readonly [number, number, number, number, number, number]> = {
  overzicht: [8, 92, 0, -17, -20, 1.1],
  ai: [-34, NOK - 3, 0, -20, 14, 1.5],
  client: [0, 2.5 * V + 2, -8, -9, -16, 2.35],
  api: [-24, 1.5 * V - 3, -8, -2, -10, 1.75],
  data: [0, 0.5 * V, -8, -5, -18, 2.3],
  edge: [116, 28, 36, -14, -12, 2.4],
  principes: [6, 92, 0, -20, 26, 1.08],
};

/** Transform van de rig voor een camera [x, hoogte, z, rotateX, rotateY, zoom]. */
export function rigTransform([fx, fy, fz, rx, ry, zoom]: readonly number[]): string {
  return `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${u(-fx)}, ${u(fy)}, ${u(-fz)})`;
}

const LAAG_VAN: Record<HuisStand, Laag | null> = {
  overzicht: null,
  ai: "ai",
  client: "client",
  api: "api",
  data: "data",
  edge: "edge",
  principes: null,
};

const lijn = { stroke: INKT, strokeWidth: 1.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const hand = { fontFamily: "var(--font-note), cursive", fontWeight: 700 } as const;
const svgVol: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/** Vlak in de ruimte: positie van de linkerbovenhoek + extra transform. */
function Vlak({ x, y, z, w, h, na = "", oorsprong, className, children }: {
  x: number; y: number; z: number; w: number; h: number; na?: string; oorsprong?: string; className?: string; children?: ReactNode;
}) {
  return (
    <div
      className={`${styles.vlak} ${className ?? ""}`}
      style={{ width: u(w), height: u(h), transform: `translate3d(${u(x)}, ${u(-y)}, ${u(z)}) ${na}`, transformOrigin: oorsprong }}
    >
      {children}
    </div>
  );
}

// ---------- het huis ----------

function Achtermuur({ dim }: { dim: Record<Laag, boolean> }) {
  const H = NOK;
  // svg-y loopt van de nok (0) naar de grond (H)
  const yVan = (hoogte: number) => H - hoogte;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgVol}>
      <defs>
        <clipPath id="nidus-gevel">
          <path d={`M0 ${yVan(GOOT)} L${W / 2} 0 L${W} ${yVan(GOOT)} V${H} H0 Z`} />
        </clipPath>
        <pattern id="nidus-behang" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#efe0bd" />
          <path d="M5 0 V10" stroke="#e3cf9f" strokeWidth="2" />
        </pattern>
        <pattern id="nidus-steen" width="16" height="8" patternUnits="userSpaceOnUse">
          <rect width="16" height="8" fill="#dccfb3" />
          <path d="M0 7.6 H16 M8 0 V3.8 M0 3.8 H16 M0 3.8 V7.6 M16 3.8 V7.6" stroke="#c7b894" strokeWidth="0.7" />
        </pattern>
      </defs>
      <g clipPath="url(#nidus-gevel)">
        <rect x="0" y="0" width={W} height={yVan(2 * V)} fill="#f6e9cb" />
        <rect x="0" y={yVan(2 * V)} width={W} height={V} fill="url(#nidus-behang)" />
        <rect x="0" y={yVan(V)} width={W} height={V} fill="url(#nidus-steen)" />
        {/* zolder: rond raampje */}
        <circle className={styles.raam} cx={W / 2} cy={yVan(GOOT) + 6} r="9" {...lijn} />
        <path d={`M${W / 2 - 9} ${yVan(GOOT) + 6} H${W / 2 + 9} M${W / 2} ${yVan(GOOT) - 3} V${yVan(GOOT) + 15}`} stroke={INKT} strokeWidth="1" />
        {/* api: de enige deur */}
        <rect x={W - 34} y={yVan(V) - 34} width="20" height="34" rx="1" fill="#a77b52" {...lijn} />
        <circle cx={W - 18} cy={yVan(V) - 16} r="1.4" fill={PALET.fluo} />
        <path d={`M${W - 31} ${yVan(V) - 30} h14 M${W - 31} ${yVan(V) - 24} h14`} stroke="#7d5838" strokeWidth="0.8" />
        {/* kabels tussen de verdiepingen */}
        <path d={`M${W / 2 + 6} ${yVan(2 * V) + 2} V${yVan(2 * V) + 12} M${W / 2 - 6} ${yVan(V) - 2} V${yVan(V) + 10}`} stroke={INKT} strokeWidth="1.2" strokeDasharray="2 2" />
        {/* labels op de muur */}
        <text x="8" y={yVan(2 * V) - 6} fontSize="10" fill={PALET.teal} style={{ ...hand, visibility: dim.client ? "hidden" : "visible" }}>client</text>
        <text x="8" y={yVan(V) - 6} fontSize="10" fill={PALET.teal} style={{ ...hand, visibility: dim.api ? "hidden" : "visible" }}>api</text>
        <text x="8" y={H - 6} fontSize="10" fill={PALET.teal} style={{ ...hand, visibility: dim.data ? "hidden" : "visible" }}>data</text>
        {/* gedimde verdiepingen */}
        <rect className={styles.dim} style={{ opacity: dim.client ? "var(--dim-sterkte, 0.92)" : 0 }} x="0" y="0" width={W} height={yVan(2 * V)} />
        <rect className={styles.dim} style={{ opacity: dim.api ? "var(--dim-sterkte, 0.92)" : 0 }} x="0" y={yVan(2 * V)} width={W} height={V} />
        <rect className={styles.dim} style={{ opacity: dim.data ? "var(--dim-sterkte, 0.92)" : 0 }} x="0" y={yVan(V)} width={W} height={V} />
      </g>
      <path d={`M0 ${yVan(GOOT)} L${W / 2} 0 L${W} ${yVan(GOOT)} V${H} H0 Z`} fill="none" {...lijn} strokeWidth="1.6" />
    </svg>
  );
}

/** Binnenkant van een zijmuur: per verdieping mee uit focus, zoals de achtermuur. */
function Binnenmuur({ dim }: { dim: Record<Laag, boolean> }) {
  return (
    <svg viewBox={`0 0 ${D} ${GOOT}`} preserveAspectRatio="none" style={svgVol}>
      {(["client", "api", "data"] as const).map((laag, i) => (
        <rect key={laag} className={styles.dim} style={{ opacity: dim[laag] ? "var(--dim-sterkte, 0.92)" : 0 }} x="0" y={i * V} width={D} height={V} />
      ))}
    </svg>
  );
}

const Planken = memo(function Planken() {
  return (
    <svg viewBox={`0 0 ${W} ${D}`} preserveAspectRatio="none" style={svgVol}>
      <rect width={W} height={D} fill="#c79a6b" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M0 ${(i + 1) * (D / 10)} H${W}`} stroke="#a77b52" strokeWidth="0.8" />
      ))}
    </svg>
  );
});

const Dakvlak = memo(function Dakvlak() {
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="none" style={svgVol}>
      <rect width="100" height="60" fill={PALET.teal} />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${i * 15 + 6} 0 V60`} stroke="#1f5f69" strokeWidth="2.5" />
      ))}
      <rect width="100" height="60" fill="none" stroke={INKT} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
});

function Huis({ dim }: { dim: Record<Laag, boolean> }) {
  const overhang = 10;
  const halfDak = W / 2 + overhang;
  const hoogteDak = NOK - GOOT;
  const L = r2(Math.hypot(halfDak, hoogteDak + 4));
  const hoek = r2((Math.atan2(hoogteDak + 4, halfDak) * 180) / Math.PI);
  const dakDiepte = D + 16;

  return (
    <>
      {/* achtermuur met gevel */}
      <Vlak x={-W / 2} y={NOK} z={-D / 2} w={W} h={NOK} className={styles.muur}>
        <Achtermuur dim={dim} />
      </Vlak>

      {/* zijmuren: rood buiten, crème binnen */}
      {[-1, 1].map((kant) => (
        <Fragment key={kant}>
          <Vlak x={kant * (W / 2) - D / 2 - kant * 0.6} y={GOOT} z={0} w={D} h={GOOT} na={`rotateY(${kant * -90}deg)`} className={`${styles.muur} ${styles.binnen}`}>
            <Binnenmuur dim={dim} />
          </Vlak>
          <Vlak x={kant * (W / 2) - D / 2 + kant * 0.6} y={GOOT} z={0} w={D} h={GOOT} na={`rotateY(${kant * 90}deg)`} className={`${styles.muur} ${styles.buiten}`} />
          {/* voorrand van de doorgesneden muur */}
          <Vlak x={kant * (W / 2) - (kant > 0 ? 4 : 0)} y={GOOT} z={D / 2} w={4} h={GOOT} className={styles.snijrand} />
        </Fragment>
      ))}

      {/* vloeren met hun voorrand */}
      {[0, V, 2 * V].map((hoogte) => (
        <Fragment key={hoogte}>
          <Vlak x={-W / 2} y={hoogte + D / 2} z={0} w={W} h={D} na="rotateX(90deg)" oorsprong="50% 50%" className={styles.vloer}>
            <Planken />
          </Vlak>
          <Vlak x={-W / 2 - 1} y={hoogte + 1} z={D / 2} w={W + 2} h={4} className={styles.vloerRand} />
        </Fragment>
      ))}

      {/* dak: twee schuine vlakken vanaf de nok */}
      <Vlak x={-L} y={NOK + 4 + dakDiepte / 2} z={0} w={L} h={dakDiepte} na={`rotateZ(${-hoek}deg) rotateX(90deg)`} oorsprong="100% 50%" className={styles.dak}>
        <Dakvlak />
      </Vlak>
      <Vlak x={0} y={NOK + 4 + dakDiepte / 2} z={0} w={L} h={dakDiepte} na={`rotateZ(${hoek}deg) rotateX(90deg)`} oorsprong="0% 50%" className={styles.dak}>
        <Dakvlak />
      </Vlak>
      {/* schoorsteen */}
      <Uitknip x={44} z={-18} y={NOK - 30} w={12} h={30} schaduw={false}>
        <svg viewBox="0 0 12 30" style={svgVol}>
          <rect x="1" y="2" width="10" height="28" fill={PALET.oranjerood} {...lijn} />
          <rect x="0" y="0" width="12" height="4" fill="#8a2c12" {...lijn} strokeWidth="1" />
        </svg>
      </Uitknip>
    </>
  );
}

// ---------- inrichting (rechtopstaande uitknipsels) ----------

const Scherm = memo(function Scherm() {
  return (
    <svg viewBox="0 0 80 52" style={svgVol}>
      <rect x="6" y="2" width="56" height="36" rx="3" fill="#2d4f5c" {...lijn} />
      <rect className={styles.raam} x="10" y="6" width="48" height="27" />
      <path d="M14 29 V22 M20 29 V18 M26 29 V24 M32 29 V14 M38 29 V20" stroke={PALET.oranjerood} strokeWidth="3" />
      <path d="M44 12 h10 M44 17 h8 M44 22 h10" stroke={INKT} strokeWidth="1.4" />
      <path d="M30 38 L26 46 H42 L38 38" fill="#2d4f5c" {...lijn} />
      <rect x="0" y="46" width="80" height="6" rx="1" fill="#a77b52" {...lijn} />
      {/* telefoon: nidus-mobile */}
      <rect x="64" y="18" width="13" height="26" rx="2.5" fill="#2d4f5c" {...lijn} />
      <rect className={styles.raam} x="66.5" y="21" width="8" height="18" />
      <circle cx="70.5" cy="34" r="2" fill={PALET.teal} />
    </svg>
  );
});

const Schakelbord = memo(function Schakelbord() {
  return (
    <svg viewBox="0 0 70 44" style={svgVol}>
      <rect x="1" y="1" width="68" height="42" rx="3" fill={PALET.teal} {...lijn} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={9 + (i % 7) * 8.6} cy={10 + Math.floor(i / 7) * 9} r="2.6" fill={i % 4 === 0 ? PALET.fluo : "#bfe0dc"} />
      ))}
      <rect x="8" y="29" width="54" height="7" rx="1.5" fill="#16343f" />
      <text x="35" y="35" textAnchor="middle" fontSize="6" fill="#bfe0dc" style={{ fontFamily: "var(--font-body)", fontWeight: 700 }}>nidus-api</text>
    </svg>
  );
});

const Databank = memo(function Databank() {
  return (
    <svg viewBox="0 0 96 50" style={svgVol}>
      {[16, 44, 72].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 13} 10 V44 Q${x} 51 ${x + 13} 44 V10`} fill={i === 0 ? "#5f9a6e" : "#8fbf9a"} {...lijn} />
          <ellipse cx={x} cy="10" rx="13" ry="5" fill="#c9e2cd" {...lijn} />
          <path d={`M${x - 13} 22 Q${x} 28 ${x + 13} 22 M${x - 13} 33 Q${x} 39 ${x + 13} 33`} fill="none" stroke={INKT} strokeWidth="1" />
        </g>
      ))}
      <text x="16" y="31" textAnchor="middle" fontSize="5.5" fill="#fbf6ea" style={{ fontFamily: "var(--font-body)", fontWeight: 700 }}>RLS</text>
    </svg>
  );
});

const Grafiekbord = memo(function Grafiekbord() {
  return (
    <svg viewBox="0 0 50 40" style={svgVol}>
      <rect x="1" y="1" width="48" height="32" rx="1.5" fill="#fbf6ea" {...lijn} />
      <path d="M7 27 L15 19 L22 22 L30 10 L42 14" fill="none" stroke={PALET.oranjerood} strokeWidth="2.2" />
      <path d="M7 29 H44" stroke={INKT} strokeWidth="0.8" />
      <path d="M12 33 L8 40 M38 33 L42 40" stroke="#7d5838" strokeWidth="2" />
      <text x="25" y="8.5" textAnchor="middle" fontSize="5" fill={PALET.teal} style={hand}>ml</text>
    </svg>
  );
});

const Nest = memo(function Nest() {
  return (
    <svg viewBox="0 0 64 40" style={svgVol}>
      <circle className={styles.halo} cx="32" cy="16" r="20" />
      <ellipse cx="22" cy="18" rx="7" ry="9" fill="#f4ecda" {...lijn} />
      <ellipse className={styles.raam} cx="32" cy="14" rx="8" ry="10.5" {...lijn} />
      <ellipse cx="42" cy="18" rx="7" ry="9" fill="#f4ecda" {...lijn} />
      <path d="M6 22 Q32 46 58 22 L56 30 Q32 52 8 30 Z" fill="#8a5a36" {...lijn} />
      <path d="M12 28 L28 32 M36 34 L52 26 M18 34 L46 32" stroke="#c39062" strokeWidth="1.3" />
    </svg>
  );
});

const Tuinhuis = memo(function Tuinhuis() {
  return (
    <svg viewBox="0 0 76 76" style={svgVol}>
      <rect x="8" y="32" width="60" height="44" fill="#c99a68" {...lijn} />
      <path d="M8 41 H68 M8 50 H68 M8 59 H68 M8 68 H68" stroke="#a77b52" strokeWidth="1" />
      <path d="M2 34 L38 8 L74 34 Z" fill={PALET.oranjerood} {...lijn} />
      <path d="M41 13 L63 29 L57 32 L35 16 Z" fill={PALET.postblauw} {...lijn} strokeWidth="1.1" />
      <path d="M45 17 L39 21 M51 21 L45 25 M57 25 L51 29" stroke="#dbe6f6" strokeWidth="0.8" />
      <rect x="23" y="42" width="30" height="34" fill="#2d4f5c" {...lijn} />
      <rect x="27" y="53" width="22" height="14" rx="1.5" fill="#3f8a5a" stroke={INKT} strokeWidth="1" />
      <rect x="30" y="56" width="7" height="7" fill="#1d3f4e" />
      <circle cx="44" cy="58" r="1.8" fill="#e0475b" />
      <path d="M39 56 h5 M39 61 h3" stroke="#d7ead9" strokeWidth="0.9" />
    </svg>
  );
});

const Boom = memo(function Boom({ kleur }: { kleur: string }) {
  return (
    <svg viewBox="0 0 40 70" style={svgVol}>
      <rect x="17" y="38" width="6" height="32" fill="#7d5838" />
      <circle cx="20" cy="24" r="18" fill={kleur} {...lijn} />
      <path d="M10 22 Q16 14 24 16" fill="none" stroke="#fbf6ea" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
});

const Kabel = memo(function Kabel() {
  return (
    <svg viewBox="0 0 100 40" style={svgVol}>
      <path d="M96 30 C70 30 50 8 4 12" fill="none" stroke={INKT} strokeWidth="1.6" strokeDasharray="4 3" />
    </svg>
  );
});

const Pad = memo(function Pad() {
  return (
    <svg viewBox="0 0 40 110" style={svgVol}>
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={r2(20 + Math.sin(i * 1.3) * 6)} cy={8 + i * 19} rx="9" ry="5.5" fill="#d9ccb0" stroke="#b6a47c" strokeWidth="1" />
      ))}
    </svg>
  );
});

const kamerKlasse = (dim: Record<Laag, boolean>, l: Laag) => `${styles.kamer} ${dim[l] ? styles.gedimd : ""}`;

const GEEN_DIM: Record<Laag, boolean> = { ai: false, client: false, api: false, data: false, edge: false };

/**
 * Het huis met zijn inrichting en het nest, zonder tuin. Ook gebruikt op de homepage.
 * `nestSchaal` maakt het nest groter: op de Nidus-pagina is het een halte op zich.
 */
export const HuisMetInrichting = memo(function HuisMetInrichting({ dim = GEEN_DIM, nestSchaal = 1 }: { dim?: Record<Laag, boolean>; nestSchaal?: number }) {
  return (
    <>
      <Huis dim={dim} />

      {/* zolder: client */}
      <Uitknip x={-8} z={-14} y={2 * V} w={62} h={40}><div className={kamerKlasse(dim, "client")}><Scherm /></div></Uitknip>
      {/* eerste: api */}
      <Uitknip x={-14} z={-D / 2 + 3} y={V + 6} w={58} h={36} schaduw={false}><div className={kamerKlasse(dim, "api")}><Schakelbord /></div></Uitknip>
      {/* gelijkvloers: data */}
      <Uitknip x={-30} z={-12} y={0} w={70} h={37}><div className={kamerKlasse(dim, "data")}><Databank /></div></Uitknip>
      <Uitknip x={42} z={-D / 2 + 3} y={4} w={34} h={28} schaduw={false}><div className={kamerKlasse(dim, "data")}><Grafiekbord /></div></Uitknip>
      {/* nok: het nest met de AI (de kom zakt altijd even diep over de nok) */}
      <Uitknip x={0} z={0} y={NOK - 6 * nestSchaal} w={r2(42 * nestSchaal)} h={r2(27 * nestSchaal)} tik="ai" beweging="hup" schaduw={false}><div className={kamerKlasse(dim, "ai")}><Nest /></div></Uitknip>
    </>
  );
});

/** Wat nooit van de stand afhangt, behalve of het scherp staat. */
const Tuin = memo(function Tuin({ vaag }: { vaag: boolean }) {
  return (
    <>
      <Regio vaag={vaag}>
        <OpDeVloer x={-4} z={D / 2 + 50} w={30} d={84} className={styles.padVlak}><Pad /></OpDeVloer>
      </Regio>
      {/* bomen: decor */}
      <Regio vaag={vaag}>
        <Uitknip x={-132} z={-60} w={34} h={60}><Boom kleur="#5f9a6e" /></Uitknip>
        <Uitknip x={120} z={-86} w={30} h={52}><Boom kleur="#7eae7c" /></Uitknip>
        <Uitknip x={-118} z={60} w={24} h={40}><Boom kleur="#4f8a5e" /></Uitknip>
      </Regio>
    </>
  );
});

/** Het tuinhuis met de kabel naar het huis (edge). */
const Erf = memo(function Erf({ vaag }: { vaag: boolean }) {
  return (
    <Regio vaag={vaag}>
      <OpDeVloer x={W / 2 + 26} z={20} w={60} d={26} className={styles.kabel}><Kabel /></OpDeVloer>
      {/* eigen schaduw: de standaardschaduw is breder dan de wanden van het
          huisje en stak er rechts als een losse lijn onderuit (review r1) */}
      <OpDeVloer x={124} z={36} w={40} d={12} draai={6} className={dioramaStijl.vloerschaduw} />
      <Uitknip x={124} z={34} w={52} h={52} draai={-6} tik="edge" schaduw={false}><Tuinhuis /></Uitknip>
    </Regio>
  );
});

const Eiland = memo(function Eiland() {
  return (
    <>
      <Vloer r={190} dikte={12} />
      <OpDeVloer x={0} z={0} w={260} d={170} className={styles.gloed} />
    </>
  );
});

function Poppenhuis({ stand, rigRef }: { stand: HuisStand; rigRef?: RefObject<HTMLDivElement | null> }) {
  const laag = LAAG_VAN[stand];
  // zelfde object zolang de laag gelijk blijft: zo rendert het huis enkel bij een echte wissel
  const dim = useMemo<Record<Laag, boolean>>(() => ({
    ai: laag !== null && laag !== "ai",
    client: laag !== null && laag !== "client",
    api: laag !== null && laag !== "api",
    data: laag !== null && laag !== "data",
    edge: laag !== null && laag !== "edge",
  }), [laag]);

  return (
    <div className={styles.podium} data-stand={stand} aria-hidden="true">
      <div className={styles.camera}>
        <div ref={rigRef} className={styles.rig} style={{ transform: rigTransform(CAMERA.overzicht) }}>
          <Eiland />
          <Tuin vaag={laag !== null} />

          {/* het huis gaat uit focus wanneer de camera bij het tuinhuis staat */}
          <Regio vaag={laag === "edge"}>
            <HuisMetInrichting dim={dim} nestSchaal={1.35} />
          </Regio>

          {/* tuin: edge, enkel scherp in het overzicht en bij de Pi */}
          <Erf vaag={laag !== null && laag !== "edge"} />
        </div>
      </div>
    </div>
  );
}

export default memo(Poppenhuis);
