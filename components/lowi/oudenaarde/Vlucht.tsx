"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { Vlucht as VluchtInhoud } from "@/content/oudenaarde1550";
import { useBeweging } from "@/hooks/useBeweging";
import { useLanguage } from "@/hooks/useLanguage";
import { standDeel, standIndex, volg, vluchtStand } from "./vluchtVoortgang";
import styles from "./Vlucht.module.css";

// De vlucht tussen de papieren stad en het verhaal op /lowi/oudenaarde-1550:
// een korte film die je met de scroll afspeelt. Native scroll, geen
// scroll-hijacking: de sectie is een paar schermen hoog, het podium plakt,
// en de scroll bepaalt welk beeld je ziet (vluchtVoortgang.ts). Op het einde
// loopt het laatste beeld over in het papier en begint het verhaal.
//
// - De film wordt pas opgehaald als de sectie in de buurt komt, en dan in één
//   keer (fetch naar een blob): zoeken in een bestand dat al in het geheugen
//   zit, is op elk toestel meteen raak, ook in Safari op iOS. Tot de film er
//   is, blijven de onderschriften op het eerste staan en toont het podium
//   hoe ver het laden is.
// - Het verhaal schuift over het einde van de sectie (negatieve marge in
//   Vlucht.module.css); de overgang naar het papier is klaar voor de tekst
//   in beeld komt (vluchtVoortgang.ts).
// - Zonder beweging (de knop of prefers-reduced-motion) of met Save-Data:
//   geen scrollfilm, maar een gewone speler die je zelf start.
// - Safari op iOS haalt zonder afspeelopdracht enkel de metadata op en tekent
//   geen beeld bij het zoeken. Daarom start de film na de metadata even en
//   pauzeert hij meteen (zonder geluid mag dat). In de spaarstand weigert iOS
//   dat: dan verschijnt op het beeld een knop "Start de vlucht" (een tik mag
//   wel), en daarna werkt het scrollen gewoon. Is er na WACHT nog geen beeld
//   zonder dat iOS weigerde, dan eerst het bestand rechtstreeks, en daarna
//   de gewone speler: nooit een film die blijft hangen op "laadt".
// - Kan het toestel de film helemaal niet afspelen: het laatste beeld als foto.
// Per frame schrijft de hook rechtstreeks naar de DOM (CSS-variabelen en
// data-attributen): geen React-render tijdens het scrollen.

const geenAbonnement = () => () => {};
function spaarData(): boolean {
  const verbinding = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(verbinding?.saveData);
}

/** Eén beeld per 1/48 s is genoeg: de film heeft 24 beelden per seconde. */
const STAP = 1 / 48;

/** Zo lang mag het duren van een bron tot het eerste beeld, voor we iets anders proberen. */
const WACHT = 5000;

