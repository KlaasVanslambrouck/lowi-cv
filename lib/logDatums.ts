import { PUBLIC_ROUTES } from "@/lib/site";

// Datums van een log-post, voor de JSON-LD (BlogPosting) en de Open Graph-
// velden article:published_time en article:modified_time.
//
// content/logPosts.ts geeft een post een veld `gepubliceerd` (ISO-datum). We
// lezen het defensief: staat het er (nog) niet, dan blijft enkel het jaar
// over. De wijzigingsdatum komt uit PUBLIC_ROUTES, zodat ze altijd gelijk is
// aan lastmod in de sitemap.

const ISO_DATUM = /^\d{4}-\d{2}-\d{2}/;

export interface LogDatums {
  /** Volledige ISO-datum als de post die heeft, anders enkel het jaar. */
  gepubliceerd: string;
  /** true = `gepubliceerd` is een volledige datum, bruikbaar voor Open Graph. */
  exact: boolean;
  /** lastModified van de route in PUBLIC_ROUTES; ontbreekt als de route er niet in staat. */
  bijgewerkt?: string;
}

export function logDatums(post: { basePath: string; jaar: string }): LogDatums {
  const velden = post as unknown as Record<string, unknown>;
  const waarde = velden.gepubliceerd;
  const exact = typeof waarde === "string" && ISO_DATUM.test(waarde);
  const bijgewerkt = PUBLIC_ROUTES.find((route) => route.path === post.basePath)?.lastModified;

  return {
    gepubliceerd: exact ? (waarde as string) : post.jaar,
    exact,
    ...(bijgewerkt ? { bijgewerkt } : {}),
  };
}
