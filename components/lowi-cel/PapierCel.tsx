"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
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
// Eén cel, zeven blikken, scroll opent de cel. De vormen komen uit celVormen,
// de standen, de camera en de labels uit celFasen. De cel is een papercut in
// echte CSS-3D: membraan, cytoplasma, ER, organellen, kern en nucleolus zijn
// elk een vel papier op een eigen hoogte, met hun schaduw op het vel eronder.
//
// - Bij het laden ligt de cel plat en vouwt ze open.
// - Per stand vliegt en kantelt de camera naar het organel; dat organel komt
//   omhoog uit het papier, de rest zakt weg (laagOpaciteit).
// - Labels staan als speldjes met een papieren vlaggetje in de cel.
// - Geen zweven of muisparallax (rust); de knop "Beweging" in de header zet
//   ook het openvouwen en het glijden uit.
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

// Papierdikte: dezelfde vormen nog eens, 1,6 eenheden lager en in één donkere
// tint, onder het vel zelf. Dat was vroeger een CSS drop-shadow per vel; een
// filter op een 3D-laag kost de GPU werk bij elk frame dat de camera beweegt,
// een tweede pad in de SVG wordt één keer mee getekend.
const DIKTE = 1.6;

function Vel({
  z,
  opacity,
  className,
  dikte = true,
  children,
}: {
  z: number;
  opacity: number;
  className?: string;
  /** true = de inhoud zelf als silhouet; een eigen silhouet; false = geen rand */
  dikte?: ReactNode | boolean;
  children: ReactNode;
}) {
  return (
    <svg
      className={`${styles.vel} ${className ?? ""}`}
      viewBox="0 0 800 800"
      aria-hidden="true"
      focusable="false"
      style={{ "--z": z.toFixed(2), opacity } as CSSProperties}
    >
      {dikte ? <g className={styles.dikte} transform={`translate(0 ${DIKTE})`}>{dikte === true ? children : dikte}</g> : null}
      {children}
    </svg>
  );
}

// Zachte schaduwen zonder blur-filter: een ellips met een radiaal verloop dat
// naar transparant uitloopt. [cx, cy, rx, ry, draaiing]: de omtrek van de vorm
// (celVormen) plus de uitloop.
type SchaduwEllips = readonly [cx: number, cy: number, rx: number, ry: number, hoek?: number];

const CEL_UITLOOP = 28;
const CEL_SCHADUW = {
  gewoon: [[407, 401, 354 + CEL_UITLOOP, 313 + CEL_UITLOOP]],
  ovaal: [[402, 400, 350 + CEL_UITLOOP, 292 + CEL_UITLOOP]],
  // twee lobben, elk afgeknipt op de middellijn (anders vult de schaduw de insnoering)
  insnoering: [[222, 405, 177 + CEL_UITLOOP, 240 + CEL_UITLOOP], [578, 405, 177 + CEL_UITLOOP, 240 + CEL_UITLOOP]],
} as const satisfies Record<string, readonly SchaduwEllips[]>;

const ORGANEL_SCHADUW = {
  kern: [365, 385, 132, 131],
  ruwER: [452, 486, 150, 64, -42],
  golgi: [552, 247, 104, 56, 50],
  mito: [0, 0, 66, 36],
  deling3: [[245, 402, 85, 85], [557, 403, 85, 85]],
} as const satisfies Record<string, SchaduwEllips | readonly SchaduwEllips[]>;

function Ellips({ vorm, fill, className, style }: { vorm: SchaduwEllips; fill: string; className?: string; style?: CSSProperties }) {
  const [cx, cy, rx, ry, hoek] = vorm;
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} transform={hoek ? `rotate(${hoek} ${cx} ${cy})` : undefined} className={className} style={style} />;
}

