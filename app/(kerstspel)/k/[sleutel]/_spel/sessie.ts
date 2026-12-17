import { type Actie, herstart, nieuwSpel, type Spel, stap, volgende, voortgang } from "@/lib/kerstspel/runner/motor";
import type { Route } from "@/lib/kerstspel/runner/route";
import type { SpelMelding } from "./melden";
import type { Tekenaar } from "./tekenen/scene";
import type { Wereld } from "./tekenen/wereld";

// De sessie: welke kaart er openstaat, de klok, en de brug tussen de motor, het tekenwerk en
// de React-laag (HUD en kaarten). React leest een kleine store die enkel bij gebeurtenissen
// verandert; de voortgangsbalk schrijft de lus rechtstreeks in de DOM.

/** gebotst: de derde bonk, een halve seconde voor de kaart "Oei!" verschijnt. */
export type Scherm = "titel" | "intro" | "lopen" | "gebotst" | "oei" | "slot" | "einde";

export interface Uitslag {
  punten: number;
  ballen: number;
  goud: number;
  niveau: number;
  /** Beter dan het vorige record op dit toestel. */
  record: boolean;
}

/** Wat de sessie van buiten nodig heeft: het niveau, en wat er gebeurt na een uitgespeeld spel. */
export interface Geheugen {
  niveau(): number;
  /** Geeft terug of het een nieuw record is. */
  uitgespeeld(punten: number): boolean;
}

export interface UiStaat {
  scherm: Scherm;
  etappe: number;
  niveau: number;
  harten: number;
  ballen: number;
  punten: number;
  /** Enkel op de eindkaart. */
  uitslag: Uitslag | null;
  toast: { tekst: string; nr: number } | null;
  /** De uitleg onderaan, de eerste seconden van een etappe. */
  tip: boolean;
  /** Het verhaaltje van Jarvis op de eindkaart; komt later binnen, of nooit. */
  verhaal: string | null;
}

const MAX_DT_S = 0.05;
const OEI_PAUZE_MS = 500;
const TIP_S = 3;
/** Even wachten met het verhaaltje, zodat de melding "einde" er zeker eerst is. */
const VERHAAL_WACHT_MS = 600;

