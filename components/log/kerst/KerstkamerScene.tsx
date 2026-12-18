"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { LogPost } from "@/content/logPosts";
import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";
import { MOBIEL, useScrollCamera } from "@/hooks/useScrollCamera";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import Kerstkamer, { CAMERA, rigTransform, type KamerStand } from "./Kerstkamer";
import { LogKruimel, LogMeta } from "@/components/log/LogKop";
import logStyles from "@/components/log/LogPost.module.css";
import styles from "@/components/diorama/Scene.module.css";
import eigen from "./KerstkamerScene.module.css";

// De bovenkant van de kerstcase (feat/kerstcase): de papieren woonkamer staat
// sticky over de volle breedte, en de kaartjes scrollen erover. Elk kaartje
// zet de camera op een stuk van het project (data-phase). Daarna volgt het
// lange verhaal als gewone leespagina (LogPostRoute).

// Mobiel: elk kaartje plakt op de hoogste plek waar het nog volledig in beeld
// past, maar nooit hoger dan 38 % van het scherm (zoals op Nidus).
const HEADER = 76;
function plakTop(kaart: HTMLElement): number {
  const vh = window.innerHeight;
  return Math.round(Math.max(HEADER + 8, Math.min(0.38 * vh, vh - kaart.offsetHeight - 0.03 * vh)));
}

function usePlakHoogte(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const kaarten = [...container.querySelectorAll<HTMLElement>("[data-phase] > *")];
    function zet() {
      for (const kaart of kaarten) kaart.style.setProperty("--plak-top", `${plakTop(kaart)}px`);
    }
    zet();
    window.addEventListener("resize", zet);
    const resize = new ResizeObserver(zet);
    kaarten.forEach((kaart) => resize.observe(kaart));
    return () => {
      window.removeEventListener("resize", zet);
      resize.disconnect();
    };
  }, [containerRef]);
}

const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.4 } as const;

// Mobiele opstelling (telefoons en tablets in portret): minder diep inzoomen
// bij de haltes, de strook boven het kaartje is klein.
const MOBIEL_ZOOM = 0.8;

type KamerCamera = (typeof CAMERA)[KamerStand];

// De hele kamer in beeld (overzicht en slot): wat er in de strook scène boven
// het kaartje moet passen, in u. De top van de kerstboom (hoogte 100, z -92)
// is het hoogste punt. Onderaan telt in het overzicht de vloer bij de
// salontafel (z 0); bij het slot ook het statief vooraan (z 62), want daar
// staat het kaartje vast onder de kamer.
const KAMER_TOP = { hoogte: 100, z: -92 } as const;
const KAMER_ONDER: Partial<Record<KamerStand, number>> = { overzicht: 0, slot: 62 };
const KAMER_BREEDTE = 290;
const KLEINSTE_ZOOM = 0.5;
const MARGE = 10;

/**
 * Past de overzichtscamera in de strook tussen de header en het kaartje:
 * zo groot als de strook en de schermbreedte toelaten (nooit groter dan op
 * desktop), en verticaal in het midden van de strook. Zo blijft de kamer
 * zichtbaar boven het titelkaartje, ook op een klein scherm (360 × 740) waar
 * dat kaartje hoog begint, en vult ze de ruimte op een tablet.
 */
export function pasKamerInStrook(
  c: KamerCamera,
  { boven, onder, rigY, u, breedte, zOnder }: { boven: number; onder: number; rigY: number; u: number; breedte: number; zOnder: number },
): KamerCamera {
  const kantel = (Math.abs(c[3]) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(kantel), Math.sin(kantel)];
  // hoogte op het scherm (in u, bij zoom 1) van de top en de onderkant, los van de focushoogte
  const top = KAMER_TOP.hoogte * cos - (KAMER_TOP.z - c[2]) * sin;
  const bodem = -(zOnder - c[2]) * sin;
  const ruimte = Math.max(0, onder - boven - 2 * MARGE);
  const zoom = Math.max(KLEINSTE_ZOOM, Math.min(c[5], ruimte / ((top - bodem) * u), (breedte - 2 * MARGE) / (KAMER_BREEDTE * u)));
  // de top van de kamer komt op `doelTop`: in het midden als er ruimte over is
  const doelTop = boven + MARGE + Math.max(0, (ruimte - (top - bodem) * zoom * u) / 2);
  const focusHoogte = (top - (rigY - doelTop) / (zoom * u)) / cos;
  return [c[0], Math.round(focusHoogte * 10) / 10, c[2], c[3], c[4], Math.round(zoom * 1000) / 1000];
}

/**
 * Meet de strook boven het titelkaartje en boven het slotkaartje, en geeft
 * de aangepaste camera's voor de mobiele opstelling. Enkel bij een wijziging
 * (scherm draait, lettertype geladen) verandert `versie`, zodat de camera
 * opnieuw tekent; tijdens het scrollen wordt er niets gemeten.
 */