// De vaste inhoud van de vellen staat buiten het component: dezelfde
// elementen bij elke render, dus React slaat ze over wanneer de stand wisselt
// (en het vel en zijn papierdikte delen ze).
const CYTOSKELET = T.CYTOSKELET.map((d) => <path key={d} d={d} />);
const VRIJE_RIBOSOMEN = T.VRIJE_RIBOSOMEN.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" />);
const GLAD_ER = T.GLAD_ER.map((d) => <path key={d} d={d} />);
const BLAASJES = (
  <>
    {T.BLAASJES.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 1} className={styles.blaasje} />)}
    {T.LYSOSOMEN.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className={styles.lysosoom} />)}
    {T.TRANSPORTBLAASJES.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 0.5} className={styles.transport} />)}
  </>
);
const RUW_ER = (
  <>
    <g className={styles.ruwER}>{T.RUW_ER.map((d) => <path key={d} d={d} />)}</g>
    <path className={styles.ruwERAansluiting} d={T.RUW_ER_AANSLUITING} />
    <g className={styles.ribosomen}>{T.RUW_ER_RIBOSOMEN.map((d) => <path key={d} d={d} />)}</g>
  </>
);
const MITO = (
  <>
    <path className={styles.mitoBuiten} d={T.MITO_BUITEN} />
    <path className={styles.mitoBinnen} d={T.MITO_BINNEN} />
    <g className={styles.cristae}>{T.MITO_CRISTAE.map((d) => <path key={d} d={d} />)}</g>
  </>
);
const GOLGI = T.GOLGI.map((d, i) => <path key={d} d={d} className={i % 2 ? styles.golgiDonker : styles.golgi} />);
const KERN_BUITEN = (
  <>
    <path className={styles.kernBuiten} d={T.KERN_BUITEN} />
    {T.KERNPORIEN.map(([x, y, hoek]) => (
      <rect key={`${x}-${y}`} className={styles.porie} x="-3" y="-7" width="6" height="14" rx="3" transform={`translate(${x} ${y}) rotate(${hoek})`} />
    ))}
  </>
);
const KERN_BINNEN = (
  <>
    <path className={styles.kernBinnen} d={T.KERN_BINNEN} />
    <g className={styles.chromatine}>{T.CHROMATINE.map((d) => <path key={d} d={d} />)}</g>
  </>
);
const NUCLEOLUS = (
  <>
    <ellipse {...T.NUCLEOLUS} className={styles.nucleolus} />
    <ellipse cx={T.NUCLEOLUS.cx - 8} cy={T.NUCLEOLUS.cy - 7} rx="9" ry="6" className={styles.nucleolusGlans} />
  </>
);
// papierdikte: enkel de omtrek waar de details binnen het vel vallen
const KERN_BINNEN_RAND = <path className={styles.kernBinnen} d={T.KERN_BINNEN} />;
const NUCLEOLUS_RAND = <ellipse {...T.NUCLEOLUS} className={styles.nucleolus} />;
const DELING3_KERNEN = T.DELING3_KERNEN.map((d) => <path key={d} className={styles.kernBuiten} d={d} />);
const paden = (vormen: readonly string[]) => vormen.map((d) => <path key={d} d={d} />);
const DELING1_SPOEL = paden(T.DELING1_SPOEL);
const DELING2_SPOEL = (
  <>
    {paden(T.DELING2_SPOEL)}
    <path d={T.DELING2_EVENAAR} strokeDasharray="6 6" />
  </>
);
const DELING1_CHROMOSOMEN = paden(T.DELING1_CHROMOSOMEN);
const DELING2_CHROMOSOMEN = paden(T.DELING2_CHROMOSOMEN);
const DELING3_CHROMATINE = paden(T.DELING3_CHROMATINE);
const DELING3_INSNOERING = paden(T.DELING3_INSNOERING);

