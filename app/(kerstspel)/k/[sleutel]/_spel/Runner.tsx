"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { bewaard } from "./bewaard";
import Scorelijst from "./Scorelijst";
import { DEMO_ROUTES, ETAPPES, type Etappe } from "@/lib/kerstspel/runner/etappes";
import { HARTEN } from "@/lib/kerstspel/runner/motor";
import { maakRoute } from "@/lib/kerstspel/runner/route";
import { type Gezichten, gooiGezichtenWeg, laadGezichten, wieOpDeKaart } from "./gezichten";
import { koppelInvoer } from "./invoer";
import Laadscherm from "./Laadscherm";
import type { Bron } from "./laden";
import { maakMelder, maakVerhaler, nieuweSpelId } from "./melden";
import { Sessie } from "./sessie";
import { Tekenaar } from "./tekenen/scene";
import { zetModellen } from "./tekenen/figuren";
import { laadModellen } from "./tekenen/modellen";
import { laadProps, zetProps } from "./tekenen/props";
import { laadWereld } from "./tekenen/wereld";
import styles from "./spel.module.css";

/** De weg terug naar de kerstkaart en de film; null als die hier niet ingesteld is. */
export interface Uitwegen {
  kaart: string | null;
  film: string | null;
}

/** `?etappe=N` begint bij etappe N, zoals in het prototype (om te testen). */
function startEtappe(): number {
  const n = Number(new URLSearchParams(window.location.search).get("etappe"));
  return Number.isInteger(n) && n >= 1 && n <= ETAPPES.length ? n - 1 : 0;
}

export default function Runner({ bron, sleutel, uitwegen }: { bron: Bron; sleutel: string; uitwegen: Uitwegen }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sessie, setSessie] = useState<Sessie | null>(null);
  const [laden, setLaden] = useState(0.2);
  const [klaar, setKlaar] = useState(false);
  const [gezichten, setGezichten] = useState<Gezichten>({});

  // De gezichtjes los van de wereld: klein, en het spel wacht er niet op.
  useEffect(() => {
    let weg = false;
    let geladen: Gezichten = {};
    laadGezichten(bron.bestanden).then((g) => {
      geladen = g;
      if (weg) gooiGezichtenWeg(g);
      else setGezichten(g);
    });
    return () => {
      weg = true;
      gooiGezichtenWeg(geladen);
    };
  }, [bron]);

  useEffect(() => {
    const el = canvas.current!;
    const tekenaar = new Tekenaar(el);
    const routes = (bron.routes ?? DEMO_ROUTES).map((punten) => maakRoute(punten));
    const s = new Sessie(tekenaar, routes, bewaard, startEtappe(), maakMelder(sleutel, bewaard.bijnaam), nieuweSpelId, maakVerhaler(sleutel));

    const pas = () => tekenaar.grootte(el.clientWidth, el.clientHeight);
    const kijker = new ResizeObserver(pas);
    kijker.observe(el);
    pas();
    const ontkoppel = koppelInvoer(wrap.current!, { onActie: s.actie, onKaartToets: s.kaartToets });
    s.begin();
    setSessie(s);

    let weg = false;
    Promise.all([
      laadWereld(tekenaar.renderer, bron.bestanden, bron.wereldInfo, (f) => setLaden(0.2 + 0.8 * f)),
      laadModellen(bron.bestanden),
      laadProps(bron.bestanden),
    ]).then(([wereld, modellen, props]) => {
      if (weg) return;
      zetModellen(modellen);
      zetProps(props);
      s.zetWereld(wereld); // bouwt de etappe opnieuw, nu met de modellen en de props
      setKlaar(true);
    });

    // Alleen in `next dev`: een haakje voor de rooktest (wordt uit de productiebuild gehaald).
    if (process.env.NODE_ENV === "development") (window as unknown as { __kerstspel?: unknown }).__kerstspel = { sessie: s };

    return () => {
      weg = true;
      s.stop();
      ontkoppel();
      kijker.disconnect();
      tekenaar.dispose();
    };
  }, [bron, sleutel]);

  return (
    <div ref={wrap} className={styles.spel}>
      <canvas ref={canvas} className={styles.canvas} />
      {sessie && <Bovenlaag sessie={sessie} sleutel={sleutel} gezichten={gezichten} uitwegen={uitwegen} />}
      <Laadscherm voortgang={laden} klaar={klaar} />
    </div>
  );
}

