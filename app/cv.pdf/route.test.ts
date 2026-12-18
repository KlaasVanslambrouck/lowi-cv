import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// node:fs/promises wordt gemockt, zodat de test niet afhangt van de vraag of
// de statische kopie in de repo staat.
const readFile = vi.hoisted(() => vi.fn());
vi.mock("node:fs/promises", () => ({ readFile, default: { readFile } }));

import { CV_PDF_COPY_PATH, CV_PDF_FILENAME, CV_PDF_UPSTREAM_PATH } from "@/lib/cvPdf";
import { GET } from "./route";

const PDF = new TextEncoder().encode("%PDF-1.7 test");

function pdfResponse(): Response {
  return new Response(PDF, { headers: { "Content-Type": "application/pdf" } });
}

describe("/cv.pdf", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NIDUS_API_URL", "https://nidus-api.example/");
    readFile.mockRejectedValue(new Error("ENOENT"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
    readFile.mockReset();
  });

  it("geeft de PDF van de upstream door als download, met een gedeelde cache", async () => {
    fetchMock.mockResolvedValue(pdfResponse());

    const response = await GET();

    expect(fetchMock).toHaveBeenCalledWith(
      `https://nidus-api.example${CV_PDF_UPSTREAM_PATH}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(
      `attachment; filename="${CV_PDF_FILENAME}"`,
    );
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=3600");
    expect(response.headers.get("Cache-Control")).toContain("stale-while-revalidate=86400");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PDF);
    expect(readFile).not.toHaveBeenCalled();
  });

  it.each([
    ["een fout van de upstream", () => Promise.resolve(new Response("stuk", { status: 502 }))],
    ["een timeout of netwerkfout", () => Promise.reject(new DOMException("afgebroken", "AbortError"))],
    [
      "een antwoord dat geen PDF is",
      () => Promise.resolve(new Response("<html>", { headers: { "Content-Type": "text/html" } })),
    ],
  ])("valt bij %s terug op de statische kopie", async (_naam, antwoord) => {
    fetchMock.mockImplementation(antwoord);
    readFile.mockResolvedValue(Buffer.from(PDF));

    const response = await GET();

    expect(String(readFile.mock.calls[0][0])).toContain(CV_PDF_COPY_PATH);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toContain(CV_PDF_FILENAME);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PDF);
  });

  it("geeft zonder upstream en zonder kopie een 503 met uitleg in NL en EN", async () => {
    fetchMock.mockRejectedValue(new Error("down"));

    const response = await GET();
    const text = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get("Retry-After")).toBe("300");
    expect(response.headers.get("Content-Type")).toContain("text/plain");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(text).toContain("tijdelijk niet beschikbaar");
    expect(text).toContain("temporarily unavailable");
    expect(text).toContain("/#cv");
    expect(text).toContain("/cv.json");
  });

  it("roept zonder NIDUS_API_URL de upstream niet aan", async () => {
    vi.stubEnv("NIDUS_API_URL", "");

    const response = await GET();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.status).toBe(503);
  });
});
