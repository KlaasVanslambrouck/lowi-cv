"use client";

import Link from "next/link";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { LOG_LIJST } from "@/content/logPosts";
import { useLanguage } from "@/hooks/useLanguage";
import { localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import styles from "./DorpScene.module.css";

// De log-posts onder Nidus op de halte "werk": enkel de titels, rustig en
// zonder knoppen, zodat het kaartje op één scherm past. De zin per post staat
// op de overzichtspagina /log, waar "Alle posts" naartoe gaat. De kerstcase staat er al als eigen blok (DorpScene), dus
// niet nog eens in dit lijstje. Bovenaan de gesloten posts (content/gesloten):
// enkel de publieke titel en zin, met nofollow; bots krijgen er een 404.
export default function LogLinks({ kop, alle }: { kop: Bilingual; alle: Bilingual }) {
  const { language, t } = useLanguage();

  return (
    <div className={styles.log}>
      <h3 className={styles.logKop}>{t(kop)}</h3>
      <ul className={styles.logLijst}>
        {GESLOTEN_TEASERS.map((post) => (
          <li key={post.slug}>
            <Link className={styles.logLink} href={localizedPath(post.basePath, language)} rel="nofollow" prefetch={false}>
              {t(post.titel)}
            </Link>
          </li>
        ))}
        {LOG_LIJST.filter((post) => post.slug !== "een-kerst-in-wol").map((post) => (
          <li key={post.slug}>
            <Link className={styles.logLink} href={localizedPath(post.href, language)}>
              {t(post.titel)}
            </Link>
          </li>
        ))}
      </ul>
      <Link className={styles.tekstLink} href={localizedPath("/log", language)}>
        <span>{t(alle)}</span>
        <span className={styles.pijl} aria-hidden="true">
          →
        </span>
      </Link>
    </div>
  );
}
