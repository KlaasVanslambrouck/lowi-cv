import {
  dichtstbijPunt,
  maakIndex,
  zoekPad,
  FIGUREN,
  afstand,
  type FiguurId,
  type NavGraaf,
  type PadStap,
  type Vec3,
} from "@/lib/kerstspel/navGraaf";
import { INTRO_DUUR, hintFiguur, huidigeBeat, introStand, nogNaarHuis, tikOpDoel, type Plan } from "@/lib/kerstspel/beats";
import { HINT_NA_MS, actieveVlaggen, draagtSok, type PuzzelEvent } from "@/lib/kerstspel/puzzel";
import type { SpelStore } from "./store";

// Beweging en tikken, los van React en three. De frame-loop (Wereld.tsx) roept
// update(dt) aan en leest daarna de positie uit; er zit geen React-state in.

// Meter per seconde: Rudy snel, Marcel traag.
const SNELHEID: Record<FiguurId, number> = { rudy: 1.4, wolleke: 0.9, maurice: 0.7, marcel: 0.45 };
// Hupje per stap (meter) tijdens het lopen: Rudy kort en snel, Marcel traag en zwaar.
export const HUP: Record<FiguurId, { hoogte: number; frequentie: number }> = {
  rudy: { hoogte: 0.018, frequentie: 11 },
  wolleke: { hoogte: 0.014, frequentie: 8 },
  maurice: { hoogte: 0.02, frequentie: 6 },
  marcel: { hoogte: 0.012, frequentie: 3.2 },
};
const HINT_CONTROLE_MS = 250;
const TILLEN_S = 1.6; // zolang houdt Marcel het kussen op vóór de opening gloeit
// Een vloertik verder dan dit van het dichtstbijzijnde punt is onbereikbaar.
const MAX_AFSTAND_TIK = 0.8;

interface Beweging {
  stappen: PadStap[];
  i: number; // index van de stap waar we naartoe lopen
  van: Vec3;
  t: number; // 0..1 op het huidige segment
  naKlaar?: () => void;
}

export interface FiguurWeergave {
  pos: [number, number, number];
  hoek: number;
  // 1 = normaal, lager = platgedrukt (kruipen).
  platheid: number;
  // Looptijd (s) voor het hupje; 0 als de figuur stilstaat.
  loopTijd: number;
  loopt: boolean;
}

// Tikmarkering op de grond (ring die uitdijt), met 🤔 als het niet kan.
export interface Markering {
  pos: Vec3;
  t0: number; // performance.now()
  onmogelijk: boolean;
}

// Meting van een figuur of doel op het scherm (voor de rooktest).
export interface Meting {
  binnen: boolean; // de bounding box ligt binnen het zichtbare scherm (zonder HUD-kolom)
  middenBinnen: boolean;
  hoogteFractie: number; // hoogte van de box op het scherm / schermhoogte
  zichtbaar: boolean; // niet volledig verborgen achter geometrie
  midden: Vec3; // midden van de box in de wereld
}

export interface CamOverride {
  pos: Vec3;
  doel: Vec3;
  fovH: number;
}

