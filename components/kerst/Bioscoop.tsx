"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import styles from "./Bioscoop.module.css";

// De kerstfilm in een eigen "bioscoop": een modale <dialog> die opengroeit vanuit de plek waar
// je tikte, het papiertje "Kerstfilm" of het huis in het diorama ("de film opent in een venster
// van dit huis"). Geen autoplay bij het laden: de film heeft geen woorden, de muziek draagt hem,
// en enkel een tik mag geluid starten. Daarom start play() in dezelfde tik. Weigert de browser
// toch (bv. Safari na een tik op het huis), dan speelt de film gedempt met "tik voor geluid".
// preload="none": wie niet kijkt, laadt niets (de bucket telt elke byte).
// Na de film: nog eens kijken, of door naar het spelletje (de film eindigt bij de platenkast).
// Navigatie (navigatie_v01.md): de kerstkaart is "thuis". Bij het openen komt er een stap in de
// geschiedenis, zodat de terugknop van de gsm (of het veeggebaar) de film sluit in plaats van de
// pagina te verlaten. Met ?film (de link "film" uit het spel) opent de bioscoop meteen, met een
// grote ▶: geluid mag pas na een tik, en gedempte autoplay willen we niet.
// Tellen: bij elke start en elk einde gaat er een beacon naar dezelfde route (POST), voor de
// cijferpagina. Cookieloos, zoals het bezoek (lib/kerstspel/telling.ts).

const OPEN = "kerst:film";
const TIK = "kerst:tik"; // uit Orbit, bij een tik op een uitknipsel

type Detail = { x: number; y: number; naam?: string };

