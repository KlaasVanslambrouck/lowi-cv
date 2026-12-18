import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ctaStyles from "@/components/CtaLink.module.css";
import JarvisAsk from "@/components/jarvis/JarvisAsk";
import KerstkamerScene from "@/components/log/kerst/KerstkamerScene";
import Hoofdstukken, { HoofdstukkenKlein } from "@/components/log/proces/Hoofdstukken";
import proces from "@/components/log/proces/Proces.module.css";
import {
  heeftInhoudstafel,
  LOG_INDEX,
  LOG_LABELS,
  LOG_POSTS,
  logPost,
  mailMetOnderwerp,
  sectieId,
  type LogBeeld,
  type LogBlok,
  type LogSlug,
} from "@/content/logPosts";
import { placeholderContent } from "@/content/placeholderContent";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TranslationProvider } from "@/context/TranslationContext";
import { logPostPage } from "@/lib/localizedPages";
import { localizedPath, pageLanguageLinks } from "@/lib/site";
import { logPostGraph } from "@/lib/structuredData";
import type { Language } from "@/types/content";
import { LogKruimel, LogMeta } from "./LogKop";
import styles from "./LogPost.module.css";

// Gedeeld door app/(nl)/log/<slug>/page.tsx en app/(en)/en/log/<slug>/page.tsx.
// Een rustige leespagina: kruimel, kop, lead, secties, een uitnodiging om te
// mailen en een link naar de andere posts. Heeft een post een rondleiding (de
// kerstcase), dan staat bovenaan een papieren scène met de titel en de
// kaartjes, en volgt het verhaal daarna. Een lange post krijgt een
// inhoudstafel (heeftInhoudstafel): ernaast op brede schermen, als plakkende
// regel op smalle. De metadata staat in lib/localizedPages.ts.

interface LogPostRouteProps {
  slug: LogSlug;
  language: Language;
}

// Beelden staan in public/log/. De tekstkolom is 620px; een beeld is 680px
// breed, een breed beeld 960px, en een galerij verdeelt die 960px (op een gsm
// staan de beelden onder elkaar).
const SIZES_KOLOM = "(max-width: 728px) 100vw, 680px";
const SIZES_BREED = "(max-width: 1000px) 100vw, 960px";
const sizesGalerij = (aantal: number) => `(max-width: 760px) 100vw, ${Math.round(960 / aantal)}px`;

function Figuur({ beeld, language, sizes }: { beeld: LogBeeld; language: Language; sizes: string }) {
  return (
    <Image
      className={styles.beeld}
      src={beeld.src}
      width={beeld.breedte}
      height={beeld.hoogte}
      alt={beeld.alt[language]}
      sizes={sizes}
    />
  );
}

/** Eén blok uit een log-sectie. Ook gebruikt door de projectpagina van Oudenaarde 1550. */
export function Blok({ blok, language }: { blok: LogBlok; language: Language }) {
  if (blok.soort === "alinea") return <p className={styles.alinea}>{blok.tekst[language]}</p>;
  if (blok.soort === "beeld") {
    return (
      <figure className={`${styles.figuur} ${blok.breed ? styles.breed : ""}`}>
        <Figuur beeld={blok.beeld} language={language} sizes={blok.breed ? SIZES_BREED : SIZES_KOLOM} />
        {blok.beeld.bijschrift ? <figcaption className={styles.bijschrift}>{blok.beeld.bijschrift[language]}</figcaption> : null}
      </figure>
    );
  }
  if (blok.soort === "beelden") {
    return (
      <figure className={`${styles.figuur} ${styles.breed}`}>
        <div className={styles.galerij} data-aantal={blok.beelden.length}>
          {blok.beelden.map((beeld) => (
            <Figuur key={beeld.src} beeld={beeld} language={language} sizes={sizesGalerij(blok.beelden.length)} />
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
  const metTafel = heeftInhoudstafel(post);
  const hoofdstukken = post.secties.map((sectie) => ({ id: sectieId(sectie), kop: sectie.kop }));
  const logPad = localizedPath(LOG_INDEX.basePath, language);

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
                <div
                  className={
                    metTafel ? proces.verhaal : `${styles.main} ${post.rondleiding ? styles.naScene : ""}`
                  }
                >
                  {metTafel ? <Hoofdstukken hoofdstukken={hoofdstukken} /> : null}

                  <article
                    id="verhaal"
                    className={metTafel ? `${styles.artikel} ${proces.artikel}` : styles.artikel}
                    aria-labelledby="log-titel"
                  >
                    {post.rondleiding ? null : (
                      <header className={styles.kop}>
                        <div className={styles.kopRegel}>
                          <LogKruimel language={language} />
                          <LogMeta post={post} language={language} />
                        </div>
                        <h1 id="log-titel" className={styles.titel}>
                          {post.titel[language]}
                        </h1>
                        <p className={styles.lead}>{post.lead[language]}</p>
                      </header>
                    )}

                    {metTafel ? <HoofdstukkenKlein hoofdstukken={hoofdstukken} /> : null}

                    {post.secties.map((sectie, index) => {
                      const id = sectieId(sectie);
                      return (
                        <section
                          key={id}
                          id={id}
                          className={metTafel ? `${styles.sectie} ${proces.sectie}` : styles.sectie}
                          aria-labelledby={`${id}-kop`}
                        >
                          <h2 id={`${id}-kop`} className={styles.sectieKop}>
                            {metTafel ? (
                              <span className={proces.sectieNummer} aria-hidden="true">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                            ) : null}
                            {sectie.kop[language]}
                          </h2>
                          {sectie.blokken.map((blok, blokIndex) => (
                            <Blok key={blokIndex} blok={blok} language={language} />
                          ))}
                        </section>
                      );
                    })}
                  </article>

                  <aside className={metTafel ? `${styles.slot} ${proces.slot}` : styles.slot} aria-label={LOG_LABELS.ander[language]}>
                    <div className={styles.vraag}>
                      <p>{LOG_LABELS.vraag[language]}</p>
                      <a
                        className={`${ctaStyles.cta} ${ctaStyles.primary}`}
                        href={mailMetOnderwerp(email, post.titel[language], language)}
                      >
                        {LOG_LABELS.mail[language]}
                      </a>
                    </div>

                    {andere.length > 0 ? (
                      <div className={styles.ander}>
                        <div className={styles.anderKop}>
                          <p className={styles.eyebrow}>{LOG_LABELS.ander[language]}</p>
                          <Link className={styles.alle} href={logPad}>
                            {LOG_LABELS.alle[language]} <span aria-hidden="true">→</span>
                          </Link>
                        </div>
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

                    <Link className={styles.terug} href={logPad}>
                      <span aria-hidden="true">←</span> {LOG_LABELS.terug[language]}
                    </Link>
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
