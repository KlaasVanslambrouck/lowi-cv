import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_GRAAF } from "./demo";
import { FIGUREN, isNavGraaf, maakIndex, startPunten, zoekPad, type FiguurId, type NavGraaf } from "./navGraaf";
import {
  PUNT,
  actieveVlaggen,
  beginStaat as maakBeginStaat,
  puzzelReducer,
  type PuzzelEvent,
  type PuzzelStaat,
} from "./puzzel";
import { DEMO_PUNTEN, ECHTE_PUNTEN, kiesPunten, type PuzzelPunten } from "./puzzelPunten";

// De echte graaf staat niet in git. Hij wordt enkel gelezen als het bestand er is
// (standaard .kerstspel/assets/navgraaf.json, of het pad in KERSTSPEL_NAVGRAAF_FIXTURE).
function leesEchteGraaf(): NavGraaf | null {
  const pad = process.env.KERSTSPEL_NAVGRAAF_FIXTURE || path.join(process.cwd(), ".kerstspel", "assets", "navgraaf.json");
  if (!existsSync(pad)) return null;
  const json: unknown = JSON.parse(readFileSync(pad, "utf8"));
  return isNavGraaf(json) ? json : null;
}
const ECHTE_GRAAF = leesEchteGraaf();

// Na de intro: de nacht begint.
const beginStaat = (st: Record<FiguurId, string>, punten?: PuzzelPunten) =>
  puzzelReducer(maakBeginStaat(st, punten), { type: "START" });

const index = maakIndex(DEMO_GRAAF);
const starts = Object.fromEntries(
  DEMO_GRAAF.punten.filter((p) => p.start_van).map((p) => [p.start_van, p.id]),
) as Record<FiguurId, string>;

// Laat een figuur het pad lopen en stuurt voor elk bereikt punt AANGEKOMEN.
function loopIn(idx: ReturnType<typeof maakIndex>, staat: PuzzelStaat, figuur: FiguurId, naar: string): PuzzelStaat {
  const pad = zoekPad(idx, staat.posities[figuur], naar, {
    wie: figuur,
    vlaggen: actieveVlaggen(staat, figuur),
  });
  if (!pad) throw new Error(`${figuur} kan niet naar ${naar} (${staat.posities[figuur]})`);
  let nu = staat;
  for (const stap of pad.slice(1)) {
    nu = puzzelReducer(nu, { type: "AANGEKOMEN", figuur, punt: stap.punt });
  }
  return nu;
}
const loop = (staat: PuzzelStaat, figuur: FiguurId, naar: string) => loopIn(index, staat, figuur, naar);

const actie = (staat: PuzzelStaat, figuur: FiguurId, doel: string) =>
  puzzelReducer(staat, { type: "ACTIE", figuur, doel });

describe("demo-graaf", () => {
  it("bevat de punten van PUNT en een start per figuur", () => {
    const ids = new Set(DEMO_GRAAF.punten.map((p) => p.id));
    for (const id of [PUNT.chaise, PUNT.onderKussen, PUNT.overdracht, PUNT.kastVoet, PUNT.mauricePlek, PUNT.kastTop, PUNT.guirlandeTop, PUNT.haakje]) expect(ids.has(id)).toBe(true);
    for (const f of FIGUREN) expect(starts[f]).toBeDefined();
  });
});

const graven: [string, NavGraaf | null][] = [
  ["demo-graaf", DEMO_GRAAF],
  ["echte graaf", ECHTE_GRAAF],
];

