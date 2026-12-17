import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Route } from "@/lib/kerstspel/runner/route";
import type { SpelMelding } from "./melden";
import { Sessie } from "./sessie";
import type { Tekenaar } from "./tekenen/scene";

// Enkel het einde van een potje: de melding met tellers en het verhaaltje van Jarvis, dat later
// binnenkomt en het spel nooit ophoudt. De private tik() wordt rechtstreeks aangeroepen.

const tekenaar = { bouwEtappe() {}, zetWereld() {}, beeld: () => ({ slotKlaar: true }) } as unknown as Tekenaar;
const routes = Array.from({ length: 4 }, () => ({ lengte: 100 })) as unknown as Route[];
const geheugen = { niveau: () => 0, uitgespeeld: () => false };

type Intern = { zet(w: object): void; tik(dt: number, nu: number): void };

function maak(verhaler: (id: string) => Promise<string | null>) {
  const meldingen: SpelMelding[] = [];
  let n = 0;
  const s = new Sessie(tekenaar, routes, geheugen, 0, (m) => meldingen.push(m), () => `spel-${++n}`, verhaler);
  const intern = s as unknown as Intern;
  const naarEinde = () => {
    intern.zet({ scherm: "slot" });
    intern.tik(0.016, 0);
  };
  return { s, meldingen, naarEinde };
}

describe("Sessie: het einde en het verhaaltje", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("meldt het einde met de tellers en zet het verhaaltje later op de eindkaart", async () => {
    const verhaler = vi.fn(async () => "Het verhaaltje.");
    const { s, meldingen, naarEinde } = maak(verhaler);
    s.start();
    naarEinde();

    expect(s.getState().scherm).toBe("einde");
    expect(s.getState().verhaal).toBeNull();
    const einde = meldingen.find((m) => m.soort === "einde");
    expect(einde).toMatchObject({ spel: "spel-1", tellers: { ballen: 0, goud: 0, harten: 3, bonken: 0 } });
    expect(verhaler).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(600);
    expect(verhaler).toHaveBeenCalledWith("spel-1");
    expect(s.getState().verhaal).toBe("Het verhaaltje.");
  });

  it("laat een verhaaltje vallen dat binnenkomt nadat er al opnieuw gespeeld wordt", async () => {
    let geef: (v: string) => void = () => {};
    const verhaler = vi.fn(() => new Promise<string | null>((r) => (geef = r)));
    const { s, naarEinde } = maak(verhaler);
    s.start();
    naarEinde();
    await vi.advanceTimersByTimeAsync(600);
    s.start(); // "Nog eens"
    geef("Te laat.");
    await vi.advanceTimersByTimeAsync(0);
    expect(s.getState().scherm).toBe("intro");
    expect(s.getState().verhaal).toBeNull();
  });

  it("vraagt niets als er meteen opnieuw gespeeld wordt, en overleeft een fout", async () => {
    const verhaler = vi.fn(async () => {
      throw new Error("boem");
    });
    const { s, naarEinde } = maak(verhaler);
    s.start();
    naarEinde();
    s.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(verhaler).not.toHaveBeenCalled();

    naarEinde();
    await vi.advanceTimersByTimeAsync(1000);
    expect(verhaler).toHaveBeenCalledOnce();
    expect(s.getState().verhaal).toBeNull();
  });
});