export default function Vlucht({ inhoud }: { inhoud: VluchtInhoud }) {
  const { t, language } = useLanguage();
  const [beweging] = useBeweging();
  const zuinig = useSyncExternalStore(geenAbonnement, spaarData, () => false);
  // terugval als de scrollfilm op dit toestel niet lukt
  const [terugval, setTerugval] = useState<"speler" | "foto" | null>(null);
  const stil = !beweging || zuinig || terugval !== null;

  const sectieRef = useRef<HTMLElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { standen, duur } = inhoud;

  useEffect(() => {
    const sectie = sectieRef.current;
    const podium = podiumRef.current;
    const video = videoRef.current;
    if (stil || !sectie || !podium || !video) return;

    const labels = [...sectie.querySelectorAll<HTMLElement>("[data-stand-label]")];
    const vullingen = [...sectie.querySelectorAll<HTMLElement>("[data-stand-vul]")];
    const ladenGetal = sectie.querySelector<HTMLElement>("[data-laden-getal]");
    const afbreken = new AbortController();
    let blobUrl: string | null = null;
    let klaar = false;
    let zichtbaar = false;
    let frame = 0;
    let vorige = 0;
    let huidig: number | null = null;
    let actief = -1;
    let plak = 0;
    let naloop = 0;
    let vrij = 0;
    const kader = podium.querySelector<HTMLElement>("[data-kader]");

    function meet() {
      plak = Number.parseFloat(getComputedStyle(podium!).top) || 0;
      naloop = Math.max(0, -(Number.parseFloat(getComputedStyle(sectie!).marginBottom) || 0));
      // offsetTop en offsetHeight negeren de schaal van het kader: de echte plek
      vrij = kader ? Math.max(0, podium!.clientHeight - (kader.offsetTop + kader.offsetHeight)) : 0;
    }

    function teken(nu: number) {
      frame = 0;
      const rect = sectie!.getBoundingClientRect();
      const stand = vluchtStand({ top: rect.top, hoogte: rect.height, podium: podium!.offsetHeight, plak, naloop, vrij }, duur);
      const dt = vorige ? Math.min(0.1, (nu - vorige) / 1000) : 0;
      vorige = nu;
      huidig = huidig === null ? stand.tijd : volg(huidig, stand.tijd, dt);

      sectie!.style.setProperty("--in", stand.in.toFixed(4));
      sectie!.style.setProperty("--uit", stand.uit.toFixed(4));
      sectie!.style.setProperty("--voortgang", stand.voortgang.toFixed(4));

      if (klaar && !video!.seeking && Math.abs(video!.currentTime - huidig) > STAP) {
        video!.currentTime = huidig;
      }

      // tot de film er is, staat het beeld op het begin: de onderschriften ook
      const getoond = klaar ? huidig : 0;
      const index = standIndex(getoond, standen);
      if (index !== actief) {
        labels.forEach((label, i) => {
          if (i === index) label.dataset.actief = "";
          else delete label.dataset.actief;
        });
        actief = index;
      }
      vullingen.forEach((vul, i) => {
        vul.style.transform = `scaleX(${standDeel(getoond, standen, i, duur).toFixed(4)})`;
      });

      const bezig = huidig !== stand.tijd || (klaar && Math.abs(video!.currentTime - huidig) > STAP);
      if (zichtbaar && bezig) plan();
      else vorige = 0;
    }

    function plan() {
      if (!frame) frame = requestAnimationFrame(teken);
    }

    let ontgrendeld = false;
    let geweigerd = false;
    let rechtstreeks = false;
    let waakhond = 0;

    function maakKlaar() {
      if (klaar || video!.readyState < 2) return;
      klaar = true;
      window.clearTimeout(waakhond);
      sectie!.dataset.klaar = "";
      delete sectie!.dataset.tik;
      plan();
    }

    function opTik() {
      window.removeEventListener("touchend", opTik);
      window.removeEventListener("click", opTik);
      ontgrendel();
    }

    // even starten en meteen pauzeren: zo haalt iOS de beelden op
    function ontgrendel() {
      if (ontgrendeld) return;
      video!
        .play()
        .then(() => {
          ontgrendeld = true;
          video!.pause();
          if (huidig !== null) video!.currentTime = huidig;
          maakKlaar();
        })
        .catch(() => {
          // spaarstand of geen autoplay: een tik is een gebruikersactie
          geweigerd = true;
          window.clearTimeout(waakhond);
          sectie!.dataset.tik = "";
          window.addEventListener("touchend", opTik, { once: true, passive: true });
          window.addEventListener("click", opTik, { once: true });
        });
    }

    function zetBron(url: string) {
      video!.src = url;
      video!.load();
      window.clearTimeout(waakhond);
      waakhond = window.setTimeout(geenBeeld, WACHT);
    }

    // Na WACHT nog geen beeld: eerst het bestand rechtstreeks (zonder blob),
    // daarna de gewone speler die je zelf start.
    function geenBeeld() {
      if (klaar || geweigerd) return;
      if (!rechtstreeks) {
        rechtstreeks = true;
        ontgrendeld = false;
        zetBron(inhoud.video);
        return;
      }
      setTerugval("speler");
    }

    function opFout() {
      if (klaar) return;
      // kan de blob niet, dan het bestand zelf; kan ook dat niet: een foto
      if (!rechtstreeks) geenBeeld();
      else setTerugval("foto");
    }

    function toonLaden(deel: number) {
      if (!ladenGetal) return;
      const procent = Math.min(99, Math.floor(deel * 100));
      ladenGetal.textContent = language === "nl" ? `${procent} %` : `${procent}%`;
    }

    async function haalBlob(): Promise<Blob> {
      const antwoord = await fetch(inhoud.video, { signal: afbreken.signal });
      if (!antwoord.ok) throw new Error(`vlucht: ${antwoord.status}`);
      const totaal = Number(antwoord.headers.get("content-length")) || 0;
      if (!antwoord.body || !totaal) return antwoord.blob();
      const lezer = antwoord.body.getReader();
      const stukken: BlobPart[] = [];
      let binnen = 0;
      for (;;) {
        const { done, value } = await lezer.read();
        if (done) break;
        stukken.push(value);
        binnen += value.byteLength;
        toonLaden(binnen / totaal);
      }
      return new Blob(stukken, { type: "video/mp4" });
    }

    function laad() {
      video!.preload = "auto";
      toonLaden(0);
      haalBlob()
        .then((blob) => {
          blobUrl = URL.createObjectURL(blob);
          zetBron(blobUrl);
        })
        .catch(() => {
          // geen fetch of geen blob: laat de browser de film zelf ophalen
          if (afbreken.signal.aborted) return;
          rechtstreeks = true;
          zetBron(inhoud.video);
        });
    }

    const opGezocht = () => {
      maakKlaar();
      plan();
    };
    video.addEventListener("loadedmetadata", ontgrendel);
    video.addEventListener("loadeddata", maakKlaar);
    video.addEventListener("canplay", maakKlaar);
    video.addEventListener("seeked", opGezocht);
    video.addEventListener("error", opFout);

    // Ophalen zodra de sectie tweeënhalf scherm ver is.
    const nabij = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          nabij.disconnect();
          laad();
        }
      },
      { rootMargin: "250% 0px" },
    );
    nabij.observe(sectie);

    // Enkel tekenen zolang de sectie in beeld is.
    const inBeeld = new IntersectionObserver((entries) => {
      zichtbaar = entries.some((entry) => entry.isIntersecting);
      if (zichtbaar) plan();
    });
    inBeeld.observe(sectie);

    const opScroll = () => {
      if (zichtbaar) plan();
    };
    const opResize = () => {
      meet();
      plan();
    };
    meet();
    window.addEventListener("scroll", opScroll, { passive: true });
    window.addEventListener("resize", opResize);
    plan();

    return () => {
      afbreken.abort();
      cancelAnimationFrame(frame);
      nabij.disconnect();
      inBeeld.disconnect();
      window.removeEventListener("scroll", opScroll);
      window.removeEventListener("resize", opResize);
      window.clearTimeout(waakhond);
      window.removeEventListener("touchend", opTik);
      window.removeEventListener("click", opTik);
      video.removeEventListener("loadedmetadata", ontgrendel);
      video.removeEventListener("loadeddata", maakKlaar);
      video.removeEventListener("canplay", maakKlaar);
      video.removeEventListener("seeked", opGezocht);
      video.removeEventListener("error", opFout);
      video.removeAttribute("src");
      video.load();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      delete sectie.dataset.klaar;
      delete sectie.dataset.tik;
    };
  }, [stil, inhoud.video, duur, standen, language]);

  if (stil) {
    return (
      <section id="vlucht" className={`${styles.vlucht} ${styles.stil}`} aria-labelledby="vlucht-kop">
        <p className={styles.eyebrow}>{t(inhoud.eyebrow)}</p>
        <h2 id="vlucht-kop" className={styles.kop}>
          {t(inhoud.kop)}
        </h2>
        <figure className={styles.stilBeeld}>
          {terugval === "foto" ? (
            // eslint-disable-next-line @next/next/no-img-element -- een still uit de film, al in het juiste formaat
            <img src={inhoud.einde} width={1280} height={720} alt={t(inhoud.beschrijving)} loading="lazy" decoding="async" />
          ) : (
            <video
              src={inhoud.video}
              poster={inhoud.begin}
              controls
              muted
              playsInline
              preload="none"
              width={1280}
              height={720}
            />
          )}
          <figcaption className={styles.onderschrift}>{t(inhoud.beschrijving)}</figcaption>
        </figure>
      </section>
    );
  }

  return (
    <section
      ref={sectieRef}
      id="vlucht"
      className={`${styles.vlucht} ${styles.scrub}`}
      aria-labelledby="vlucht-kop"
      style={{ "--standen": standen.length } as CSSProperties}
    >
      <div ref={podiumRef} className={styles.podium}>
        <div className={styles.kader} data-kader="">
          {/* enkel zichtbaar als iOS het stille afspelen weigert (spaarstand);
              de klik loopt via het venster (opTik) */}
          <button type="button" className={styles.start}>
            <span aria-hidden="true" className={styles.startIcoon}>
              ▶
            </span>
            {t(inhoud.starten)}
          </button>
          <video
            ref={videoRef}
            className={styles.film}
            poster={inhoud.begin}
            muted
            playsInline
            preload="none"
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        <div className={styles.tekst}>
          <p className={styles.eyebrow}>{t(inhoud.eyebrow)}</p>
          <h2 id="vlucht-kop" className={styles.kop}>
            {t(inhoud.kop)}
          </h2>
          <p className={styles.srOnly}>{t(inhoud.beschrijving)}</p>
          <div className={styles.standen} aria-hidden="true">
            <ol className={styles.labels}>
              {standen.map((stand, i) => (
                <li key={stand.label.nl} className={styles.label} data-stand-label="" {...(i === 0 ? { "data-actief": "" } : {})}>
                  <span className={styles.nummer}>{String(i + 1).padStart(2, "0")}</span>
                  {t(stand.label)}
                </li>
              ))}
            </ol>
            <div className={styles.balk}>
              {standen.map((stand) => (
                <span key={stand.label.nl} className={styles.streep}>
                  <span className={styles.vul} data-stand-vul="" />
                </span>
              ))}
            </div>
            <p className={styles.hint}>{t(inhoud.hint)}</p>
            <p className={styles.laden}>
              {t(inhoud.laden)} · <span data-laden-getal="" />
            </p>
          </div>
        </div>

        <a className={styles.overslaan} href="#verhaal">
          <span className={styles.overslaanTekst}>{t(inhoud.overslaan)}</span> <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
