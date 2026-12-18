"use client";

import Link from "next/link";
import { Component, memo, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { lowiCelHoofdstukken, lowiCelIntro, lowiCelSectieId, lowiCelSlot } from "@/content/lowiCellContent";
import { delingStappen, hoofdstukKort, kernzinMarkering, lowiPaginaTekst } from "@/content/lowiCelTekst";
import CtaLink from "@/components/CtaLink";
import HighlightPhrase from "@/components/sketch/HighlightPhrase";
import { SketchScope } from "@/components/sketch/SketchScope";
import { sketchClassName } from "@/components/sketch/sketchClasses";
import Underline from "@/components/sketch/Underline";
import { useLanguage } from "@/hooks/useLanguage";
import { useScrollVoortgang } from "@/hooks/useScrollVoortgang";
import { useSectionTracking } from "@/hooks/useSectionTracking";
import { useSketchReveal, type SketchState } from "@/hooks/useSketchReveal";
import { localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import PapierCel from "./PapierCel";
import { HOOFDSTUK_FASE, isCelFase, type CelFase } from "./celFasen";
import sketch from "@/components/sketch/sketch.module.css";
import styles from "./LowiCelPagina.module.css";

type Hoofdstuk = (typeof lowiCelHoofdstukken)[number];
type Project = { name: string; status?: Bilingual; tagline: Bilingual; caseStudyPath?: string; caseStudyLinkLabel?: Bilingual };

// Bijschrift van de cel. Blijft staan tot Klaas de nieuwe tekst bevestigt
// (HANDOFF, Beslissingen §5).
const ANNOTATIE: Bilingual = { nl: "Artistieke visualisatie · niet op schaal", en: "Artistic visualisation · not to scale" };
const HOOFDSTUK_NAV: Bilingual = { nl: "Hoofdstukken in de cel", en: "Chapters inside the cell" };
const DEELSTAP_FASEN: readonly CelFase[] = ["deling1", "deling2", "deling3"];

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Een status telt als "actief" wanneer hij op productie/actief wijst.
function isActief(status?: Bilingual): boolean {
  return status ? /productie|actief|production|active|live/i.test(status.nl) : false;
}

const HoofdstukMetTracking = memo(function HoofdstukMetTracking(props: { hoofdstuk: Hoofdstuk; index: number; deelFase: CelFase | null }) {
  const [sectieRef] = useSectionTracking<HTMLElement>(lowiCelSectieId(props.hoofdstuk.id));
  const sketchState = useSketchReveal(sectieRef);
  return <HoofdstukSectie {...props} sectieRef={sectieRef} sketchState={sketchState} />;
});

const HoofdstukSectie = memo(function HoofdstukSectie({ hoofdstuk, index, deelFase, sectieRef, sketchState }: {
  hoofdstuk: Hoofdstuk; index: number; deelFase: CelFase | null; sectieRef: RefObject<HTMLElement | null>; sketchState: SketchState;
}) {
  const { language, t } = useLanguage();
  const id = lowiCelSectieId(hoofdstuk.id);
  const isDeling = hoofdstuk.id === "groei";

  return <section ref={sectieRef} id={id} data-section-id={id} data-phase={HOOFDSTUK_FASE[hoofdstuk.id]} aria-labelledby={`${id}-titel`} tabIndex={-1}
    className={isDeling ? `${styles.hoofdstuk} ${styles.hoofdstukDeling}` : styles.hoofdstuk}>
    <SketchScope state={sketchState}>
      {/* papieren kaartje boven de cel (feat/diorama-paginas) */}
      <div className={styles.kaartje}>
      <p className={styles.nummer}>{String(index + 1).padStart(2, '0')} / 07</p>
      <h2 id={`${id}-titel`} className={styles.hoofdstukTitel}>{t(hoofdstuk.titel)}</h2>
      <p className={styles.kernzin}>
        <HighlightPhrase text={t(hoofdstuk.kernzin)} phrase={t(kernzinMarkering[hoofdstuk.id])} delay={2} />
      </p>
      <div className={styles.twee}>
        <div>
          <h3 className={`${styles.tweeKop} ${styles.tweeKopCel}`}>{t(lowiPaginaTekst.inDeCel)}</h3>
          <p className={styles.tweeTekst}>{t(hoofdstuk.biologie)}</p>
        </div>
        <div>
          <h3 className={`${styles.tweeKop} ${styles.tweeKopLowi}`}>{t(lowiPaginaTekst.binnenLowi)}</h3>
          <p className={styles.tweeTekst}>{t(hoofdstuk.lowi)}</p>
        </div>
      </div>
      {hoofdstuk.id === 'bouwen' && <details className={styles.bewijs}>
        <summary>{t({ nl: 'Van idee naar systeem · Nidus', en: 'From idea to system · Nidus' })}<span className={styles.plus} aria-hidden="true">+</span></summary>
        <div className={styles.bewijsInhoud}>
          <p className={styles.tweeTekst}>{t({ nl: 'De mobiele interface spreekt met nidus-api. De API ontsluit data in Supabase; Raspberry Pi-workers voeren terugkerende taken uit. Interfaces, verwerking en opslag hebben elk hun eigen verantwoordelijkheid.', en: 'The mobile interface talks to nidus-api. The API exposes data in Supabase; Raspberry Pi workers run recurring tasks. Interfaces, processing and storage each have their own responsibility.' })}</p>
          <Link className={styles.tekstLink} href={localizedPath('/nidus#nidus-architectuur', language)}>{t({ nl: 'Bekijk de architectuur', en: 'Explore the architecture' })} <span aria-hidden="true">↗</span></Link>
        </div>
      </details>}
      </div>
      {isDeling && <>
        {/* De drie deelstanden als compacte lijst die onder de hoofdstukbalk
            blijft plakken terwijl de cel deelt; de actieve stap is gemarkeerd. */}
        <div className={`${styles.kaartje} ${styles.deelKaart}`}>
          <ol className={styles.deelstappen}>
            {delingStappen.map((stap, stapIndex) => {
              const actief = deelFase === DEELSTAP_FASEN[stapIndex];
              return <li key={stap.nl} aria-current={actief ? 'step' : undefined} className={actief ? `${styles.deelstap} ${styles.deelstapActief}` : styles.deelstap}>
                <span className={styles.deelstapLetter} aria-hidden="true">{'abc'[stapIndex]}</span>
                <span className={styles.deelstapTekst}>{t(stap)}</span>
              </li>;
            })}
          </ol>
          <p className={styles.deelstappenNoot}>{t(lowiPaginaTekst.deelstappenNoot)}</p>
        </div>
        {/* Scrollafstand per deelstand, buiten het kaartje: data-phase zonder
            data-section-id (useScrollVoortgang). */}
        <div className={styles.deelRuimte} aria-hidden="true">
          {DEELSTAP_FASEN.map((fase) => <div key={fase} data-phase={fase} className={styles.deelHalte} />)}
        </div>
      </>}
    </SketchScope>
  </section>;
});

// memo: een nieuwe stand van de cel hoeft de projecten (met hun eigen kleine
// cel) niet opnieuw te renderen
const Projecten = memo(function Projecten({ projects }: { projects: Project[] }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const sketchState = useSketchReveal(ref);

  return <section ref={ref} id="lowi-projecten" className={styles.projecten} aria-labelledby="lowi-slot-titel" tabIndex={-1}>
    <SketchScope state={sketchState}>
      <div className={styles.projectenKop}>
        <p className={styles.eyebrow}>{t(lowiPaginaTekst.projectenEyebrow)}</p>
        <h2 id="lowi-slot-titel" className={styles.projectenTitel}>{t(lowiCelSlot.titel)}</h2>
        <p className={styles.projectenTekst}>{t(lowiCelSlot.tekst)}</p>
        <div className={styles.kleineCel}>
          <PapierCel fase="deling3" bijschrift={ANNOTATIE} toonLabels={false} toonKader={false} stil />
        </div>
      </div>
      <div className={styles.projectenKaarten}>
        {/* van de gedeelde cel naar de drie richtingen */}
        <svg className={sketchClassName(styles.projectenPijlen, sketchState)} viewBox="0 0 120 660" aria-hidden="true" focusable="false">
          <g style={{ "--sk-stroke": "var(--teal)" } as CSSProperties}>
            {/* begint in de kolomgoot, niet over de tekst */}
            <path className={`${sketch.line} ${sketch.delay1}`} d="M54 340 C 78 340, 76 90, 110 70" />
            <path className={`${sketch.line} ${sketch.delay2}`} d="M98 60 L112 70 L98 82" />
          </g>
          <g style={{ "--sk-stroke": "var(--accent)" } as CSSProperties}>
            <path className={`${sketch.line} ${sketch.delay2}`} d="M54 340 C 80 340, 84 350, 110 350" />
            <path className={`${sketch.line} ${sketch.delay3}`} d="M98 340 L112 350 L98 360" />
            <path className={`${sketch.line} ${sketch.delay2}`} d="M54 340 C 78 340, 76 600, 110 620" />
            <path className={`${sketch.line} ${sketch.delay3}`} d="M98 610 L112 620 L99 632" />
          </g>
        </svg>
        {projects.map((project, i) => {
          const actief = isActief(project.status);
          return <article key={project.name} className={actief ? styles.kaart : `${styles.kaart} ${styles.kaartAccent}`}>
            {project.status ? <span className={actief ? styles.status : `${styles.status} ${styles.statusAccent}`}>{t(project.status)}</span> : null}
            <h3 className={styles.kaartTitel}>{project.name}</h3>
            <p className={styles.kaartTagline}>{t(project.tagline)}</p>
            {i === 0 ? <CtaLink href={lowiCelSlot.ctaHref} interactionId="lowi_cel_cta_nidus" variant="primary">
              {t(lowiCelSlot.ctaLabel)} <span aria-hidden="true">→</span>
            </CtaLink> : project.caseStudyPath && project.caseStudyLinkLabel ? <CtaLink href={project.caseStudyPath} interactionId="lowi_cel_cta_oudenaarde" variant="link" arrow>
              {t(project.caseStudyLinkLabel)}
            </CtaLink> : null}
          </article>;
        })}
        <MeerWerk />
      </div>
    </SketchScope>
  </section>;
});

function MeerWerk() {
  const { language, t } = useLanguage();
  // geen doodlopend einde: ook hier een weg naar contact (review 17/12)
  return <div className={styles.meerWerk}>
    <Link className={styles.tekstLink} href={localizedPath('/#werk', language)}>{t({ nl: 'Meer werk bekijken', en: 'Explore more work' })} <span aria-hidden="true">→</span></Link>
    <Link className={styles.tekstLink} href={localizedPath('/#contact', language)}>{t({ nl: 'Contact opnemen', en: 'Get in touch' })} <span aria-hidden="true">→</span></Link>
  </div>;
}

// De links naar de zeven hoofdstukken: als nummerknoppen (mobiele opstelling)
// of als balk met de naam erbij. memo: ze renderen enkel opnieuw wanneer het
// actieve hoofdstuk wisselt, niet bij elke stand van de cel.
const HoofdstukLinks = memo(function HoofdstukLinks({ kort = false, actief }: { kort?: boolean; actief: number }) {
  const { t } = useLanguage();
  return <>{lowiCelHoofdstukken.map((hoofdstuk, index) => {
    const nummer = String(index + 1).padStart(2, '0');
    return <a key={hoofdstuk.id} href={`#${lowiCelSectieId(hoofdstuk.id)}`}
      aria-current={index === actief ? 'step' : undefined}
      aria-label={kort ? `${nummer} · ${t(hoofdstuk.titel)}` : undefined}
      data-start={!kort && index === 0 && actief < 0 ? '' : undefined}>
      {kort ? nummer : <><b>{nummer}</b><span className={styles.balkNaam}>{t(hoofdstukKort[hoofdstuk.id])}</span></>}
    </a>;
  })}</>;
});

// Het introkaartje hangt niet af van de stand van de cel (memo).
const Intro = memo(function Intro() {
  const { t } = useLanguage();
  const introRef = useRef<HTMLElement>(null);
  const introState = useSketchReveal(introRef);
  return (
    <header ref={introRef} className={styles.intro} data-phase="overzicht">
      <SketchScope state={introState}>
        {/* zelfde papieren kaartje als op home en Nidus (feat/diorama-paginas) */}
        <div className={`${styles.kaartje} ${styles.introKaartje}`}>
          <p className={styles.eyebrow}>{t({ nl: 'Een persoonlijk lab van Klaas Vanslambrouck', en: 'A personal lab by Klaas Vanslambrouck' })}</p>
          <h1 className={styles.titel}>{t(lowiCelIntro.titel)}</h1>
          <p className={styles.ondertitel}>{t(lowiCelIntro.ondertitel)}</p>
          <p className={styles.lead}>
            {t({ nl: 'Ik ', en: 'I ' })}
            <Underline delay={2}>{t({ nl: 'onderzoek', en: 'explore' })}</Underline>
            {t({ nl: ' hoe dingen werken. En bouw om te ontdekken wat ermee kan.', en: ' how things work. And build to find out what they can do.' })}
          </p>
          <p className={styles.introTekst}>{t({ nl: 'AI, biologie, systemen en verhalen komen hier samen.', en: 'AI, biology, systems and stories meet here.' })}</p>
          <div className={styles.introLinks}>
            <a className={styles.tekstLink} href="#lowi-cel-grens">{t(lowiCelIntro.scrollHint)} <span aria-hidden="true">↓</span></a>
            <a className={styles.tekstLink} href="#lowi-projecten">{t({ nl: 'Direct naar de projecten', en: 'Skip to the projects' })}</a>
          </div>
        </div>
      </SketchScope>
    </header>
  );
});

// LOWI-pagina (docs/redesign/artboards/Lowi.dc.html): tekst links, één sticky
// SVG-cel rechts die per hoofdstuk van stand wisselt. Zonder JS staat de cel
// in het overzicht en is alle tekst zichtbaar.
export default function LowiCelPagina({ projects }: { projects: Project[] }): ReactElement {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const { actieveFase, actiefHoofdstukIndex } = useScrollVoortgang(containerRef);
  const fase: CelFase = isCelFase(actieveFase) ? actieveFase : "overzicht";
  const deelFase = fase.startsWith("deling") ? fase : null;
  const [sceneFailed, setSceneFailed] = useState(false);

  return <div className={styles.pagina}>
    <div ref={containerRef} className={styles.celgrid}>
      <div className={styles.celKolom}>
        {/* Nummerknoppen van de mobiele opstelling: een eigen laag naast de
            cel, zodat ze bij toetsenbordfocus boven de kaartjes komen. */}
        <nav className={styles.hoofdstukKnoppen} aria-label={t(HOOFDSTUK_NAV)}><HoofdstukLinks kort actief={actiefHoofdstukIndex} /></nav>
        <div className={styles.celPlek}>
          {!sceneFailed && <SceneBoundary onFailure={() => setSceneFailed(true)}>
            <PapierCel fase={fase} bijschrift={ANNOTATIE} className={styles.cel} scrollContainer={containerRef} />
          </SceneBoundary>}
        </div>
      </div>

      <div className={styles.tekstKolom}>
        <Intro />

        <nav className={styles.hoofdstukBalk} aria-label={t(HOOFDSTUK_NAV)}>
          <div className={styles.balkLijst}><HoofdstukLinks actief={actiefHoofdstukIndex} /></div>
        </nav>

        {lowiCelHoofdstukken.map((hoofdstuk, index) => <HoofdstukMetTracking key={hoofdstuk.id} hoofdstuk={hoofdstuk} index={index}
          deelFase={hoofdstuk.id === "groei" ? deelFase : null} />)}
      </div>
    </div>

    <Projecten projects={projects} />
  </div>;
}
