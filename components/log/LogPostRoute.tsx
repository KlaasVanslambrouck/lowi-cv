import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import KerstkamerScene from "@/components/log/kerst/KerstkamerScene";
import { LOG_LABELS, LOG_POSTS, logPost, type LogBeeld, type LogBlok, type LogSlug } from "@/content/logPosts";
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
// Een rustige leespagina: kop, lead, secties, een uitnodiging om te mailen en
// een link naar de andere posts. Heeft een post een rondleiding (de
// kerstcase), dan staat bovenaan een papieren scène met de titel en de
// kaartjes, en volgt het verhaal daarna. De metadata staat in
// lib/localizedPages.ts.

interface LogPostRouteProps {
  slug: LogSlug;
  language: Language;
}

// Beelden staan in public/log/; de kolom is 680px, brede beelden 960px.
function Figuur({ beeld, language, breed = false }: { beeld: LogBeeld; language: Language; breed?: boolean }) {
  return (
    <Image
      className={styles.beeld}
      src={beeld.src}
      width={beeld.breedte}
      height={beeld.hoogte}
      alt={beeld.alt[language]}
      sizes={breed ? "(max-width: 1000px) 100vw, 960px" : "(max-width: 728px) 100vw, 680px"}
    />
  );
}

/** Eén blok uit een log-sectie. Ook gebruikt door de projectpagina van Oudenaarde 1550. */
export function Blok({ blok, language }: { blok: LogBlok; language: Language }) {
  if (blok.soort === "alinea") return <p className={styles.alinea}>{blok.tekst[language]}</p>;
  if (blok.soort === "beeld") {
    return (
      <figure className={`${styles.figuur} ${blok.breed ? styles.breed : ""}`}>
        <Figuur beeld={blok.beeld} language={language} breed={blok.breed} />
        {blok.beeld.bijschrift ? <figcaption className={styles.bijschrift}>{blok.beeld.bijschrift[language]}</figcaption> : null}
      </figure>
    );
  }
  if (blok.soort === "beelden") {
    return (
      <figure className={`${styles.figuur} ${styles.breed}`}>
        <div className={styles.galerij} data-aantal={blok.beelden.length}>
          {blok.beelden.map((beeld) => (
            <Figuur key={beeld.src} beeld={beeld} language={language} breed />
          ))}
        </div>
        {blok.bijschrift ? <figcaption className={styles.bijschrift}>{blok.bijschrift[language]}</figcaption> : null}
      </figure>
    );
  }
  if (blok.soort === "citaat") {
    return (
      <figure className={styles.citaat}>
        <blockquote>
          <p>{blok.tekst[language]}</p>
        </blockquote>
        <figcaption className={styles.bijschrift}>{blok.bron[language]}</figcaption>
      </figure>
    );
  }
  if (blok.soort === "cijfers") {
    return (
      <dl className={styles.cijfers}>
        {blok.items.map((item) => (
          <div key={item.label.nl}>
            <dt>{item.label[language]}</dt>
            <dd>{item.waarde[language]}</dd>
          </div>
        ))}
      </dl>
    );
  }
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
              <SiteHeader labels={placeholderContent.uiLabels} showBeweging={Boolean(post.rondleiding)} />
              <main id="inhoud" tabIndex={-1}>
                {post.rondleiding ? <KerstkamerScene post={post} /> : null}
                <div className={`${styles.main} ${post.rondleiding ? styles.naScene : ""}`}>
                <article id="verhaal" className={styles.artikel} aria-labelledby="log-titel">
                  {post.rondleiding ? null : (
                    <header className={styles.kop}>
                      <p className={styles.eyebrow}>
                        {post.soort[language]}
                      </p>
                      <h1 id="log-titel" className={styles.titel}>
                        {post.titel[language]}
                      </h1>
                      <p className={styles.lead}>{post.lead[language]}</p>
                    </header>
                  )}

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
                </div>
              </main>
              <SiteFooter current="log" />
            </PortfolioDesign>
          </SessionInsightProvider>
        </ThemeProvider>
      </TranslationProvider>
    </>
  );
}
