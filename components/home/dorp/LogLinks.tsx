"use client";

import Link from "next/link";
import { LOG_LIJST } from "@/content/logPosts";
import { useLanguage } from "@/hooks/useLanguage";
import { localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import styles from "./DorpScene.module.css";

// De twee proefcases uit de log onder Nidus en de kerstcase op de halte
// "werk": een titel en één zin, rustig, zonder knoppen. De kerstcase staat er
// al als eigen blok (DorpScene), dus niet nog eens in dit lijstje.
export default function LogLinks({ kop }: { kop: Bilingual }) {
  const { language, t } = useLanguage();

  return (
    <div className={styles.log}>
      <h3 className={styles.logKop}>{t(kop)}</h3>
      <ul className={styles.logLijst}>
        {LOG_LIJST.filter((post) => post.slug !== "een-kerst-in-wol").map((post) => (
          <li key={post.slug}>
            <Link className={styles.logLink} href={localizedPath(post.href, language)}>
              {t(post.titel)}
            </Link>
            <p className={styles.logZin}>{t(post.samenvatting)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
