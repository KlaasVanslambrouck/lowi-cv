import type { CSSProperties, ReactNode } from "react";
import Orbit from "./Orbit";
import styles from "./Diorama.module.css";

// Papieren winterkamer in echte CSS-3D: een ronde vloer, een gebogen
// achterwand en rechtopstaande uitknipsels. Bij het laden klappen de
// uitknipsels recht (pop-up); daarna wiegt de kamer zacht heen en weer en
// kan je ze met je vinger een stukje ronddraaien (Orbit). Geen three.js,
// geen afbeeldingen: SVG voor de vormen, CSS voor de ruimte en de beweging.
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
  children,
}: {
  x: number;
  z: number;
  w: number;
  h: number;
  vertraging: number;
  tik?: string;
  children: ReactNode;
}) {
  return (
    <>
      <div
        className={styles.vloerschaduw}
        style={{
          width: u(w * 1.1),
          height: u(w * 0.5),
          transform: `translate3d(${u(x - w * 0.55)}, ${u(-w * 0.25 - 1)}, ${u(z)}) rotateX(90deg)`,
        }}
      />
      <div
        className={styles.uitknip}
        style={
          {
            width: u(w),
            height: u(h),
            transform: `translate3d(${u(x - w / 2)}, ${u(-h)}, ${u(z)})`,
          } as Stijl
        }
      >
        <div
          className={styles.recht}
          style={{ "--op": `${vertraging}ms` } as Stijl}
          data-tik={tik}
        >
          {children}
        </div>
      </div>
    </>
  );
}

// ---------- vormen ----------

function Huisje() {
  const lichtjes = [
    "#ffcf5a",
    "#e8675a",
    "#8fd3a6",
    "#ffcf5a",
    "#e8675a",
    "#8fd3a6",
    "#ffcf5a",
    "#e8675a",
  ];
  return (
    <svg viewBox="0 0 120 100" className={styles.svg}>
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          className={styles.rook}
          style={{ "--rook": `${i * 1.1}s` } as Stijl}
          cx="87"
          cy="10"
          r="4.5"
          fill="#eef0f5"
        />
      ))}
      <rect x="82" y="14" width="10" height="22" fill="#7d533a" />
      <rect x="80" y="12" width="14" height="5" rx="2.5" fill="#f7f5f0" />
      <rect x="10" y="45" width="100" height="55" fill="#a0714f" />
      {[52, 59, 66, 73, 80, 87, 94].map((y) => (
        <path key={y} d={`M10 ${y} H110`} stroke="#80563b" strokeWidth="1.4" />
      ))}
      <path d="M2 48 L60 12 L118 48 Z" fill="#6e4a36" />
      <path
        d="M-1 49 L60 7 L121 49 L113 53 Q99 46 89 52 Q75 45 63 52 Q49 45 37 52 Q21 46 7 53 Z"
        fill="#f7f5f0"
      />
      <rect
        className={styles.raam}
        x="22"
        y="60"
        width="24"
        height="20"
        rx="1.5"
        fill="#ffd27a"
      />
      <path d="M34 60 V80 M22 70 H46" stroke="#6e4a36" strokeWidth="2.4" />
      <rect x="66" y="63" width="17" height="37" rx="2" fill="#5b3b2a" />
      <circle cx="79" cy="83" r="1.4" fill="#ffd27a" />
      {lichtjes.map((kleur, i) => (
        <circle
          key={i}
          className={styles.lichtje}
          style={{ "--lichtje": `${(i % 3) * 0.5}s` } as Stijl}
          cx={14 + i * 13}
          cy={55 + (i % 2) * 1.6}
          r="2.3"
          fill={kleur}
        />
      ))}
    </svg>
  );
}

