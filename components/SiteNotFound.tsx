import Link from "next/link";
import styles from "@/styles/cv.module.css";

// Inhoud van de site-404. Gedeeld door app/global-not-found.tsx en door
// de not-found van de verborgen route (die bij een verkeerde sleutel exact
// dezelfde 404 moet tonen als elke onbekende URL).
export const NOT_FOUND_TITLE = "Pagina niet gevonden | Klaas Vanslambrouck";

export default function SiteNotFound() {
  return (
    <main className={styles.errorPage}>
      <section className={styles.errorPanel} aria-labelledby="not-found-title">
        <p className={styles.errorEyebrow}>lowi / cv · 404</p>
        <h1 id="not-found-title" className={styles.errorTitle}>
          Deze pagina bestaat niet.
        </h1>
        <p className={styles.errorCopy}>
          Misschien is de pagina verplaatst, of zit er een tikfout in de
          link. Dit is de website van Klaas Vanslambrouck: cv, loopbaan en
          projecten.
        </p>
        <p className={styles.errorCopy} lang="en">
          This page does not exist. It may have moved, or the link may
          contain a typo.
        </p>
        <div className={styles.errorActions}>
          <Link className={styles.errorLink} href="/">
            Naar start
          </Link>
          <Link className={styles.errorLink} href="/en" lang="en">
            English version
          </Link>
        </div>
        {/* Voor crawlers en agents: waar de volledige lijst staat. Gewone
            <a>'s: het zijn bestanden, geen pagina's van de app. */}
        <p className={styles.errorMeta} lang="en">
          All pages: <a href="/sitemap.xml">sitemap.xml</a> · For AI
          agents: <a href="/llms.txt">llms.txt</a>
        </p>
      </section>
    </main>
  );
}
