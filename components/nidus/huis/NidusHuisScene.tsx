"use client";

import { useRef, type ReactNode } from "react";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import { SketchScope } from "@/components/sketch/SketchScope";
import { NIDUS_HIGHLIGHTS, NIDUS_LAYER_EYEBROW, nidusRedesignCopy as copy } from "@/components/nidus/nidusRedesignCopy";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal } from "@/hooks/useSketchReveal";
import type { Bilingual } from "@/types/content";
import type { NidusCaseStudyContent } from "@/types/nidusCaseStudy";
import { useBeweging } from "@/hooks/useBeweging";
import { useScrollCamera } from "@/hooks/useScrollCamera";
import Poppenhuis, { CAMERA, rigTransform, type HuisStand } from "./Poppenhuis";
import styles from "@/components/diorama/Scene.module.css";

// De bovenkant van de Nidus-pagina als één scène (feat/diorama-paginas):
// het papieren poppenhuis staat sticky over de volle breedte, en de kaartjes
// scrollen erover. Elk kaartje zet de camera op een laag van de architectuur
// (data-phase, zoals de cel op de LOWI-pagina). Vervangt NidusIntro en de
// vroegere architectuursectie: dezelfde inhoud, zelfde ankers
// (#nidus-intro, #nidus-architectuur) en sectie-id's.

type Laag = "ai" | "client" | "api" | "data" | "edge";

const STOPS: { laag: Laag; titel: Bilingual; zin: Bilingual }[] = [
  {
    laag: "ai",
    titel: { nl: "Op de nok: het nest", en: "On the ridge: the nest" },
    zin: { nl: "Nidus is Latijn voor nest. De AI broedt bovenop het huis.", en: "Nidus is Latin for nest. The AI sits on top of the house." },
  },
  {
    laag: "client",
    titel: { nl: "Zolder: de schermen", en: "Attic: the screens" },
    zin: { nl: "Twee ramen op hetzelfde huis: het webdashboard en de app.", en: "Two windows onto the same house: the web dashboard and the app." },
  },
  {
    laag: "api",
    titel: { nl: "Eerste verdieping: één deur", en: "First floor: one door" },
    zin: { nl: "Alles wat schrijft, gaat langs deze ene deur.", en: "Everything that writes goes through this one door." },
  },
  {
    laag: "data",
    titel: { nl: "Gelijkvloers: de data", en: "Ground floor: the data" },
    zin: { nl: "Hier blijft alles bewaard. De rest van het huis is wegwerpbaar.", en: "Everything is kept here. The rest of the house is disposable." },
  },
  {
    laag: "edge",
    titel: { nl: "Tuinhuis: de Pi", en: "Garden shed: the Pi" },
    zin: { nl: "Een Raspberry Pi in het thuisnetwerk doet het terugkerende werk.", en: "A Raspberry Pi on the home network does the recurring work." },
  },
];

const TEKST = {
  tourKop: { nl: "Loop door het huis", en: "Walk through the house" },
  tourZin: {
    nl: "Elke verdieping is een laag van de architectuur. Scroll, en de camera neemt je mee van het nest naar de kelder.",
    en: "Each floor is a layer of the architecture. Scroll, and the camera takes you from the nest down to the cellar.",
  },
  principes: { nl: "Huisregels", en: "House rules" },
  principesZin: { nl: "Drie regels houden het huis overeind.", en: "Three rules keep the house standing." },
} satisfies Record<string, Bilingual>;

// "Nidus — case study" → "Nidus" groot, "— case study" klein erachter.
function splitTitle(title: string): [string, string | null] {
  const index = title.indexOf(" — ");
  return index === -1 ? [title, null] : [title.slice(0, index), title.slice(index + 1)];
}

function Kaart({ fase, id, sectie, className, children }: {
  fase: HuisStand; id?: string; sectie?: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={styles.stop} data-phase={fase}>
      <article id={id} data-section-id={sectie} className={`${styles.kaart} ${className ?? ""}`}>
        {children}
      </article>
    </div>
  );
}

interface NidusHuisSceneProps {
  content: NidusCaseStudyContent;
  status?: Bilingual;
}

// uitzoomen onderweg: positie = x, hoogte, z (in u), zoom = index 5
const BOOG = { positie: [0, 1, 2], zoom: 5, perEenheid: 0.0024, max: 0.45 } as const;

