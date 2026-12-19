"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import styles from "./Kerstwensen.module.css";

// De kerstwensen onder de kerstpagina: een briefje om een wens achter te laten, en de muur met
// de goedgekeurde wensen. De muur laadt pas als je ernaartoe scrolt. Een wens die de keuring niet
// meteen goedkeurt, wacht op Klaas: de bezoeker ziet dan "komt er zo bij", nooit "geweigerd".
// Alle tekst van bezoekers staat als gewone tekst in React (nooit als HTML).

interface MuurWens {
  id: string;
  van: string | null;
  tekst: string;
}

const WENS_MAX = 280;
const VAN_MAX = 40;

const MELDINGEN: Record<string, string> = {
  getoond: "Dank je! Je wens hangt op de muur.",
  wacht: "Dank je! Je wens komt er zo bij.",
  "te-veel": "Je liet vandaag al drie wensen achter. Morgen mag je opnieuw.",
  "even-wachten": "Even geduld, probeer het zo nog eens.",
  ongeldig: "Schrijf een wens van minstens 3 tekens (en een naam van minstens 2).",
  fout: "Dat lukte niet. Probeer het straks nog eens.",
};

const KANTELINGEN = ["-2deg", "1.5deg", "-1deg", "2.5deg", "-2.5deg", "1deg"];
const PAPIER = ["#f5eedf", "#e7eedf", "#f3e3d8", "#e3e7f1"];

const tekens = (s: string) => [...s].length;

export default function Kerstwensen({ pad }: { pad: string }) {
  const sectie = useRef<HTMLElement>(null);
  const [wensen, setWensen] = useState<MuurWens[] | null | "fout">(null);
  const [van, setVan] = useState("");
  const [tekst, setTekst] = useState("");
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<{ soort: string; tekst: string } | null>(null);

  // De muur laden zodra de sectie in zicht komt.
  useEffect(() => {
    const el = sectie.current;
    if (!el) return;
    let geladen = false;
    const laad = () => {
      if (geladen) return;
      geladen = true;
      fetch(pad, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { wensen: MuurWens[] | null }) => setWensen(j.wensen ?? "fout"))
        .catch(() => setWensen("fout"));
    };
    if (!("IntersectionObserver" in window)) {
      laad();
      return;
    }
    const kijker = new IntersectionObserver((items) => {
      if (items.some((i) => i.isIntersecting)) {
        laad();
        kijker.disconnect();
      }
    }, { rootMargin: "400px 0px" });
    kijker.observe(el);
    return () => kijker.disconnect();
  }, [pad]);

  async function stuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig) return;
    setBezig(true);
    setMelding(null);
    let status = "fout";
    try {
      const r = await fetch(pad, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ van: van.trim() || null, tekst }),
      });
      const j = (await r.json().catch(() => ({}))) as { status?: string; wens?: MuurWens };
      status = typeof j.status === "string" && j.status in MELDINGEN ? j.status : "fout";
      if (status === "getoond" && j.wens) {
        const nieuw = j.wens;
        setWensen((w) => [nieuw, ...(Array.isArray(w) ? w : [])]);
      }
    } catch {
      // Geen netwerk: de melding "fout".
    }
    if (status === "getoond" || status === "wacht") setTekst("");
    setMelding({ soort: status, tekst: MELDINGEN[status] });
    setBezig(false);
  }

  const lengte = tekens(tekst);

  return (
    <section ref={sectie} id="kerstwensen" className={styles.wensen} aria-labelledby="kerstwensen-titel">
      <div className={styles.binnen}>
        <h2 id="kerstwensen-titel" className={styles.titel}>
          Kerstwensen
        </h2>
        <p className={styles.uitleg}>
          Laat een kerstwens achter. Ze komt op de muur hieronder, voor iedereen
          die deze kaart kreeg.
        </p>

        <form className={styles.briefje} onSubmit={stuur}>
          <span className={styles.punaise} aria-hidden="true" />
          <label className={styles.label} htmlFor="wens-tekst">
            Jouw wens
          </label>
          <textarea
            id="wens-tekst"
            className={styles.veld}
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
            rows={3}
            minLength={3}
            maxLength={WENS_MAX + 20}
            required
            placeholder="Zalig kerstfeest en een warm nieuwjaar!"
            aria-describedby="wens-teller wens-privacy"
          />
          <span id="wens-teller" className={`${styles.teller} ${lengte > WENS_MAX ? styles.teVeel : ""}`}>
            {lengte}/{WENS_MAX}
          </span>

          <label className={styles.label} htmlFor="wens-van">
            Van <span className={styles.optioneel}>(mag je leeg laten)</span>
          </label>
          <input
            id="wens-van"
            className={styles.veld}
            value={van}
            onChange={(e) => setVan(e.target.value)}
            maxLength={VAN_MAX}
            autoComplete="nickname"
            placeholder="bv. tante Lies"
          />

          <p id="wens-privacy" className={styles.privacy}>
            Wie de link heeft, kan je wens lezen. Zet er dus geen adres of
            telefoonnummer in.
          </p>

          <button type="submit" className={styles.knop} disabled={bezig || lengte < 3 || lengte > WENS_MAX}>
            {bezig ? "Even geduld…" : "Hang op de muur"}
          </button>

          <p className={`${styles.melding} ${melding && melding.soort !== "getoond" && melding.soort !== "wacht" ? styles.oei : ""}`} role="status" aria-live="polite">
            {melding?.tekst ?? ""}
          </p>
        </form>

        <div className={styles.muur} aria-busy={wensen === null}>
          {wensen === "fout" ? (
            <p className={styles.leeg}>De muur is even niet te zien. Probeer straks opnieuw.</p>
          ) : wensen === null ? null : wensen.length === 0 ? (
            <p className={styles.leeg}>Nog geen wensen. Schrijf jij de eerste?</p>
          ) : (
            <ul className={styles.lijst}>
              {wensen.map((w, i) => (
                <li
                  key={w.id}
                  className={styles.wens}
                  style={{ "--kanteling": KANTELINGEN[i % KANTELINGEN.length], "--papier": PAPIER[i % PAPIER.length] } as React.CSSProperties}
                >
                  <span className={styles.punaise} aria-hidden="true" />
                  <p className={styles.wensTekst}>{w.tekst}</p>
                  {w.van ? <p className={styles.van}>{w.van}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