/** Het papiertje "Kerstfilm": opent de bioscoop vanuit zijn midden. */
export function FilmKnop({ className }: { className?: string }) {
  function klik(e: MouseEvent<HTMLButtonElement>) {
    const r = e.currentTarget.closest("li")?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
    // Synchroon: de listener roept play() nog binnen deze tik aan.
    window.dispatchEvent(new CustomEvent<Detail>(OPEN, { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
  }
  return (
    <button type="button" className={className} onClick={klik} aria-haspopup="dialog">
      kijk nu!
    </button>
  );
}

type Stand = "wacht" | "laden" | "speelt" | "gepauzeerd" | "einde" | "fout";

/** Onze stap in de geschiedenis: zolang die bovenaan staat, is de film open. */
const STAP = "kerstFilm";
const isOnzeStap = (state: unknown) => !!(state as Record<string, unknown> | null)?.[STAP];

function meld(film: string, soort: "start" | "einde") {
  try {
    navigator.sendBeacon?.(film, soort);
  } catch {
    // tellen mag de film nooit hinderen
  }
}

export default function Bioscoop({ film, spel }: { film: string; spel: string | null }) {
  const dialoog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const eindeRef = useRef<HTMLDivElement>(null);
  const [stand, setStand] = useState<Stand>("laden");
  const [gedempt, setGedempt] = useState(false);
  const [oorsprong, setOorsprong] = useState({ x: 50, y: 50 });
  // Of de start van deze vertoning al gemeld is (opnieuw bij elke opening en "nog eens kijken").
  const gemeld = useRef(false);

  useEffect(() => {
    function speel() {
      const v = video.current;
      if (!v) return;
      v.muted = false;
      v.play().catch((fout: unknown) => {
        if ((fout as { name?: string })?.name !== "NotAllowedError") return;
        // Geen geluid zonder tik: dan gedempt, met een grote knop voor het geluid.
        v.muted = true;
        setGedempt(true);
        v.play().catch(() => setStand("gepauzeerd"));
      });
    }

    function toon(x: number, y: number) {
      const d = dialoog.current;
      if (!d || d.open) return false;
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
      if (v.ended) v.currentTime = 0;
      setStand(v.readyState >= 3 ? "speelt" : "laden");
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

    // ?film (uit het spel): meteen de bioscoop, met een ▶ om te starten. De query gaat uit de URL,
    // zodat herladen of delen gewoon de kerstkaart geeft.
    const zoek = new URLSearchParams(window.location.search);
    if (zoek.has("film")) {
      zoek.delete("film");
      const rest = zoek.toString();
      history.replaceState(history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
      if (toon(window.innerWidth / 2, window.innerHeight / 2)) setStand("wacht");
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
  }

  /** De ▶ na ?film: dit is de tik die geluid toelaat. */
  function start() {
    const v = video.current;
    if (!v) return;
    setStand("laden");
    v.muted = false;
    v.play().catch((fout: unknown) => {
      if ((fout as { name?: string })?.name !== "NotAllowedError") return;
      v.muted = true;
      setGedempt(true);
      v.play().catch(() => setStand("gepauzeerd"));
    });
  }

  function opnieuw() {
    const v = video.current;
    if (!v) return;
    if (stand === "fout") v.load();
    gemeld.current = false;
    v.currentTime = 0;
    setStand("laden");
    v.play().catch(() => setStand("gepauzeerd"));
  }

  function geluidAan() {
    const v = video.current;
    if (!v) return;
    v.muted = false;
    setGedempt(false);
    // Nog in het begin: van voren af aan, zodat niemand de eerste maten muziek mist.
    if (v.currentTime < 5) v.currentTime = 0;
    if (v.paused) v.play().catch(() => setStand("gepauzeerd"));
  }

  function afgelopen() {
    // Wie de film schermvullend bekeek (iOS: de eigen speler), komt terug bij de eindkaart.
    const v = video.current as (HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitExitFullscreen?: () => void }) | null;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (v?.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
    meld(film, "einde");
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
          preload="none"
          playsInline
          controls={stand !== "einde" && stand !== "wacht"}
          onPlaying={() => {
            setStand("speelt");
            if (!gemeld.current) {
              gemeld.current = true;
              meld(film, "start");
            }
          }}
          onWaiting={() => setStand((s) => (s === "einde" || s === "wacht" ? s : "laden"))}
          onPause={() => setStand((s) => (s === "einde" || s === "fout" ? s : "gepauzeerd"))}
          onEnded={afgelopen}
          onError={() => setStand("fout")}
          onVolumeChange={(e) => {
            if (!e.currentTarget.muted) setGedempt(false);
          }}
        />

        {stand === "wacht" ? (
          <div className={styles.wacht} ref={eindeRef}>
            <button type="button" className={styles.speel} onClick={start}>
              <span aria-hidden="true">▶</span> speel de film
            </button>
          </div>
        ) : null}

        {stand === "laden" ? (
          <p className={styles.laden} role="status">
            even geduld…
          </p>
        ) : null}

        {gedempt && stand !== "einde" && stand !== "fout" ? (
          <button type="button" className={styles.geluid} onClick={geluidAan}>
            <span aria-hidden="true">🔊</span> tik voor geluid
          </button>
        ) : null}

        {stand === "einde" ? (
          <div className={styles.einde} ref={eindeRef}>
            {spel ? (
              <>
                <p className={styles.nujij}>en nu jij!</p>
                <a href={spel} className={styles.knop}>
                  <span aria-hidden="true">🎮</span> speel het spelletje
                </a>
              </>
            ) : null}
            <button type="button" className={`${styles.knop} ${styles.stil}`} onClick={opnieuw}>
              nog eens kijken
            </button>
            <button type="button" className={styles.terug} onClick={sluit}>
              ← kerstkaart
            </button>
          </div>
        ) : null}

        {stand === "fout" ? (
          <div className={styles.einde} role="alert" ref={eindeRef}>
            <p className={styles.melding}>De film wil even niet laden.</p>
            <button type="button" className={styles.knop} onClick={opnieuw}>
              probeer opnieuw
            </button>
          </div>
        ) : null}
      </div>

      <button type="button" className={styles.sluit} onClick={sluit} aria-label="Sluit de film, terug naar de kerstkaart">
        <span aria-hidden="true">← kerstkaart</span>
      </button>
    </dialog>
  );
}
