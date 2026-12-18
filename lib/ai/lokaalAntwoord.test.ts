import { describe, expect, it } from "vitest";
import { getKnowledgeBase } from "./portfolioKnowledgeBase";
import { bronPaginaVoor, lokaalAntwoord } from "./lokaalAntwoord";

describe("bronPaginaVoor", () => {
  it("wijst elke chunk naar een bestaande pagina of naar niets", () => {
    const toegelaten = /^\/(nidus|lowi|lowi\/oudenaarde-1550|#cv|log\/[a-z0-9-]+)$/;
    for (const chunk of getKnowledgeBase()) {
      const bron = bronPaginaVoor(chunk);
      if (bron) expect(bron.pad, chunk.id).toMatch(toegelaten);
    }
  });

  it("kent de vaste pagina's", () => {
    expect(bronPaginaVoor({ id: "system-lowi-nidus", sourceType: "system" })?.pad).toBe("/nidus");
    expect(bronPaginaVoor({ id: "project-log-een-kerst-in-wol", sourceType: "project" })?.pad).toBe("/log/een-kerst-in-wol");
    expect(bronPaginaVoor({ id: "project-lowi-oudenaarde-1550", sourceType: "project" })?.pad).toBe("/lowi/oudenaarde-1550");
    expect(bronPaginaVoor({ id: "experience-in-the-pocket", sourceType: "experience" })?.pad).toBe("/#cv");
    expect(bronPaginaVoor({ id: "system-privacy-analytics", sourceType: "system" })).toBeNull();
  });
});

describe("lokaalAntwoord", () => {
  it("antwoordt in de taal van de pagina", async () => {
    const nl = await lokaalAntwoord("Wat bouwde Klaas in Nidus?", "nl");
    const en = await lokaalAntwoord("What did Klaas build in Nidus?", "en");
    expect(nl?.[0].chunkId).toBe("system-lowi-nidus");
    expect(en?.[0].chunkId).toBe("system-lowi-nidus");
    expect(nl?.[0].tekst).not.toBe(en?.[0].tekst);
    expect(nl?.[0].bron?.pad).toBe("/nidus");
  });

  it("geeft enkel tekst die letterlijk uit de kennisbank komt, zonder gedachtestreep", async () => {
    const kennis = getKnowledgeBase();
    const antwoord = await lokaalAntwoord("kerst", "nl");
    expect(antwoord).not.toBeNull();
    for (const deel of antwoord ?? []) {
      const chunk = kennis.find((entry) => entry.id === deel.chunkId);
      expect(chunk).toBeDefined();
      const bron = (chunk?.content.nl ?? "").replace(/\s+[—–]\s+/g, ": ").replace(/[—–]/g, "-");
      expect(bron.startsWith(deel.tekst.replace(/…$/, ""))).toBe(true);
      expect(`${deel.titel} ${deel.tekst}`).not.toMatch(/[—–]/);
    }
  });

  it("geeft niets bij een vraag zonder treffer of met enkel een losse treffer", async () => {
    expect(await lokaalAntwoord("asdf qwer", "nl")).toBeNull();
    expect(await lokaalAntwoord("Wat kost een traject?", "nl")).toBeNull();
    expect(await lokaalAntwoord("What is the price of a project?", "en")).toBeNull();
  });

  it("gebruikt vaste bronnen wanneer die meegegeven zijn", async () => {
    const antwoord = await lokaalAntwoord("Vat zijn ervaring samen.", "nl", ["experience-in-the-pocket", "system-about-me"]);
    expect(antwoord?.map((deel) => deel.chunkId)).toEqual(["experience-in-the-pocket", "system-about-me"]);
  });

  it("valt terug op zoeken als een vaste bron niet bestaat", async () => {
    const antwoord = await lokaalAntwoord("Wat bouwde Klaas in Nidus?", "nl", ["bestaat-niet"]);
    expect(antwoord?.[0].chunkId).toBe("system-lowi-nidus");
  });
});
