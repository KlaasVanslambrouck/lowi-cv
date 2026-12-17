import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AANTAL_ETAPPES, berekenCijfers, type Cijfers } from "@/lib/kerstspel/telling";
import { tellingOpslag } from "@/lib/kerstspel/tellingOpslag";
import { CIJFERS_COOKIE, cijfersEnv, heeftCijferToegang, sleutelKlopt } from "@/lib/kerstspel/toegang";
import Wachtwoordscherm from "../_toegang/Wachtwoordscherm";
import { meldAf } from "./acties";
import styles from "./cijfers.module.css";

// /k/<sleutel>/cijfers: wie de kerstpagina bezocht en wie het spel speelde, achter een eigen
// wachtwoord. Zonder dat wachtwoord in de env bestaat de pagina niet (404). Bots komen hier nooit
// (proxy.ts), en de headers zeggen noindex (next.config.ts).
export const dynamic = "force-dynamic";

const dagFormaat = new Intl.DateTimeFormat("nl-BE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const tijdFormaat = new Intl.DateTimeFormat("nl-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" });
const dag = (d: string) => dagFormaat.format(new Date(`${d}T00:00:00Z`));

async function haalCijfers(): Promise<Cijfers | "geen" | "fout"> {
  const opslag = tellingOpslag();
  if (!opslag) return "geen";
  try {
    const { bezoeken, potjes, film, kaart } = await opslag.lees();
    return berekenCijfers(bezoeken, potjes, film, kaart);
  } catch {
    return "fout";
  }
}

export default async function CijfersPagina({ params }: Readonly<{ params: Promise<{ sleutel: string }> }>) {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel) || !cijfersEnv()) notFound();
  if (!heeftCijferToegang((await cookies()).get(CIJFERS_COOKIE)?.value)) return <Wachtwoordscherm sleutel={sleutel} voor="cijfers" />;

  const cijfers = await haalCijfers();
  return (
    <main className={styles.pagina}>
      <header className={styles.kop}>
        <h1>Cijfers</h1>
        <form action={meldAf.bind(null, sleutel)}>
          <button type="submit">Afmelden</button>
        </form>
      </header>
      {cijfers === "geen" && <p>Er is geen telling ingesteld (geen Supabase).</p>}
      {cijfers === "fout" && <p>De cijfers zijn even niet beschikbaar. Probeer straks opnieuw.</p>}
      {typeof cijfers === "object" && <Inhoud c={cijfers} />}
    </main>
  );
}

