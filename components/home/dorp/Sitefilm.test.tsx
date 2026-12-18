import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageContext } from "@/context/LanguageContext";
import { SITEFILM, SITEFILM_REGELS } from "@/content/sitefilm";
import { SITEFILM_BESTANDEN } from "@/lib/sitefilm";
import type { Language } from "@/types/content";
import Sitefilm from "./Sitefilm";

function render(taal: Language) {
  return renderToStaticMarkup(
    <LanguageContext.Provider value={taal}>
      <Sitefilm mailHref="mailto:x@example.com" mailLabel="Mail me" />
    </LanguageContext.Provider>,
  );
}

afterEach(() => vi.unstubAllEnvs());

describe("Sitefilm", () => {
  it("rendert niets zolang de film niet online staat", () => {
    vi.stubEnv("NEXT_PUBLIC_SITEFILM_URL", "");
    expect(render("nl")).toBe("");
  });

  it("server-rendert de knop, een benoemde dialog en de volledige tekst", () => {
    vi.stubEnv("NEXT_PUBLIC_SITEFILM_URL", "https://opslag.example.com/sitefilm");
    const html = render("nl");
    expect(html).toContain(SITEFILM.knop.nl);
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toMatch(/<dialog[^>]*aria-labelledby="sitefilm-titel"/);
    expect(html).toMatch(/<video[^>]*aria-labelledby="sitefilm-titel"/);
    expect(html).toContain(`https://opslag.example.com/sitefilm/${SITEFILM_BESTANDEN.klein}`);
    expect(html).toContain('src="/sitefilm/nl.vtt"');
    expect(html).toContain('role="status"');
    for (const regel of SITEFILM_REGELS) {
      expect(html).toContain(regel.nl.replace(/'/g, "&#x27;"));
      expect(html).toContain(regel.en.replace(/'/g, "&#x27;"));
    }
  });

  it("toont op de Engelse pagina de Engelse tekst", () => {
    vi.stubEnv("NEXT_PUBLIC_SITEFILM_URL", "https://opslag.example.com/sitefilm");
    const html = render("en");
    expect(html).toContain(SITEFILM.knop.en);
    expect(html).not.toContain(SITEFILM_REGELS[0].nl);
  });
});
