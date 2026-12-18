import type { ReactNode } from "react";
import AnalyticsObserver from "@/components/AnalyticsObserver";
import {
  Alfa_Slab_One,
  Caveat,
  DM_Mono,
  DM_Sans,
  Fraunces,
  Karla,
} from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import { THEME_SCRIPT } from "@/components/themeScript";
import type { Language } from "@/types/content";
import "@/app/globals.css";

// Gedeelde <html>/<body> voor de twee root layouts: app/(nl)/layout.tsx en
// app/(en)/en/layout.tsx. Elke taal heeft een eigen root layout zodat
// <html lang> al in de server-HTML klopt.

// Fraunces, DM Sans en DM Mono: enkel nog voor het venster van de
// Nidus-mockup, /beheer en /prototype. Geen preload: de zichtbare site
// gebruikt Alfa Slab One en Karla, en elke preload concurreert met het
// LCP-beeld.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  preload: false,
});

// (gewicht 300 wordt nergens gebruikt en is bewust weggelaten)
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
  preload: false,
});

// --- Redesign (schetsboek) ---------------------------------------------------
// De tokens in styles/sketchbook.module.css verwijzen naar deze variabelen.
// Enkel deze twee worden gepreload.

// Alfa Slab One: display (koppen)
const alfaSlabOne = Alfa_Slab_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-alfa-slab-one",
  display: "swap",
});

// Karla: lopende tekst. display "swap" zodat ook een trage verbinding het
// echte lettertype krijgt; next/font meet het fallbackfont op (adjustFontFallback,
// standaard aan), zodat de wissel de regels niet laat verspringen.
const karla = Karla({
  subsets: ["latin"],
  style: ["normal"],
  variable: "--font-karla",
  display: "swap",
});

// Karla cursief: een aparte declaratie zonder preload, want ze staat enkel
// in een citaat of bijschrift. Gebruik via --font-body-cursief (sketchbook).
const karlaCursief = Karla({
  subsets: ["latin"],
  style: ["italic"],
  variable: "--font-karla-cursief",
  display: "swap",
  preload: false,
});

// Caveat: alleen kantlijnnotities. Nooit LCP, dus geen preload.
const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
  preload: false,
});

// Ook gebruikt door app/global-not-found.tsx, dat buiten de layouts rendert.
export const FONT_CLASS_NAMES = [
  fraunces.variable,
  dmSans.variable,
  dmMono.variable,
  alfaSlabOne.variable,
  karla.variable,
  karlaCursief.variable,
  caveat.variable,
].join(" ");

interface RootDocumentProps {
  lang: Language;
  children: ReactNode;
}

export default function RootDocument({ lang, children }: RootDocumentProps) {
  return (
    <html lang={lang} className={FONT_CLASS_NAMES} suppressHydrationWarning>
      {/* App Router: <head> in de root layout is de juiste plek (de lintregel
          is voor de pages-router bedoeld). */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        {/* Thema, beweging en data-js vóór de eerste paint (geen flits). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AnalyticsObserver />
        <LanguageProvider language={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