function Bovenlaag({ sessie, sleutel, gezichten, uitwegen }: { sessie: Sessie; sleutel: string; gezichten: Gezichten; uitwegen: Uitwegen }) {
  const ui = useSyncExternalStore(sessie.subscribe, sessie.getState, sessie.getState);
  const etappe = sessie.etappes[ui.etappe];
  const hudZichtbaar = ui.scherm !== "titel";

  return (
    <>
      {hudZichtbaar && (
        <div className={styles.hud}>
          <div className={styles.balk}>
            <span className={styles.pil}>
              <Wie etappe={etappe} gezichten={gezichten} klein />
              {ui.etappe + 1}. {etappe.titel}
            </span>
            <span className={styles.pil}>
              {"❤️".repeat(Math.max(0, ui.harten))}
              {"🤍".repeat(HARTEN - Math.max(0, ui.harten))} &nbsp;⭐ {ui.punten}
            </span>
          </div>
          <div className={styles.voortgang}>
            <i ref={(el) => sessie.koppelBalk(el)} />
            <b>🧦</b>
          </div>
          <div className={`${styles.tip} ${ui.tip ? styles.aan : ""}`}>{etappe.toets}</div>
          <div key={ui.toast?.nr} className={`${styles.toast} ${ui.toast ? styles.aan : ""}`}>
            {ui.toast?.tekst}
          </div>
        </div>
      )}

      {ui.scherm === "titel" && (
        <Kaart knop="Start ▶" onKnop={sessie.start}>
          <Uitweg uitwegen={uitwegen} filmLabel="film" boven />
          <h1>De nacht na de foto</h1>
          <p>
            Iedereen slaapt. De kleine sok is van de platenkast gevallen en onder de zetel gerold.
            <br />
            Breng hem terug voor het ochtend is! 🧦
          </p>
          <Record niveau={ui.niveau} />
          <Bijnaam onStart={sessie.start} />
          <Scorelijst sleutel={sleutel} compact />
        </Kaart>
      )}
      {ui.scherm === "intro" && (
        <Kaart knop="Go!" onKnop={sessie.go}>
          <h2>
            Etappe {ui.etappe + 1} van {sessie.etappes.length}
          </h2>
          <h1>{etappe.titel}</h1>
          {ui.niveau > 0 && <div className={styles.niveau}>Niveau {ui.niveau + 1}</div>}
          <div className={styles.wie}>
            <Wie etappe={etappe} gezichten={gezichten} />
            <span>{etappe.wie}</span>
          </div>
          <p>{etappe.uitleg}</p>
          <div className={styles.toets}>{etappe.toets}</div>
        </Kaart>
      )}
      {ui.scherm === "oei" && (
        <Kaart knop="Opnieuw" onKnop={sessie.opnieuw} onder={<Uitweg uitwegen={uitwegen} filmLabel="film nog eens" />}>
          <h1>Oei! 💫</h1>
          <p>Te veel gebotst. Nog eens proberen?</p>
        </Kaart>
      )}
      {ui.scherm === "einde" && ui.uitslag && (
        <Kaart knop="Nog eens" onKnop={sessie.start} onder={<Uitweg uitwegen={uitwegen} filmLabel="film nog eens" />}>
          <h1>Gelukt! 🧦</h1>
          <p>De kleine sok hangt terug aan de platenkast, naast de andere vier.</p>
          <div className={styles.score}>⭐ {ui.uitslag.punten}</div>
          <div className={styles.vangst}>
            🔴 {ui.uitslag.ballen} &nbsp;✨ {ui.uitslag.goud}
            {ui.uitslag.niveau > 0 && <> &nbsp;· niveau {ui.uitslag.niveau + 1}</>}
          </div>
          {ui.uitslag.record && <div className={styles.record}>Nieuw record! 🎉</div>}
          {ui.verhaal && <p className={styles.verhaal}>{ui.verhaal}</p>}
          <Scorelijst sleutel={sleutel} uitslag={ui.uitslag} />
          <p className={styles.klein}>Volgende keer gaat het een tikje sneller.</p>
        </Kaart>
      )}
    </>
  );
}

