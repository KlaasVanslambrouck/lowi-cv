"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

// Mag de pagina bewegen? Eén voorkeur voor alle scènes (dorp, poppenhuis,
// papieren cel), zichtbaar te wisselen met een knop (WCAG 2.2.2 en 2.3.3).
// - Bewaard in localStorage ("cv-beweging" = "aan" | "uit").
// - Zonder eigen keuze volgt ze prefers-reduced-motion.
// - Zet html[data-beweging] zodat CSS animaties kan uitzetten.

const SLEUTEL = "cv-beweging";
const EVENT = "cv-beweging";
const QUERY = "(prefers-reduced-motion: reduce)";

function lees(): boolean {
  try {
    const bewaard = window.localStorage.getItem(SLEUTEL);
    if (bewaard === "uit") return false;
    if (bewaard === "aan") return true;
  } catch {
    // localStorage geblokkeerd: val terug op de systeeminstelling
  }
  return !window.matchMedia?.(QUERY).matches;
}

function abonneer(melding: () => void) {
  const media = window.matchMedia?.(QUERY);
  media?.addEventListener("change", melding);
  window.addEventListener("storage", melding);
  window.addEventListener(EVENT, melding);
  return () => {
    media?.removeEventListener("change", melding);
    window.removeEventListener("storage", melding);
    window.removeEventListener(EVENT, melding);
  };
}

/** [beweging aan?, wissel]. Server-side: aan (de eerste klientrender corrigeert). */
export function useBeweging(): [boolean, () => void] {
  const aan = useSyncExternalStore(abonneer, lees, () => true);

  useEffect(() => {
    document.documentElement.dataset.beweging = aan ? "aan" : "uit";
  }, [aan]);

  const wissel = useCallback(() => {
    try {
      window.localStorage.setItem(SLEUTEL, lees() ? "uit" : "aan");
    } catch {
      // niet bewaard, maar de wissel hieronder werkt nog voor deze pagina
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [aan, wissel];
}
