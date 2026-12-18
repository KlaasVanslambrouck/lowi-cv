"use client";

import { useContext, useEffect, type MouseEvent } from "react";
import { TranslationContext } from "@/context/TranslationContext";
import { useLanguage } from "@/hooks/useLanguage";
import { useAnalyticsSession } from "@/hooks/useAnalyticsSession";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { otherLanguage } from "@/lib/site";
import type { Language } from "@/types/content";
import styles from "@/styles/siteChrome.module.css";

const NAAM: Record<Language, { kort: string; lang: string }> = {
  nl: { kort: "NL", lang: "Nederlandse versie" },
  en: { kort: "EN", lang: "English version" },
};

// Leesplek over de taalwissel heen. De wissel is een volledige page load
// (elke taal heeft een eigen root layout), dus de scrollstand gaat verloren.
// - Staat er een sectie met een id in beeld, dan gaat dat id als hash mee:
//   sectie-id's zijn in beide talen gelijk (ook goed voor een nieuw tabblad).
// - sessionStorage onthoudt daarnaast de kop waar de bezoeker las (de
//   hoeveelste kop van de pagina, en hoe ver die van de bovenrand stond). De
//   twee talen hebben dezelfde opbouw, dus dezelfde kop staat na de wissel op
//   dezelfde plek. Klopt het aantal koppen niet, dan telt de fractie van de
//   pagina.
const LEESPLEK = "cv-leesplek";
const SECTIES = "[id][data-section-id], section[id], article[id]";
const KOPPEN = "main :is(h1, h2, h3, h4)";

interface Leesplek {
  pad: string;
  kop: number;
  koppen: number;
  afstand: number;
  fractie: number;
}

// Eén keer per page load gelezen (de knop staat twee keer op de pagina: in de
// header en in het menu). undefined = nog niet gelezen.
let bewaardeLeesplek: Leesplek | null | undefined;

function sectieInBeeld(): string | null {
  // de leeslijn: een derde van het scherm, onder de plakkende header
  const lijn = window.innerHeight / 3;
  let gevonden: string | null = null;
  for (const el of document.querySelectorAll<HTMLElement>(SECTIES)) {
    const vak = el.getBoundingClientRect();
    if (vak.height === 0) continue;
    if (vak.top <= lijn && vak.bottom > lijn) gevonden = el.id;
  }
  return gevonden;
}

function zichtbareKoppen(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(KOPPEN)].filter((kop) => kop.getClientRects().length > 0);
}

function meetLeesplek(pad: string): Leesplek {
  const koppen = zichtbareKoppen();
  const lijn = window.innerHeight / 2;
  let kop = -1;
  koppen.forEach((el, i) => {
    if (el.getBoundingClientRect().top <= lijn) kop = i;
  });
  const hoogte = document.documentElement.scrollHeight - window.innerHeight;
  return {
    pad,
    kop,
    koppen: koppen.length,
    afstand: kop >= 0 ? koppen[kop].getBoundingClientRect().top : 0,
    fractie: hoogte > 0 ? window.scrollY / hoogte : 0,
  };
}

function leesLeesplek(): Leesplek | null {
  try {
    const ruw = window.sessionStorage.getItem(LEESPLEK);
    window.sessionStorage.removeItem(LEESPLEK);
    const plek = ruw ? (JSON.parse(ruw) as Partial<Leesplek>) : null;
    if (!plek || typeof plek.pad !== "string" || typeof plek.fractie !== "number") return null;
    return { pad: plek.pad, kop: plek.kop ?? -1, koppen: plek.koppen ?? 0, afstand: plek.afstand ?? 0, fractie: plek.fractie };
  } catch {
    return null;
  }
}

