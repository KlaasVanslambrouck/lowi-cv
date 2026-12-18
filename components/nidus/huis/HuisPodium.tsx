"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useBeweging } from "@/hooks/useBeweging";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import Poppenhuis, { rigTransform, type HuisStand } from "./Poppenhuis";
import { LIGGEND, MOBIELE_OPSTELLING, TABLET_PORTRET, cameraVoor, standVanCamera, type Opstelling } from "./huisCamera";

// Het bewegende deel van de Nidus-scène: de stand (welke laag staat scherp),
// de bewegingsvoorkeur en de camera. Bewust een eigen, klein component: een
// nieuwe halte of een klik op "Beweging" rendert dan enkel het poppenhuis
// opnieuw en niet de kaartjes (NidusHuisScene). De container met de
// [data-phase]-haltes komt van NidusHuisScene.

// uitzoomen onderweg: positie = x, hoogte, z (in u), zoom = index 5
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.45 } as const;

// Pas na deze tijd op een halte gaat de rest uit focus. Wie vlot doorscrolt,
// ziet het huis dus niet bij elke halte even uit- en weer aangaan.
const AANKOMST_MS = 140;

function opstellingNu(): Opstelling {
  if (!window.matchMedia(MOBIELE_OPSTELLING).matches) return "desktop";
  if (window.matchMedia(TABLET_PORTRET).matches) return "tablet";
  return window.matchMedia(LIGGEND).matches ? "liggend" : "telefoon";
}

export default function HuisPodium({ containerRef }: { containerRef: RefObject<HTMLElement | null> }) {
  // De stand volgt de camera, niet de scrollpositie: onderweg tussen twee
  // haltes blijft het hele huis zichtbaar ("overzicht"); pas wanneer de
  // camera aankomt, gaan de andere lagen uit focus.
  const [stand, setStand] = useState<HuisStand>("overzicht");
  const rigRef = useRef<HTMLDivElement>(null);
  const opstellingRef = useRef<Opstelling>("desktop");
  const getoondRef = useRef<HuisStand>("overzicht");
  const wachtRef = useRef<{ stand: HuisStand; timer: number } | null>(null);
  const [beweging] = useBeweging();

  function toon(volgende: HuisStand) {
    getoondRef.current = volgende;
    setStand(volgende);
  }

  function volgStand(volgende: HuisStand | null) {
    const doel = volgende ?? "overzicht";
    const wacht = wachtRef.current;
    if (wacht && wacht.stand !== doel) {
      window.clearTimeout(wacht.timer);
      wachtRef.current = null;
    }
    if (doel === getoondRef.current || wachtRef.current) return;
    // vertrekken (of het overzicht) meteen, aankomen na een korte rust
    if (volgende === null || doel === "overzicht") {
      toon(doel);
      return;
    }
    const timer = window.setTimeout(() => {
      wachtRef.current = null;
      toon(doel);
    }, AANKOMST_MS);
    wachtRef.current = { stand: doel, timer };
  }

  // De opstelling (desktop, telefoon, tablet) bijhouden zonder per frame
  // matchMedia te vragen. Staat vóór useScrollCamera, zodat de eerste meting
  // al de juiste camera krijgt.
  useEffect(() => {
    const lijsten = [MOBIELE_OPSTELLING, TABLET_PORTRET, LIGGEND].map((query) => window.matchMedia(query));
    const zet = () => {
      opstellingRef.current = opstellingNu();
    };
    zet();
    lijsten.forEach((lijst) => lijst.addEventListener("change", zet));
    return () => {
      lijsten.forEach((lijst) => lijst.removeEventListener("change", zet));
      if (wachtRef.current) window.clearTimeout(wachtRef.current.timer);
    };
  }, []);

  useScrollCamera(containerRef, {
    camera: (fase) => cameraVoor(fase, opstellingRef.current),
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
      volgStand(standVanCamera(camera, opstellingRef.current));
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });

  return <Poppenhuis stand={stand} rigRef={rigRef} />;
}
