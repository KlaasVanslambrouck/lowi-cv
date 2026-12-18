import { describe, expect, it } from "vitest";
import { GESLOTEN_TEASERS } from "./gesloten/openbaar";
import {
  heeftInhoudstafel,
  leestijdMinuten,
  LOG_INDEX,
  LOG_POSTS,
  logPeriode,
  logPost,
  mailMetOnderwerp,
  sectieId,
} from "./logPosts";

describe("log-posts", () => {
  it("heeft per post een publicatiedatum in ISO-vorm, in het jaar van de post", () => {
    for (const post of LOG_POSTS) {
      expect(post.gepubliceerd, post.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(post.gepubliceerd.startsWith(post.jaar), post.slug).toBe(true);
      if (post.bijgewerkt) expect(post.bijgewerkt >= post.gepubliceerd, post.slug).toBe(true);
    }
  });

  it("toont voor een proefcase enkel het jaar, voor de kerstcase maand en jaar", () => {
    expect(logPeriode(logPost("tweede-corrector"))).toEqual({ label: { nl: "2026", en: "2026" }, dateTime: "2026" });
    expect(logPeriode(logPost("een-kerst-in-wol"))).toEqual({
      label: { nl: "december 2026", en: "December 2026" },
      dateTime: "2026-12",
    });
  });

  it("noemt een proefcase nergens oud, en in het Engels overal 'test case'", () => {
    for (const post of LOG_POSTS.filter((kandidaat) => kandidaat.soort.nl === "Proefcase")) {
      const tekst = [post.lead.nl, post.lead.en, post.voorAgents, post.samenvatting.nl, post.samenvatting.en].join(" ");
      expect(tekst, post.slug).not.toMatch(/\boude?\b|\bold\b|tijd geleden|a while ago|test assignment/i);
      expect(post.soort.en).toBe("Test case");
    }
  });

  it("berekent de leestijd uit de tekst, per taal", () => {
    for (const post of LOG_POSTS) {
      for (const language of ["nl", "en"] as const) {
        const minuten = leestijdMinuten(post, language);
        expect(Number.isInteger(minuten), post.slug).toBe(true);
        expect(minuten, post.slug).toBeGreaterThanOrEqual(1);
      }
    }
    // een korte proefcase leest in enkele minuten, de kerstcase duurt duidelijk langer
    expect(leestijdMinuten(logPost("tweede-corrector"), "nl")).toBeLessThanOrEqual(5);
    expect(leestijdMinuten(logPost("een-kerst-in-wol"), "nl")).toBeGreaterThan(leestijdMinuten(logPost("tweede-corrector"), "nl"));
  });

  it("geeft elke sectie een uniek anker, afgeleid van de Nederlandse kop", () => {
    expect(sectieId({ kop: { nl: "Privé, ook als de code openbaar is", en: "Private" }, blokken: [] })).toBe(
      "prive-ook-als-de-code-openbaar-is",
    );
    expect(sectieId({ id: "eigen", kop: { nl: "Iets anders", en: "Something else" }, blokken: [] })).toBe("eigen");
    for (const post of LOG_POSTS) {
      const ids = post.secties.map(sectieId);
      expect(new Set(ids).size, post.slug).toBe(ids.length);
      for (const id of ids) {
        expect(id, post.slug).toMatch(/^[a-z][a-z0-9-]*$/);
        // id's die de pagina zelf al gebruikt
        expect(["inhoud", "verhaal", "log-titel", "kerst-intro"], post.slug).not.toContain(id);
      }
    }
  });

  it("geeft enkel lange posts een inhoudstafel", () => {
    expect(heeftInhoudstafel(logPost("een-kerst-in-wol"))).toBe(true);
    expect(heeftInhoudstafel(logPost("tweede-corrector"))).toBe(false);
    expect(heeftInhoudstafel(logPost("agents-in-het-lab"))).toBe(false);
  });

  it("zet de titel van de post in het onderwerp van de mail", () => {
    expect(mailMetOnderwerp("ik@example.com", "AI als tweede corrector", "nl")).toBe(
      "mailto:ik@example.com?subject=Vraag%20bij%20%22AI%20als%20tweede%20corrector%22",
    );
    expect(mailMetOnderwerp("ik@example.com", "A & B", "en")).toBe("mailto:ik@example.com?subject=Question%20about%20%22A%20%26%20B%22");
  });
});

describe("logoverzicht", () => {
  it("staat op /log, met een meta description van 140 tot 160 tekens per taal", () => {
    expect(LOG_INDEX.basePath).toBe("/log");
    for (const language of ["nl", "en"] as const) {
      expect(LOG_INDEX.samenvatting[language].length).toBeGreaterThanOrEqual(140);
      expect(LOG_INDEX.samenvatting[language].length).toBeLessThanOrEqual(160);
    }
  });

  it("bevat geen em-dashes en noemt geen vroegere werkgever", () => {
    const tekst = JSON.stringify([LOG_INDEX, LOG_POSTS, GESLOTEN_TEASERS]);
    expect(tekst).not.toContain("—");
    expect(tekst.toLowerCase()).not.toContain("datashift");
  });
});
