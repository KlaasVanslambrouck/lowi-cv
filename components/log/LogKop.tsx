import Link from "next/link";
import { LOG_INDEX, LOG_LABELS, leestijdMinuten, logPeriode, type LogPost } from "@/content/logPosts";
import { localizedPath } from "@/lib/site";
import type { Language } from "@/types/content";
import styles from "./LogPost.module.css";

// De regel boven de titel van een log-post: een kruimel terug naar het
// overzicht, en de soort met de periode en de leestijd. Gedeeld door de
// leespagina (LogPostRoute), de scènekaartjes (KerstkamerScene, ProcesScene)
// en het overzicht (LogIndexRoute).

/** Kruimelpad met één stap: terug naar het logoverzicht. */
export function LogKruimel({ language }: { language: Language }) {
  return (
    <nav className={styles.kruimel} aria-label={LOG_LABELS.kruimelpad[language]}>
      <Link href={localizedPath(LOG_INDEX.basePath, language)}>{LOG_INDEX.titel[language]}</Link>
      <span aria-hidden="true">/</span>
    </nav>
  );
}

/** "Proefcase · 2026 · 4 min lezen", met de periode in een <time>. */
export function LogMeta({ post, language, className }: { post: LogPost; language: Language; className?: string }) {
  const periode = logPeriode(post);
  return (
    <p className={className ?? styles.eyebrow}>
      {post.soort[language]} · <time dateTime={periode.dateTime}>{periode.label[language]}</time> ·{" "}
      {/* de leestijd breekt niet halverwege af ("11 min" / "lezen") */}
      <span className={styles.heel}>
        {leestijdMinuten(post, language)} {LOG_LABELS.lezen[language]}
      </span>
    </p>
  );
}