/** De gezichtjes van wie de etappe loopt; zonder gezichtjes het gekleurde bolletje (in de HUD niets). */
function Wie({ etappe, gezichten, klein = false }: { etappe: Etappe; gezichten: Gezichten; klein?: boolean }) {
  const ids = wieOpDeKaart(etappe).filter((id) => gezichten[id]);
  if (ids.length === 0) return klein ? null : <span className={styles.stip} style={{ background: etappe.kleur }} />;
  return (
    <span className={`${styles.gezichten} ${klein ? styles.klein : ""}`}>
      {ids.map((id) => (
        // Blob-URL uit de privé-bucket: next/image heeft hier niets te optimaliseren.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={id} src={gezichten[id]} alt="" className={styles.gezicht} style={{ borderColor: etappe.kleur }} />
      ))}
    </span>
  );
}

/** De bijnaam bij de start: optioneel, onthouden op het toestel, ook voor de scorelijst. Enter start. */
function Bijnaam({ onStart }: { onStart: () => void }) {
  const [naam, setNaam] = useState(() => bewaard.bijnaam());
  return (
    <form
      className={styles.inzenden}
      onSubmit={(e) => {
        e.preventDefault();
        onStart();
      }}
    >
      <input
        value={naam}
        onChange={(e) => {
          setNaam(e.target.value);
          bewaard.zetBijnaam(e.target.value.trim());
        }}
        placeholder="Je bijnaam (mag, hoeft niet)"
        maxLength={40}
        autoComplete="nickname"
        enterKeyHint="go"
        aria-label="Je bijnaam"
      />
    </form>
  );
}

function Record({ niveau }: { niveau: number }) {
  // Runner draait enkel in de browser (ssr: false), dus localStorage bestaat hier.
  const [record] = useState(() => bewaard.record());
  if (record === 0) return null;
  return (
    <div className={styles.vangst}>
      Jouw record: ⭐ {record}
      {niveau > 0 && <> &nbsp;· niveau {niveau + 1}</>}
    </div>
  );
}

function Kaart({ children, knop, onKnop, onder }: { children: ReactNode; knop: string; onKnop: () => void; onder?: ReactNode }) {
  return (
    <div className={styles.kaart}>
      <div>
        {children}
        <button type="button" onClick={onKnop}>
          {knop}
        </button>
        {onder}
      </div>
    </div>
  );
}

/**
 * De weg terug: "← kerstkaart" en de film, als papiertjes. Bovenaan de titelkaart (zo zien ook wie
 * via de spel-QR binnenkomt dat er een kaart en een film zijn), klein onder de knop op de eind- en
 * oei-kaart. Nooit tijdens een run. Gewone links: de kerstpagina is een andere route.
 */
function Uitweg({ uitwegen, filmLabel, boven = false }: { uitwegen: Uitwegen; filmLabel: string; boven?: boolean }) {
  if (!uitwegen.kaart && !uitwegen.film) return null;
  return (
    <nav className={`${styles.uitweg} ${boven ? styles.boven : ""}`} aria-label="Kerstkaart en film">
      {uitwegen.kaart && <a href={uitwegen.kaart}>← kerstkaart</a>}
      {uitwegen.film && (
        <a href={uitwegen.film}>
          {/* Dezelfde ▶ als "Kijk onze kerstfilm" op de kaart en de kerstpagina. */}
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <polygon points="7 4 20 12 7 20 7 4" />
          </svg>
          {filmLabel}
        </a>
      )}
    </nav>
  );
}
