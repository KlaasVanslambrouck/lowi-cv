import type { Bilingual } from "@/types/content";

// Wat de schil (SiteHeader, SiteFooter, de 404 en het foutscherm) aan content
// nodig heeft, en niets meer. Bewust een eigen, klein bestand: de schil is
// clientcode op elke pagina, en een import van content/placeholderContent.ts
// zou de volledige tweetalige content (met de Nidus-snippets en de
// Jarvis-uitleg) in de client-bundel van elke pagina trekken.
// content/siteChrome.test.ts bewaakt dat deze waarden gelijk blijven aan die
// in placeholderContent.
export const siteChrome = {
  name: "Klaas Vanslambrouck",
  email: "hello@klaasvanslambrouck.dev",
  linkedinUrl: "https://www.linkedin.com/in/klaas-vanslambrouck-66a82934/",
  cvPdfUrl: "/cv.pdf",
  cvPdfAvailable: true,
  analyticsTransparencyNote: {
    nl: "Deze site verzamelt beperkte, privacyvriendelijke gebruiksstatistieken zonder advertentiecookies of cross-site tracking.",
    en: "This site collects limited, privacy-friendly usage statistics without advertising cookies or cross-site tracking.",
  } satisfies Bilingual,
  themeDarkLabel: { nl: "Donker", en: "Dark" } satisfies Bilingual,
  themeLightLabel: { nl: "Licht", en: "Light" } satisfies Bilingual,
} as const;
