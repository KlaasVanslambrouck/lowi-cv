import type { CSSProperties } from "react";

// Maten in "u": 1u = 1/400 van de breedte van de bühne (container query).
// Zo schaalt het hele diorama mee, van telefoon tot breed scherm.
export const u = (n: number) => `calc(${n} * var(--u))`;

/** Inline stijl met eigen CSS-variabelen (`--iets`). */
export type Stijl = CSSProperties & Record<`--${string}`, string | number>;

/** Afronden op 2 decimalen: server en browser rekenen trig net anders af. */
export const r2 = (n: number) => Math.round(n * 100) / 100;
