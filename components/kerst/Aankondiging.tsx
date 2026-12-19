import Bioscoop, { FilmKnop } from "./Bioscoop";
import Dekblad from "./Dekblad";
import Diorama from "./Diorama";
import Kerstwensen from "./Kerstwensen";
import Gamepad from "./Gamepad";
import styles from "./Aankondiging.module.css";
import k from "./Knoppen.module.css";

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
  /** De lichte versie van de film voor een trage verbinding (film?licht), of null. */
  filmLicht?: string | null;
  /** Het eerste beeld van de film als poster (film?beeld), of null. */
  filmBeeld?: string | null;
  /** Pad naar de digitale kaart (/kerst/<code>/kaart), of null zolang die hier niet ingesteld is. */
  kaart: string | null;
  /** Pad naar de kerstwensen (/kerst/<code>/wens), of null zolang die hier niet aan staan. */
  wensen: string | null;
}

export default function Aankondiging({ ondertekening, spel, film, filmLicht = null, filmBeeld = null, kaart, wensen }: AankondigingProps) {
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
            {film || spel ? (
              <>
                {/* Dezelfde woorden als de open pop-upkaart: wie via de QR komt, krijgt hetzelfde. */}
                <p className={styles.tekst}>
                  {film && spel
                    ? "We maakten een kleine kerstfilm over ons gezin en Wolleke, en een spelletje met Marcel, Maurice en Rudy."
                    : film
                      ? "We maakten een kleine kerstfilm over ons gezin en Wolleke. Het spelletje volgt binnenkort, kom dan zeker terug."
                      : "We maakten een spelletje met Marcel, Maurice en Rudy. Onze kerstfilm volgt binnenkort, kom dan zeker terug."}
                </p>
                <p className={styles.tekst}>Zalig kerstfeest en een warm en gelukkig 2027!</p>
              </>
            ) : (
              <p className={styles.tekst}>
                Binnenkort staat hier onze kerstfilm, en daaronder een klein spelletje om zelf te
                spelen. Kom dan zeker terug.
              </p>
            )}

            {ondertekening ? (
              <p className={styles.ondertekening}>{ondertekening}</p>
            ) : null}

            {film || spel ? (
              <div className={`${k.knoppen} ${styles.knoppen}`}>
                {film ? (
                  <FilmKnop className={k.knop}>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <polygon points="7 4 20 12 7 20 7 4" />
                    </svg>
                    Kijk onze kerstfilm
                  </FilmKnop>
                ) : null}
                {spel ? (
                  // Een gewone link (geen next/link): de route zet een cookie en stuurt door.
                  // Zonder film is het spel de volgende stap (geel), anders de tweede keuze.
                  <a href={spel} className={film ? `${k.knop} ${k.tweede}` : k.knop}>
                    <Gamepad />
                    Speel het spelletje
                  </a>
                ) : null}
              </div>
            ) : null}

            {kaart || wensen ? (
              <div className={`${k.verder} ${styles.verder}`}>
                {kaart ? (
                  <a href={kaart} className={k.link}>
                    Bekijk de pop-upkaart
                  </a>
                ) : null}
                {wensen ? (
                  <a href="#kerstwensen" className={k.link}>
                    Schrijf een kerstwens
                  </a>
                ) : null}
              </div>
            ) : null}
          </article>
        </div>

        {film ? <Bioscoop film={film} licht={filmLicht} beeld={filmBeeld} spel={spel} /> : null}
      </main>
      {wensen ? <Kerstwensen pad={wensen} /> : null}
    </>
  );
}
