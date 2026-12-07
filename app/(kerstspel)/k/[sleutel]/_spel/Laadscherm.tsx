import styles from "./spel.module.css";

// Laadscherm zonder tekst: een sokje dat zich van onder naar boven vult.
export default function Laadscherm({ voortgang, klaar }: { voortgang: number; klaar: boolean }) {
  const vulling = 56 - 56 * Math.min(1, Math.max(0, voortgang));
  const sok = "M16 4H32V28C32 32 30 34 27 36L14 44C10 47 5 46 4 41C3 37 5 34 8 32L16 27Z";
  return (
    <div className={`${styles.laden} ${klaar ? styles.verdwijn : ""}`} aria-hidden={klaar}>
      <svg viewBox="0 0 48 56" className={styles.sok} role="img" aria-label="laden">
        <defs>
          <clipPath id="sok-vorm">
            <path d={sok} />
          </clipPath>
        </defs>
        <path d={sok} fill="#1b2236" />
        <g clipPath="url(#sok-vorm)">
          <rect x="0" y={vulling} width="48" height="56" fill="#e5484d" />
          <rect x="14" y="4" width="20" height="7" fill="#f4f1ea" />
        </g>
        <path d={sok} fill="none" stroke="#c9d2e6" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
