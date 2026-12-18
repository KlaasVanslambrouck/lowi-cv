import { formatLongDate } from "@/content/role";
import { CV_LAST_MODIFIED } from "@/lib/site";
import type { Bilingual } from "@/types/content";

/** Maand en jaar van de laatste CV-versie, bv. "december 2026" / "December 2026". */
export function cvMaand(isoDatum: string = CV_LAST_MODIFIED): Bilingual {
  const lang = formatLongDate(isoDatum);
  const zonderDag = (tekst: string) => tekst.replace(/^\d+\s+/, "");
  return { nl: zonderDag(lang.nl), en: zonderDag(lang.en) };
}