function Inhoud({ c }: { c: Cijfers }) {
  const t = c.spel.trechter;
  const stappen = [
    { label: "Gestart", aantal: t.gestart },
    ...t.etappes.map((aantal, i) => ({ label: `Etappe ${i + 1} gehaald`, aantal })),
    { label: `Uitgespeeld (${AANTAL_ETAPPES}/${AANTAL_ETAPPES})`, aantal: t.uitgespeeld },
  ];
  return (
    <>
      <section>
        <h2>Kerstpagina</h2>
        <div className={styles.getallen}>
          <Getal waarde={c.bezoek.toestellen} label="toestellen" />
          <Getal waarde={c.bezoek.keren} label="keer geopend" />
        </div>
        {c.bezoek.perDag.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Dag</th>
                <th>Toestellen</th>
                <th>Geopend</th>
              </tr>
            </thead>
            <tbody>
              {c.bezoek.perDag.map((d) => (
                <tr key={d.dag}>
                  <td>{dag(d.dag)}</td>
                  <td>{d.toestellen}</td>
                  <td>{d.keren}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Digitale kaart</h2>
        <div className={styles.getallen}>
          <Getal waarde={c.kaart.toestellen} label="toestellen" />
          <Getal waarde={c.kaart.bekeken} label="keer bekeken" />
          <Getal waarde={c.kaart.geopend} label="keer opengedaan" />
        </div>
        {c.kaart.perDag.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Dag</th>
                <th>Toestellen</th>
                <th>Bekeken</th>
                <th>Opengedaan</th>
              </tr>
            </thead>
            <tbody>
              {c.kaart.perDag.map((d) => (
                <tr key={d.dag}>
                  <td>{dag(d.dag)}</td>
                  <td>{d.toestellen}</td>
                  <td>{d.bekeken}</td>
                  <td>{d.geopend}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Kerstfilm</h2>
        <div className={styles.getallen}>
          <Getal waarde={c.film.toestellen} label="toestellen" />
          <Getal waarde={c.film.gestart} label="keer gestart" />
          <Getal waarde={c.film.uitgekeken} label="tot het einde" />
        </div>
        {c.film.perDag.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Dag</th>
                <th>Toestellen</th>
                <th>Gestart</th>
                <th>Tot het einde</th>
              </tr>
            </thead>
            <tbody>
              {c.film.perDag.map((d) => (
                <tr key={d.dag}>
                  <td>{dag(d.dag)}</td>
                  <td>{d.toestellen}</td>
                  <td>{d.gestart}</td>
                  <td>{d.uitgekeken}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Spel</h2>
        <div className={styles.getallen}>
          <Getal waarde={t.gestart} label="potjes" />
          <Getal waarde={t.uitgespeeld} label="uitgespeeld" />
          <Getal waarde={t.oei} label="keer “Oei!”" />
        </div>
        <ol className={styles.trechter}>
          {stappen.map((s) => (
            <li key={s.label}>
              <span>{s.label}</span>
              <span className={styles.balk}>
                <i style={{ width: `${t.gestart ? (s.aantal / t.gestart) * 100 : 0}%` }} />
              </span>
              <b>{s.aantal}</b>
            </li>
          ))}
        </ol>

        <h3>Wie speelde</h3>
        {c.spel.spelers.length === 0 && c.spel.anoniem.potjes === 0 ? (
          <p className={styles.klein}>Nog niemand.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Bijnaam</th>
                <th>Potjes</th>
                <th>Uitgespeeld</th>
                <th>Beste</th>
                <th>Laatst</th>
              </tr>
            </thead>
            <tbody>
              {c.spel.spelers.map((s) => (
                <tr key={s.naam.toLocaleLowerCase("nl")}>
                  <td>{s.naam}</td>
                  <td>{s.potjes}</td>
                  <td>{s.uitgespeeld}</td>
                  <td>{s.beste ?? "–"}</td>
                  <td>{tijdFormaat.format(new Date(s.laatst))}</td>
                </tr>
              ))}
              {c.spel.anoniem.potjes > 0 && (
                <tr className={styles.anoniem}>
                  <td>Zonder bijnaam ({c.spel.anoniem.toestellen} {c.spel.anoniem.toestellen === 1 ? "toestel" : "toestellen"})</td>
                  <td>{c.spel.anoniem.potjes}</td>
                  <td>{c.spel.anoniem.uitgespeeld}</td>
                  <td>–</td>
                  <td>–</td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {c.spel.perDag.length > 0 && (
          <>
            <h3>Per dag</h3>
            <table>
              <thead>
                <tr>
                  <th>Dag</th>
                  <th>Potjes</th>
                  <th>Uitgespeeld</th>
                </tr>
              </thead>
              <tbody>
                {c.spel.perDag.map((d) => (
                  <tr key={d.dag}>
                    <td>{dag(d.dag)}</td>
                    <td>{d.potjes}</td>
                    <td>{d.uitgespeeld}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {c.spel.verhalen.length > 0 && (
        <section>
          <h2>Verhaaltjes van Jarvis</h2>
          <ul className={styles.verhalen}>
            {c.spel.verhalen.map((v) => (
              <li key={`${v.wanneer}-${v.naam ?? ""}`}>
                <div className={styles.verhaalKop}>
                  {v.naam ?? "Zonder bijnaam"} · {v.punten ?? "–"} punten · {tijdFormaat.format(new Date(v.wanneer))}
                </div>
                <p>{v.tekst}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className={styles.klein}>
        Zonder cookies: een toestel telt één keer per dag, dus wie op twee dagen kwam, telt twee keer. Bots tellen niet mee. De
        bijnaam is wat spelers zelf invullen; zonder login kan iedereen elke naam typen.
      </p>
    </>
  );
}

function Getal({ waarde, label }: { waarde: number; label: string }) {
  return (
    <div className={styles.getal}>
      <b>{waarde}</b>
      <span>{label}</span>
    </div>
  );
}
