import type { Actie } from "@/lib/kerstspel/runner/motor";

// Vegen en tikken (spelontwerp v02): links of rechts vegen wisselt van spoor, omhoog vegen of
// tikken doet springen. Een tik telt pas bij het loslaten, zodat vegen nooit per ongeluk een
// sprong geeft. Op de laptop: de pijltjes (of A/D/Q) en de spatiebalk (of W/Z/pijltje omhoog).

const VEEG_PX = 28;

export interface Invoer {
  /** Spatie of Enter op een kaart: de knop van die kaart. */
  onKaartToets(): void;
  onActie(actie: Actie): void;
}

export function koppelInvoer(doel: HTMLElement, invoer: Invoer): () => void {
  let gebaar: { x: number; y: number; klaar: boolean; id: number } | null = null;

  const neer = (e: PointerEvent) => {
    if ((e.target as Element).closest("a, button, input, form")) return;
    gebaar = { x: e.clientX, y: e.clientY, klaar: false, id: e.pointerId };
  };
  const beweeg = (e: PointerEvent) => {
    if (!gebaar || gebaar.klaar || e.pointerId !== gebaar.id) return;
    const dx = e.clientX - gebaar.x;
    const dy = e.clientY - gebaar.y;
    if (Math.abs(dx) > VEEG_PX && Math.abs(dx) > Math.abs(dy)) {
      invoer.onActie(dx < 0 ? "links" : "rechts");
      gebaar.klaar = true;
    } else if (dy < -VEEG_PX) {
      invoer.onActie("spring");
      gebaar.klaar = true;
    }
  };
  const op = (e: PointerEvent) => {
    if (gebaar && !gebaar.klaar && e.pointerId === gebaar.id) invoer.onActie("spring");
    gebaar = null;
  };
  const weg = () => {
    gebaar = null;
  };
  const toets = (e: KeyboardEvent) => {
    // Typen in een veld (de bijnaam) is geen spelen.
    if (e.repeat || (e.target as Element | null)?.closest?.("input, textarea")) return;
    // Enter op een link (kerstkaart, film) volgt die link, en is geen knop van de kaart.
    if (e.key === "Enter" && (e.target as Element | null)?.closest?.("a")) return;
    const k = e.key.toLowerCase();
    if (["arrowleft", "a", "q"].includes(k)) invoer.onActie("links");
    else if (["arrowright", "d"].includes(k)) invoer.onActie("rechts");
    else if ([" ", "arrowup", "w", "z", "enter"].includes(k)) {
      e.preventDefault();
      // Eerst de sprong (telt enkel tijdens het lopen), dan de kaart: zo springt "Go!" niet meteen.
      invoer.onActie("spring");
      invoer.onKaartToets();
    }
  };

  doel.addEventListener("pointerdown", neer);
  window.addEventListener("pointermove", beweeg);
  window.addEventListener("pointerup", op);
  window.addEventListener("pointercancel", weg);
  window.addEventListener("keydown", toets);
  return () => {
    doel.removeEventListener("pointerdown", neer);
    window.removeEventListener("pointermove", beweeg);
    window.removeEventListener("pointerup", op);
    window.removeEventListener("pointercancel", weg);
    window.removeEventListener("keydown", toets);
  };
}
