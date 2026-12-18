import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CV_PDF_COPY_PATH } from "@/lib/cvPdf";

// De headers en de tracing in next.config.ts: kleine regels die stil kunnen
// breken en die enkel in productie zichtbaar worden.

type Header = { key: string; value: string };

async function loadConfig() {
  vi.resetModules();
  return (await import("../next.config")).default;
}

async function headersFor(source: string): Promise<Header[]> {
  const config = await loadConfig();
  const rules = (await config.headers?.()) ?? [];
  return rules.find((rule) => rule.source === source)?.headers ?? [];
}

function value(headers: Header[], key: string): string | undefined {
  return headers.find((header) => header.key === key)?.value;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Strict-Transport-Security", () => {
  it("staat uit zonder schakelaar, zodat http://localhost blijft werken", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("ENABLE_HSTS", "");

    const headers = await headersFor("/:path*");

    expect(value(headers, "Strict-Transport-Security")).toBeUndefined();
    expect(value(headers, "Content-Security-Policy")).not.toContain("upgrade-insecure-requests");
  });

  it.each([
    ["ENABLE_HSTS", "true"],
    ["VERCEL_ENV", "production"],
  ])("voldoet met %s=%s aan de voorwaarden van de preload-lijst", async (naam, waarde) => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("ENABLE_HSTS", "");
    vi.stubEnv(naam, waarde);

    const headers = await headersFor("/:path*");

    expect(value(headers, "Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(value(headers, "Content-Security-Policy")).toContain("upgrade-insecure-requests");
  });
});

describe("de statische kopie van de CV", () => {
  it("bestaat en is een PDF", async () => {
    const file = await readFile(join(process.cwd(), CV_PDF_COPY_PATH));

    expect(file.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(file.byteLength).toBeGreaterThan(10_000);
  });

  it("gaat mee in de functie van /cv.pdf en wordt niet apart geindexeerd", async () => {
    const config = await loadConfig();

    expect(config.outputFileTracingIncludes?.["/cv.pdf"]).toEqual(["./public/cv/*.pdf"]);
    expect(value(await headersFor("/cv/:path*"), "X-Robots-Tag")).toBe("noindex");
  });
});