export default function PapierCel({ fase, bijschrift, toonLabels = true, toonKader = true, stil = false, scrollContainer, className }: PapierCelProps) {
  const { t } = useLanguage();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (naam: string) => `${naam}-${uid}`;
  const ref = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(stil);
  const [vouwt, setVouwt] = useState(!stil);
  const [beweging] = useBeweging();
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


  const o = laagOpaciteit(fase);
  const mitos = mitoTransformen(fase);
  const focus = FOCUS[fase];
  const spreid = open ? (fase === "overzicht" || isDeling(fase) ? SPREIDING.overzicht : SPREIDING.dicht) : 0;
  const lift = (groep: Groep) => (open && focus === groep ? LIFT : 0);
  const h = (basis: number, groep?: Groep) => basis * spreid + (groep ? lift(groep) : 0);
  // Gedimd vel = minder hoog, zodat het organel in beeld echt boven de rest uitsteekt.
  const dimHoogte = (basis: number, groep: Groep) => (focus && focus !== groep && open ? basis * spreid * 0.7 : h(basis, groep));

  const stand = t(celStandTekst[isDeling(fase) ? "deling" : fase]);
  // Kleine cel (mobiel): enkel het hoofdlabel, anders wordt het te druk.
  const ankers = toonLabels && open ? LABEL_ANKERS[fase].filter((anker) => anker.primair || breedte >= 420) : [];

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

  const rootClassName = [celStyles.cel, styles.papierCel, scrollContainer ? styles.volgt : null, vouwt ? styles.vouwt : null, breedte < 420 ? styles.compact : null, open ? styles.open : null, gepauzeerd || stil ? styles.stil : null, className]
    .filter(Boolean)
    .join(" ");

  // Met scrollContainer schrijft useScrollCamera de rig; de stijl hier blijft
  // dan constant, zodat React hem bij een nieuwe stand niet terugzet.
  const rig = rigStijl(scrollContainer ? cameraVoor("overzicht", false) : cameraVoor(fase, open));

  return (
    <div ref={ref} className={rootClassName} data-fase={fase}>
      <div className={styles.licht} aria-hidden="true" />
      <div className={styles.ruimte} role="img" aria-label={`${t(bijschrift)}: ${stand}`}>
        <div className={styles.kijk}>
          <div ref={rigRef} className={styles.rig} style={rig}>
            {/* slagschaduw van de hele cel op de ondergrond */}
            <Vel z={-2} opacity={1} className={styles.celSchaduw} dikte={false}>
              <defs>
                <radialGradient id={id("celschaduw")}>
                  <stop offset="0%" stopColor="#142832" stopOpacity="0.55" />
                  <stop offset="78%" stopColor="#142832" stopOpacity="0.55" />
                  <stop offset="84%" stopColor="#142832" stopOpacity="0.46" />
                  <stop offset="89%" stopColor="#142832" stopOpacity="0.275" />
                  <stop offset="95%" stopColor="#142832" stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#142832" stopOpacity="0" />
                </radialGradient>
              </defs>
              {o.membraanInsnoering ? (
                <>
                  <clipPath id={id("lob-l")}><rect x="-100" y="-100" width="500" height="1000" /></clipPath>
                  <clipPath id={id("lob-r")}><rect x="400" y="-100" width="500" height="1000" /></clipPath>
                  {CEL_SCHADUW.insnoering.map((vorm, i) => (
                    <g key={vorm[0]} clipPath={`url(#${id(i ? "lob-r" : "lob-l")})`}><Ellips vorm={vorm} fill={`url(#${id("celschaduw")})`} /></g>
                  ))}
                </>
              ) : (
                <Ellips vorm={CEL_SCHADUW[o.membraanOvaal ? "ovaal" : "gewoon"][0]} fill={`url(#${id("celschaduw")})`} />
              )}
            </Vel>

            {/* membraan: dik teal vel met de dubbele rand */}
            <Vel z={h(0, "membraan")} opacity={1} className={styles.membraanVel}>
              <path className={styles.membraanBuiten} d={membraanRand} />
            </Vel>

            {/* cytoplasma */}
            <Vel z={dimHoogte(7, "cytosol")} opacity={1} className={styles.cytosolVel} dikte={<path d={membraanVorm} className={styles.cytosol} />}>
              <defs>
                <radialGradient id={id("cyto")} cx="45%" cy="40%" r="62%">
                  <stop offset="0%" stopColor="#fbf4e3" />
                  <stop offset="78%" stopColor="#f0e3c6" />
                  <stop offset="100%" stopColor="#e3cfa6" />
                </radialGradient>
              </defs>
              <path d={membraanVorm} style={{ fill: `url(#${id("cyto")})` }} className={styles.cytosol} />
            </Vel>

            <Vel z={dimHoogte(12, "cytosol")} opacity={Math.max(o.cytoskelet, o.vrij)} className={styles.detailVel} dikte={false}>
              <g className={styles.cytoskelet} style={{ opacity: o.cytoskelet }}>
                {CYTOSKELET}
              </g>
              <g className={styles.vrij} style={{ opacity: o.vrij }}>
                {VRIJE_RIBOSOMEN}
              </g>
              <g className={styles.gladER} style={{ opacity: o.gladER }}>
                {GLAD_ER}
              </g>
            </Vel>

            {/* schaduwen van de organellen op het cytoplasma */}
            <Vel z={dimHoogte(12.5, "cytosol")} opacity={open ? (focus === null || focus === "deling" ? 1 : 0.4) : 0} className={styles.organelSchaduw} dikte={false}>
              <defs>
                <radialGradient id={id("organelschaduw")}>
                  <stop offset="0%" stopColor="#1e2d37" stopOpacity="0.09" />
                  <stop offset="55%" stopColor="#1e2d37" stopOpacity="0.085" />
                  <stop offset="78%" stopColor="#1e2d37" stopOpacity="0.045" />
                  <stop offset="100%" stopColor="#1e2d37" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g style={{ opacity: o.kern }}><Ellips vorm={ORGANEL_SCHADUW.kern} fill={`url(#${id("organelschaduw")})`} /></g>
              <g style={{ opacity: o.ruwER }}><Ellips vorm={ORGANEL_SCHADUW.ruwER} fill={`url(#${id("organelschaduw")})`} /></g>
              <g style={{ opacity: o.golgi }}><Ellips vorm={ORGANEL_SCHADUW.golgi} fill={`url(#${id("organelschaduw")})`} /></g>
              <g style={{ opacity: o.mito }}>
                {mitos.map((transform, i) => (
                  <Ellips key={i} vorm={ORGANEL_SCHADUW.mito} fill={`url(#${id("organelschaduw")})`} style={{ transform }} className={styles.mitoPlaats} />
                ))}
              </g>
              <g style={{ opacity: o.deling3 }}>
                {ORGANEL_SCHADUW.deling3.map((vorm) => <Ellips key={vorm[0]} vorm={vorm} fill={`url(#${id("organelschaduw")})`} />)}
              </g>
            </Vel>

            {/* blaasjes en lysosomen */}
            <Vel z={dimHoogte(18, "cytosol")} opacity={o.blaasjes} className={styles.blaasjesVel}>
              {BLAASJES}
            </Vel>

            {/* ruw ER met ribosomen */}
            <Vel z={dimHoogte(22, "ruwER")} opacity={o.ruwER} className={styles.ruwERVel}>
              {RUW_ER}
            </Vel>

            {/* mitochondriën */}
            <Vel z={dimHoogte(24, "mito")} opacity={o.mito} className={styles.mitoVel}
              dikte={mitos.map((transform, i) => <path key={i} className={`${styles.mitoBuiten} ${styles.mitoPlaats}`} d={T.MITO_BUITEN} style={{ transform }} />)}>
              {mitos.map((transform, i) => (
                <g key={i} className={styles.mitoPlaats} style={{ transform }}>
                  {MITO}
                </g>
              ))}
            </Vel>

            {/* golgi */}
            <Vel z={dimHoogte(26, "golgi")} opacity={o.golgi} className={styles.golgiVel}>
              {GOLGI}
            </Vel>

            {/* kern: buitenste membraan, binnenkant, nucleolus, elk een vel hoger */}
            <Vel z={dimHoogte(28, "kern")} opacity={o.kern} className={styles.kernVel}>
              {KERN_BUITEN}
            </Vel>
            <Vel z={dimHoogte(36, "kern")} opacity={o.kern} className={styles.kernVel} dikte={KERN_BINNEN_RAND}>
              {KERN_BINNEN}
            </Vel>
            <Vel z={dimHoogte(44, "kern")} opacity={o.kern} className={styles.kernVel} dikte={NUCLEOLUS_RAND}>
              {NUCLEOLUS}
            </Vel>

            {/* deling: spoel, chromosomen, twee kernen */}
            <Vel z={h(22, "deling")} opacity={Math.max(o.deling1, o.deling2)} className={styles.spoelVel} dikte={false}>
              <g style={{ opacity: o.deling1 }}>{DELING1_SPOEL}</g>
              <g style={{ opacity: o.deling2 }}>{DELING2_SPOEL}</g>
            </Vel>
            <Vel z={h(28, "deling")} opacity={o.deling3} className={styles.kernVel}>
              {DELING3_KERNEN}
            </Vel>
            <Vel z={h(34, "deling")} opacity={Math.max(o.deling1, o.deling2, o.deling3)} className={styles.chromosoomVel}>
              <g style={{ opacity: o.deling1 }}>{DELING1_CHROMOSOMEN}</g>
              <g style={{ opacity: o.deling2 }}>{DELING2_CHROMOSOMEN}</g>
              <g style={{ opacity: o.deling3 }} className={styles.chromatineDeling}>{DELING3_CHROMATINE}</g>
              <g style={{ opacity: o.deling3 }} className={styles.insnoering}>{DELING3_INSNOERING}</g>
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
          {/* geen handgeschreven standlabel meer: de hoofdstukbalk en het
              kaartje tonen de stand al (rust) */}
          {isDeling(fase) ? (
            <div className={celStyles.kop} aria-hidden="true">
              <span className={celStyles.stempel}>{t(celTekst.vereenvoudigd)}</span>
            </div>
          ) : null}
          {fase === "overzicht" ? <p className={celStyles.bijschrift}>{t(bijschrift)}</p> : null}
        </>
      ) : null}
    </div>
  );
}
