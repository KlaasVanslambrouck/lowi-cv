import Link from "next/link";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import { geslotenTeaser, type GeslotenSlug } from "@/content/gesloten/openbaar";
import type { GeslotenBlok, GeslotenPost } from "@/content/gesloten/types";
import { LOG_INDEX, LOG_LABELS, LOG_POSTS, mailMetOnderwerp } from "@/content/logPosts";
import { placeholderContent } from "@/content/placeholderContent";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TranslationProvider } from "@/context/TranslationContext";
import { localizedPath, pageLanguageLinks } from "@/lib/site";
import type { Language } from "@/types/content";
import logStyles from "@/components/log/LogPost.module.css";
import Figuur from "./Figuren";
import Hoofdstukken, { HoofdstukkenKlein } from "./Hoofdstukken";
import ProcesScene from "./ProcesScene";
import styles from "./Proces.module.css";

// Een gesloten log-post (content/gesloten): bovenaan de papieren werkplaats
// met kaartjes, daarna het verhaal als leespagina met papieren schema's.
// Zelfde typografie en slot als de gewone log (components/log/LogPostRoute).
// Bewust zonder JSON-LD, Markdown-variant, Jarvis of vermelding in sitemap en
// llms.txt: deze pagina is enkel voor mensen (proxy.ts, app/robots.ts).

function Blok({ blok, language }: { blok: GeslotenBlok; language: Language }) {
  switch (blok.soort) {
    case "alinea":
      return <p className={logStyles.alinea}>{blok.tekst[language]}</p>;
    case "lijst": {
      const Lijst = blok.genummerd ? "ol" : "ul";
      return (
        <Lijst className={logStyles.lijst}>
          {blok.items.map((item) => (
            <li key={item.nl}>{item[language]}</li>
          ))}
        </Lijst>
      );
    }
    case "citaat":
      return (
        <blockquote className={styles.citaat}>
          <p>{blok.tekst[language]}</p>
        </blockquote>
      );
    case "kaartjes":
      return (
        <ul className={styles.kaartjes}>
          {blok.items.map((item, index) => (
            <li key={item.kop.nl} className={styles.kaartje}>
              <span className={styles.kaartjeNummer} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.kaartjeKop}>{item.kop[language]}</h3>
              <p className={styles.kaartjeTekst}>{item.tekst[language]}</p>
            </li>
          ))}
        </ul>
      );
    case "figuur": {
      const { soort: _soort, ...figuur } = blok;
      void _soort;
      return <Figuur figuur={figuur} />;
    }
  }
}

export default function ProcesRoute({ slug, post, language }: { slug: GeslotenSlug; post: GeslotenPost; language: Language }) {
  const { basePath, titel } = geslotenTeaser(slug);
  const logPad = localizedPath(LOG_INDEX.basePath, language);
  const { alternatePath } = pageLanguageLinks({ basePath, language });
  const { email } = placeholderContent.contact;
  const hoofdstukken = post.secties.map((sectie) => ({ id: sectie.id, kop: sectie.kop }));

  return (
    <TranslationProvider alternatePath={alternatePath}>
      <ThemeProvider>
        <SessionInsightProvider>
          <PortfolioDesign className={logStyles.page}>
            <SiteHeader labels={placeholderContent.uiLabels} showBeweging />
            <main id="inhoud" tabIndex={-1}>
              <ProcesScene inhoud={{ soort: post.soort, titel: post.titel, lead: post.lead, scene: post.scene }} />

              <div className={styles.verhaal}>
                <Hoofdstukken hoofdstukken={hoofdstukken} />

                <article id="verhaal" className={`${logStyles.artikel} ${styles.artikel}`} aria-label={language === "nl" ? "Het verhaal" : "The story"}>
                  <div className={styles.inleiding}>
                    {post.inleiding.map((alinea) => (
                      <p key={alinea.nl} className={styles.inleidingAlinea}>
                        {alinea[language]}
                      </p>
                    ))}
                  </div>

                  <dl className={styles.cijfers}>
                    {post.cijfers.map((cijfer) => (
                      <div key={cijfer.label.nl}>
                        <dt>{cijfer.label[language]}</dt>
                        <dd>{cijfer.waarde[language]}</dd>
                      </div>
                    ))}
                  </dl>

                  <HoofdstukkenKlein hoofdstukken={hoofdstukken} />

                  {post.secties.map((sectie, index) => (
                    <section key={sectie.id} id={sectie.id} className={`${logStyles.sectie} ${styles.sectie}`} aria-labelledby={`${sectie.id}-kop`}>
                      <h2 id={`${sectie.id}-kop`} className={logStyles.sectieKop}>
                        <span className={styles.sectieNummer} aria-hidden="true">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {sectie.kop[language]}
                      </h2>
                      {sectie.blokken.map((blok, blokIndex) => (
                        <Blok key={blokIndex} blok={blok} language={language} />
                      ))}
                    </section>
                  ))}
                </article>

                <aside className={`${logStyles.slot} ${styles.slot}`} aria-label={LOG_LABELS.ander[language]}>
                  <div className={logStyles.vraag}>
                    <p>{LOG_LABELS.vraag[language]}</p>
                    <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={mailMetOnderwerp(email, titel[language], language)}>
                      {LOG_LABELS.mail[language]}
                    </a>
                  </div>

                  <div className={logStyles.ander}>
                    <div className={logStyles.anderKop}>
                      <p className={logStyles.eyebrow}>{LOG_LABELS.ander[language]}</p>
                      <Link className={logStyles.alle} href={logPad}>
                        {LOG_LABELS.alle[language]} <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                    <ul className={logStyles.anderLijst}>
                      {LOG_POSTS.map((ander) => (
                        <li key={ander.slug}>
                          <Link className={logStyles.anderLink} href={localizedPath(ander.basePath, language)}>
                            {ander.titel[language]}
                          </Link>
                          <p className={logStyles.anderZin}>{ander.samenvatting[language]}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link className={logStyles.terug} href={logPad}>
                    <span aria-hidden="true">←</span> {LOG_LABELS.terug[language]}
                  </Link>
                </aside>
              </div>
            </main>
            <SiteFooter current="log" />
          </PortfolioDesign>
        </SessionInsightProvider>
      </ThemeProvider>
    </TranslationProvider>
  );
}
