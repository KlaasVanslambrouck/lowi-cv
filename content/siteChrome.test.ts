import { describe, expect, it } from "vitest";
import { placeholderContent } from "./placeholderContent";
import { siteChrome } from "./siteChrome";

// De schil importeert placeholderContent bewust niet (bundelgrootte). Deze
// test houdt de kopie in content/siteChrome.ts gelijk met de bron.
describe("siteChrome", () => {
  it("heeft dezelfde naam als de hero", () => {
    expect(siteChrome.name).toBe(placeholderContent.hero.name);
  });

  it("heeft dezelfde contactgegevens", () => {
    expect(siteChrome.email).toBe(placeholderContent.contact.email);
    expect(siteChrome.linkedinUrl).toBe(placeholderContent.contact.linkedinUrl);
    expect(siteChrome.cvPdfUrl).toBe(placeholderContent.contact.cvPdfUrl);
    expect(siteChrome.cvPdfAvailable).toBe(placeholderContent.contact.cvPdfAvailable);
  });

  it("heeft dezelfde privacyzin, in beide talen", () => {
    expect(siteChrome.analyticsTransparencyNote).toEqual(
      placeholderContent.uiLabels.analyticsTransparencyNote,
    );
  });

  it("noemt de themastanden zoals de content, zonder hoofdletters", () => {
    expect(siteChrome.themeDarkLabel.nl.toUpperCase()).toBe(placeholderContent.uiLabels.themeDarkLabel.nl);
    expect(siteChrome.themeDarkLabel.en.toUpperCase()).toBe(placeholderContent.uiLabels.themeDarkLabel.en);
    expect(siteChrome.themeLightLabel.nl.toUpperCase()).toBe(placeholderContent.uiLabels.themeLightLabel.nl);
    expect(siteChrome.themeLightLabel.en.toUpperCase()).toBe(placeholderContent.uiLabels.themeLightLabel.en);
  });
});
