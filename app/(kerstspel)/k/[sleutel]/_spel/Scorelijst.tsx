"use client";

import { type FormEvent, useEffect, useState } from "react";
import { BIJNAAM, type Score } from "@/lib/kerstspel/scores";
import { bewaard } from "./bewaard";
import type { Uitslag } from "./sessie";
import styles from "./spel.module.css";

// De scorelijst: op de titelkaart de top 3, op de eindkaart een veld voor je bijnaam en de top 10.
// Meedoen is een keuze. Is er geen lijst (geen opslag op de server), dan toont dit niets.

type Lijst = { top: Score[] } | "geen" | null;

async function haal(sleutel: string): Promise<Lijst> {
  try {
    const antwoord = await fetch(`/k/${sleutel}/scores`, { cache: "no-store" });
    if (!antwoord.ok) return "geen";
    return (await antwoord.json()) as { top: Score[] };
  } catch {
    return "geen";
  }
}

export default function Scorelijst({ sleutel, compact = false, uitslag }: { sleutel: string; compact?: boolean; uitslag?: Uitslag }) {
  const [lijst, setLijst] = useState<Lijst>(null);
  // Enkel in de browser (Runner heeft ssr: false), dus localStorage bestaat hier.
  const [naam, setNaam] = useState(() => bewaard.bijnaam());
  const [mijn, setMijn] = useState<{ id: string; plaats: number } | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  useEffect(() => {
    let weg = false;
    haal(sleutel).then((l) => {
      if (!weg) setLijst(l);
    });
    return () => {
      weg = true;
    };
  }, [sleutel]);

  if (lijst === null || lijst === "geen") return null;

  async function zetOpLijst(e: FormEvent) {
    e.preventDefault();
    if (!uitslag || bezig) return;
    setBezig(true);
    setFout("");
    try {
      const antwoord = await fetch(`/k/${sleutel}/scores`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bijnaam: naam, punten: uitslag.punten, ballen: uitslag.ballen, goud: uitslag.goud, niveau: uitslag.niveau }),
      });
      if (antwoord.status === 400) setFout(`Kies een bijnaam van ${BIJNAAM.min} tot ${BIJNAAM.max} tekens.`);
      else if (!antwoord.ok) setFout("Dat lukte even niet. Probeer straks opnieuw.");
      else {
        const json = (await antwoord.json()) as { id: string; plaats: number; top: Score[] };
        bewaard.zetBijnaam(naam.trim());
        setMijn({ id: json.id, plaats: json.plaats });
        setLijst({ top: json.top });
      }
    } catch {
      setFout("Dat lukte even niet. Probeer straks opnieuw.");
    } finally {
      setBezig(false);
    }
  }

  const top = compact ? lijst.top.slice(0, 3) : lijst.top;
  return (
    <div className={styles.lijst}>
      {uitslag && !mijn && (
        <form className={styles.inzenden} onSubmit={zetOpLijst}>
          <input
            value={naam}
            onChange={(e) => setNaam(e.target.value)}
            placeholder="Je bijnaam"
            maxLength={40}
            autoComplete="nickname"
            enterKeyHint="send"
            aria-label="Bijnaam voor de scorelijst"
          />
          <button type="submit" disabled={bezig || naam.trim().length < BIJNAAM.min}>
            Op de lijst
          </button>
        </form>
      )}
      {uitslag && !mijn && <div className={styles.klein}>{fout || "Mag, hoeft niet. Enkel je bijnaam en je score worden bewaard."}</div>}
      {mijn && <div className={styles.vangst}>Je staat op plaats {mijn.plaats}!</div>}
      {top.length > 0 && (
        <ol className={styles.top}>
          {top.map((s, i) => (
            <li key={s.id} className={s.id === mijn?.id ? styles.ik : undefined}>
              <span>{i === 0 ? "🏆" : `${i + 1}.`}</span>
              <span className={styles.naam}>{s.bijnaam}</span>
              <span>⭐ {s.punten}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
