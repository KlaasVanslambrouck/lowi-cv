import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  INTRO_DUUR,
  SLOT_CLOSEUPS_DUUR,
  slotCamera,
  gloeiIds,
  hintFiguur,
  huidigeBeat,
  introStand,
  nogNaarHuis,
  tikOpDoel,
  type BeatNaam,
  type Plan,
} from "./beats";
import { CAMERA_NAMEN } from "./cameras";
import { DEMO_GRAAF } from "./demo";
import { FIGUREN, isNavGraaf, maakIndex, startPunten, zoekPad, type FiguurId, type NavGraaf } from "./navGraaf";
import { HINT_NA_MS, actieveVlaggen, beginStaat, puzzelReducer, type PuzzelEvent, type PuzzelStaat } from "./puzzel";
import { kiesPunten } from "./puzzelPunten";

function leesEchteGraaf(): NavGraaf | null {
  const pad = process.env.KERSTSPEL_NAVGRAAF_FIXTURE || path.join(process.cwd(), ".kerstspel", "assets", "navgraaf.json");
  if (!existsSync(pad)) return null;
  const json: unknown = JSON.parse(readFileSync(pad, "utf8"));
  return isNavGraaf(json) ? json : null;
}

// Een kleine "speler": voert plannen uit zoals de besturing dat doet, maar
// zonder tijd of 3D: elke stap van het pad is meteen aangekomen.
function maakSpeler(graaf: NavGraaf) {
  const idx = maakIndex(graaf);
  const punten = kiesPunten(graaf);
  const starts = startPunten(graaf)!;
  let s: PuzzelStaat = beginStaat(starts, punten);
  const log: PuzzelEvent[] = [];
  const dispatch = (e: PuzzelEvent) => {
    log.push(e);
    s = puzzelReducer(s, e);
  };
  const filter = (f: FiguurId) => ({ wie: f, vlaggen: actieveVlaggen(s, f) });
  const kan = (f: FiguurId, punt: string) => !!zoekPad(idx, s.posities[f], punt, filter(f));
  function loop(f: FiguurId, naar: string) {
    const pad = zoekPad(idx, s.posities[f], naar, filter(f));
    if (!pad) throw new Error(`${f} kan niet naar ${naar}`);
    for (const stap of pad.slice(1)) dispatch({ type: "AANGEKOMEN", figuur: f, punt: stap.punt });
    return pad;
  }
  function voerUit(plan: Plan, naStart?: () => void) {
    if (plan.start) dispatch({ type: "ACTIE", figuur: plan.figuur, doel: plan.start });
    naStart?.();
    if (plan.mee) loop(plan.mee.figuur, plan.mee.naar);
    loop(plan.figuur, plan.naar);
    if (plan.actie) dispatch({ type: "ACTIE", figuur: plan.figuur, doel: plan.actie });
    if (plan.daarna) loop(plan.figuur, plan.daarna.punt);
  }
  return { idx, starts, kan, loop, voerUit, dispatch, staat: () => s, log };
}

const graven: [string, NavGraaf | null][] = [
  ["demo-graaf", DEMO_GRAAF],
  ["echte graaf", leesEchteGraaf()],
];

const VERWACHT: BeatNaam[] = [
  "p1_kussen",
  "p1_tillen",
  "p1_kruipen",
  "p2_naar_rudy",
  "p2_kast",
  "p2_route",
  "p2_hoog",
  "p2_boing",
  "p3_guirlande",
  "p3_haakje",
  "slot",
  "foto",
];

