"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { BasisSoort, GeslotenFiguur } from "@/content/gesloten/types";
import { useBeweging } from "@/hooks/useBeweging";
import { useInViewOnce } from "@/hooks/useInViewOnce";
import { useLanguage } from "@/hooks/useLanguage";
import type { Bilingual } from "@/types/content";
import s from "./Figuren.module.css";

// De papieren schema's in het verhaal van "proces in kaart". De code tekent,
// de woorden komen uit de versleutelde inhoud. Elke figuur is gewone HTML
// (leesbaar voor schermlezers, ook zonder de interactie), met hooguit één
// knop of keuze, en zonder eindeloze animaties: wat beweegt, beweegt één
// keer bij het in beeld komen, en enkel met Beweging aan.

type Figuur<F extends GeslotenFiguur["figuur"]> = Extract<GeslotenFiguur, { figuur: F }>;

function Vel({ breed = false, bijschrift, children }: { breed?: boolean; bijschrift: Bilingual; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <figure className={`${s.figuur} ${breed ? s.breed : ""}`}>
      <div className={s.vel}>{children}</div>
      <figcaption className={s.bijschrift}>{t(bijschrift)}</figcaption>
    </figure>
  );
}

/** Eén keer zichtbaar worden; zonder Beweging meteen. */
function useOnthul<T extends Element>() {
  const [ref, zichtbaar] = useInViewOnce<T>({ threshold: 0.3 });
  const [beweging] = useBeweging();
  return [ref, zichtbaar || !beweging] as const;
}

// ---------- twee processen ----------

function TweeProcessen({ f }: { f: Figuur<"twee-processen"> }) {
  const { t } = useLanguage();
  const [ref, aan] = useOnthul<HTMLDivElement>();
  const [een, twee] = f.processen;
  return (
    <Vel breed bijschrift={f.bijschrift}>
      <div ref={ref} className={s.processen} data-aan={aan}>
        <ul className={s.kanalen} aria-label={t({ nl: "Kanalen", en: "Channels" })}>
          {f.kanalen.map((kanaal) => (
            <li key={kanaal.nl}>{t(kanaal)}</li>
          ))}
        </ul>
        <div className={`${s.baan} ${s.baanEen}`}>
          <span className={s.baanKop}>{t(een.kop)}</span>
          <span className={s.punt}>{t(een.van)}</span>
          <span className={s.lijn} aria-hidden="true" />
          <span className={`${s.punt} ${s.puntEind}`}>{t(een.naar)}</span>
        </div>
        <div className={s.tussen}>
          <span className={s.tussenKop}>{t(f.tussen.kop)}</span>
          <ul>
            {f.tussen.items.map((item) => (
              <li key={item.nl}>{t(item)}</li>
            ))}
          </ul>
        </div>
        <div className={`${s.baan} ${s.baanTwee}`}>
          <span className={s.baanKop}>{t(twee.kop)}</span>
          <span className={s.punt}>{t(twee.van)}</span>
          <span className={s.lijn} aria-hidden="true" />
          <span className={`${s.punt} ${s.puntEind}`}>{t(twee.naar)}</span>
        </div>
      </div>
    </Vel>
  );
}

/**
 * Eén keuze uit n (tabs of een radiogroep): roving tabindex, pijltjes,
 * Home en End, en de keuze volgt de focus (WAI-ARIA APG).
 */
function useKeuze(n: number) {
  const [actief, setActief] = useState(0);
  const knoppen = useRef<(HTMLButtonElement | null)[]>([]);
  function toets(event: KeyboardEvent<HTMLButtonElement>) {
    const naar = { ArrowRight: actief + 1, ArrowDown: actief + 1, ArrowLeft: actief - 1, ArrowUp: actief - 1, Home: 0, End: n - 1 }[event.key];
    if (naar === undefined) return;
    event.preventDefault();
    const volgende = (naar + n) % n;
    setActief(volgende);
    knoppen.current[volgende]?.focus();
  }
  const props = (i: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      knoppen.current[i] = el;
    },
    type: "button" as const,
    tabIndex: i === actief ? 0 : -1,
    onClick: () => setActief(i),
    onKeyDown: toets,
  });
  return { actief, props };
}

// ---------- de sessie van negentig minuten ----------

function Sessie({ f }: { f: Figuur<"sessie"> }) {
  const { t } = useLanguage();
  const { actief, props } = useKeuze(f.blokken.length);
  const id = useId();

  const blok = f.blokken[actief];
  return (
    <Vel breed bijschrift={f.bijschrift}>
      <p className={s.velKop}>{t(f.kop)}</p>
      <div className={s.tijdlijn} role="tablist" aria-label={t(f.kop)}>
        {f.blokken.map((b, i) => (
          <button
            key={b.kop.nl}
            {...props(i)}
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === actief}
            aria-controls={`${id}-paneel`}
            className={s.tijdblok}
          >
            <span className={s.tijdNummer}>{i + 1}</span>
            <span className={s.tijdNaam}>{t(b.kop)}</span>
          </button>
        ))}
      </div>
      <div id={`${id}-paneel`} role="tabpanel" aria-labelledby={`${id}-tab-${actief}`} className={s.paneel} tabIndex={0}>
        <p className={s.paneelKop}>
          <span className={s.paneelNummer}>{actief + 1}/{f.blokken.length}</span> {t(blok.kop)}
        </p>
        <p className={s.paneelTekst}>{t(blok.tekst)}</p>
      </div>
    </Vel>
  );
}

