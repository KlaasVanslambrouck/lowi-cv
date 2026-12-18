import { describe, expect, it } from "vitest";
import { SITEFILM, SITEFILM_REGELS } from "@/content/sitefilm";
import { sitefilmMarkdown } from "@/lib/markdownPages";
import { SITEFILM_BESTANDEN, sitefilmBronnen, sitefilmVtt } from "@/lib/sitefilm";
import { sitefilmSchema } from "@/lib/structuredData";

const BASIS = "https://opslag.example.com/storage/v1/object/public/sitefilm";

describe("sitefilmBronnen", () => {
  it("bouwt beide bestanden op de basis-URL, met of zonder slash op het einde", () => {
    for (const waarde of [BASIS, `${BASIS}/`, `  ${BASIS}  `]) {
      expect(sitefilmBronnen(waarde)).toEqual({
        groot: `${BASIS}/${SITEFILM_BESTANDEN.groot}`,
        klein: `${BASIS}/${SITEFILM_BESTANDEN.klein}`,
      });
    }
  });

  it("aanvaardt http enkel lokaal", () => {
    expect(sitefilmBronnen("http://localhost:3411")?.klein).toBe(`http://localhost:3411/${SITEFILM_BESTANDEN.klein}`);
    expect(sitefilmBronnen("http://127.0.0.1:9000/film")).not.toBeNull();
    expect(sitefilmBronnen("http://opslag.example.com/film")).toBeNull();
  });

  it("geeft null zonder bruikbare waarde: dan verschijnt de film nergens", () => {
    for (const waarde of [undefined, "", "   ", "geen-url", "ftp://x.example/film", `${BASIS}?token=1`, `${BASIS}#x`, "https://a:b@x.example/film", "javascript:alert(1)"]) {
      expect(sitefilmBronnen(waarde), String(waarde)).toBeNull();
    }
  });
});

describe("de tekst van de film", () => {
  it("loopt in de tijd vooruit, zonder overlap, binnen de duur", () => {
    let vorige = 0;
    for (const regel of SITEFILM_REGELS) {
      expect(regel.start, regel.en).toBeGreaterThanOrEqual(vorige);
      expect(regel.einde, regel.en).toBeGreaterThan(regel.start);
      expect(regel.einde, regel.en).toBeLessThanOrEqual(SITEFILM.duur);
      vorige = regel.einde;
    }
  });

  it("heeft elke regel in beide talen, zonder em-dashes", () => {
    for (const regel of SITEFILM_REGELS) {
      expect(regel.en.trim()).not.toBe("");
      expect(regel.nl.trim()).not.toBe("");
      expect(`${regel.en} ${regel.nl}`).not.toMatch(/—/);
    }
    expect(JSON.stringify(SITEFILM)).not.toMatch(/—/);
  });
});

describe("sitefilmVtt", () => {
  it("schrijft geldige WebVTT met een cue per regel", () => {
    const vtt = sitefilmVtt("en");
    expect(vtt.startsWith("WEBVTT\n\n")).toBe(true);
    expect(vtt.match(/ --> /g)).toHaveLength(SITEFILM_REGELS.length);
    expect(vtt).toContain("1\n00:00:00.500 --> 00:00:03.800\nI didn't take the normal path.");
  });

  it("geeft per taal de eigen tekst", () => {
    expect(sitefilmVtt("nl")).toContain("Ik nam niet de gewone weg.");
    expect(sitefilmVtt("nl")).not.toContain("I didn't take the normal path.");
  });

  it("schrijft minuten en uren correct", () => {
    expect(sitefilmVtt("en", [{ start: 61.25, einde: 3725.5, en: "x", nl: "x" }])).toContain("00:01:01.250 --> 01:02:05.500");
  });
});

describe("de film buiten de pagina", () => {
  const bronnen = sitefilmBronnen(BASIS);

  it("JSON-LD: een VideoObject met wat Google vraagt, enkel als de film online staat", () => {
    expect(sitefilmSchema(null)).toBeNull();
    const node = sitefilmSchema(bronnen);
    expect(node).toMatchObject({
      "@type": "VideoObject",
      uploadDate: SITEFILM.uploadDatum,
      duration: "PT62S",
      contentUrl: bronnen?.groot,
      inLanguage: "en",
    });
    expect(node?.thumbnailUrl).toMatch(/^https:\/\/.+\/film\/sitefilm-poster\.webp$/);
    expect(node?.transcript).toContain("AI is a tool. What I make with it is me.");
  });

  it("Markdown: enkel als de film online staat, met de link en de tekst", () => {
    expect(sitefilmMarkdown("nl", null)).toEqual([]);
    const md = sitefilmMarkdown("en", bronnen).join("\n");
    expect(md).toContain(`(${bronnen?.groot})`);
    for (const regel of SITEFILM_REGELS) expect(md).toContain(regel.en);
    expect(md).not.toMatch(/^#/m);
  });
});
