"use client";

import { useRef, type RefObject } from "react";
import { useBeweging } from "@/hooks/useBeweging";
import { MOBIEL, useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import Dorp, { CAMERA, CAMERA_SMAL, rigTransform, type DorpStand } from "./Dorp";

// Het bewegende deel van de home: de stand (welke halte is actief), de
// bewegingsvoorkeur en de camera. Bewust een eigen, klein component: een
// nieuwe halte of een klik op "Beweging" rendert dan enkel het dorp opnieuw
// en niet de kaartjes (DorpScene). De container met de [data-phase]-haltes
// komt van DorpScene.

// uitzoomen onderweg: positie = x, hoogte, z (in u), zoom = index 5
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.45 } as const;

// De mobiele opstelling heeft voor enkele haltes een eigen stand (CAMERA_SMAL).
// De MediaQueryList wordt één keer gemaakt: cameraVoor loopt per frame.
let smal: MediaQueryList | null = null;

function cameraVoor(fase: string) {
  const stand = fase as DorpStand;
  smal ??= window.matchMedia(MOBIEL);
  return (smal.matches ? CAMERA_SMAL[stand] : undefined) ?? CAMERA[stand] ?? CAMERA.overzicht;
}

export default function DorpPodium({ containerRef }: { containerRef: RefObject<HTMLElement | null> }) {
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as DorpStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: cameraVoor,
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    kaartAnker: true,
    boog: BOOG,
  });

  return <Dorp stand={stand} rigRef={rigRef} />;
}
