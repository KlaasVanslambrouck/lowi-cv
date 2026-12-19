"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Gamepad from "./Gamepad";
import styles from "./Bioscoop.module.css";
import k from "./Knoppen.module.css";

// De kerstfilm in een eigen "bioscoop": een modale <dialog> die opengroeit vanuit de plek waar
// je tikte, het papiertje "Kerstfilm" of het huis in het diorama ("de film opent in een venster
// van dit huis"). Geen autoplay bij het laden: de film heeft geen woorden, de muziek draagt hem,
// en enkel een tik mag geluid starten. Daarom start play() in dezelfde tik. Weigert de browser
// toch, dan wacht de film met zijn eerste beeld op een tik op de ▶: nooit gedempt.
// Zonder showModal (heel oude browsers, bv. iOS onder 15.4) opent de film zelf in de eigen speler.
// preload="none": wie niet kijkt, laadt niets (de bucket telt elke byte).
// Na de film: nog eens kijken, of door naar het spelletje (de film eindigt bij de platenkast).
// Sluiten kan altijd met "← kerstkaart" linksboven (het label van navigatie_v01: de kaart is
// "thuis", op de kerstpagina en op de digitale kaart), Escape, de terugknop of een tik ernaast.
// Navigatie (navigatie_v01.md): de kerstkaart is "thuis". Bij het openen komt er een stap in de
// geschiedenis, zodat de terugknop van de gsm (of het veeggebaar) de film sluit in plaats van de
// pagina te verlaten. Met ?film (de link "film" uit het spel) opent de bioscoop meteen en probeert
// hij met geluid te starten: Chrome laat dat toe na een tik eerder op de site (het spel), Safari
// niet. Weigert de browser, dan wacht de film op een tik op de ▶. Nooit gedempte autoplay: de film
// heeft geen woorden, de muziek draagt hem.
// De bioscoop staat ook op de digitale kaart: daar opent "Kijk onze kerstfilm" hem met openFilm(),
// in dezelfde tik, dus met geluid op elke gsm, zonder paginawissel.
// Na ?film staat het eerste beeld van de film klaar onder de ▶ (enkel dan laadt hij vooraf: wie
// via die link komt, wil kijken). Na de film blijft er een beeld van de platenkast staan in plaats
// van het zwart van de uitfade: daar begint het spelletje ("en nu jij!").
// Trage verbinding (licht = film?licht, een versie van ±3,6 MB in plaats van ±7,8 MB): meldt de gsm
// een traag net of databesparing (Network Information API, enkel Chrome/Android), dan start meteen
// de lichte versie. Blijft de film onderweg 7 s hangen, dan schakelt hij over op hetzelfde moment,
// met een korte melding; hapert hij onderweg twee keer of 3,5 s, ook. Bij een fout probeert
// "probeer opnieuw" de lichte versie. Zonder lichte
// versie zegt de bioscoop eerlijk dat de verbinding traag is, in plaats van eindeloos te laden.
// Tellen: bij elke start en elk einde gaat er een beacon naar dezelfde route (POST), voor de
// cijferpagina. Cookieloos, zoals het bezoek (lib/kerstspel/telling.ts).

const OPEN = "kerst:film";
const TIK = "kerst:tik"; // uit Orbit, bij een tik op een uitknipsel

type Detail = { x: number; y: number; naam?: string };

