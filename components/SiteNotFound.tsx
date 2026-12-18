import Link from "next/link";
import PortfolioDesign from "@/components/PortfolioDesign";
import { StatusKaart, StatusKop } from "@/components/SiteStatus";
import { NOT_FOUND_SCRIPT } from "@/components/themeScript";
import { siteChrome } from "@/content/siteChrome";
import { localizedPath } from "@/lib/site";
import type { Language } from "@/types/content";
import cta from "@/components/CtaLink.module.css";
import styles from "@/styles/siteStatus.module.css";

// Inhoud van de site-404. Gedeeld door app/global-not-found.tsx en door
// de not-found van de verborgen route (die bij een verkeerde sleutel exact
// dezelfde 404 moet tonen als elke onbekende URL). Geen props, geen
// providers: werkt in een gewone <div>.
//
// De 404 kent zijn taal niet op de server. Beide taalblokken staan in de
// HTML (elk met lang), Nederlands is standaard zichtbaar. Het inline script
// zet onder /en de taal, het zichtbare blok en de titel, en in elke taal het
// thema (zelfde bron als RootDocument: components/themeScript.ts).
export const NOT_FOUND_TITLE = "Pagina niet gevonden | Klaas Vanslambrouck";

const COPY = {
  nl: {
    titel: "Deze pagina bestaat niet.",
    tekst: "Misschien is ze verplaatst, of zit er een tikfout in de link. Hieronder vind je de weg terug.",
    home: "Naar de start",
    werk: "Werk",
    mail: "Mail me:",
    lijst: "Alle pagina's:",
    agents: "Voor AI-agents:",
  },
  en: {
    titel: "This page does not exist.",
    tekst: "It may have moved, or the link may contain a typo. Below you will find the way back.",
    home: "Back to start",
    werk: "Work",
    mail: "Email me:",
    lijst: "All pages:",
    agents: "For AI agents:",
  },
} satisfies Record<Language, Record<string, string>>;

function Blok({ language }: { language: Language }) {
  const copy = COPY[language];
  const uitwegen: { href: `/${string}`; label: string }[] = [
    { href: "/#werk", label: copy.werk },
    { href: "/nidus", label: "Nidus" },
    { href: "/lowi", label: "LOWI" },
    { href: "/log", label: "Log" },
    { href: "/#cv", label: "CV" },
  ];

  return (
    <div className={styles.taal} data-blok={language} lang={language}>
      <StatusKop language={language} />
      <StatusKaart titleId={`not-found-title-${language}`} eyebrow="404" titel={copy.titel} tekst={copy.tekst}>
        <div className={styles.acties}>
          <Link className={`${cta.cta} ${cta.primary}`} href={localizedPath("/", language)}>
            {copy.home}
          </Link>
        </div>
        <nav className={styles.uitwegen} aria-label={language === "nl" ? "Uitwegen" : "Ways out"}>
          {uitwegen.map((uitweg) => (
            <Link key={uitweg.href} className={styles.link} href={localizedPath(uitweg.href, language)}>
              {uitweg.label}
            </Link>
          ))}
        </nav>
        <p className={styles.tekst}>
          {copy.mail}{" "}
          <a className={styles.link} href={`mailto:${siteChrome.email}`}>
            {siteChrome.email}
          </a>
        </p>
        {/* Voor crawlers en agents: waar de volledige lijst staat. Gewone
            <a>'s: het zijn bestanden, geen pagina's van de app. */}
        <p className={styles.meta}>
          {copy.lijst} <a href="/sitemap.xml">sitemap.xml</a> · {copy.agents} <a href="/llms.txt">llms.txt</a>
        </p>
      </StatusKaart>
    </div>
  );
}

export default function SiteNotFound() {
  return (
    <PortfolioDesign className={styles.pagina}>
      <script dangerouslySetInnerHTML={{ __html: NOT_FOUND_SCRIPT }} />
      <Blok language="nl" />
      <Blok language="en" />
    </PortfolioDesign>
  );
}