export default function NidusHuisScene({ content, status }: NidusHuisSceneProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  const { actieveFase } = useScrollVoortgang(containerRef);
  const stand = (actieveFase ?? "overzicht") as HuisStand;
  const rigRef = useRef<HTMLDivElement>(null);
  const [beweging] = useBeweging();
  useScrollCamera(containerRef, {
    camera: (fase) => {
      const c = CAMERA[fase as HuisStand] ?? CAMERA.overzicht;
      // Mobiel: een paar graden meer draaien, anders staat het linkerdakvlak
      // bijna op de kant en tekent het als een haarlijn.
      return window.matchMedia("(max-width: 760px)").matches ? [c[0], c[1], c[2], c[3], c[4] + 10, c[5]] : c;
    },
    schrijf: (camera) => {
      if (rigRef.current) rigRef.current.style.transform = rigTransform(camera);
    },
    beweging,
    boog: BOOG,
  });
  const [introRef] = useSectionTracking<HTMLDivElement>("nidus-intro");
  const [archRef] = useSectionTracking<HTMLDivElement>("nidus-architectuur");
  const sketchState = useSketchReveal(introRef);
  const [titleMain, titleRest] = splitTitle(t(content.intro.title));
  const titels = content.sectionTitles;

  return (
    <section ref={containerRef} className={styles.scene} aria-labelledby="nidus-titel">
      <div className={styles.podiumPlek}>
        <Poppenhuis stand={stand} rigRef={rigRef} />
      </div>

      <div className={styles.kaarten}>
        <div ref={introRef} className={styles.stop} data-phase="overzicht">
          <header id="nidus-intro" data-section-id="nidus-intro" className={`${styles.kaart} ${styles.intro}`}>
            <SketchScope state={sketchState}>
              {/* "— case study" staat als eyebrow boven "Nidus" (flex-volgorde),
                  maar blijft deel van de h1 */}
              <h1 id="nidus-titel" className={`${styles.titel} ${styles.titelMetEyebrow}`}>
                <span>{titleMain}</span>
                {titleRest ? <span className={styles.titelRest}>{titleRest.replace(/^—\s*/, "")}</span> : null}
              </h1>
              <p className={styles.ondertitel}>
                <HighlightPhrase text={t(content.intro.subtitle)} phrase={t(NIDUS_HIGHLIGHTS.introSubtitle)} delay={2} />
              </p>
              <p className={styles.pitch}>{t(content.intro.pitch)}</p>
              {status ? <p className={styles.status}>{t(status)}</p> : null}
              <nav className={styles.pageNav} aria-label={t(copy.pageNav)}>
                <a href="#nidus-architectuur">{t(titels.architecture)}</a>
                <a href="#nidus-screenshots">{t(copy.interface)}</a>
                <a href="#nidus-decision-log">{t(copy.decisions)}</a>
                <a href="#nidus-code">{t(titels.code)}</a>
              </nav>
            </SketchScope>
          </header>
        </div>

        <div ref={archRef} className={styles.stop} data-phase="overzicht">
          <div id="nidus-architectuur" data-section-id="nidus-architectuur" className={`${styles.kaart} ${styles.tourKaart}`}>
            <p className={styles.eyebrow}>{t(NIDUS_LAYER_EYEBROW)}</p>
            <h2 className={styles.kop}>{t(titels.architecture)}</h2>
            <p className={styles.tekst}>
              <strong>{t(TEKST.tourKop)}.</strong> {t(TEKST.tourZin)}
            </p>
          </div>
        </div>

        {STOPS.map((stop) => {
          const delen = content.architecture.filter((c) => c.layer === stop.laag);
          return (
            <Kaart key={stop.laag} fase={stop.laag}>
              <p className={styles.eyebrow}>{stop.laag}</p>
              <h2 className={styles.kop}>{t(stop.titel)}</h2>
              <p className={styles.zin}>{t(stop.zin)}</p>
              <ul className={styles.delen}>
                {delen.map((deel) => (
                  <li key={deel.id}>
                    <h3 className={styles.deelNaam}>{deel.name}</h3>
                    <p className={styles.deelTech}>
                      {deel.tech} · {deel.hosting}
                    </p>
                    <p className={styles.tekst}>{t(deel.role)}</p>
                  </li>
                ))}
              </ul>
            </Kaart>
          );
        })}

        <Kaart fase="principes" className={styles.principesKaart}>
          <h2 className={styles.kop}>{t(TEKST.principes)}</h2>
          <p className={styles.zin}>{t(TEKST.principesZin)}</p>
          <ol className={styles.principes}>
            {content.principles.map((principe) => (
              <li key={principe.nl}>{t(principe)}</li>
            ))}
          </ol>
        </Kaart>
      </div>
    </section>
  );
}
