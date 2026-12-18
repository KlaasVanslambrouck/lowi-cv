"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { StadStand } from "@/content/oudenaarde1550";
import { useBeweging } from "@/hooks/useBeweging";
import { MOBIEL, useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import Stad, { rigTransform } from "./Stad";
import { cameraVoor, type Opstelling } from "./stadCamera";

// Het bewegende deel van de scène: de stand (welke plek staat scherp), de
// bewegingsvoorkeur en de camera. Bewust een eigen, klein component: een
// nieuwe halte of een klik op "Beweging" rendert dan enkel de stad opnieuw
// en niet de kaartjes (StadScene). De container met de [data-phase]-haltes
// komt van StadScene. Zelfde opzet als HuisPodium (Nidus) en DorpPodium (home).

// Rustig: onderweg hooguit 20 % uitzoomen.
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0016, max: 0.2 } as const;

// Tablet in portret binnen de mobiele opstelling (zie Scene.module.css).
const TABLET_PORTRET = "(min-width: 600px) and (max-width: 1023px) and (orientation: portrait)";

function opstellingNu(): Opstelling {
  if (!window.matchMedia(MOBIEL).matches) return "desktop";
  return window.matchMedia(TABLET_PORTRET).matches ? "tablet" : "telefoon";
}

export default function StadPodium({ containerRef }: { containerRef: RefObject<HTMLElement | null> }) {
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as StadStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const opstellingRef = useRef<Opstelling>("desktop");
  const [beweging] = useBeweging();

  // De opstelling bijhouden zonder per frame matchMedia te vragen. Staat
  // vóór useScrollCamera, zodat de eerste meting al de juiste camera krijgt.
  useEffect(() => {
    const lijsten = [MOBIEL, TABLET_PORTRET].map((query) => window.matchMedia(query));
    const zet = () => {
      opstellingRef.current = opstellingNu();
    };
    zet();
    lijsten.forEach((lijst) => lijst.addEventListener("change", zet));
    return () => lijsten.forEach((lijst) => lijst.removeEventListener("change", zet));
  }, []);

  useScrollCamera(containerRef, {
    camera: (fase) => cameraVoor(fase, opstellingRef.current),
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });

  return <Stad stand={stand} rigRef={rigRef} />;
}