describe.each(graven)("beats op de %s", (_naam, graaf) => {
  const it_ = graaf ? it : it.skip;

  it_("de volledige reeks tikken van beat 3 tot 14", () => {
    const sp = maakSpeler(graaf!);
    sp.dispatch({ type: "START" });
    const gezien: BeatNaam[] = [];
    for (let stap = 0; stap < 40 && sp.staat().fase !== "foto"; stap++) {
      const beat = huidigeBeat(sp.staat());
      gezien.push(beat.naam);
      if (beat.naam === "p1_tillen") {
        // Geen doel: Marcel tilt, na een tijdstap gloeit de opening.
        expect(beat.doel).toBeNull();
        sp.dispatch({ type: "KLAAR", stap: "tillen" });
      } else if (beat.naam === "slot") {
        // Ochtend: iedereen loopt vanzelf terug.
        for (const f of nogNaarHuis(sp.staat())) sp.loop(f, sp.starts[f]);
      } else {
        expect(beat.doel).not.toBeNull();
        const plan = tikOpDoel(sp.staat(), beat.doel!.id, sp.kan);
        expect(plan, beat.naam).not.toBeNull();
        expect(plan!.figuur).toBe(beat.figuur ?? plan!.figuur);
        // Direct na de tik op de kast is de beat de lange route.
        sp.voerUit(plan!, () => {
          if (plan!.start) gezien.push(huidigeBeat(sp.staat()).naam);
        });
      }
    }
    gezien.push(huidigeBeat(sp.staat()).naam);
    expect(gezien).toEqual(VERWACHT);
    expect(sp.staat().fase).toBe("foto");
  });

  it_("elke beat kiest zelf de juiste figuur", () => {
    const sp = maakSpeler(graaf!);
    sp.dispatch({ type: "START" });
    const wie: Partial<Record<BeatNaam, FiguurId>> = {};
    for (let stap = 0; stap < 40 && sp.staat().fase === "nacht"; stap++) {
      const beat = huidigeBeat(sp.staat());
      if (beat.doel) {
        const plan = tikOpDoel(sp.staat(), beat.doel.id, sp.kan)!;
        wie[beat.naam] = plan.figuur;
        sp.voerUit(plan);
      } else if (beat.naam === "p1_tillen") sp.dispatch({ type: "KLAAR", stap: "tillen" });
    }
    expect(wie).toEqual({
      p1_kussen: "marcel",
      p1_kruipen: "wolleke",
      p2_naar_rudy: "rudy",
      p2_kast: "rudy",
      p2_hoog: "maurice",
      p2_boing: "wolleke",
      p3_guirlande: "wolleke",
      p3_haakje: "wolleke",
    });
  });

  it_("een tik op iets dat niet kan verandert niets", () => {
    const sp = maakSpeler(graaf!);
    sp.dispatch({ type: "START" });
    const voor = sp.staat();
    for (const id of ["rudy", "kast", "haakje", "sok", "maurice", "vloer", "onzin"]) {
      expect(tikOpDoel(voor, id, sp.kan), id).toBeNull();
    }
    // Het juiste doel, maar onbereikbaar: ook geen plan.
    expect(tikOpDoel(voor, "kussen", () => false)).toBeNull();
    expect(sp.staat()).toBe(voor);
  });

  it_("de beat volgt de vlaggen: de tik op Rudy start de sokoverdracht, de tik op de kast zijn vertrek", () => {
    const sp = maakSpeler(graaf!);
    sp.dispatch({ type: "START" });
    sp.voerUit(tikOpDoel(sp.staat(), "kussen", sp.kan)!);
    expect(huidigeBeat(sp.staat()).naam).toBe("p1_tillen");
    sp.dispatch({ type: "KLAAR", stap: "tillen" });
    sp.voerUit(tikOpDoel(sp.staat(), "sok", sp.kan)!);
    expect(sp.staat().vlaggen.sok_gevonden).toBe(true);
    // Wolleke komt in één beweging terug uit de opening, naar het overdrachtspunt.
    expect(sp.staat().posities.wolleke).toBe(kiesPunten(graaf!).overdracht);
    expect(sp.staat().vlaggen.sok_bij_rudy).toBe(false);
    sp.voerUit(tikOpDoel(sp.staat(), "rudy", sp.kan)!);
    expect(sp.staat().vlaggen.sok_bij_rudy).toBe(true);
    // De overdracht gebeurde bij Wolleke, niet bij de kast.
    expect(sp.staat().posities.rudy).toBe(kiesPunten(graaf!).overdracht);
    const plan = tikOpDoel(sp.staat(), "kast", sp.kan)!;
    expect(plan.figuur).toBe("rudy");
    expect(plan.start).toBe("kast");
    expect(plan.mee).toMatchObject({ figuur: "wolleke" });
    sp.dispatch({ type: "ACTIE", figuur: "rudy", doel: "kast" });
    expect(huidigeBeat(sp.staat()).naam).toBe("p2_route");
  });
});