/** Opent de bioscoop vanuit het midden van `el`. Synchroon: play() valt nog binnen deze tik. */
export function openFilm(el: Element) {
  const r = el.getBoundingClientRect();
  window.dispatchEvent(new CustomEvent<Detail>(OPEN, { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
}

/** De knop "Kijk onze kerstfilm" op de kerstpagina: opent de bioscoop vanuit zijn midden. */
export function FilmKnop({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={(e) => openFilm(e.currentTarget)} aria-haspopup="dialog" data-filmknop="">
      {children}
    </button>
  );
}

type Stand = "wacht" | "laden" | "speelt" | "gepauzeerd" | "einde" | "fout";

/** Onze stap in de geschiedenis: zolang die bovenaan staat, is de film open. */
const STAP = "kerstFilm";
const isOnzeStap = (state: unknown) => !!(state as Record<string, unknown> | null)?.[STAP];

/** Zoveel seconden voor het einde staat het beeld voor de eindkaart (de platenkast met de sok). */
const EINDBEELD_S = 4;

/** Zo lang mag de film hangen voor we naar de lichte versie gaan (of "trage verbinding" zeggen):
 *  langer bij de start (de eerste seconden laden), korter als hij al speelde. */
const HAPEREN_START_MS = 7000;
const HAPEREN_ONDERWEG_MS = 3500;

/** Weigering van de browser om met geluid te starten (geen tik). Andere fouten (AbortError bij een
 *  nieuwe bron) negeren we: die regelt de bron zelf. */
const geweigerd = (fout: unknown) => (fout as { name?: string } | null)?.name === "NotAllowedError";

/** Toont het eerste beeld onder de ▶ in plaats van een zwart vlak (enkel zonder poster). */
function toonEersteBeeld(v: HTMLVideoElement) {
  if (v.poster) return;
  // metadata volstaat: het zoeken naar 0,05 s haalt enkel dat eerste beeld op.
  v.preload = "metadata";
  v.addEventListener("loadedmetadata", () => {
    if (v.paused && v.currentTime === 0) v.currentTime = 0.05;
  }, { once: true });
  v.load();
}

/** Of de gsm zelf een traag net of databesparing meldt (enkel Chrome/Android kent dit). */
function traagNet(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || ["slow-2g", "2g", "3g"].includes(c.effectiveType ?? ""));
}

function meld(film: string, soort: "start" | "einde") {
  try {
    navigator.sendBeacon?.(film, soort);
  } catch {
    // tellen mag de film nooit hinderen
  }
}

export default function Bioscoop({
  film,
  licht = null,
  beeld = null,
  spel,
}: {
  film: string;
  /** De lichte versie (film?licht) voor een trage verbinding, of null. */
  licht?: string | null;
  /** Het eerste beeld als poster (film?beeld), of null: dan laadt het eerste filmbeeld. */
  beeld?: string | null;
  spel: string | null;
}) {
  const dialoog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const eindeRef = useRef<HTMLDivElement>(null);
  const [stand, setStand] = useState<Stand>("laden");
  // Trage verbinding: de lichte versie speelt (opLicht), en wat we de kijker zeggen.
  const opLicht = useRef(false);
  const lichtBron = useRef(licht);
  const filmBron = useRef(film);
  // Haperen onderweg: hoe vaak de film al stilviel nadat hij speelde.
  const haper = useRef({ gespeeld: false, keren: 0 });
  const [traag, setTraag] = useState(false);
  const [wisselMelding, setWisselMelding] = useState(false);
  // Elke poging om te spelen (openen, starten, wisselen) start de haper-timer opnieuw.
  const [poging, setPoging] = useState(0);
  const nieuwePoging = () => setPoging((n) => n + 1);
  const [oorsprong, setOorsprong] = useState({ x: 50, y: 50 });
  // Of de start van deze vertoning al gemeld is (opnieuw bij elke opening en "nog eens kijken").
  const gemeld = useRef(false);
  // Of de film na het einde teruggespoeld is naar het eindbeeld (dan start een nieuwe opening vooraan).
  const opEindbeeld = useRef(false);

  useEffect(() => {
    // Nog niets gespeeld en een traag net: begin meteen met de lichte versie.
    function kiesVoorTraagNet(v: HTMLVideoElement) {
      const bron = lichtBron.current;
      if (!bron || opLicht.current || v.currentTime > 0 || !traagNet()) return;
      opLicht.current = true;
      v.src = bron;
    }

    function speel() {
      const v = video.current;
      if (!v) return;
      v.muted = false;
      v.play().catch((fout: unknown) => {
        if (!geweigerd(fout)) return;
        // Geen geluid zonder tik (bv. een tik die de browser niet als tik telt): wacht op de ▶.
        setStand("wacht");
        toonEersteBeeld(v);
      });
    }

    function toon(x: number, y: number) {
      const d = dialoog.current;
      if (!d || d.open) return false;
      if (typeof d.showModal !== "function") {
        // Heel oude browser zonder <dialog>: de film in de eigen speler van het toestel.
        window.location.href = filmBron.current;
        return false;
      }
      setOorsprong({ x: (x / window.innerWidth) * 100, y: (y / window.innerHeight) * 100 });
      gemeld.current = false;
      d.showModal();
      // Zelfde URL, enkel een extra stap: de terugknop sluit dan de film (zie popstate).
      if (!isOnzeStap(history.state)) history.pushState({ ...(history.state ?? {}), [STAP]: true }, "");
      return true;
    }

    function open({ x, y }: Detail) {
      const v = video.current;
      if (!v || !toon(x, y)) return;
      if (v.ended || opEindbeeld.current) v.currentTime = 0;
      opEindbeeld.current = false;
      haper.current = { gespeeld: false, keren: 0 };
      kiesVoorTraagNet(v);
      setStand(v.readyState >= 3 ? "speelt" : "laden");
      nieuwePoging();
      speel();
    }

    // De terugknop of het veeggebaar: onze stap is weg, dus de film dicht.
    const terug = () => {
      if (!isOnzeStap(history.state) && dialoog.current?.open) dialoog.current.close();
    };
    window.addEventListener("popstate", terug);

    // Terug op een stap van een vorige keer (bv. film → spelletje → terugknop): de film is dicht,
    // dus haal de vlag weg. Anders zou "← kerstkaart" straks history.back() doen en de pagina verlaten.
    if (isOnzeStap(history.state) && !dialoog.current?.open) {
      const rest = { ...(history.state as Record<string, unknown>) };
      delete rest[STAP];
      history.replaceState(rest, "");
    }

    // ?film (uit het spel): meteen de bioscoop, met geluid als het mag, anders een ▶. De query gaat uit de URL,
    // zodat herladen of delen gewoon de kerstkaart geeft.
    const zoek = new URLSearchParams(window.location.search);
    if (zoek.has("film")) {
      zoek.delete("film");
      const rest = zoek.toString();
      history.replaceState(history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
      const v = video.current;
      if (v && toon(window.innerWidth / 2, window.innerHeight / 2)) {
        kiesVoorTraagNet(v);
        setStand("laden");
        nieuwePoging();
        v.muted = false;
        v.play().catch((fout: unknown) => {
          if (!geweigerd(fout)) return;
          // Geen geluid zonder tik op deze pagina: het eerste beeld onder de ▶, geen zwart vlak.
          setStand("wacht");
          toonEersteBeeld(v);
        });
      }
    }

    const viaKnop = (e: Event) => open((e as CustomEvent<Detail>).detail);
    const viaTik = (e: Event) => {
      const detail = (e as CustomEvent<Detail>).detail;
      if (detail?.naam === "huis") open(detail);
    };
    window.addEventListener(OPEN, viaKnop);
    window.addEventListener(TIK, viaTik);
    return () => {
      window.removeEventListener(OPEN, viaKnop);
      window.removeEventListener(TIK, viaTik);
      window.removeEventListener("popstate", terug);
    };
  }, []);

  // Na de film (of bij een fout) verdwijnen de bediening en de focus: zet die op de eerste knop.
  useEffect(() => {
    if (stand === "einde" || stand === "fout" || stand === "wacht") eindeRef.current?.querySelector<HTMLElement>("a, button")?.focus();
  }, [stand]);

  function sluit() {
    dialoog.current?.close();
  }

  // Na elke manier van sluiten (knop, Escape, naast de film tikken): onze stap weer weg, zodat de
  // terugknop daarna niet eerst "niets" doet. Bij de terugknop zelf is die stap al weg.
  function gesloten() {
    video.current?.pause();
    if (isOnzeStap(history.state)) history.back();
    // Geopend via ?film is er geen knop om de focus naar terug te geven: de browser laat ze dan op
    // een knop in de gesloten dialoog (of op body). Zet ze in dat geval op "kijk nu!".
    requestAnimationFrame(() => {
      const actief = document.activeElement;
      if (actief && actief !== document.body && !dialoog.current?.contains(actief)) return;
      document.querySelector<HTMLElement>("[data-filmknop]")?.focus({ preventScroll: true });
    });
  }

  /** De ▶ na ?film: dit is de tik die geluid toelaat. */
  function start() {
    const v = video.current;
    if (!v) return;
    setStand("laden");
    nieuwePoging();
    v.muted = false;
    v.play().catch((fout: unknown) => {
      if (geweigerd(fout)) setStand("wacht");
    });
  }

  /** Naar de lichte versie, op hetzelfde moment in de film. Geeft false als er geen is. */
  function naarLicht(melden: boolean): boolean {
    const v = video.current;
    if (!v || !licht || opLicht.current) return false;
    const t = v.currentTime;
    opLicht.current = true;
    v.src = licht;
    haper.current = { gespeeld: false, keren: 0 };
    if (t > 0.5) v.addEventListener("loadedmetadata", () => (v.currentTime = t), { once: true });
    v.play().catch((fout: unknown) => {
      if (geweigerd(fout)) setStand("wacht");
    });
    if (melden) setWisselMelding(true);
    nieuwePoging();
    return true;
  }

  // Hangt de film te lang, dan de lichte versie; is er geen (meer), dan zeggen we het eerlijk.
  // Enkel met de film open: de bioscoop begint dicht in "laden", en mag dan nooit zelf iets starten.
  useEffect(() => {
    if (stand !== "laden" || poging === 0) return;
    const t = window.setTimeout(() => {
      if (!dialoog.current?.open) return;
      if (!naarLicht(true)) setTraag(true);
    }, haper.current.gespeeld ? HAPEREN_ONDERWEG_MS : HAPEREN_START_MS);
    return () => window.clearTimeout(t);
    // naarLicht leest enkel refs en vaste props
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stand, poging]);

  // De melding over de lichte versie verdwijnt na een paar seconden vanzelf.
  useEffect(() => {
    if (!wisselMelding) return;
    const t = window.setTimeout(() => setWisselMelding(false), 4500);
    return () => window.clearTimeout(t);
  }, [wisselMelding]);

  function opnieuw() {
    const v = video.current;
    if (!v) return;
    // Na een fout: eerst de lichte versie proberen (vaak is het net de verbinding), anders opnieuw laden.
    if (stand === "fout") {
      setStand("laden");
      if (naarLicht(false)) return; // verder waar het misliep
      v.load();
    }
    gemeld.current = false;
    opEindbeeld.current = false;
    haper.current = { gespeeld: false, keren: 0 };
    v.currentTime = 0;
    setStand("laden");
    nieuwePoging();
    v.play().catch(() => setStand("gepauzeerd"));
  }

  function afgelopen() {
    // Wie de film schermvullend bekeek (iOS: de eigen speler), komt terug bij de eindkaart.
    const v = video.current as (HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitExitFullscreen?: () => void }) | null;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (v?.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
    meld(film, "einde");
    // De film fadet uit naar zwart: toon onder de eindkaart een beeld van de platenkast.
    if (v && Number.isFinite(v.duration) && v.duration > EINDBEELD_S * 3) {
      opEindbeeld.current = true;
      v.currentTime = v.duration - EINDBEELD_S;
    }
    setStand("einde");
  }

  const stijl = { "--oorsprong-x": `${oorsprong.x}%`, "--oorsprong-y": `${oorsprong.y}%` } as CSSProperties;

  return (
    <dialog
      ref={dialoog}
      className={styles.bioscoop}
      style={stijl}
      aria-label="Onze kerstfilm"
      onClose={gesloten}
      onClick={(e) => {
        // Een tik naast de film (op het donker) sluit, net als Escape.
        if (e.target === e.currentTarget) sluit();
      }}
    >
      <div className={styles.lijst}>
        <video
          ref={video}
          className={styles.film}
          src={film}
          poster={beeld ?? undefined}
          preload="none"
          playsInline
          controls={stand !== "einde" && stand !== "wacht"}
          onPlaying={() => {
            haper.current.gespeeld = true;
            setStand("speelt");
            if (!gemeld.current) {
              gemeld.current = true;
              meld(film, "start");
            }
          }}
          onWaiting={(e) => {
            // Hapert hij onderweg een tweede keer (niet door zelf te spoelen): de lichte versie.
            const h = haper.current;
            if (h.gespeeld && !e.currentTarget.seeking && ++h.keren >= 2 && naarLicht(true)) return;
            setStand((s) => (s === "einde" || s === "wacht" ? s : "laden"));
          }}
          // Safari stuurt na een geweigerde start nog een pause: laat dan de ▶ ("wacht") staan.
          onPause={() => setStand((s) => (s === "einde" || s === "fout" || s === "wacht" ? s : "gepauzeerd"))}
          onEnded={afgelopen}
          onError={() => setStand("fout")}
        />

        {stand === "wacht" ? (
          <div className={styles.wacht} ref={eindeRef}>
            <p className={styles.wachtTitel}>Onze kerstfilm</p>
            <div className={`${k.knoppen} ${styles.knoppen}`}>
              <button type="button" className={k.knop} onClick={start}>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <polygon points="7 4 20 12 7 20 7 4" />
                </svg>
                Start de film
              </button>
            </div>
            <p className={styles.wachtTip}>met muziek: zet je geluid aan</p>
          </div>
        ) : null}

        {stand === "laden" ? (
          <p className={styles.laden} role="status">
            {traag ? (
              <span>
                trage verbinding,
                <br />
                de film laadt nog…
              </span>
            ) : (
              "even geduld…"
            )}
          </p>
        ) : null}

        {wisselMelding ? (
          <p className={styles.wissel} role="status">
            trage verbinding: we tonen een lichtere versie
          </p>
        ) : null}


        {stand === "einde" ? (
          <div className={styles.einde} ref={eindeRef}>
            {spel ? (
              <>
                <p className={styles.nujij}>en nu jij!</p>
              </>
            ) : null}
            {/* Zelfde knoptaal als de kaart en de kerstpagina: geel is de volgende stap. */}
            <div className={`${k.knoppen} ${styles.knoppen}`}>
              {spel ? (
                <a href={spel} className={k.knop}>
                  <Gamepad />
                  Speel het spelletje
                </a>
              ) : null}
              <button type="button" className={spel ? `${k.knop} ${k.tweede}` : k.knop} onClick={opnieuw}>
                Nog eens kijken
              </button>
            </div>
            <button type="button" className={k.link} onClick={sluit} aria-label="Terug naar de kerstkaart">
              ← kerstkaart
            </button>
          </div>
        ) : null}

        {stand === "fout" ? (
          <div className={styles.einde} role="alert" ref={eindeRef}>
            <p className={styles.melding}>
              {typeof navigator !== "undefined" && navigator.onLine === false
                ? "Geen internet. Probeer opnieuw als je weer verbinding hebt."
                : "De film wil even niet laden."}
            </p>
            <div className={`${k.knoppen} ${styles.knoppen}`}>
              <button type="button" className={k.knop} onClick={opnieuw}>
                Probeer opnieuw
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Op de eindkaart staat dezelfde weg terug onderaan; dan niet twee keer. */}
      {stand !== "einde" ? (
        <button type="button" className={styles.sluit} onClick={sluit} aria-label="Sluit de film, terug naar de kerstkaart">
          <span aria-hidden="true">← kerstkaart</span>
        </button>
      ) : null}
    </dialog>
  );
}
