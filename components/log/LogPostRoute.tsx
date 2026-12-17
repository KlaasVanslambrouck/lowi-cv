import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import { LOG_LABELS, LOG_POSTS, logPost, type LogBlok, type LogSlug } from "@/content/logPosts";
import { placeholderContent } from "@/content/placeholderContent";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TranslationProvider } from "@/context/TranslationContext";
import { logPostPage } from "@/lib/localizedPages";
import { localizedPath, pageLanguageLinks } from "@/lib/site";
import { logPostGraph } from "@/lib/structuredData";
import type { Language } from "@/types/content";
import styles from "./LogPost.module.css";

// Gedeeld door app/(nl)/log/<slug>/page.tsx en app/(en)/en/log/<slug>/page.tsx.
// Een rustige leespagina zonder scène: kop, lead, secties, een uitnodiging om
// te mailen en een link naar de andere post. De metadata staat in
// lib/localizedPages.ts.

interface LogPostRouteProps {
  slug: LogSlug;
  language: Language;
}

function Blok({ blok, language }: { blok: LogBlok; language: Language }) {
  if (blok.soort === "alinea") return <p className={styles.alinea}>{blok.tekst[language]}</p>;
  const Lijst = blok.genummerd ? "ol" : "ul";
  return (
    <Lijst className={styles.lijst}>
      {blok.items.map((item) => (
        <li key={item.nl}>{item[language]}</li>
      ))}
    </Lijst>
  );
}

export default function LogPostRoute({ slug, language }: LogPostRouteProps) {
  const post = logPost(slug);
  const { alternatePath } = pageLanguageLinks(logPostPage(slug, language));
  const andere = LOG_POSTS.filter((candidate) => candidate.slug !== slug);
  const { email } = placeholderContent.contact;

  return (
    <>
      <JsonLd graph={logPostGraph(post.basePath, language, post.titel[language])} />
      <TranslationProvider alternatePath={alternatePath}>
        <ThemeProvider>
          <SessionInsightProvider>
            <PortfolioDesign className={styles.page}>
              <SiteHeader labels={placeholderContent.uiLabels} />
              <main id="inhoud" tabIndex={-1} className={styles.main}>
                <article className={styles.artikel} aria-labelledby="log-titel">
                  <header className={styles.kop}>
                    <p className={styles.eyebrow}>
                      {post.soort[language]}
                    </p>
                    <h1 id="log-titel" className={styles.titel}>
                      {post.titel[language]}
                    </h1>
                    <p className={styles.lead}>{post.lead[language]}</p>
                  </header>

                  {post.secties.map((sectie) => (
                    <section key={sectie.kop.nl} className={styles.sectie}>
                      <h2 className={styles.sectieKop}>{sectie.kop[language]}</h2>
                      {sectie.blokken.map((blok, index) => (
                        <Blok key={index} blok={blok} language={language} />
                      ))}
                    </section>
                  ))}
                </article>

                <aside className={styles.slot} aria-label={LOG_LABELS.ander[language]}>
                  <div className={styles.vraag}>
                    <p>{LOG_LABELS.vraag[language]}</p>
                    <a className={`${ctaStyles.cta} ${ctaStyles.primary}`} href={`mailto:${email}`}>
                      {LOG_LABELS.mail[language]}
                    </a>
                  </div>

                  {andere.length > 0 ? (
                    <div className={styles.ander}>
                      <p className={styles.eyebrow}>{LOG_LABELS.ander[language]}</p>
                      <ul className={styles.anderLijst}>
                        {andere.map((candidate) => (
                          <li key={candidate.slug}>
                            <Link className={styles.anderLink} href={localizedPath(candidate.basePath, language)}>
                              {candidate.titel[language]}
                            </Link>
                            <p className={styles.anderZin}>{candidate.samenvatting[language]}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <Link className={styles.terug} href={localizedPath("/", language)}>
                    {LOG_LABELS.terug[language]}
                  </Link>
                </aside>
              </main>
              <SiteFooter current="log" />
            </PortfolioDesign>
          </SessionInsightProvider>
        </ThemeProvider>
      </TranslationProvider>
    </>
  );
}
