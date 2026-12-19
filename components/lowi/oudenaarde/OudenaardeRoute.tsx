import Link from "next/link";
import JarvisAsk from "@/components/jarvis/JarvisAsk";
import JsonLd from "@/components/JsonLd";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import { Blok } from "@/components/log/LogPostRoute";
import logStyles from "@/components/log/LogPost.module.css";
import Hoofdstukken, { HoofdstukkenKlein } from "@/components/log/proces/Hoofdstukken";
import proces from "@/components/log/proces/Proces.module.css";
import { LOG_LABELS, LOG_LIJST } from "@/content/logPosts";
import { OUDENAARDE_1550 } from "@/content/oudenaarde1550";
import { placeholderContent } from "@/content/placeholderContent";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TranslationProvider } from "@/context/TranslationContext";
import { oudenaardePage } from "@/lib/localizedPages";
import { localizedPath, pageLanguageLinks } from "@/lib/site";
import { oudenaardeGraph } from "@/lib/structuredData";
import type { Language } from "@/types/content";
import StadScene from "./StadScene";
import Vlucht from "./Vlucht";
import styles from "./Oudenaarde.module.css";

// De projectpagina van LOWI over Oudenaarde 1550 (/lowi/oudenaarde-1550):
// bovenaan de papieren stad met kaartjes, dan een korte vlucht die met de
// scroll meeloopt (Vlucht.tsx), daarna het verhaal als leespagina
// met een inhoudstafel. Zelfde typografie en opbouw als de lange posts in de
// log (de kerstcase en de procespost). De wereld zelf staat op
// /lowi/oudenaarde-1550/wereld (rewrite, lib/oudenaardeWereld.ts).

const LABELS = {
  verhaal: { nl: "Het verhaal", en: "The story" },
  wereldKop: { nl: "Zelf rondwandelen?", en: "Walk around yourself?" },
  lowi: { nl: "Terug naar LOWI", en: "Back to LOWI" },
  ander: { nl: "Ook in de log", en: "Also in the log" },
} as const;

export default function OudenaardeRoute({ language }: { language: Language }) {
  const pagina = OUDENAARDE_1550;
  const { alternatePath } = pageLanguageLinks(oudenaardePage(language));
  const { email } = placeholderContent.contact;
  const hoofdstukken = pagina.secties.map((sectie) => ({ id: sectie.id, kop: sectie.kop }));

  return (
    <>
      <JsonLd graph={oudenaardeGraph(language)} />
      <TranslationProvider alternatePath={alternatePath}>
        <ThemeProvider>
          <SessionInsightProvider>
            <PortfolioDesign className={logStyles.page}>
              <SiteHeader labels={placeholderContent.uiLabels} showBeweging />
              <main id="inhoud" tabIndex={-1}>
                <StadScene inhoud={pagina} />

                {/* De vlucht: met de scroll langs de Schelde naar de Markt,
                    en dan over in het verhaal. */}
                <Vlucht inhoud={pagina.vlucht} />

                <div className={`${proces.verhaal} ${styles.naVlucht}`}>
                  <Hoofdstukken hoofdstukken={hoofdstukken} />

                  <article id="verhaal" className={`${logStyles.artikel} ${proces.artikel}`} aria-label={LABELS.verhaal[language]}>
                    <div className={proces.inleiding}>
                      {pagina.inleiding.map((alinea) => (
                        <p key={alinea.nl} className={proces.inleidingAlinea}>
                          {alinea[language]}
                        </p>
                      ))}
                    </div>

                    <dl className={proces.cijfers}>
                      {pagina.cijfers.map((cijfer) => (
                        <div key={cijfer.label.nl}>
                          <dt>{cijfer.label[language]}</dt>
                          <dd>{cijfer.waarde[language]}</dd>
                        </div>
                      ))}
                    </dl>

                    <HoofdstukkenKlein hoofdstukken={hoofdstukken} />

                    {pagina.secties.map((sectie, index) => (
                      <section key={sectie.id} id={sectie.id} className={`${logStyles.sectie} ${proces.sectie}`} aria-labelledby={`${sectie.id}-kop`}>
                        <h2 id={`${sectie.id}-kop`} className={logStyles.sectieKop}>
                          <span className={proces.sectieNummer} aria-hidden="true">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          {sectie.kop[language]}
                        </h2>
                        {sectie.blokken.map((blok, blokIndex) => (
                          <Blok key={blokIndex} blok={blok} language={language} />
                        ))}
                      </section>
                    ))}

                    <div className={styles.naarWereld}>
                      <p className={styles.naarWereldKop}>{LABELS.wereldKop[language]}</p>
                      <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={pagina.wereldPad}>
                        {pagina.wereld.knop[language]} <span aria-hidden="true">→</span>
                      </a>
                      <p className={styles.noot}>{pagina.wereld.noot[language]}</p>
                    </div>
                  </article>

                  <aside className={`${logStyles.slot} ${proces.slot}`} aria-label={LABELS.ander[language]}>
                    <div className={logStyles.vraag}>
                      <p>{LOG_LABELS.vraag[language]}</p>
                      <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={`mailto:${email}`}>
                        {LOG_LABELS.mail[language]}
                      </a>
                    </div>

                    <div className={logStyles.ander}>
                      <p className={logStyles.eyebrow}>{LABELS.ander[language]}</p>
                      <ul className={logStyles.anderLijst}>
                        {LOG_LIJST.map((post) => (
                          <li key={post.slug}>
                            <Link className={logStyles.anderLink} href={localizedPath(post.href, language)}>
                              {post.titel[language]}
                            </Link>
                            <p className={logStyles.anderZin}>{post.samenvatting[language]}</p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link className={logStyles.terug} href={localizedPath("/lowi", language)}>
                      {LABELS.lowi[language]}
                    </Link>
                  </aside>
                </div>
              </main>
              <SiteFooter current="lowi" />
              <JarvisAsk />
            </PortfolioDesign>
          </SessionInsightProvider>
        </ThemeProvider>
      </TranslationProvider>
    </>
  );
}
