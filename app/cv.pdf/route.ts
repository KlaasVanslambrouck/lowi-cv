import { cvPdfResponse } from "@/lib/cvPdf";

// /cv.pdf: de belangrijkste download voor recruiters. Het bestand komt van
// nidus-api (NIDUS_API_URL, server-side env var), die het bij elke aanvraag
// genereert. Omdat de site er op veel plaatsen naar linkt, mag een storing
// daar niet stil een kapotte link geven:
//   1. upstream ophalen met een korte timeout en doorgeven, met een gedeelde
//      cache zodat een korte storing niet meteen zichtbaar is;
//   2. lukt dat niet: de statische kopie public/cv/Klaas-Vanslambrouck-CV.pdf
//      (verversen: zie AGENTS.md);
//   3. ontbreekt ook die: een 503 met Retry-After en uitleg in NL en EN.
// Geen redirect als terugval: de links hebben het attribuut `download`, en
// dan zou de browser een HTML-pagina als "cv.pdf" bewaren.

// De logica staat in lib/cvPdf.ts; de tests in app/cv.pdf/route.test.ts.

export const dynamic = "force-dynamic";

export function GET() {
  return cvPdfResponse();
}
