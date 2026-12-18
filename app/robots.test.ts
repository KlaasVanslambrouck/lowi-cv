import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { GESLOTEN_TEASERS } from "@/content/gesloten/openbaar";
import { SITE_URL } from "@/lib/site";

describe("robots.txt", () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];

  it("laat de AI-agents van de grote aanbieders expliciet toe", () => {
    const agents = rules.map((rule) => rule.userAgent);
    for (const agent of [
      "GPTBot",
      "ClaudeBot",
      "Claude-User",
      "PerplexityBot",
      "Applebot-Extended",
      "Meta-ExternalAgent",
      "Amazonbot",
      "DuckAssistBot",
      "MistralAI-User",
    ]) {
      expect(agents, agent).toContain(agent);
    }
  });

  it("herhaalt in elke groep dezelfde disallow-regels", () => {
    const [general] = rules;
    expect(general.userAgent).toBe("*");
    const disallow = general.disallow as string[];
    expect(disallow).toEqual(expect.arrayContaining(["/beheer", "/api/"]));
    for (const teaser of GESLOTEN_TEASERS) {
      expect(disallow).toContain(teaser.basePath);
      expect(disallow).toContain(`/en${teaser.basePath}`);
    }
    for (const rule of rules) expect(rule.disallow, String(rule.userAgent)).toEqual(disallow);
  });

  it("noemt de sitemap, geen host en geen kerstpad", () => {
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(result.host).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/kerst|\/k\b/);
  });
});