export function maakBesturing(graaf: NavGraaf, store: SpelStore) {
  const index = maakIndex(graaf);
  const bewegingen: Partial<Record<FiguurId, Beweging>> = {};
  const weergave = {} as Record<FiguurId, FiguurWeergave>;
  for (const figuur of FIGUREN) {
    const start = index.punten.get(store.getState().puzzel.posities[figuur]);
    weergave[figuur] = { pos: [...(start?.pos ?? [0, 0, 0])], hoek: 0, platheid: 1, loopTijd: 0, loopt: false };
  }
  let laatsteActiviteit = performance.now();
  let laatsteHintControle = 0;
  let introT: number | null = null; // null: de intro wacht tot de wereld klaar is
  let tillenT = 0;
  let ochtendT = 0; // seconden sinds het slot begon (voor de camera-close-ups)
  let botsPunt: string | null = null; // punt waar Rudy tegen de doorgang botst
  let introPauze = false;
  // Gezet door de frame-loop: waar staat het doel nu op het scherm (css-px)?
  const scherm: { doel: { x: number; y: number } | null } = { doel: null };
  const besturing = { markering: null as Markering | null };
  // Alleen voor de rooktest: een vaste camera in plaats van de beatcamera.
  // Voortgang van de camera-overgang (0..1), door Wereld.tsx gezet; voor de rooktest.
  const status = { camT: 0 };
  const camOverride: { huidig: CamOverride | null } = { huidig: null };

  const filter = (figuur: FiguurId) => ({
    wie: figuur,
    vlaggen: actieveVlaggen(store.getState().puzzel, figuur),
  });
  const vanPuntVan = (figuur: FiguurId) => {
    const huidig = bewegingen[figuur];
    return huidig ? huidig.stappen[huidig.i].punt : store.getState().puzzel.posities[figuur];
  };
  const kan = (figuur: FiguurId, punt: string) => !!zoekPad(index, vanPuntVan(figuur), punt, filter(figuur));

  // Stuurt een puzzel-event en laat korte ballonnen zien bij mijlpalen.
  function meld(event: PuzzelEvent) {
    const voor = store.getState().puzzel;
    store.dispatch(event);
    const na = store.getState().puzzel;
    if (na === voor) return;
    if (!voor.vlaggen.wolleke_op_kast && na.vlaggen.wolleke_op_kast) store.toon("wolleke", "🤸", 1300);
    if (!voor.vlaggen.sok_opgehangen && na.vlaggen.sok_opgehangen) store.toon("wolleke", "🎉", 1500);
    if (voor.fase !== "ochtend" && na.fase === "ochtend") store.toon("maurice", "☀️", 2000);
  }

  function activiteit() {
    laatsteActiviteit = performance.now();
    store.zetHint(null);
  }

  function synchroniseerBezig() {
    store.zetBezig(Object.keys(bewegingen).length > 0);
  }

  function stuur(figuur: FiguurId, naar: string, naKlaar?: () => void) {
    const huidig = bewegingen[figuur];
    const vanPunt = vanPuntVan(figuur);
    const pad = zoekPad(index, vanPunt, naar, filter(figuur));
    if (!pad) return false;

    // Rudy botst als hij met de sok niet door de smalle doorgang mag: hij rent
    // erheen, botst (💥), keert om en neemt de lange weg (A* zonder de doorgang).
    let route = pad;
    if (figuur === "rudy" && !huidig && draagtSok(store.getState().puzzel, "rudy")) {
      const f = filter(figuur);
      const kort = zoekPad(index, vanPunt, naar, { wie: figuur, vlaggen: new Set([...f.vlaggen, "zonder_sok"]) });
      if (kort && kort.length > 1 && pad.length > 1 && kort[1].punt !== pad[1].punt) {
        route = [pad[0], { punt: kort[1].punt, via: "lopen" }, { punt: vanPunt, via: "lopen" }, ...pad.slice(1)];
        botsPunt = kort[1].punt;
      }
    }

    if (huidig) {
      // We lopen eerst door naar het punt waar we heen gingen en nemen daar de nieuwe route.
      const eerste = { punt: pad[0].punt, via: huidig.stappen[huidig.i].via };
      bewegingen[figuur] = {
        stappen: [{ punt: "" }, eerste, ...pad.slice(1)],
        i: 1,
        van: huidig.van,
        t: huidig.t,
        naKlaar,
      };
    } else if (pad.length === 1) {
      naKlaar?.();
    } else {
      bewegingen[figuur] = {
        stappen: route,
        i: 1,
        van: [...weergave[figuur].pos] as Vec3,
        t: 0,
        naKlaar,
      };
    }
    synchroniseerBezig();
    return true;
  }

  function markeer(pos: Vec3, onmogelijk: boolean) {
    besturing.markering = { pos, t0: performance.now(), onmogelijk };
  }

  // Tik op iets dat niet kan: markering op de grond en 🤔 boven de actieve figuur.
  function onmogelijk(pos?: Vec3) {
    activiteit();
    if (pos) markeer(pos, true);
    store.toon(store.getState().actief, "🤔", 1000);
  }

  function voerPlanUit(plan: Plan) {
    const { figuur } = plan;
    store.kies(figuur);
    if (plan.start) meld({ type: "ACTIE", figuur, doel: plan.start });
    stuur(figuur, plan.naar, () => {
      if (plan.actie) meld({ type: "ACTIE", figuur, doel: plan.actie });
      if (plan.daarna) stuur(figuur, plan.daarna.punt);
    });
    // Een andere figuur loopt vanzelf mee (Wolleke achter Rudy aan).
    if (plan.mee && kan(plan.mee.figuur, plan.mee.naar)) stuur(plan.mee.figuur, plan.mee.naar);
  }

  // Een tik op het gloeiende doel (of de ruime tikzone eromheen, of een
  // voorwerp of figuur dat erbij hoort): de juiste figuur doet de actie.
  function tikDoel(doelId: string, wereldPunt?: Vec3): boolean {
    activiteit();
    store.zetEersteHandje(false);
    const plan = tikOpDoel(store.getState().puzzel, doelId, kan);
    if (!plan) {
      onmogelijk(wereldPunt);
      return false;
    }
    if (wereldPunt) markeer(wereldPunt, false);
    voerPlanUit(plan);
    return true;
  }

  // Vrij spelen: tik op de vloer, de actieve figuur loopt erheen.
  function tikVloer(wereldPunt: Vec3): boolean {
    activiteit();
    store.zetEersteHandje(false);
    const { actief, puzzel } = store.getState();
    if (puzzel.fase !== "nacht") return false;
    const naar = dichtstbijPunt(index, vanPuntVan(actief), wereldPunt, filter(actief));
    const punt = naar ? index.punten.get(naar) : undefined;
    if (!naar || !punt || afstand(punt.pos, wereldPunt) > MAX_AFSTAND_TIK) {
      onmogelijk(wereldPunt);
      return false;
    }
    markeer(wereldPunt, false);
    stuur(actief, naar);
    return true;
  }

  function kies(figuur: FiguurId) {
    activiteit();
    store.zetEersteHandje(false);
    store.kies(figuur);
  }

  function startIntro() {
    if (introT === null) introT = 0;
  }

  // Eén tik slaat de intro over.
  function slaIntroOver() {
    if (store.getState().puzzel.fase !== "intro") return;
    introT = null;
    meld({ type: "START" });
    activiteit();
  }

  // Alleen voor de rooktest: de intro stilzetten op een tijdstip.
  function zetIntroTijd(t: number | null) {
    introPauze = t !== null;
    if (t !== null) introT = t;
  }

  // Wereld.tsx meldt hier een functie die een figuur of doel op het scherm meet.
  let meter: ((wie: string) => Meting | null) | null = null;
  function registreerMeter(f: (wie: string) => Meting | null) {
    meter = f;
  }

  function update(dt: number, nu: number) {
    for (const figuur of FIGUREN) {
      const w = weergave[figuur];
      const b = bewegingen[figuur];
      if (!b) {
        w.platheid += (1 - w.platheid) * Math.min(1, dt * 10);
        w.loopt = false;
        w.loopTijd = 0;
        continue;
      }
      const stap = b.stappen[b.i];
      const doel = index.punten.get(stap.punt)!.pos;
      const lengte = Math.max(Math.hypot(doel[0] - b.van[0], doel[1] - b.van[1], doel[2] - b.van[2]), 0.001);
      b.t = Math.min(1, b.t + (SNELHEID[figuur] * dt) / lengte);
      w.loopTijd += dt;

      // Soort beweging: lopen met hupje; springen = boog; stuiteren = hoge boog met
      // een tweede stuiter; zakken = glijden (zacht aan, snel af).
      const soort = stap.via ?? "lopen";
      const afstandStap = Math.hypot(doel[0] - b.van[0], doel[2] - b.van[2]);
      const te = soort === "zakken" ? b.t * b.t * (3 - 2 * b.t) : b.t;
      let lift = 0;
      if (soort === "springen") lift = Math.sin(Math.PI * b.t) * (0.08 + 0.35 * afstandStap + Math.max(0, doel[1] - b.van[1]) * 0.3);
      else if (soort === "stuiteren") lift = Math.sin(Math.PI * b.t) * 0.3 + Math.abs(Math.sin(2 * Math.PI * b.t)) * 0.06 * (1 - b.t);
      w.loopt = soort === "lopen";
      for (let k = 0; k < 3; k++) w.pos[k] = b.van[k] + (doel[k] - b.van[k]) * te;
      w.pos[1] += lift;
      const dx = doel[0] - b.van[0];
      const dz = doel[2] - b.van[2];
      if (Math.abs(dx) + Math.abs(dz) > 0.001) w.hoek = Math.atan2(dx, dz);
      const doelPlat = stap.via === "kruipen" ? 0.4 : 1;
      w.platheid += (doelPlat - w.platheid) * Math.min(1, dt * 10);

      if (b.t >= 1) {
        w.pos = [doel[0], doel[1], doel[2]];
        b.van = doel;
        b.t = 0;
        b.i += 1;
        const klaar = b.i >= b.stappen.length;
        if (klaar) delete bewegingen[figuur];
        activiteit();
        if (botsPunt && stap.punt === botsPunt && figuur === "rudy") {
          botsPunt = null;
          store.toon("rudy", "💥", 1200);
        }
        meld({ type: "AANGEKOMEN", figuur, punt: stap.punt });
        if (klaar) {
          synchroniseerBezig();
          b.naKlaar?.();
        }
      }
    }

    const staat = store.getState();
    const beat = huidigeBeat(staat.puzzel);

    // Intro: tijdlijn met ballonnen; daarna START.
    if (staat.puzzel.fase === "intro" && introT !== null) {
      if (!introPauze) introT += dt;
      store.zetIntroStap(introStand(introT).stap);
      if (introT >= INTRO_DUUR) {
        introT = null;
        meld({ type: "START" });
        activiteit();
      }
    }

    ochtendT = staat.puzzel.fase === "ochtend" ? ochtendT + dt : 0;

    // Marcel houdt het kussen even op; daarna gloeit de opening.
    if (beat.naam === "p1_tillen") {
      tillenT += dt;
      if (tillenT >= TILLEN_S) meld({ type: "KLAAR", stap: "tillen" });
    } else {
      tillenT = 0;
    }

    if (nu - laatsteHintControle > HINT_CONTROLE_MS) {
      laatsteHintControle = nu;
      // Ochtend: wie nog niet thuis is, loopt vanzelf naar zijn startpunt.
      if (staat.puzzel.fase === "ochtend") {
        for (const f of nogNaarHuis(staat.puzzel)) {
          if (!bewegingen[f]) stuur(f, staat.puzzel.startPunten[f]);
        }
      }
      store.zetHint(staat.bezig ? null : hintFiguur(staat.puzzel, nu - laatsteActiviteit));
    }
  }

  return {
    index,
    weergave,
    scherm,
    get markering() {
      return besturing.markering;
    },
    tikDoel,
    tikVloer,
    status,
    camOverride,
    zetCamOverride: (c: CamOverride | null) => {
      camOverride.huidig = c;
    },
    onmogelijk,
    kies,
    update,
    startIntro,
    slaIntroOver,
    introTijd: () => introT,
    ochtendTijd: () => ochtendT,
    zetIntroTijd,
    registreerMeter,
    meet: (wie: string) => (meter ? meter(wie) : null),
    beweegt: (figuur: FiguurId) => !!bewegingen[figuur],
    HINT_NA_MS,
  };
}

export type Besturing = ReturnType<typeof maakBesturing>;