describe.each(graven)("puzzelflow op de %s", (_naam, graaf) => {
  const it_ = graaf ? it : it.skip;
  it_("kiest de juiste puntenset en bevat alle punten", () => {
    const g = graaf!;
    const punten = kiesPunten(g);
    expect(punten).toBe(g === DEMO_GRAAF ? DEMO_PUNTEN : ECHTE_PUNTEN);
    const ids = new Set(g.punten.map((p) => p.id));
    for (const id of [punten.chaise, punten.onderKussen, punten.overdracht, punten.kastVoet, punten.mauricePlek, punten.kastTop, punten.guirlandeTop, punten.haakje]) {
      expect(ids.has(id)).toBe(true);
    }
    expect(startPunten(g)).not.toBeNull();
  });

  it_("speelt van begin tot einde", () => {
    const g = graaf!;
    const idx = maakIndex(g);
    const P = kiesPunten(g);
    const l = (s: PuzzelStaat, f: FiguurId, naar: string) => loopIn(idx, s, f, naar);
    const st = startPunten(g)!;
    let s = maakBeginStaat(st, P);
    expect(s.fase).toBe("intro");
    s = puzzelReducer(s, { type: "START" });
    expect(s.fase).toBe("nacht");

    // Puzzel 1
    s = l(s, "marcel", P.chaise);
    s = actie(s, "marcel", "kussen");
    expect(s.vlaggen.kussen_open).toBe(true);
    s = puzzelReducer(s, { type: "KLAAR", stap: "tillen" });
    expect(s.vlaggen.kussen_getild).toBe(true);
    s = l(s, "wolleke", P.onderKussen);
    expect(s.vlaggen.sok_gevonden).toBe(true);

    // Puzzel 2: Wolleke wacht aan de chaise; Rudy rent naar haar (zonder sok mag hij door de doorgang).
    s = l(s, "wolleke", P.overdracht);
    s = l(s, "rudy", P.overdracht);
    s = actie(s, "rudy", "wolleke");
    expect(s.vlaggen.sok_bij_rudy).toBe(true);
    s = actie(s, "rudy", "kast");
    expect(s.vlaggen.rudy_vertrokken).toBe(true);
    s = l(s, "rudy", P.kastVoet);
    expect(s.vlaggen.sok_aan_kast).toBe(true);
    s = l(s, "maurice", P.mauricePlek);
    expect(s.vlaggen.maurice_op_plek).toBe(true);
    s = l(s, "wolleke", P.kastTop);
    expect(s.vlaggen.wolleke_op_kast).toBe(true);

    // Puzzel 3: eerst de guirlande, dan het haakje.
    s = l(s, "wolleke", P.guirlandeTop);
    expect(s.vlaggen.aan_guirlande).toBe(true);
    s = l(s, "wolleke", P.haakje);
    expect(s.vlaggen.sok_opgehangen).toBe(false);
    s = actie(s, "wolleke", "haakje");
    expect(s.vlaggen.sok_opgehangen).toBe(true);
    expect(s.fase).toBe("ochtend");

    // Ochtend: iedereen terug, dan het fotokader.
    for (const f of FIGUREN) s = l(s, f, st[f]);
    expect(s.fase).toBe("foto");
  });
});

describe("zonder_sok (echte graaf)", () => {
  const it_ = ECHTE_GRAAF ? it : it.skip;
  it_("Rudy mag v_gang enkel zonder sok", () => {
    const g = ECHTE_GRAAF!;
    const idx = maakIndex(g);
    const P = kiesPunten(g);
    let s = beginStaat(startPunten(g)!, P);
    expect(actieveVlaggen(s, "rudy").has("zonder_sok")).toBe(true);
    const zonder = zoekPad(idx, "v_kast1", "v_chaise", { wie: "rudy", vlaggen: actieveVlaggen(s, "rudy") });
    expect(zonder?.map((x) => x.punt)).toContain("v_gang");

    s = loopIn(idx, s, "marcel", P.chaise);
    s = actie(s, "marcel", "kussen");
    s = puzzelReducer(s, { type: "KLAAR", stap: "tillen" });
    s = loopIn(idx, s, "wolleke", P.onderKussen);
    s = loopIn(idx, s, "wolleke", P.overdracht);
    s = loopIn(idx, s, "rudy", P.overdracht);
    s = actie(s, "rudy", "wolleke");
    expect(s.vlaggen.sok_bij_rudy).toBe(true);
    expect(actieveVlaggen(s, "rudy").has("zonder_sok")).toBe(false);
    // Met sok neemt Rudy de lange route om de poef heen, niet de gang.
    const met = zoekPad(idx, "v_kast1", "v_chaise", { wie: "rudy", vlaggen: actieveVlaggen(s, "rudy") });
    expect(met).not.toBeNull();
    expect(met?.map((x) => x.punt)).not.toContain("v_gang");
    expect(met!.length).toBeGreaterThan(zonder!.length);
    // Wolleke neemt de gang wel.
    const wolleke = zoekPad(idx, "v_kast1", "v_chaise", { wie: "wolleke", vlaggen: actieveVlaggen(s, "wolleke") });
    expect(wolleke?.map((x) => x.punt)).toContain("v_gang");
  });
});