function Berk() {
  return (
    <svg viewBox="0 0 60 170" className={styles.svg}>
      <g stroke="#f3f0e8" strokeLinecap="round" fill="none">
        <path d="M30 70 L12 38 L8 22" strokeWidth="3" />
        <path d="M30 52 L48 26 L50 12" strokeWidth="3" />
        <path d="M30 96 L50 74" strokeWidth="2.6" />
        <path d="M14 42 L4 36" strokeWidth="2" />
        <path d="M46 30 L56 26" strokeWidth="2" />
      </g>
      <path d="M26 170 L28 10 Q30 2 32 10 L34 170 Z" fill="#f3f0e8" />
      {[
        [29, 40, 4],
        [31, 64, 3],
        [28, 88, 5],
        [31, 120, 4],
        [28, 146, 3],
      ].map(([x, y, w], i) => (
        <rect key={i} x={x} y={y} width={w} height="2" rx="1" fill="#3d3a3f" />
      ))}
      <rect x="25.5" y="104" width="9" height="5" rx="1" fill="#c8584a" />
      <path d="M34 106 L40 112 L36 113 Z" fill="#c8584a" />
    </svg>
  );
}

function Den({
  kleur = "#4f7a5c",
  donker = "#3f664c",
}: {
  kleur?: string;
  donker?: string;
}) {
  // gekartelde lagen, zoals met een schaar geknipt
  const laag = (top: number, bodem: number, half: number, k: string) => {
    const stappen = 6;
    let d = `M50 ${top}`;
    for (let i = 1; i <= stappen; i++)
      d += ` L${50 + (half * i) / stappen} ${top + ((bodem - top) * i) / stappen + (i % 2 ? 4 : 0)}`;
    d += ` L${50 - half} ${bodem}`;
    for (let i = stappen - 1; i >= 1; i--)
      d += ` L${50 - (half * i) / stappen} ${top + ((bodem - top) * i) / stappen + (i % 2 ? 4 : 0)}`;
    return <path d={`${d} Z`} fill={k} />;
  };
  return (
    <svg viewBox="0 0 100 140" className={styles.svg}>
      <rect x="45" y="118" width="10" height="22" fill="#6b4a35" />
      {laag(48, 124, 46, donker)}
      {laag(24, 92, 36, kleur)}
      {laag(2, 58, 25, donker)}
      <path d="M50 2 L58 16 Q50 12 42 16 Z" fill="#f7f5f0" />
      <path
        d="M28 66 Q36 62 42 68 M60 70 Q68 64 76 70"
        stroke="#f7f5f0"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function Sneeuwman() {
  return (
    <svg viewBox="0 0 60 90" className={styles.svg}>
      <path
        d="M14 52 L2 42 M5 45 L2 48 M46 52 L58 40 M55 43 L58 46"
        stroke="#6b4a35"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="70" r="20" fill="#fbfaf6" />
      <circle cx="30" cy="40" r="14" fill="#fbfaf6" />
      <rect x="19" y="21" width="22" height="4" rx="1" fill="#33303a" />
      <rect x="22" y="6" width="16" height="16" rx="1.5" fill="#33303a" />
      <rect x="22" y="17" width="16" height="3" fill="#c8584a" />
      <circle cx="25" cy="37" r="1.7" fill="#33303a" />
      <circle cx="35" cy="37" r="1.7" fill="#33303a" />
      <path d="M30 41 L42 43.5 L30 44.5 Z" fill="#e98a3f" />
      <path d="M17 51 Q30 57 43 51 L43 56 Q30 62 17 56 Z" fill="#f0b233" />
      <path d="M36 55 L41 70 L35 71 L32 56 Z" fill="#f0b233" />
      <circle cx="30" cy="66" r="1.8" fill="#33303a" />
      <circle cx="30" cy="76" r="1.8" fill="#33303a" />
    </svg>
  );
}

function Hertje() {
  return (
    <svg viewBox="0 0 70 70" className={styles.svg}>
      <g fill="#b98a62">
        <ellipse cx="32" cy="40" rx="20" ry="10" />
        <rect x="16" y="44" width="4" height="24" rx="2" />
        <rect x="24" y="46" width="4" height="22" rx="2" />
        <rect x="38" y="46" width="4" height="22" rx="2" />
        <rect x="45" y="44" width="4" height="24" rx="2" />
        <path d="M44 36 L52 18 L58 20 L52 40 Z" />
        <ellipse cx="57" cy="17" rx="8" ry="5.5" />
        <path d="M51 12 L47 9 L52 10 Z" />
      </g>
      <path d="M12 36 L8 33 L12 38 Z" fill="#f3f0e8" />
      <circle cx="58" cy="15.5" r="1.3" fill="#33303a" />
      <circle cx="64.5" cy="18" r="1.6" fill="#c8584a" />
      <g stroke="#7d533a" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M55 12 L52 2 M53.5 7 L49 4 M53 5 L56 1" />
      </g>
      <g fill="#f3f0e8">
        <circle cx="26" cy="36" r="1.3" />
        <circle cx="33" cy="34" r="1.2" />
        <circle cx="38" cy="38" r="1.3" />
      </g>
    </svg>
  );
}

function Pakjes() {
  return (
    <svg viewBox="0 0 50 34" className={styles.svg}>
      <rect x="2" y="12" width="24" height="22" rx="1.5" fill="#c8584a" />
      <rect x="12" y="12" width="4" height="22" fill="#f0b233" />
      <rect x="2" y="20" width="24" height="4" fill="#f0b233" />
      <path
        d="M14 12 C6 3 4 12 14 12 C24 3 22 12 14 12"
        fill="none"
        stroke="#f0b233"
        strokeWidth="2.2"
      />
      <rect x="28" y="20" width="18" height="14" rx="1.5" fill="#7d9a72" />
      <rect x="35" y="20" width="4" height="14" fill="#f7f5f0" />
      <path
        d="M37 20 C31 13 30 20 37 20 C44 13 43 20 37 20"
        fill="none"
        stroke="#f7f5f0"
        strokeWidth="1.8"
      />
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
            <path
              d="M0 -8 L-5 -12 M0 -8 L5 -12 M0 -14 L-3.5 -17 M0 -14 L3.5 -17"
              strokeWidth="1.6"
            />
          </g>
        ))}
      </g>
      <circle r="3.2" fill="#fbfaf6" />
    </svg>
  );
}