export class Sessie {
  private spel: Spel;
  private ui: UiStaat;
  private readonly luisteraars = new Set<() => void>();
  private acties: Actie[] = [];
  private frame = 0;
  private vorige = 0;
  private tipTot = 0;
  private toastNr = 0;
  private toastWis: ReturnType<typeof setTimeout> | undefined;
  private oeiWacht: ReturnType<typeof setTimeout> | undefined;
  private balk: HTMLElement | null = null;
  private spelId = "";
  private bonken = 0;
  private verhaalWacht: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly tekenaar: Tekenaar,
    private readonly routes: readonly Route[],
    private readonly geheugen: Geheugen,
    private readonly startEtappe = 0,
    /** Voor de telling (melden.ts). Mag niets teruggeven en nooit wachten. */
    private readonly melder: (m: SpelMelding) => void = () => {},
    private readonly nieuweId: () => string = () => "",
    /** Het eindverhaaltje van Jarvis (melden.ts). Het spel wacht er nooit op. */
    private readonly verhaler: (spelId: string) => Promise<string | null> = async () => null,
  ) {
    this.spel = this.nieuw();
    this.ui = {
      scherm: "titel",
      etappe: this.spel.etappe,
      niveau: this.spel.niveau,
      harten: this.spel.harten,
      ballen: 0,
      punten: 0,
      uitslag: null,
      toast: null,
      tip: false,
      verhaal: null,
    };
    this.tekenaar.bouwEtappe(this.spel, this.routes[this.spel.etappe]);
  }

  // --- store voor React ---
  getState = () => this.ui;
  subscribe = (l: () => void) => {
    this.luisteraars.add(l);
    return () => void this.luisteraars.delete(l);
  };
  private zet(w: Partial<UiStaat>) {
    this.ui = { ...this.ui, ...w };
    this.luisteraars.forEach((l) => l());
  }

  get etappes() {
    return this.spel.etappes;
  }

  koppelBalk(el: HTMLElement | null) {
    this.balk = el;
  }

  zetWereld(wereld: Wereld | null) {
    this.tekenaar.zetWereld(wereld);
    this.tekenaar.bouwEtappe(this.spel, this.routes[this.spel.etappe]);
  }

  // --- knoppen op de kaarten ---
  /** Titelkaart "Start" en eindkaart "Nog eens": een nieuw spel met een nieuw zaad. */
  start = () => {
    this.spel = this.nieuw();
    this.spelId = this.nieuweId();
    this.bonken = 0;
    clearTimeout(this.verhaalWacht);
    this.meld("start");
    this.intro();
  };

  go = () => {
    if (this.ui.scherm !== "intro") return;
    this.tipTot = performance.now() + TIP_S * 1000;
    this.zet({ scherm: "lopen", tip: true });
  };

  opnieuw = () => {
    if (this.ui.scherm !== "oei") return;
    this.spel = herstart(this.spel);
    this.intro();
  };

  kaartToets = () => {
    const s = this.ui.scherm;
    if (s === "titel" || s === "einde") this.start();
    else if (s === "intro") this.go();
    else if (s === "oei") this.opnieuw();
  };

  actie = (a: Actie) => {
    if (this.ui.scherm === "lopen") this.acties.push(a);
  };

  private nieuw(): Spel {
    const zaad = Math.floor(Math.random() * 2 ** 31);
    return nieuwSpel(
      this.routes.map((r) => r.lengte),
      zaad,
      this.startEtappe,
      undefined,
      this.geheugen.niveau(),
    );
  }

  private intro() {
    this.tekenaar.bouwEtappe(this.spel, this.routes[this.spel.etappe]);
    const s = this.spel;
    this.zet({ scherm: "intro", etappe: s.etappe, niveau: s.niveau, harten: s.harten, ballen: s.ballen, punten: s.punten, uitslag: null, tip: false, verhaal: null });
  }

  private meld(soort: SpelMelding["soort"], punten?: number) {
    const s = this.spel;
    const einde = soort === "einde" ? { punten, tellers: { ballen: s.ballen, goud: s.goud, harten: s.harten, bonken: this.bonken } } : {};
    try {
      this.melder({ spel: this.spelId, soort, gehaald: s.etappe, niveau: s.niveau, ...einde });
    } catch {
      // De telling mag het spel nooit storen.
    }
  }

  /** Vraagt het verhaaltje en zet het op de eindkaart, als die er dan nog staat voor dit potje. */
  private vraagVerhaal() {
    const id = this.spelId;
    if (!id) return;
    clearTimeout(this.verhaalWacht);
    this.verhaalWacht = setTimeout(() => {
      this.verhaler(id)
        .then((verhaal) => {
          if (verhaal && this.ui.scherm === "einde" && this.spelId === id) this.zet({ verhaal });
        })
        .catch(() => {});
    }, VERHAAL_WACHT_MS);
  }

  private toast(tekst: string) {
    clearTimeout(this.toastWis);
    const nr = ++this.toastNr;
    this.zet({ toast: { tekst, nr } });
    this.toastWis = setTimeout(() => {
      if (this.ui.toast?.nr === nr) this.zet({ toast: null });
    }, 700);
  }

  // --- de lus ---
  begin() {
    this.vorige = performance.now();
    const lus = (nu: number) => {
      this.frame = requestAnimationFrame(lus);
      const dt = Math.min(MAX_DT_S, Math.max(0, (nu - this.vorige) / 1000));
      this.vorige = nu;
      this.tik(dt, nu);
    };
    this.frame = requestAnimationFrame(lus);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.toastWis);
    clearTimeout(this.oeiWacht);
    clearTimeout(this.verhaalWacht);
  }

  private tik(dt: number, nu: number) {
    if (this.ui.scherm === "lopen") {
      const voor = this.spel;
      this.spel = stap(this.spel, this.acties, dt * 1000);
      this.acties = [];
      for (const g of this.spel.gebeurtenissen) {
        if (g.soort === "bonk") {
          this.bonken += 1;
          this.toast("Bonk! 💥");
        }
        else if (g.soort === "opzij") this.toast("💪 opzij!");
        else if (g.soort === "goud") this.toast("✨ gouden bal!");
        else if (g.soort === "hart") this.toast("❤️ +1");
      }
      if (this.spel.harten !== voor.harten || this.spel.punten !== voor.punten) {
        this.zet({ harten: this.spel.harten, ballen: this.spel.ballen, punten: this.spel.punten });
      }
      if (this.ui.tip && nu > this.tipTot) this.zet({ tip: false });
      if (this.spel.fase === "oei") {
        this.meld("oei");
        this.zet({ scherm: "gebotst", tip: false });
        this.oeiWacht = setTimeout(() => this.zet({ scherm: "oei" }), OEI_PAUZE_MS);
      } else if (this.spel.fase === "etappeKlaar") {
        this.spel = volgende(this.spel);
        this.meld("etappe"); // etappe = de index van de volgende = het aantal gehaalde
        this.intro();
      } else if (this.spel.fase === "slot") this.zet({ scherm: "slot", tip: false });
    }
    if (this.balk) this.balk.style.width = `${voortgang(this.spel) * 100}%`;
    const { slotKlaar } = this.tekenaar.beeld(this.spel, this.ui.scherm, dt);
    if (slotKlaar && this.ui.scherm === "slot") {
      const { punten, ballen, goud, niveau } = this.spel;
      const record = this.geheugen.uitgespeeld(punten);
      this.meld("einde", punten);
      this.zet({ scherm: "einde", punten, uitslag: { punten, ballen, goud, niveau, record }, verhaal: null });
      this.vraagVerhaal();
    }
  }
}