describe("ongeldige acties", () => {
  const begin = beginStaat(starts);

  it("geven dezelfde staat terug", () => {
    // Marcel staat niet aan de chaise.
    expect(actie(begin, "marcel", "kussen")).toBe(begin);
    // Verkeerde figuur.
    const aanChaise = loop(begin, "wolleke", PUNT.chaise);
    expect(actie(aanChaise, "wolleke", "kussen")).toBe(aanChaise);
    // Te vroeg: sok geven zonder sok gevonden.
    const bijRudy = loop(loop(begin, "wolleke", PUNT.overdracht), "rudy", PUNT.overdracht);
    expect(actie(bijRudy, "rudy", "wolleke")).toBe(bijRudy);
    // Rudy vertrekt zonder sok, of het haakje te vroeg.
    expect(actie(begin, "rudy", "kast")).toBe(begin);
    expect(actie(begin, "wolleke", "haakje")).toBe(begin);
    // Onbekend doel.
    expect(actie(begin, "rudy", "iets")).toBe(begin);
  });

  it("slaan stappen niet over", () => {
    // Rudy aan de kast zonder dat hij vertrok: geen vlag.
    const s = loop(begin, "rudy", PUNT.kastVoet);
    expect(s.vlaggen.sok_aan_kast).toBe(false);
    // Maurice op zijn plek zonder sok_aan_kast: geen vlag.
    const m = loop(begin, "maurice", PUNT.mauricePlek);
    expect(m.vlaggen.maurice_op_plek).toBe(false);
  });

  it("Wolleke kan niet onder het kussen voor het open is", () => {
    const pad = zoekPad(index, "zetel_rand", PUNT.onderKussen, {
      wie: "wolleke",
      vlaggen: actieveVlaggen(begin),
    });
    expect(pad).toBeNull();
  });

  it("sok geven vraagt dat beide figuren op hetzelfde punt staan", () => {
    let s = beginStaat(starts);
    s = loop(s, "marcel", PUNT.chaise);
    s = actie(s, "marcel", "kussen");
    s = puzzelReducer(s, { type: "KLAAR", stap: "tillen" });
    s = loop(s, "wolleke", PUNT.onderKussen);
    expect(actie(s, "rudy", "wolleke")).toBe(s);
  });

  it("geen events in de intro, en geen KLAAR of START op het verkeerde moment", () => {
    const intro = maakBeginStaat(starts);
    expect(puzzelReducer(intro, { type: "AANGEKOMEN", figuur: "rudy", punt: "v_midden" })).toBe(intro);
    expect(puzzelReducer(intro, { type: "KLAAR", stap: "tillen" })).toBe(intro);
    const nacht = beginStaat(starts);
    expect(puzzelReducer(nacht, { type: "START" })).toBe(nacht);
    expect(puzzelReducer(nacht, { type: "KLAAR", stap: "tillen" })).toBe(nacht);
  });

  it("geen events meer in het fotokader", () => {
    let s = beginStaat(starts);
    s = { ...s, fase: "foto" };
    expect(puzzelReducer(s, { type: "AANGEKOMEN", figuur: "rudy", punt: "v_midden" } as PuzzelEvent)).toBe(s);
  });
});