function zetLeesplek(plek: Leesplek) {
  const koppen = zichtbareKoppen();
  const kop = plek.kop >= 0 && koppen.length === plek.koppen ? koppen[plek.kop] : null;
  if (kop) {
    window.scrollTo({ top: window.scrollY + kop.getBoundingClientRect().top - plek.afstand, behavior: "instant" });
  } else if (!window.location.hash) {
    const hoogte = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: hoogte * plek.fractie, behavior: "instant" });
  }
}

// Link naar dezelfde pagina in de andere taal. Het doel komt uit
// TranslationContext, dus uit dezelfde bron als de hreflang-links.
// De huidige taal staat erbij als stand (aria-current), de andere taal is de
// eigenlijke link: de naam begint met de zichtbare tekst (WCAG 2.5.3).
export default function LanguageToggle() {
  const { language } = useLanguage();
  const alternatePath = useContext(TranslationContext);
  const sessionId = useAnalyticsSession();

  // Na een wissel: de bewaarde leesplek terugzetten.
  useEffect(() => {
    if (bewaardeLeesplek === undefined) bewaardeLeesplek = leesLeesplek();
    const plek = bewaardeLeesplek;
    if (!plek || plek.pad !== window.location.pathname) return;
    const zet = () => zetLeesplek(plek);
    zet();
    // De pagina groeit nog even na de hydratie (scènes, beelden): bijsturen
    // tot ze stilstaat of tot de bezoeker zelf iets doet.
    const groei = new ResizeObserver(zet);
    groei.observe(document.body);
    // nog eens na de sprong naar de hash, die de browser zelf doet
    const naHash = window.setTimeout(zet, 350);
    const los = () => {
      groei.disconnect();
      window.clearTimeout(naHash);
      window.clearTimeout(timer);
      window.removeEventListener("wheel", klaar);
      window.removeEventListener("touchstart", klaar);
      window.removeEventListener("keydown", klaar);
    };
    const klaar = () => {
      bewaardeLeesplek = null;
      los();
    };
    const timer = window.setTimeout(klaar, 2500);
    window.addEventListener("wheel", klaar, { passive: true });
    window.addEventListener("touchstart", klaar, { passive: true });
    window.addEventListener("keydown", klaar);
    return los;
  }, []);

  // Geen vertaling (NL-only routes zoals /beheer/*): geen knop.
  if (alternatePath === null) return null;

  const nextLanguage = otherLanguage(language);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // De hash gaat op de link zelf, zodat ook "open in nieuw tabblad" klopt.
    const id = window.scrollY > 40 ? sectieInBeeld() : null;
    event.currentTarget.setAttribute("href", id ? `${alternatePath}#${id}` : alternatePath ?? "");
    if (window.scrollY > 40 && alternatePath) {
      try {
        window.sessionStorage.setItem(LEESPLEK, JSON.stringify(meetLeesplek(alternatePath)));
      } catch {
        // geen sessionStorage: de hash of het begin van de pagina
      }
    }

    if (!sessionId) return;

    // Beacon: de page load die volgt mag het verzoek niet afbreken.
    trackEvent(
      {
        sessionId,
        eventType: "interaction",
        eventData: { interactionId: "language_toggle", value: nextLanguage },
      },
      { preferBeacon: true },
    );
  }

  const huidig = (
    <span className={`${styles.segOption} ${styles.segOptionActive}`} aria-current="true">
      {NAAM[language].kort}
    </span>
  );
  // Gewone <a>: de andere taal is een ander document (eigen root layout).
  const ander = (
    <a
      className={styles.segOption}
      href={alternatePath}
      hrefLang={nextLanguage}
      lang={nextLanguage}
      onClick={handleClick}
    >
      {NAAM[nextLanguage].kort}
      <span className={styles.srOnly}> {NAAM[nextLanguage].lang}</span>
    </a>
  );

  return (
    <div className={styles.seg} role="group" aria-label={language === "nl" ? "Taal" : "Language"}>
      {language === "nl" ? huidig : ander}
      {language === "nl" ? ander : huidig}
    </div>
  );
}
