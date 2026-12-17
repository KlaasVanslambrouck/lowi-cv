"use client";

import { placeholderContent } from "@/content/placeholderContent";
import JarvisExplainPanel from "@/components/JarvisExplainPanel";
import PortfolioDesign from "@/components/PortfolioDesign";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import DorpScene from "@/components/home/dorp/DorpScene";
import JarvisAsk from "@/components/jarvis/JarvisAsk";
import { JarvisExplainProvider } from "@/context/JarvisExplainContext";
import { SessionInsightProvider } from "@/context/SessionInsightContext";
import { ThemeProvider } from "@/context/ThemeContext";
import styles from "@/styles/home.module.css";

// De volledige homepage: één scène, het papieren dorp als rondleiding in zes
// haltes (bouwronde "de boodschap", 17/12). De vlakke CV-pagina die vroeger
// na de scène volgde, zit nu in de halte "loopbaan" (uitklapbaar). Alle
// content komt uit placeholderContent, content/role.ts en rondleidingCopy.
export default function HomePage() {
  const content = placeholderContent;

  return (
    <ThemeProvider>
      <SessionInsightProvider>
        <JarvisExplainProvider explanations={content.jarvisExplanations}>
          <PortfolioDesign className={styles.page}>
            <SiteHeader labels={content.uiLabels} showBeweging />

            <main id="inhoud" tabIndex={-1} className={styles.main}>
              <DorpScene content={content} />
            </main>

            <SiteFooter current="home" />
            <JarvisAsk />
            <JarvisExplainPanel labels={content.uiLabels} />
          </PortfolioDesign>
        </JarvisExplainProvider>
      </SessionInsightProvider>
    </ThemeProvider>
  );
}
