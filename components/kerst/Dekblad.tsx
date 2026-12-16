import styles from "./Dekblad.module.css";

// Intro: twee vellen gekleurd papier die bij het laden langs een gescheurde
// rand uit elkaar gaan. Pure CSS; bij reduced motion is het er gewoon niet.

// Een deterministische, onregelmatige scheurlijn (geen Math.random: server en
// browser moeten dezelfde markup maken). y tussen ±4 en ±22 in een vak van 40.
const SCHEUR = Array.from({ length: 81 }, (_, i) => {
  const y = 14 + Math.sin(i * 1.7) * 4 + Math.sin(i * 0.37) * 5 + ((i * 7) % 5);
  return `${(i * 12.5).toFixed(1)} ${y.toFixed(1)}`;
}).join(" L");

// vel erboven: van de bovenrand tot aan de scheur
const BOVEN = `M0 0 H1000 L${SCHEUR.split(" L").reverse().join(" L")} Z`;
// vel eronder: van de scheur tot de onderrand
const ONDER = `M${SCHEUR} V40 H0 Z`;

export default function Dekblad() {
  return (
    <div className={styles.dekblad} aria-hidden="true">
      <div className={`${styles.vel} ${styles.boven}`}>
        <span className={styles.titel}>Kerst 2026</span>
        <svg className={styles.rand} viewBox="0 0 1000 40" preserveAspectRatio="none">
          {/* wit papierhart dat net onder de gekleurde rand uitsteekt */}
          <path d={BOVEN} fill="#f2ede4" transform="translate(0 5)" />
          <path d={BOVEN} fill="currentColor" />
        </svg>
      </div>
      <div className={`${styles.vel} ${styles.onder}`}>
        <svg className={styles.rand} viewBox="0 0 1000 40" preserveAspectRatio="none">
          <path d={ONDER} fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}