function useMobieleCamera(containerRef: RefObject<HTMLElement | null>, rigRef: RefObject<HTMLDivElement | null>) {
  const cameras = useRef<Partial<Record<KamerStand, KamerCamera>>>({});
  const [versie, setVersie] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    const rig = rigRef.current;
    const podium = container?.firstElementChild;
    if (!container || !rig || !(podium instanceof HTMLElement)) return;
    const kaarten = (["overzicht", "slot"] as const).map(
      (stand) => [stand, container.querySelector<HTMLElement>(`[data-phase="${stand}"] > *`)] as const,
    );

    function meet() {
      const nieuw: Partial<Record<KamerStand, KamerCamera>> = {};
      if (window.matchMedia(MOBIEL).matches && rig?.parentElement) {
        const u = rig.parentElement.clientWidth * 0.0025;
        const plakt = parseFloat(getComputedStyle(podium as HTMLElement).top) || 0;
        const begin = container!.getBoundingClientRect().top + window.scrollY;
        for (const [stand, kaart] of kaarten) {
          if (!kaart || u <= 0) continue;
          // het titelkaartje staat in de pagina (scroll 0); het slotkaartje plakt op --plak-top
          const eerste = stand === "overzicht";
          const basis = eerste ? begin : plakt;
          nieuw[stand] = pasKamerInStrook(CAMERA[stand], {
            boven: basis,
            onder: eerste ? kaart.getBoundingClientRect().top + window.scrollY : plakTop(kaart),
            rigY: basis + rig.offsetTop,
            u,
            breedte: window.innerWidth,
            zOnder: KAMER_ONDER[stand] ?? 0,
          });
        }
      }
      cameras.current = nieuw;
      setVersie(JSON.stringify(nieuw));
    }

    meet();
    window.addEventListener("resize", meet);
    const resize = new ResizeObserver(meet);
    for (const [, kaart] of kaarten) if (kaart) resize.observe(kaart);
    return () => {
      window.removeEventListener("resize", meet);
      resize.disconnect();
    };
  }, [containerRef, rigRef]);

  return { cameras, versie };
}

/**
 * De kamer met haar camera. Dit kleine component bezit alles wat verandert
 * tijdens het scrollen (de stand, Beweging aan/uit, de rig), zodat een
 * standwissel enkel de kamer opnieuw tekent en niet de kaartjes ernaast.
 */
function Podium({ containerRef }: { containerRef: RefObject<HTMLElement | null> }) {
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as KamerStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  const { cameras, versie } = useMobieleCamera(containerRef, rigRef);
  useScrollCamera(containerRef, {
    camera: (fase) => {
      const c = CAMERA[fase as KamerStand] ?? CAMERA.overzicht;
      if (!window.matchMedia(MOBIEL).matches) return c;
      return cameras.current[fase as KamerStand] ?? [c[0], c[1], c[2], c[3], c[4], c[5] * MOBIEL_ZOOM];
    },
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    sleutel: versie,
    kaartAnker: true,
    boog: BOOG,
  });

  return (
    <div className={`${styles.podiumPlek} ${styles.podiumHoog} ${eigen.podium}`} data-stand={stand}>
      <Kerstkamer stand={stand} rigRef={rigRef} />
    </div>
  );
}

export default function KerstkamerScene({ post }: { post: LogPost }) {
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  usePlakHoogte(containerRef);
  const [introRef] = useSectionTracking<HTMLDivElement>("kerst-intro");
  const rondleiding = post.rondleiding;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="log-titel">
      <Podium containerRef={containerRef} />

      <div className={`${styles.kaarten} ${styles.plakKaarten}`}>
        <div ref={introRef} className={styles.stop} data-phase="overzicht">
          <header id="kerst-intro" data-section-id="kerst-intro" className={`${styles.kaart} ${styles.intro}`}>
            <div className={logStyles.kopRegel}>
              <LogKruimel language={language} />
              <LogMeta post={post} language={language} className={styles.eyebrow} />
            </div>
            <h1 id="log-titel" className={`${styles.titel} ${eigen.titel}`}>
              {t(post.titel)}
            </h1>
            <p className={styles.pitch}>{t(post.lead)}</p>
          </header>
        </div>

        {rondleiding?.haltes.map((halte) => (
          <div key={halte.stand} className={styles.stop} data-phase={halte.stand}>
            <article className={styles.kaart}>
              <p className={styles.eyebrow}>{t(halte.eyebrow)}</p>
              <h2 className={styles.kop}>{t(halte.kop)}</h2>
              <p className={styles.tekst}>{t(halte.tekst)}</p>
            </article>
          </div>
        ))}

        {rondleiding ? (
          <div className={styles.stop} data-phase="slot">
            <div className={styles.kaart}>
              <p className={styles.eyebrow}>{t(rondleiding.brug.eyebrow)}</p>
              <h2 className={styles.kop}>{t(rondleiding.brug.kop)}</h2>
              <p className={styles.tekst}>{t(rondleiding.brug.tekst)}</p>
              <a className={eigen.verder} href="#verhaal">
                {t(rondleiding.brug.link)}
                {" "}
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