// ---------- de kolom "basis" ----------

const BREEDTES = [78, 62, 88, 54, 70, 84, 58, 74];

function Basis({ f }: { f: Figuur<"basis"> }) {
  const { t } = useLanguage();
  const [gesorteerd, zetGesorteerd] = useState(false);
  const [wissel, setWissel] = useState(false);
  const setGesorteerd = (nieuw: (x: boolean) => boolean) => {
    setWissel(true);
    zetGesorteerd(nieuw);
  };
  const telt = (soort: BasisSoort) => soort !== "afgeleid";
  const rijen = f.rijen.map((soort, i) => ({ soort, i, breedte: BREEDTES[i % BREEDTES.length] }));
  const kolom = (rij: (typeof rijen)[number]) => (
    <li key={rij.i} className={s.bewering} data-soort={rij.soort} data-telt={telt(rij.soort)}>
      <span className={s.streep} style={{ width: `${rij.breedte}%` }} aria-hidden="true" />
      <span className={s.tag}>{t(f.soorten[rij.soort].naam)}</span>
    </li>
  );

  const status = gesorteerd
    ? t(f.status.gesorteerd)
        .replace("{bewijs}", String(rijen.filter((r) => telt(r.soort)).length))
        .replace("{notitie}", String(rijen.filter((r) => !telt(r.soort)).length))
    : t(f.status.capture);

  return (
    <Vel breed bijschrift={f.bijschrift}>
      <dl className={s.legende}>
        {(Object.keys(f.soorten) as BasisSoort[]).map((soort) => (
          <div key={soort} data-soort={soort}>
            <dt>
              <span className={s.bol} aria-hidden="true" />
              {t(f.soorten[soort].naam)}
            </dt>
            <dd>{t(f.soorten[soort].uitleg)}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className={s.knop} onClick={() => setGesorteerd((x) => !x)}>
        {t(gesorteerd ? f.knoppen.terug : f.knoppen.sorteer)}
      </button>
      {/* een korte zin voor schermlezers, niet de hele lijst opnieuw */}
      <p className={s.voorlezen} role="status">
        {wissel ? status : ""}
      </p>
      <div className={s.capture} data-gesorteerd={gesorteerd}>
        {gesorteerd ? (
          <>
            <div className={s.captureKolom}>
              <p className={s.captureKop}>{t(f.kolommen.bewijs)}</p>
              <ul>{rijen.filter((r) => telt(r.soort)).map(kolom)}</ul>
            </div>
            <div className={`${s.captureKolom} ${s.notitie}`}>
              <p className={s.captureKop}>{t(f.kolommen.notitie)}</p>
              <ul>{rijen.filter((r) => !telt(r.soort)).map(kolom)}</ul>
            </div>
          </>
        ) : (
          <div className={s.captureKolom}>
            <p className={s.captureKop}>{t(f.kolommen.capture)}</p>
            <ul>{rijen.map(kolom)}</ul>
          </div>
        )}
      </div>
    </Vel>
  );
}

// ---------- drie lagen ----------

function Lagen({ f }: { f: Figuur<"lagen"> }) {
  const { t } = useLanguage();
  const { actief, props } = useKeuze(f.lagen.length);
  const id = useId();
  return (
    <Vel bijschrift={f.bijschrift}>
      <div className={s.lagen}>
        <ol className={s.stapel} role="radiogroup" aria-label={t(f.bijschrift)} aria-describedby={`${id}-uitleg`}>
          {f.lagen.map((laag, i) => (
            <li key={laag.kop.nl} role="none" data-diepte={i} data-actief={i === actief} style={{ zIndex: f.lagen.length - i }}>
              <button {...props(i)} role="radio" aria-checked={i === actief} className={s.laag}>
                <span className={s.laagNummer}>{i + 1}</span>
                <span className={s.laagKop}>{t(laag.kop)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id={`${id}-uitleg`} className={s.laagUitleg}>
          <p className={s.paneelKop}>{t(f.lagen[actief].kop)}</p>
          <p className={s.paneelTekst}>{t(f.lagen[actief].tekst)}</p>
          <p className={s.regel}>{t(f.regel)}</p>
        </div>
      </div>
    </Vel>
  );
}

// ---------- draft, challenged, agreed ----------

function Fases({ f }: { f: Figuur<"fases"> }) {
  const { t } = useLanguage();
  const [ref, aan] = useOnthul<HTMLOListElement>();
  return (
    <Vel bijschrift={f.bijschrift}>
      <ol ref={ref} className={s.fases} data-aan={aan}>
        {f.stappen.map((stap, i) => (
          <li key={stap.nl} style={{ "--vertraging": `${i * 180}ms` } as CSSProperties}>
            <span className={s.stempel}>{t(stap)}</span>
          </li>
        ))}
      </ol>
    </Vel>
  );
}

// ---------- van stoom naar elektriciteit ----------

const MACHINES = [150, 250, 350, 450];

function As({ f }: { f: Figuur<"as"> }) {
  const { t } = useLanguage();
  const STANDEN = ["as", "machine"] as const;
  const { actief, props } = useKeuze(STANDEN.length);
  const stand = STANDEN[actief];
  const [beweging] = useBeweging();
  const id = useId();
  return (
    <Vel breed bijschrift={f.bijschrift}>
      <div className={s.keuzes} role="radiogroup" aria-label={t(f.bijschrift)} aria-describedby={`${id}-uitleg`}>
        {STANDEN.map((sleutel, i) => (
          <button key={sleutel} {...props(i)} role="radio" aria-checked={stand === sleutel} className={s.keuze}>
            {t(f.standen[sleutel].knop)}
          </button>
        ))}
      </div>
      <svg className={s.fabriek} data-stand={stand} data-beweging={beweging} viewBox="0 0 520 190" aria-hidden="true">
        {/* vloer en dak */}
        <path className={s.fabriekLijn} d="M12 172 H508" />
        <path className={s.fabriekDak} d="M12 26 L70 8 L70 26 L140 8 L140 26 L210 8 L210 26 L280 8 L280 26 L350 8 L350 26 L420 8 L420 26 L508 26" />
        {/* de centrale as en de grote motor */}
        <g className={s.oudeAs}>
          <rect className={s.motorGroot} x="24" y="96" width="70" height="76" rx="6" />
          <circle className={s.wiel} cx="59" cy="50" r="16" />
          <path className={s.riem} d="M59 50 L59 96" />
          <path className={s.asLijn} d="M59 50 H486" />
          {MACHINES.map((x) => (
            <g key={x}>
              <circle className={s.wiel} cx={x} cy="50" r="9" />
              <path className={s.riem} d={`M${x - 6} 56 L${x - 6} 108 M${x + 6} 56 L${x + 6} 108`} />
            </g>
          ))}
        </g>
        {/* de machines */}
        {MACHINES.map((x, i) => (
          <g key={x}>
            <rect className={s.machine} x={x - 34} y="108" width="68" height="64" rx="4" />
            <rect className={s.machineRaam} x={x - 22} y="120" width="44" height="18" rx="2" />
            <g className={s.kleineMotor} style={{ transitionDelay: `${i * 90}ms` }}>
              <rect x={x + 14} y="146" width="26" height="20" rx="3" />
              <circle cx={x + 27} cy="156" r="5" />
            </g>
          </g>
        ))}
      </svg>
      <p id={`${id}-uitleg`} className={s.asUitleg}>
        {t(f.standen[stand].uitleg)}
      </p>
    </Vel>
  );
}

// ---------- de keten ----------

function Keten({ f }: { f: Figuur<"keten"> }) {
  const { t } = useLanguage();
  const [ref, aan] = useOnthul<HTMLOListElement>();
  return (
    <Vel breed bijschrift={f.bijschrift}>
      <ol ref={ref} className={s.keten} data-aan={aan}>
        {f.stappen.map((stap, i) => (
          <li key={stap.kop.nl} className={s.schakel} style={{ transitionDelay: `${i * 160}ms` }}>
            <span className={s.schakelNummer}>{i + 1}</span>
            <span className={s.schakelKop}>{t(stap.kop)}</span>
            <span className={s.schakelTekst}>{t(stap.tekst)}</span>
          </li>
        ))}
        <li className={`${s.schakel} ${s.poort}`} style={{ transitionDelay: `${f.stappen.length * 160}ms` }}>
          <span className={s.poortIcoon} aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="M4 10.5 l4 4 8 -9" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={s.schakelKop}>{t(f.poort.kop)}</span>
          <span className={s.schakelTekst}>{t(f.poort.tekst)}</span>
        </li>
      </ol>
    </Vel>
  );
}

export default function Figuur({ figuur }: { figuur: GeslotenFiguur }) {
  switch (figuur.figuur) {
    case "twee-processen":
      return <TweeProcessen f={figuur} />;
    case "sessie":
      return <Sessie f={figuur} />;
    case "basis":
      return <Basis f={figuur} />;
    case "lagen":
      return <Lagen f={figuur} />;
    case "fases":
      return <Fases f={figuur} />;
    case "as":
      return <As f={figuur} />;
    case "keten":
      return <Keten f={figuur} />;
  }
}
