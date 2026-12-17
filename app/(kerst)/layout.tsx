import type { Metadata, Viewport } from "next";
import { Caveat, Fredoka } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./kerst.css";

// Derde root layout, los van de portfolio: geen RootDocument, geen providers,
// geen analytics-observer, geen header/footer, geen globals.css. Alles onder
// app/(kerst) erft enkel dit. De route zelf staat in kerst/[code]; de code
// komt uit de env (lib/kerst.ts), zodat ze niet in deze publieke repo staat.

// Rond en speels, zoals geknipte papieren letters; blijft goed leesbaar.
const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-kerst",
  display: "swap",
});

// Handschrift van het schetsboek: "binnenkort" en de ondertekening.
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-hand",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#56658f",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Kerst 2026",
  description: "Hier komt iets moois.",
  // Ook als header (X-Robots-Tag in next.config.ts), voor wie de HTML niet leest.
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
  // Eigen, eenvoudige preview voor WhatsApp en co. Geen canonical, geen
  // hreflang, niets van de portfolio-metadata.
  openGraph: {
    type: "website",
    title: "Kerst 2026",
    description: "Hier komt iets moois.",
    locale: "nl_BE",
  },
  twitter: { card: "summary_large_image", title: "Kerst 2026" },
  // Geen telefoonnummers of adressen automatisch linken op iOS.
  formatDetection: { telephone: false, address: false, email: false },
};

export default function KerstRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={`${fredoka.variable} ${caveat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
