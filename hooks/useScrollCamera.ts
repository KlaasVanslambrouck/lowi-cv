"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

// Een camera die vloeiend met het scrollen meegaat, voor de papieren scènes
// (dorp, poppenhuis, cel). Native scroll, geen scroll-hijacking.
//
// - Elk [data-phase]-element in de container is een halte. De camera staat
//   exact op een halte wanneer het midden van dat element op het midden van
//   het scherm staat, en glijdt daartussen mee met de scroll.
// - Rond elke halte blijft de camera even stil (RUST), zodat je het kaartje
//   rustig leest; daartussen een zachte overgang (smoothstep).
// - Lichte inertie (TAU) vlakt schokkerig scrollen met een muiswiel af.
// - Zonder beweging (prefers-reduced-motion of de knop): geen glijden en
//   geen inertie, de camera springt naar de dichtstbijzijnde halte.
// De hook schrijft rechtstreeks naar de DOM via `schrijf`: geen React-render
// per frame.

export type Camera = readonly number[];

const RUST = 0.16; // deel van een overgang waarin de camera blijft staan, aan elke kant
const TAU = 0.14; // seconden, tijdconstante van de inertie

function zacht(f: number): number {
  const x = Math.min(1, Math.max(0, (f - RUST) / (1 - 2 * RUST)));
  return x * x * (3 - 2 * x);
}

export function mengCamera(a: Camera, b: Camera, f: number): number[] {
  return a.map((waarde, i) => waarde + ((b[i] ?? waarde) - waarde) * f);
}

interface Opties {
  /** camera van een halte (de waarde van data-phase) */
  camera: (fase: string) => Camera;
  /** schrijft de camera naar de DOM */
  schrijf: (camera: number[]) => void;
  /** false: geen glijden, enkel springen naar de dichtstbijzijnde halte */
  beweging: boolean;
  /** opnieuw meten en tekenen wanneer deze waarde wijzigt (bv. opengevouwen) */
  sleutel?: unknown;
  /**
   * Boog: bij een grote verplaatsing zoomt de camera onderweg even uit, zoals
   * een echte camerabeweging. `positie` = indexen van x/y(/z) in de camera,
   * `zoom` = index van de zoom, `perEenheid` = uitzoom per eenheid afstand.
   */
  boog?: { positie: readonly number[]; zoom: number; perEenheid: number; max: number };
  /**
   * Mobiele opstelling (zie MOBIEL): meet op het kaartje (eerste kind van de halte) in
   * plaats van op het midden van de halte. Zolang een kaartje door het
   * midden van het scherm loopt, blijft de camera op zijn plek; hij reist
   * enkel in de strook scène tussen twee kaartjes. Zo past de scène bij de
   * tekst die je leest (review 17/12).
   */
  kaartAnker?: boolean;
}

// AFSPRAAK "mobiele opstelling": exact dezelfde query als in
// components/diorama/Scene.module.css (telefoons en tablets in portret).
export const MOBIEL = "(max-width: 760px), (max-width: 1023px) and (orientation: portrait)";

function metBoog(camera: number[], a: Camera, b: Camera, f: number, boog: NonNullable<Opties["boog"]>): number[] {
  const afstand = Math.hypot(...boog.positie.map((i) => (b[i] ?? 0) - (a[i] ?? 0)));
  const dip = Math.min(boog.max, afstand * boog.perEenheid) * Math.sin(Math.PI * f);
  const uit = [...camera];
  uit[boog.zoom] = (uit[boog.zoom] ?? 1) * (1 - dip);
  return uit;
}

export function useScrollCamera(containerRef: RefObject<HTMLElement | null> | undefined, { camera, schrijf, beweging, sleutel, boog, kaartAnker = false }: Opties) {
  const cameraVoor = useEffectEvent(camera);
  const zet = useEffectEvent(schrijf);

  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;
    const haltes = [...container.querySelectorAll<HTMLElement>("[data-phase]")];
    if (!haltes.length) return;

    let doel = 0;
    let huidig = -1;
    let frame = 0;
    let vorige = 0;

    // fractionele halte: 2.4 = 40 % van de weg van halte 2 naar 3
    // kaartjes: stilstaan zolang een kaartje de lijn kruist, reizen in de kier
    function meetOpKaartjes(): number {
      const lijn = window.innerHeight / 2;
      const vakken = haltes.map((h) => (h.firstElementChild ?? h).getBoundingClientRect());
      if (lijn <= vakken[0].bottom) return 0;
      for (let i = 0; i < vakken.length - 1; i++) {
        const boven = vakken[i].bottom;
        const onder = vakken[i + 1].top;
        if (lijn < onder) return i + Math.max(0, Math.min(1, (lijn - boven) / Math.max(1, onder - boven)));
        if (lijn <= vakken[i + 1].bottom) return i + 1;
      }
      return vakken.length - 1;
    }

    function meet(): number {
      if (kaartAnker && window.matchMedia(MOBIEL).matches) return meetOpKaartjes();
      const lijn = window.innerHeight / 2;
      const midden = haltes.map((h) => {
        const r = h.getBoundingClientRect();
        return r.top + Math.min(r.height, window.innerHeight) / 2;
      });
      if (lijn <= midden[0]) return 0;
      for (let i = 0; i < midden.length - 1; i++) {
        if (lijn < midden[i + 1]) return i + (lijn - midden[i]) / (midden[i + 1] - midden[i]);
      }
      return midden.length - 1;
    }

    function toon(p: number) {
      const i = Math.min(haltes.length - 1, Math.floor(p));
      const j = Math.min(haltes.length - 1, i + 1);
      const a = cameraVoor(haltes[i].dataset.phase ?? "");
      const b = cameraVoor(haltes[j].dataset.phase ?? "");
      const f = beweging ? zacht(p - i) : p - i < 0.5 ? 0 : 1;
      const gemengd = mengCamera(a, b, f);
      zet(boog && beweging ? metBoog(gemengd, a, b, f, boog) : gemengd);
    }

    function stap(nu: number) {
      frame = 0;
      const dt = vorige ? Math.min(0.1, (nu - vorige) / 1000) : 1 / 60;
      vorige = nu;
      if (!beweging || huidig < 0) {
        huidig = doel;
      } else {
        huidig += (doel - huidig) * (1 - Math.exp(-dt / TAU));
        if (Math.abs(doel - huidig) < 0.0005) huidig = doel;
      }
      toon(huidig);
      if (huidig !== doel) frame = requestAnimationFrame(stap);
      else vorige = 0;
    }

    function plan() {
      doel = meet();
      if (!frame) frame = requestAnimationFrame(stap);
    }

    plan();
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    const resize = new ResizeObserver(plan);
    resize.observe(container);
    return () => {
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerRef, beweging, sleutel, boog, kaartAnker]);
}
