"use client";

import { useEffect, type ReactNode } from "react";
import { THEME_STORAGE_KEY } from "@/components/themeScript";

export type Theme = "dark" | "light";

// Het thema leeft op <html data-cv-theme>, niet in React-state. Het inline
// script in RootDocument zet het vóór de eerste paint; alle kleuren volgen
// via CSS. Een wissel rendert daardoor enkel wie het thema echt leest
// (hooks/useTheme: de schakelaar), niet de hele pagina.

const EVENT = "cv-theme";

function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

function readPreferredTheme(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** Het thema zoals het nu op het document staat. */
export function readDocumentTheme(): Theme {
  const current = document.documentElement.dataset.cvTheme;
  return isTheme(current) ? current : readStoredTheme() ?? readPreferredTheme();
}

export function setDocumentTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // localStorage kan geblokkeerd zijn; het thema van deze pagina wisselt toch.
  }
  document.documentElement.dataset.cvTheme = theme;
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeToTheme(melding: () => void) {
  // "storage": een wissel in een ander tabblad
  const opStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY || !isTheme(event.newValue)) return;
    document.documentElement.dataset.cvTheme = event.newValue;
    melding();
  };
  window.addEventListener(EVENT, melding);
  window.addEventListener("storage", opStorage);
  return () => {
    window.removeEventListener(EVENT, melding);
    window.removeEventListener("storage", opStorage);
  };
}

// Vangnet: staat het attribuut er niet (inline script geblokkeerd), dan zet
// de provider het na mount. Het attribuut blijft staan bij unmount, zodat een
// navigatie tussen pagina's niet terugvalt op het systeemthema.
export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!isTheme(document.documentElement.dataset.cvTheme)) {
      document.documentElement.dataset.cvTheme = readDocumentTheme();
      window.dispatchEvent(new Event(EVENT));
    }
  }, []);

  return <>{children}</>;
}
