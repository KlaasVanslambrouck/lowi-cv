"use client";

import { useRef, type MouseEvent, type ReactNode, type PointerEvent } from "react";

// Laat de papieren kamer een stukje ronddraaien met vinger of muis, en laat
// uitknipsels reageren op een tik (sneeuwman huppelt, hertje springt...).
// Schrijft enkel een CSS-variabele en een klasse: geen state, geen re-render.
// De server rendert exact dezelfde markup, dus geen hydration mismatch.

const MAX = 32; // graden naar links en rechts
const GEVOELIG = 0.22; // graden per pixel

export default function Orbit({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const sleep = useRef<{ x: number; start: number; bewogen: boolean } | null>(null);
  const draai = useRef(0);
  // Of de laatste aanraking een sleep was: dan is de click die erop volgt geen tik.
  const gesleept = useRef(false);

  function zet(graden: number) {
    draai.current = Math.max(-MAX, Math.min(MAX, graden));
    ref.current?.style.setProperty("--draai", `${draai.current}deg`);
  }

  function neer(e: PointerEvent<HTMLDivElement>) {
    sleep.current = { x: e.clientX, start: draai.current, bewogen: false };
  }

  function beweeg(e: PointerEvent<HTMLDivElement>) {
    const s = sleep.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (!s.bewogen && Math.abs(dx) > 6) {
      s.bewogen = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      ref.current?.classList.add("sleept");
    }
    if (s.bewogen) zet(s.start + dx * GEVOELIG);
  }

  function los() {
    gesleept.current = !!sleep.current?.bewogen;
    sleep.current = null;
    ref.current?.classList.remove("sleept");
  }

  // De tik zelf op click, niet op pointerup: Safari telt enkel click als tik die geluid mag
  // starten (de film opent bij een tik op het huis, Bioscoop).
  function klik(e: MouseEvent<HTMLDivElement>) {
    if (gesleept.current) {
      gesleept.current = false;
      return;
    }
    tik(e.clientX, e.clientY);
  }

  function tik(x: number, y: number) {
    const doel = document
      .elementsFromPoint(x, y)
      .map((el) => el.closest<HTMLElement>("[data-tik]"))
      .find(Boolean);
    if (!doel) return;
    doel.classList.remove("getikt");
    void doel.offsetWidth; // animatie opnieuw starten
    doel.classList.add("getikt");
    // Voor wie meeluistert: een tik op het huis opent de kerstfilm (Bioscoop).
    window.dispatchEvent(new CustomEvent("kerst:tik", { detail: { naam: doel.dataset.tik, x, y } }));
  }

  return (
    <div
      ref={ref}
      className={className}
      aria-hidden="true"
      onPointerDown={neer}
      onPointerMove={beweeg}
      onPointerUp={los}
      onClick={klik}
      onPointerCancel={() => {
        sleep.current = null;
        ref.current?.classList.remove("sleept");
      }}
    >
      {children}
    </div>
  );
}
