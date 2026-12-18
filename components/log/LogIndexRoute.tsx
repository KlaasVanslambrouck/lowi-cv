import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import JarvisAsk from "@/components/jarvis/JarvisAsk";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { LOG_INDEX, LOG_LABELS, LOG_POSTS } from "@/content/logPosts";
import { placeholderContent } from "@/content/placeholderContent";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TranslationProvider } from "@/context/TranslationContext";
import { logIndexPage } from "@/lib/localizedPages";
import { localizedPath, pageLanguageLinks } from "@/lib/site";
import { logIndexGraph } from "@/lib/structuredData";
import type { Language } from "@/types/content";
import { LogMeta } from "./LogKop";
import styles from "./LogPost.module.css";

// Het logoverzicht (/log en /en/log): dezelfde rustige leespagina als een
// post, met alle open posts uit LOG_POSTS en daarna de gesloten posts. Van
// een gesloten post staat hier enkel de publieke titel en zin
// (content/gesloten/openbaar.ts), met nofollow; bots krijgen er een 404.
// De metadata staat in lib/localizedPages.ts.

export default function LogIndexRoute({ language }: { language: Language }) {
  const { alternatePath } = pageLanguageLinks(logIndexPage(language));
  const { email } = placeholderContent.contact;

  return (
    <>
      <JsonLd graph={logIndexGraph(language)} />
      <TranslationProvider alternatePath={alternatePath}>
        <ThemeProvider>
          <SessionInsightProvider>
            <PortfolioDesign className={styles.page}>
              <SiteHeader labels={placeholderContent.uiLabels} />
              <main id="inhoud" tabIndex={-1}>
                <div className={styles.main}>
                  <section className={styles.artikel} aria-labelledby="log-titel">
                    <header className={styles.kop}>
                      <h1 id="log-titel" className={styles.titel}>
                        {LOG_INDEX.titel[language]}
                      </h1>
                      <p className={styles.lead}>{LOG_INDEX.lead[language]}</p>
                    </header>

                    <ul className={styles.overzicht}>
                      {LOG_POSTS.map((post) => (
                        <li key={post.slug}>
                          <LogMeta post={post} language={language} />
                          <h2 className={styles.overzichtTitel}>
                            <Link className={styles.overzichtLink} href={localizedPath(post.basePath, language)}>
                              {post.titel[language]}
                            </Link>
                          </h2>
                          <p className={styles.overzichtZin}>{post.samenvatting[language]}</p>
                        </li>
                      ))}
                      {GESLOTEN_TEASERS.map((post) => (
                        <li key={post.slug}>
                          <h2 className={styles.overzichtTitel}>
                            <Link
                              className={styles.overzichtLink}
                              href={localizedPath(post.basePath, language)}
                              rel="nofollow"
                              prefetch={false}
                            >
                              {post.titel[language]}
                            </Link>
                          </h2>
                          <p className={styles.overzichtZin}>{post.samenvatting[language]}</p>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <aside className={styles.slot} aria-label={LOG_LABELS.mail[language]}>
                    <div className={styles.vraag}>
                      <p>{LOG_LABELS.vraag[language]}</p>
                      <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={`mailto:${email}`}>
                        {LOG_LABELS.mail[language]}
                      </a>
                    </div>
                  </aside>
                </div>
              </main>
              <SiteFooter current="log" />
              <JarvisAsk />
            </PortfolioDesign>
          </SessionInsightProvider>
        </ThemeProvider>
      </TranslationProvider>
    </>
  );
}
