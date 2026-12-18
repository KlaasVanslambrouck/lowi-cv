import type { ReactNode } from "react";
import styles from "@/styles/sketchbook.module.css";

interface PortfolioDesignProps {
  as?: "div" | "main";
  className?: string;
  children: ReactNode;
}

// Wrapper die de redesign-tokens (styles/sketchbook.module.css) activeert.
// data-portfolio is het haakje voor de globale regels in app/globals.css
// (scroll-padding, focusring, print): die gelden enkel waar deze wrapper staat.
export default function PortfolioDesign({ as: Tag = "div", className, children }: PortfolioDesignProps) {
  return (
    <Tag
      className={className ? `${styles.portfolioDesign} ${className}` : styles.portfolioDesign}
      data-portfolio=""
    >
      {children}
    </Tag>
  );
}