describe("beats: begin, intro en slot", () => {
  const starts = startPunten(DEMO_GRAAF)!;
  const kan = () => true;

  it("de intro heeft geen doel en geen invoer; START brengt de speler bij het kussen", () => {
    const s = beginStaat(starts, kiesPunten(DEMO_GRAAF));
    expect(huidigeBeat(s)).toMatchObject({ naam: "intro", camera: null, doel: null });
    expect(tikOpDoel(s, "kussen", kan)).toBeNull();
    const n = puzzelReducer(s, { type: "START" });
    expect(huidigeBeat(n)).toMatchObject({ naam: "p1_kussen", camera: "p1_kussen", doel: { id: "kussen" }, figuur: "marcel" });
    expect(tikOpDoel(n, "kussen", kan)).toMatchObject({ figuur: "marcel", naar: "chaise", actie: "kussen" });
  });

  it("de intro-tijdlijn: eerst slapen, dan de sok, dan elke figuur kort in beeld, onder 6 s", () => {
    expect(introStand(0)).toMatchObject({ camera: "intro_wijd", stap: 0 });
    expect(introStand(0).ballonnen.rudy).toBe("💤");
    expect(introStand(1.6).ballonnen.wolleke).toBe("💥");
    const camera = new Set<string>();
    for (let t = 0; t < INTRO_DUUR; t += 0.05) camera.add(introStand(t).camera);
    for (const f of FIGUREN) expect(camera.has(`intro_${f}`)).toBe(true);
    for (const naam of camera) expect(CAMERA_NAMEN).toContain(naam);
    expect(introStand(2.1).ballonnen.wolleke).toBe("❗");
    expect(introStand(2.1).ballonnen.marcel).toBe("💤");
    expect(INTRO_DUUR).toBeLessThanOrEqual(5);
    // De stap verandert enkel op de grenzen: 6 wissels (1 + 1 + 4 figuren).
    const stappen = new Set<number>();
    for (let t = 0; t < INTRO_DUUR; t += 0.05) stappen.add(introStand(t).stap);
    expect(stappen.size).toBe(6);
  });

  it("slot: geen doel, geen invoer; daarna het fotokader", () => {
    let s = puzzelReducer(beginStaat(starts, kiesPunten(DEMO_GRAAF)), { type: "START" });
    s = { ...s, fase: "ochtend" };
    expect(huidigeBeat(s)).toMatchObject({ naam: "slot", doel: null });
    expect(tikOpDoel(s, "kussen", kan)).toBeNull();
    s = { ...s, fase: "foto" };
    expect(huidigeBeat(s)).toMatchObject({ naam: "foto", doel: null });
  });

  it("slot-camera: eerst de close-ups in omgekeerde volgorde van de intro, dan wijd", () => {
    expect(slotCamera(0)).toBe("intro_marcel");
    expect(slotCamera(0.8)).toBe("intro_maurice");
    expect(slotCamera(1.5)).toBe("intro_rudy");
    expect(slotCamera(2.2)).toBe("intro_wolleke");
    expect(slotCamera(SLOT_CLOSEUPS_DUUR)).toBe("slot");
    expect(SLOT_CLOSEUPS_DUUR).toBeLessThanOrEqual(3);
  });

  it("gloed: de plek en Maurice vormen één doel", () => {
    expect(gloeiIds({ naam: "p2_hoog", camera: "p2_hoog", figuur: "maurice", doel: { soort: "voorwerp", id: "maurice_plek" } })).toEqual(["maurice_plek", "maurice"]);
    expect(gloeiIds({ naam: "foto", camera: "slot", figuur: null, doel: null })).toEqual([]);
  });

  it("hint: pas na 10 s, en alleen met een doel", () => {
    const s = puzzelReducer(beginStaat(starts, kiesPunten(DEMO_GRAAF)), { type: "START" });
    expect(hintFiguur(s, HINT_NA_MS - 1)).toBeNull();
    expect(hintFiguur(s, HINT_NA_MS)).toBe("marcel");
    expect(hintFiguur({ ...s, fase: "foto" }, HINT_NA_MS)).toBeNull();
    expect(hintFiguur({ ...s, fase: "intro" }, HINT_NA_MS)).toBeNull();
  });
});
