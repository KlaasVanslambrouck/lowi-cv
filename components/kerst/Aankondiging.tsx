import Bioscoop, { FilmKnop } from "./Bioscoop";
import Dekblad from "./Dekblad";
import Diorama from "./Diorama";
import Kerstwensen from "./Kerstwensen";
import styles from "./Aankondiging.module.css";

// Inhoud van de kerstpagina. Het spelletje gaat via /kerst/<code>/spel; de film
// opent in de Bioscoop (tik op "kijk nu!" of op het huis). Zonder film of spel
// staat er "binnenkort". Route en layout blijven dezelfde.
// Servercomponent: enkel slepen en tikken (Orbit) draait in de browser. Alle
// beweging is CSS (geen canvas, geen three.js) en valt weg bij
// prefers-reduced-motion. De schetsboeklaag (fluo, handschrift) knipoogt naar
// de portfolio, maar staat hier los van.

interface AankondigingProps {
  ondertekening: string | null;
  /** Pad naar het spel, of null zolang het spel hier niet ingesteld is. */
  spel: string | null;
  /** Pad naar de film (/kerst/<code>/film), of null zolang de film hier niet ingesteld is. */
  film: string | null;
  /** Pad naar de digitale kaart (/kerst/<code>/kaart), of null zolang die hier niet ingesteld is. */
  kaart: string | null;
  /** Pad naar de kerstwensen (/kerst/<code>/wens), of null zolang die hier niet aan staan. */
  wensen: string | null;
}

export default function Aankondiging({ ondertekening, spel, film, kaart, wensen }: AankondigingProps) {
  return (
    <>
      <main className={styles.scene}>
        <Dekblad />

        <div className={styles.opbouw}>
          <Diorama />

          <article className={styles.kaart}>
            <h1 className={styles.titel}>
              Hier {film ? "is" : "komt"} <span className={styles.fluo}>iets moois</span>
            </h1>
            {film && spel ? (
              <p className={styles.tekst}>
                Je hebt de code gevonden. Kijk eerst onze kerstfilm, en help daarna
                Wolleke en haar vrienden om de kleine sok terug aan de platenkast te
                hangen.
              </p>
            ) : film ? (
              <p className={styles.tekst}>
                Je hebt de code gevonden. Kijk hier onze kerstfilm. Het spelletje
                volgt binnenkort, kom dan zeker terug.
              </p>
            ) : spel ? (
              <p className={styles.tekst}>
                Je hebt de code gevonden. Het spelletje staat al klaar: help
                Wolleke en haar vrienden om de kleine sok terug aan de platenkast
                te hangen. Onze kerstfilm volgt binnenkort, kom dan zeker terug.
              </p>
            ) : (
              <p className={styles.tekst}>
                Je hebt de code gevonden. Binnenkort staat hier onze kerstfilm, en
                daaronder een klein spelletje om zelf te spelen. Kom dan zeker
                terug.
              </p>
            )}

            <ul className={styles.blokken}>
              <li className={`${styles.blok} ${styles.links} ${film ? styles.speelbaar : ""}`}>
                <span className={styles.punaise} aria-hidden="true" />
                <span className={styles.icoon} aria-hidden="true">🎬</span>
                <span className={styles.naam}>Kerstfilm</span>
                {film ? (
                  <FilmKnop className={`${styles.speel} ${styles.knop}`} />
                ) : (
                  <span className={styles.binnenkort}>binnenkort</span>
                )}
              </li>
              <li className={`${styles.blok} ${styles.rechts} ${spel ? styles.speelbaar : ""}`}>
                <span className={styles.punaise} aria-hidden="true" />
                <span className={styles.icoon} aria-hidden="true">🎮</span>
                <span className={styles.naam}>Spelletje</span>
                {spel ? (
                  // Een gewone link (geen next/link): de route zet een cookie en stuurt door.
                  <a href={spel} className={styles.speel}>
                    speel nu!
                  </a>
                ) : (
                  <span className={styles.binnenkort}>binnenkort</span>
                )}
              </li>
            </ul>

            {ondertekening ? (
              <p className={styles.ondertekening}>{ondertekening}</p>
            ) : null}

            {kaart || wensen ? (
              <div className={styles.verder}>
                {kaart ? (
                  <a href={kaart} className={styles.naarKaart}>
                    <span aria-hidden="true">{"✉\u00a0"}</span>bekijk de kaart
                  </a>
                ) : null}
                {wensen ? (
                  <a href="#kerstwensen" className={styles.naarKaart}>
                    <span aria-hidden="true">{"✍\ufe0e\u00a0"}</span>schrijf een wens
                  </a>
                ) : null}
              </div>
            ) : null}
          </article>
        </div>

        {film ? <Bioscoop film={film} spel={spel} /> : null}
      </main>
      {wensen ? <Kerstwensen pad={wensen} /> : null}
    </>
  );
}