// ---------- de kamer ----------

const R = 172; // straal van vloer en wand
const WAND_H = 215;
const SEGMENTEN = Array.from({ length: 11 }, (_, i) => -110 + (i * 220) / 10);
const SEG_B = 2 * R * Math.sin(((220 / 10) * Math.PI) / 360) + 2;

const HANGERS = [
  { x: -110, y: -168, z: 40, draad: 260, schaal: 0.9, wieg: 0 },
  { x: 120, y: -150, z: 20, draad: 240, schaal: 0.75, wieg: 0.8 },
  { x: 40, y: -190, z: 90, draad: 260, schaal: 0.6, wieg: 1.6 },
  { x: -40, y: -128, z: -60, draad: 200, schaal: 0.55, wieg: 2.3 },
];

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
      <div className={styles.camera}>
        <div className={styles.draai}>
          <div className={styles.wereld}>
            {/* vloer: drie schijven geven papierdikte */}
            {[14, 7, 0].map((dy, i) => (
              <div
                key={dy}
                className={`${styles.schijf} ${styles[`schijf${i}`]}`}
                style={{
                  width: u(R * 2),
                  height: u(R * 2),
                  transform: `translate3d(${u(-R)}, ${u(dy - R)}, 0) rotateX(90deg)`,
                }}
              />
            ))}
            {/* warm licht uit het raam op de sneeuw */}
            <div
              className={styles.lichtvlek}
              style={{
                width: u(200),
                height: u(120),
                transform: `translate3d(${u(-150)}, ${u(-61)}, ${u(-20)}) rotateX(90deg)`,
              }}
            />

            {/* gebogen achterwand */}
            {SEGMENTEN.map((hoek, i) => (
              <div
                key={hoek}
                className={styles.wand}
                style={
                  {
                    width: u(SEG_B),
                    height: u(WAND_H),
                    "--licht": `${Math.round(64 + 10 * Math.cos((hoek * Math.PI) / 180))}%`,
                    transform: `translate3d(${u(-SEG_B / 2)}, ${u(-WAND_H)}, 0) rotateY(${hoek}deg) translateZ(${u(-R)})`,
                  } as Stijl
                }
              >
                <svg
                  viewBox="0 0 40 30"
                  preserveAspectRatio="none"
                  className={styles.pegels}
                >
                  <path
                    d={`M0 0 H40 V2 L${34 - (i % 3) * 3} ${16 + (i % 4) * 4} L30 2 L${22 + (i % 2) * 3} ${10 + (i % 3) * 5} L18 2 L${10} ${18 - (i % 3) * 4} L6 2 L0 3 Z`}
                    fill="#fbfaf6"
                  />
                </svg>
                {i === 6 ? (
                  <svg viewBox="0 0 40 40" className={styles.maan}>
                    <circle cx="20" cy="20" r="16" fill="#f6e7c4" />
                    <circle cx="14" cy="15" r="3.4" fill="#e9d6a8" />
                    <circle cx="25" cy="25" r="2.6" fill="#e9d6a8" />
                  </svg>
                ) : null}
                {i === 2 || i === 8 ? (
                  <span className={styles.wandster} />
                ) : null}
              </div>
            ))}

            {/* uitknipsels, van achter naar voor */}
            <Uitknip x={-112} z={-95} w={46} h={150} vertraging={700}>
              <Berk />
            </Uitknip>
            <Uitknip x={112} z={-100} w={44} h={140} vertraging={760}>
              <Berk />
            </Uitknip>
            <Uitknip x={-25} z={-70} w={118} h={98} vertraging={820} tik="huis">
              <Huisje />
            </Uitknip>
            <Uitknip x={70} z={-45} w={56} h={80} vertraging={900}>
              <Den />
            </Uitknip>
            <Uitknip x={135} z={-20} w={48} h={70} vertraging={950}>
              <Den kleur="#5d8a69" donker="#4a7457" />
            </Uitknip>
            <Uitknip x={-120} z={10} w={50} h={50} vertraging={1000} tik="hert">
              <Hertje />
            </Uitknip>
            <Uitknip
              x={62}
              z={30}
              w={46}
              h={68}
              vertraging={1060}
              tik="sneeuwman"
            >
              <Sneeuwman />
            </Uitknip>
            <Uitknip
              x={-30}
              z={70}
              w={44}
              h={30}
              vertraging={1120}
              tik="pakjes"
            >
              <Pakjes />
            </Uitknip>
            <Uitknip x={-150} z={80} w={44} h={64} vertraging={1160}>
              <Den />
            </Uitknip>

            {/* hangende kanten sneeuwvlokjes */}
            {HANGERS.map((h, i) => (
              <div
                key={i}
                className={styles.hanger}
                style={
                  {
                    width: u(44 * h.schaal),
                    height: u(44 * h.schaal),
                    transform: `translate3d(${u(h.x - 22 * h.schaal)}, ${u(h.y)}, ${u(h.z)})`,
                    "--draad": u(h.draad),
                    "--wieg": `${h.wieg}s`,
                  } as Stijl
                }
              >
                <div className={styles.slinger}>
                  <Vlok />
                </div>
              </div>
            ))}

            {/* bordje aan twee touwtjes */}
            <div
              className={styles.bordje}
              style={
                {
                  width: u(120),
                  height: u(40),
                  transform: `translate3d(${u(-60)}, ${u(-205)}, ${u(-120)})`,
                  "--draad": u(120),
                } as Stijl
              }
            >
              Kerst 2026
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
            style={
              {
                "--links": `${v.links}%`,
                "--grootte": u(v.grootte),
                "--duur": `${v.duur}s`,
                "--vertraging": `${v.vertraging}s`,
                "--zwaai": u(v.zwaai),
              } as Stijl
            }
          />
        ))}
      </div>

      <p className={styles.hint} aria-hidden="true">
        sleep om rond te kijken
      </p>
    </Orbit>
  );
}
