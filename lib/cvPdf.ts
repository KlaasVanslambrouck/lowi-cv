import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { absoluteUrl } from "@/lib/site";

// De logica achter /cv.pdf (app/cv.pdf/route.ts): upstream, statische kopie
// of een nette 503. Hier en niet in de route zelf, omdat een route-bestand
// van Next enkel de vaste exports (GET, dynamic …) mag hebben.

export const CV_PDF_FILENAME = "Klaas-Vanslambrouck-CV.pdf";
export const CV_PDF_UPSTREAM_PATH = "/api/portfolio/cv-pdf";
export const CV_PDF_TIMEOUT_MS = 3000;
// Pad van de statische kopie, relatief ten opzichte van de projectroot.
export const CV_PDF_COPY_PATH = join("public", "cv", CV_PDF_FILENAME);

const PDF_HEADERS = {
  "Content-Type": "application/pdf",
  "Content-Disposition": `attachment; filename="${CV_PDF_FILENAME}"`,
  // Het bestand is voor mensen; de CV-pagina is de indexeerbare versie.
  "X-Content-Type-Options": "nosniff",
} as const;

function upstreamUrl(): string | null {
  const base = process.env.NIDUS_API_URL?.trim().replace(/\/+$/, "");
  return base ? `${base}${CV_PDF_UPSTREAM_PATH}` : null;
}

async function fetchUpstream(url: string): Promise<ArrayBuffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CV_PDF_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("application/pdf")) return null;
    const body = await response.arrayBuffer();
    return body.byteLength > 0 ? body : null;
  } catch {
    // Timeout, netwerkfout of een afgebroken body: val terug.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readCopy(): Promise<ArrayBuffer | null> {
  try {
    const file = await readFile(join(process.cwd(), CV_PDF_COPY_PATH));
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

function unavailable(): Response {
  const text = [
    "De CV als PDF is tijdelijk niet beschikbaar. Probeer het zo meteen opnieuw.",
    `De CV staat ook op de site: ${absoluteUrl("/#cv")}`,
    `En als gestructureerde data: ${absoluteUrl("/cv.json")}`,
    "",
    "The CV as a PDF is temporarily unavailable. Please try again in a moment.",
    `The CV is also on the site: ${absoluteUrl("/en#cv")}`,
    `And as structured data: ${absoluteUrl("/cv.json")}`,
    "",
  ].join("\n");

  return new Response(text, {
    status: 503,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Retry-After": "300",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function cvPdfResponse(): Promise<Response> {
  const url = upstreamUrl();
  const fresh = url ? await fetchUpstream(url) : null;
  if (fresh) {
    return new Response(fresh, {
      headers: {
        ...PDF_HEADERS,
        // Een uur vers, daarna nog een dag bruikbaar terwijl de cache op de
        // achtergrond ververst: een korte storing van nidus-api blijft zo
        // onzichtbaar.
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  const copy = await readCopy();
  if (copy) {
    return new Response(copy, {
      headers: {
        ...PDF_HEADERS,
        // Korter: zodra de upstream terug is, hoort de verse versie voor te gaan.
        "Cache-Control": "public, s-maxage=300",
      },
    });
  }

  return unavailable();
}
