import { useSyncExternalStore } from "react";
import type { FiguurId } from "@/lib/kerstspel/navGraaf";
import { puzzelReducer, type PuzzelEvent, type PuzzelStaat } from "@/lib/kerstspel/puzzel";

// Kleine eigen store voor de spelstatus (geen dependencies). Alleen
// gebeurtenissen (aankomst, tik, hint, ballon) schrijven erin: nooit per frame.
export interface Tijdelijk {
  figuur: FiguurId;
  emoji: string;
  nr: number;
}

export interface SpelStaat {
  puzzel: PuzzelStaat;
  actief: FiguurId;
  // Figuur die wiebelt omdat de speler 10 s niets deed.
  hint: FiguurId | null;
  // Loopt er nu een figuur door een tik? Dan gloeit het doel niet.
  bezig: boolean;
  // Handje bij het allereerste doel (tot de eerste tik).
  eersteHandje: boolean;
  // Stap van de intro-tijdlijn (ballonnen).
  introStap: number;
  // Korte emoji-ballon (🤔, 💥, 🎉, ...).
  tijdelijk: Tijdelijk | null;
}

export function maakStore(begin: PuzzelStaat) {
  let staat: SpelStaat = {
    puzzel: begin,
    actief: "wolleke",
    hint: null,
    bezig: false,
    eersteHandje: true,
    introStap: 0,
    tijdelijk: null,
  };
  const luisteraars = new Set<() => void>();
  let teller = 0;
  let wis: ReturnType<typeof setTimeout> | undefined;

  function zet(wijziging: Partial<SpelStaat>) {
    staat = { ...staat, ...wijziging };
    luisteraars.forEach((l) => l());
  }

  return {
    getState: () => staat,
    subscribe(luisteraar: () => void) {
      luisteraars.add(luisteraar);
      return () => {
        luisteraars.delete(luisteraar);
      };
    },
    dispatch(event: PuzzelEvent) {
      const puzzel = puzzelReducer(staat.puzzel, event);
      if (puzzel !== staat.puzzel) zet({ puzzel });
    },
    kies(figuur: FiguurId) {
      if (figuur !== staat.actief || staat.hint) zet({ actief: figuur, hint: null });
    },
    zetHint(hint: FiguurId | null) {
      if (hint !== staat.hint) zet({ hint });
    },
    zetBezig(bezig: boolean) {
      if (bezig !== staat.bezig) zet({ bezig });
    },
    zetEersteHandje(aan: boolean) {
      if (aan !== staat.eersteHandje) zet({ eersteHandje: aan });
    },
    zetIntroStap(introStap: number) {
      if (introStap !== staat.introStap) zet({ introStap });
    },
    // Toont een emoji-ballon boven een figuur en haalt hem na `ms` weer weg.
    toon(figuur: FiguurId, emoji: string, ms = 1000) {
      clearTimeout(wis);
      teller += 1;
      zet({ tijdelijk: { figuur, emoji, nr: teller } });
      const nr = teller;
      wis = setTimeout(() => {
        if (staat.tijdelijk?.nr === nr) zet({ tijdelijk: null });
      }, ms);
    },
  };
}

export type SpelStore = ReturnType<typeof maakStore>;

// De selector moet een primitieve (of stabiele) waarde teruggeven.
export function useStore<T>(store: SpelStore, selector: (s: SpelStaat) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  );
}
