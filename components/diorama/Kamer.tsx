import type { ReactNode } from "react";
import { r2, u, type Stijl } from "./maat";
import styles from "./Diorama.module.css";

// Ruimtelijke bouwstenen van een papieren diorama. Allemaal servervriendelijk
// (geen hooks); ze worden in een preserve-3d-rig gezet (Poppenhuis, Dorp). Coördinaten in u:
// x naar rechts, z naar de kijker (negatief = achteraan), hoogte omhoog.

/**
 * Groep objecten die samen uit focus kunnen gaan (luchtperspectief): met
 * `vaag` worden ze lichter, zodat enkel de plek van het huidige kaartje
 * scherp staat. Zet enkel een CSS-variabele; de bladeren lezen ze (opacity
 * op een preserve-3d-groep zou de ruimte plat maken).
 */
export function Regio({ vaag = false, children }: { vaag?: boolean; children: ReactNode }) {
  return (
    <div className={styles.regio} data-vaag={vaag} style={{ "--vaag": vaag ? 1 : 0 } as Stijl}>
      {children}
    </div>
  );
}

/** Ronde vloer met papierdikte (drie schijven). */
export function Vloer({ r, dikte = 14, children }: { r: number; dikte?: number; children?: ReactNode }) {
  return (
    <>
      {[dikte, dikte / 2, 0].map((dy, i) => (
        <div
          key={i}
          className={`${styles.schijf} ${styles[`schijf${i}`]}`}
          style={{ width: u(r * 2), height: u(r * 2), transform: `translate3d(${u(-r)}, ${u(dy - r)}, 0) rotateX(90deg)` }}
        >
          {i === 2 ? children : null}
        </div>
      ))}
    </>
  );
}

/**
 * Gebogen achterwand van segmenten. `inhoud(i, hoek)` tekent per segment iets
 * (sterren, ruitjes...). Bereik in graden, gecentreerd achteraan.
 */
export function Wand({
  r,
  h,
  bereik = 220,
  segmenten = 11,
  inhoud,
}: {
  r: number;
  h: number;
  bereik?: number;
  segmenten?: number;
  inhoud?: (i: number, hoek: number) => ReactNode;
}) {
  const stap = bereik / (segmenten - 1);
  const breed = r2(2 * r * Math.sin(((bereik / segmenten) * Math.PI) / 360) + 4);
  return (
    <>
      {Array.from({ length: segmenten }, (_, i) => {
        const hoek = -bereik / 2 + i * stap;
        return (
          <div
            key={i}
            className={styles.wand}
            style={{
              width: u(breed),
              height: u(h),
              "--schaduw": (0.14 * (1 - Math.cos((hoek * Math.PI) / 180))).toFixed(3),
              transform: `translate3d(${u(-breed / 2)}, ${u(-h)}, 0) rotateY(${hoek}deg) translateZ(${u(-r)})`,
            } as Stijl}
          >
            {inhoud ? inhoud(i, hoek) : null}
          </div>
        );
      })}
    </>
  );
}

/** Een ster op de wand (enkel zichtbaar 's nachts). Posities in %. */
export function WandSter({ links, boven, grootte = 4 }: { links: number; boven: number; grootte?: number }) {
  return <span className={styles.wandster} style={{ left: `${links}%`, top: `${boven}%`, width: `${grootte}%` }} />;
}

/** Een rechtopstaand uitknipsel op vloerpositie (x, z), met schaduw. */
export function Uitknip({
  x,
  z,
  w,
  h,
  y = 0,
  tik,
  beweging,
  schaduw = true,
  draai = 0,
  children,
}: {
  x: number;
  z: number;
  w: number;
  h: number;
  /** hoogte boven de vloer (bv. op een tafel) */
  y?: number;
  /** naam voor tikken (data-tik) */
  tik?: string;
  beweging?: "hup" | "wiebel";
  schaduw?: boolean;
  /** draai rond de verticale as, in graden */
  draai?: number;
  children: ReactNode;
}) {
  return (
    <>
      {schaduw && y === 0 ? (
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
        style={{
          width: u(w),
          height: u(h),
          transform: `translate3d(${u(x - w / 2)}, ${u(-h - y)}, ${u(z)})${draai ? ` rotateY(${draai}deg)` : ""}`,
        }}
      >
        <div className={styles.recht} data-tik={tik} data-beweging={beweging}>
          {children}
        </div>
      </div>
    </>
  );
}

/** Een plat stuk op de vloer (pad, vlek, tapijt), middelpunt op (x, z). */
export function OpDeVloer({
  x,
  z,
  w,
  d,
  draai = 0,
  className,
  children,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  draai?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`${styles.vlak} ${className ?? ""}`}
      style={{
        width: u(w),
        height: u(d),
        transform: `translate3d(${u(x - w / 2)}, ${u(-d / 2 - 0.6)}, ${u(z)}) rotateX(90deg) rotateZ(${draai}deg)`,
      }}
    >
      {children}
    </div>
  );
}

/** Warme lichtvlek op de vloer (enkel 's nachts zichtbaar). */
export function Gloed({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return <OpDeVloer x={x} z={z} w={w} d={d} className={styles.gloed} />;
}

/** Handgeschreven tekst in de ruimte (niet aanklikbaar), bv. een jaartal. */
export function RuimteTekst({
  x,
  z,
  y,
  kleur,
  grootte,
  children,
}: {
  x: number;
  z: number;
  y: number;
  kleur?: string;
  grootte?: number;
  children: ReactNode;
}) {
  return (
    <div className={styles.ruimte} style={{ transform: `translate3d(${u(x)}, ${u(-y)}, ${u(z + 0.5)})` }}>
      <div
        className={styles.ruimtetekst}
        style={{ ...(kleur ? { color: kleur } : {}), ...(grootte ? { fontSize: `max(11px, ${u(grootte)})` } : {}) }}
      >
        {children}
      </div>
    </div>
  );
}

export { styles as dioramaStijl };
