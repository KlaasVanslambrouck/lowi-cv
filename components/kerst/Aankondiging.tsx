import Dekblad from "./Dekblad";
import Diorama from "./Diorama";
import styles from "./Aankondiging.module.css";

// Inhoud van de kerstpagina vóór Kerstmis. Film en spel komen later in de
// plaats van deze component; route en layout blijven dezelfde.
// Servercomponent: enkel slepen en tikken (Orbit) draait in de browser. Alle
// beweging is CSS (geen canvas, geen three.js) en valt weg bij
// prefers-reduced-motion. De schetsboeklaag (fluo, handschrift) knipoogt naar
// de portfolio, maar staat hier los van.

interface AankondigingProps {
  ondertekening: string | null;
}

export default function Aankondiging({ ondertekening }: AankondigingProps) {
  return (
    <main className={styles.scene}>
      <Dekblad />

      <div className={styles.opbouw}>
        <Diorama />

        <article className={styles.kaart}>
          <h1 className={styles.titel}>
            Hier komt <span className={styles.fluo}>iets moois</span>
          </h1>
          <p className={styles.tekst}>
            Je hebt de code gevonden. Binnenkort staat hier onze kerstfilm, en
            daaronder een klein spelletje om zelf te spelen. Kom dan zeker
            terug.
          </p>

          <ul className={styles.blokken}>
            <li className={`${styles.blok} ${styles.links}`}>
              <span className={styles.punaise} aria-hidden="true" />
              <span className={styles.icoon} aria-hidden="true">🎬</span>
              <span className={styles.naam}>Kerstfilm</span>
              <span className={styles.binnenkort}>binnenkort</span>
            </li>
            <li className={`${styles.blok} ${styles.rechts}`}>
              <span className={styles.punaise} aria-hidden="true" />
              <span className={styles.icoon} aria-hidden="true">🎮</span>
              <span className={styles.naam}>Spelletje</span>
              <span className={styles.binnenkort}>binnenkort</span>
            </li>
          </ul>

          {ondertekening ? (
            <p className={styles.ondertekening}>{ondertekening}</p>
          ) : null}
        </article>
      </div>
    </main>
  );
}
