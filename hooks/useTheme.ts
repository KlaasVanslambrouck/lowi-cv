"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  readDocumentTheme,
  setDocumentTheme,
  subscribeToTheme,
  type Theme,
} from "@/context/ThemeContext";

// Leest het thema van <html data-cv-theme> (zie context/ThemeContext.tsx).
// Server-side "dark"; na hydratie de echte stand. Wat er vóór hydratie
// zichtbaar actief is, regelt CSS op html[data-cv-theme].
export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void; toggleTheme: () => void } {
  const theme = useSyncExternalStore<Theme>(subscribeToTheme, readDocumentTheme, () => "dark");
  const setTheme = useCallback((next: Theme) => setDocumentTheme(next), []);
  const toggleTheme = useCallback(() => setDocumentTheme(readDocumentTheme() === "dark" ? "light" : "dark"), []);
  return { theme, setTheme, toggleTheme };
}
