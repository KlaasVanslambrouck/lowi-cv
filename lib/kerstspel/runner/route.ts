// Een route over de vloer: een polylijn met de afstand langs de lijn. Pure wiskunde zonder
// three. De punten komen in meters binnen (routes_v01.json, spelassen: x, en z = −y van de
// blockout) en worden met K vermenigvuldigd naar spel-eenheden. y is omhoog en speelt hier
// geen rol: de route ligt op de vloer.

/** Spel-eenheden per meter. Een figuur is ±1 eenheid groot. */
export const K = 40;

export type Punt2 = readonly [number, number];

export interface Frame {
  /** Punt op de route (x, z). */
  x: number;
  z: number;
  /** Looprichting, eenheidsvector. */
  tx: number;
  tz: number;
  /** Rechterkant, eenheidsvector (looprichting gedraaid, met y omhoog). */
  rx: number;
  rz: number;
  /** Draaiing om y, zodat een model dat naar −z kijkt in de looprichting kijkt. */
  yaw: number;
}

export interface Route {
  /** Lengte in spel-eenheden. */
  lengte: number;
  /** Het frame op afstand d. Voorbij de uiteinden loopt de route rechtdoor. */
  frame(d: number): Frame;
  /** Het punt op afstand d, met zijwaartse verschuiving `zij` (positief is rechts). */
  op(d: number, zij?: number): { x: number; z: number };
}

/** Maakt een route uit punten in meters. Dubbele punten vallen weg. */
export function maakRoute(puntenMeter: readonly Punt2[], schaal = K): Route {
  const p: Punt2[] = [];
  for (const [x, z] of puntenMeter) {
    const q: Punt2 = [x * schaal, z * schaal];
    const vorige = p[p.length - 1];
    if (!vorige || Math.hypot(q[0] - vorige[0], q[1] - vorige[1]) > 1e-9) p.push(q);
  }
  if (p.length < 2) throw new Error("Een route heeft minstens twee verschillende punten nodig.");

  // Cumulatieve afstand per punt.
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const lengte = s[s.length - 1];

  // Raaklijn per punt: het verschil tussen de buren. Tussen twee punten mengen we die
  // raaklijnen, zodat de figuur en de camera niet schokken op elke knik van de polylijn.
  const t: Punt2[] = p.map((_, i) => {
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(p.length - 1, i + 1)];
    return eenheid(b[0] - a[0], b[1] - a[1]);
  });

  function segment(d: number): number {
    // Binair zoeken naar het laatste punt met s[i] <= d.
    let lo = 0;
    let hi = p.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (s[mid] <= d) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  function frame(d: number): Frame {
    let x: number;
    let z: number;
    let tx: number;
    let tz: number;
    if (d <= 0) {
      [tx, tz] = t[0];
      x = p[0][0] + tx * d;
      z = p[0][1] + tz * d;
    } else if (d >= lengte) {
      [tx, tz] = t[p.length - 1];
      x = p[p.length - 1][0] + tx * (d - lengte);
      z = p[p.length - 1][1] + tz * (d - lengte);
    } else {
      const i = segment(d);
      const u = (d - s[i]) / (s[i + 1] - s[i]);
      x = p[i][0] + (p[i + 1][0] - p[i][0]) * u;
      z = p[i][1] + (p[i + 1][1] - p[i][1]) * u;
      [tx, tz] = eenheid(t[i][0] * (1 - u) + t[i + 1][0] * u, t[i][1] * (1 - u) + t[i + 1][1] * u);
    }
    // Rechts = richting × omhoog (y), zoals in het prototype: (−tz, tx).
    const rx = -tz;
    const rz = tx;
    return { x, z, tx, tz, rx, rz, yaw: Math.atan2(-tx, -tz) };
  }

  return {
    lengte,
    frame,
    op(d, zij = 0) {
      const f = frame(d);
      return { x: f.x + f.rx * zij, z: f.z + f.rz * zij };
    },
  };
}

function eenheid(x: number, z: number): Punt2 {
  const l = Math.hypot(x, z);
  return l > 1e-12 ? [x / l, z / l] : [0, -1];
}

/** Een vloeiende lijn door controlepunten (Catmull-Rom), bemonsterd om de `stap` meter. */
export function vloeiend(controlepunten: readonly Punt2[], stap = 0.02): Punt2[] {
  const c = controlepunten;
  if (c.length < 3) return [...c];
  const uit: Punt2[] = [c[0]];
  for (let i = 0; i < c.length - 1; i++) {
    const p0 = c[Math.max(0, i - 1)];
    const p1 = c[i];
    const p2 = c[i + 1];
    const p3 = c[Math.min(c.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / stap));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      uit.push(k === n ? p2 : [catmull(p0[0], p1[0], p2[0], p3[0], u), catmull(p0[1], p1[1], p2[1], p3[1], u)]);
    }
  }
  return uit;
}

function catmull(a: number, b: number, c: number, d: number, u: number): number {
  const u2 = u * u;
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u2 * u);
}

/** Leest routes_v01.json: de `punten_spel` per etappe, in volgorde van `nr`. Null als het niet klopt. */
export function leesRoutes(json: unknown): Punt2[][] | null {
  const etappes = (json as { etappes?: unknown } | null)?.etappes;
  if (!Array.isArray(etappes) || etappes.length === 0) return null;
  const gesorteerd = [...etappes].sort((a, b) => Number(a?.nr) - Number(b?.nr));
  const routes: Punt2[][] = [];
  for (const e of gesorteerd) {
    const punten = (e as { punten_spel?: unknown })?.punten_spel;
    if (!Array.isArray(punten) || punten.length < 2) return null;
    const lijst: Punt2[] = [];
    for (const q of punten) {
      if (!Array.isArray(q) || q.length < 2 || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) return null;
      lijst.push([q[0], q[1]]);
    }
    routes.push(lijst);
  }
  return routes;
}
