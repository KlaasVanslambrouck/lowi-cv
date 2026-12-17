import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { NextRequest, type NextFetchEvent } from "next/server";
import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { GESLOTEN_ROBOTS, GESLOTEN_TEASERS, isGeslotenPad } from "@/content/gesloten/openbaar";
import { PROCES_IN_KAART } from "@/content/gesloten/procesInKaart.versleuteld";
import { controleerGeslotenPost } from "@/content/gesloten/types";
import { buildLlmsTxt } from "@/lib/llmsTxt";
import { PUBLIC_ROUTES } from "@/lib/site";
import { proxy } from "@/proxy";
import { nieuweSleutel, ontsleutel, versleutel } from "./kluis";

// proxy.ts haalt via de beheer-auth "server-only" binnen; dat pakket bestaat enkel in Next zelf.
vi.mock("server-only", () => ({}));

// Gesloten log-posts: de tekst staat enkel versleuteld in de (publieke) repo,
// komt in geen enkele index of AI-bestand, en bots krijgen een 404.

describe("kluis", () => {
  const sleutel = nieuweSleutel();

  it("ontsleutelt wat hij versleutelde", () => {
    const tekst = JSON.stringify({ titel: "Één proces, “basis” & co" });
    const blob = versleutel(tekst, sleutel);
    expect(blob).not.toContain("proces");
    expect(ontsleutel(blob, sleutel)).toBe(tekst);
  });

  it("geeft elke keer een andere blob (nieuwe iv)", () => {
    expect(versleutel("x", sleutel)).not.toBe(versleutel("x", sleutel));
  });

  it("weigert een andere sleutel of een gewijzigde blob", () => {
    const blob = versleutel("geheim", sleutel);
    expect(() => ontsleutel(blob, nieuweSleutel())).toThrow();
    const [v, iv, tag, data] = blob.split(".");
    const anders = `${v}.${iv}.${tag}.${data.startsWith("A") ? "B" : "A"}${data.slice(1)}`;
    expect(() => ontsleutel(anders, sleutel)).toThrow();
  });

  it("weigert een sleutel van de verkeerde lengte", () => {
    expect(() => versleutel("x", Buffer.alloc(16).toString("base64"))).toThrow();
  });
});

describe("de repo bevat enkel de versleutelde vorm", () => {
  it("de blob is enkel base64url, zonder leesbare tekst", () => {
    expect(PROCES_IN_KAART).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it("geen leesbare bron in content/gesloten", () => {
    const map = path.join(process.cwd(), "content/gesloten");
    const bestanden = readdirSync(map);
    expect(bestanden.filter((naam) => /bron|\.json$/i.test(naam))).toEqual([]);
    const versleuteld = readFileSync(path.join(map, "procesInKaart.versleuteld.ts"), "utf8");
    // buiten het commentaar en de naam van de constante: één string
    expect(versleuteld.split("\n").filter((regel) => regel && !regel.startsWith("//"))).toHaveLength(2);
  });

  it.skipIf(!process.env.LOG_GESLOTEN_SLEUTEL)("de echte blob ontsleutelt naar een geldige post", () => {
    const post: unknown = JSON.parse(ontsleutel(PROCES_IN_KAART, process.env.LOG_GESLOTEN_SLEUTEL!));
    expect(controleerGeslotenPost(post)).toEqual([]);
  });
});

describe("controleerGeslotenPost", () => {
  it("meldt een em dash en een ontbrekende vertaling", () => {
    const fouten = controleerGeslotenPost({
      versie: 1,
      soort: { nl: "a", en: "a" },
      titel: { nl: "a — b", en: "a" },
      lead: { nl: "a" },
      inleiding: [],
      scene: { haltes: [], brug: {} },
      cijfers: [],
      secties: [],
    });
    expect(fouten.some((f) => f.startsWith("titel") && f.includes("em dash"))).toBe(true);
    expect(fouten.some((f) => f.startsWith("lead"))).toBe(true);
  });
});

describe("paden", () => {
  it("herkent de post in beide talen en alles eronder", () => {
    for (const pad of ["/log/proces-in-kaart", "/en/log/proces-in-kaart", "/log/proces-in-kaart.md", "/en/log/proces-in-kaart/iets"]) {
      expect(isGeslotenPad(pad), pad).toBe(true);
    }
  });

  it("laat de andere log-posts en gelijkende paden met rust", () => {
    for (const pad of ["/log/tweede-corrector", "/log/proces-in-kaartje", "/log", "/en/log/agents-in-het-lab", "/proces-in-kaart"]) {
      expect(isGeslotenPad(pad), pad).toBe(false);
    }
  });
});

describe("niet in een index of bij AI", () => {
  const paden = GESLOTEN_TEASERS.map((teaser) => teaser.basePath);

  it("staat niet in de sitemap (PUBLIC_ROUTES)", () => {
    for (const pad of paden) expect(PUBLIC_ROUTES.some((route) => route.path === pad)).toBe(false);
  });

  it("staat niet in llms.txt", () => {
    const llms = buildLlmsTxt();
    for (const teaser of GESLOTEN_TEASERS) {
      expect(llms).not.toContain(teaser.slug);
      expect(llms).not.toContain(teaser.titel.nl);
      expect(llms).not.toContain(teaser.titel.en);
    }
  });

  it("robots.txt sluit de post uit voor elke crawler, in beide talen", () => {
    const { rules } = robots();
    for (const regel of Array.isArray(rules) ? rules : [rules]) {
      const disallow = [regel.disallow ?? []].flat();
      for (const pad of paden) {
        expect(disallow, String(regel.userAgent)).toContain(pad);
        expect(disallow, String(regel.userAgent)).toContain(`/en${pad}`);
      }
    }
  });
});

describe("proxy", () => {
  const MENS = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const event = { waitUntil: () => {} } as unknown as NextFetchEvent;
  const vraag = (pad: string, userAgent: string) =>
    proxy(new NextRequest(`https://klaasvanslambrouck.dev${pad}`, { headers: { "user-agent": userAgent } }), event);

  it.each([
    ["GPTBot/1.1 (+https://openai.com/gptbot)"],
    ["Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)"],
    ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
    ["Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)"],
    ["WhatsApp/2.23.20.0"],
    ["curl/8.7.1"],
    [""],
  ])("bot %s krijgt de 404", async (userAgent) => {
    for (const pad of ["/log/proces-in-kaart", "/en/log/proces-in-kaart"]) {
      const antwoord = await vraag(pad, userAgent);
      expect(antwoord.headers.get("x-middleware-rewrite"), pad).toMatch(/\/kerst$/);
      expect(antwoord.headers.get("x-robots-tag")).toBe(GESLOTEN_ROBOTS);
    }
  });

  it("een mens krijgt de pagina, met een strenge X-Robots-Tag", async () => {
    const antwoord = await vraag("/log/proces-in-kaart", MENS);
    expect(antwoord.headers.get("x-middleware-rewrite")).toBeNull();
    expect(antwoord.headers.get("x-middleware-next")).toBe("1");
    expect(antwoord.headers.get("x-robots-tag")).toBe(GESLOTEN_ROBOTS);
  });

  it("raakt de andere log-posts niet", async () => {
    const antwoord = await vraag("/log/tweede-corrector", "GPTBot/1.1");
    expect(antwoord.headers.get("x-middleware-rewrite")).toBeNull();
    expect(antwoord.headers.get("x-robots-tag")).toBeNull();
  });
});
