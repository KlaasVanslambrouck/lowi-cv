// Rooktest voor de verborgen kerstspel-route. Draait buiten npm test, tegen een
// lokale server met dummy-env (geen echte sleutels, geen Supabase).
//
//   npm run kerstspel:rooktest                    start zelf `next start` (eerst `npm run build`)
//   npm run kerstspel:rooktest -- --dev           start `next dev`
//   (CHROMIUM_PAD=/pad/naar/chromium als Playwright zijn eigen browser niet vindt)
//   npm run kerstspel:rooktest -- --url http://localhost:3000
//       gebruikt een draaiende server; die moet dezelfde KERSTSPEL_*-env hebben
//       (zet ze dan ook in de omgeving van dit script).
//   npm run kerstspel:rooktest -- --dev --echt
//       speelt het hele spel door met de lokale assets uit .kerstspel/assets
//       (enkel mogelijk met --dev: de dev-hook window.__kerstspel bestaat niet in
//       een productiebuild) en maakt per beat een screenshot in 1280x720 en
//       844x390, plus een gsm-rechtop (390x844) met het draai-icoon.
//
// Screenshots: .kerstspel/rooktest/ en .kerstspel/tmp/v2/ (genegeerd door git).

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, devices, type Browser, type Page } from "playwright";

// Lokale assetmodus: tijdelijke map met dummybestanden (geen echte assets) en een
// bestand buiten de allowlist. Het spel valt terug op demo-wereld, -graaf en -camera's.
// Met --echt wijzen we naar de echte lokale assets (die we nooit verwijderen of overschrijven).
const echt = process.argv.includes("--echt");
const LOKAAL = echt ? path.resolve(".kerstspel", "assets") : mkdtempSync(path.join(tmpdir(), "kerstspel-rooktest-"));
if (!echt) {
  for (const naam of ["wereld.glb", "navgraaf.json", "cameras.json", "cameras_v2.json", "geheim.txt"]) {
    writeFileSync(path.join(LOKAAL, naam), naam.endsWith(".json") ? "{}" : "dummy");
  }
}

const PORT = 3218;
const ENV = {
  KERSTSPEL_SLEUTEL: "dummy-sleutel-0123456789",
  KERSTSPEL_WACHTWOORD: "dummy-wachtwoord",
  KERSTSPEL_GEHEIM: "dummy-geheim-voor-de-rooktest",
  KERSTSPEL_QR_TOKEN: "dummy-qr-token",
  KERSTSPEL_BUCKET: "",
  KERSTSPEL_LOKALE_ASSETS: LOKAAL,
  // Geen echte analytics of Supabase in de rooktest.
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  PORTFOLIO_REQUEST_LOGGING: "false",
};
const OUT = path.join(".kerstspel", "rooktest");
const OUT_V2 = path.join(".kerstspel", "tmp", "v2");

const args = process.argv.slice(2);
const urlIdx = args.indexOf("--url");
const externeUrl = urlIdx >= 0 ? args[urlIdx + 1] : null;
const dev = args.includes("--dev");
const sleutel = externeUrl ? (process.env.KERSTSPEL_SLEUTEL ?? ENV.KERSTSPEL_SLEUTEL) : ENV.KERSTSPEL_SLEUTEL;
const wachtwoord = externeUrl ? (process.env.KERSTSPEL_WACHTWOORD ?? ENV.KERSTSPEL_WACHTWOORD) : ENV.KERSTSPEL_WACHTWOORD;
const qrToken = externeUrl ? (process.env.KERSTSPEL_QR_TOKEN ?? ENV.KERSTSPEL_QR_TOKEN) : ENV.KERSTSPEL_QR_TOKEN;
const BASE = externeUrl ?? `http://localhost:${PORT}`;

let mislukt = 0;
function controle(naam: string, ok: boolean, detail = "") {
  console.log(`${ok ? "OK  " : "FAIL"} ${naam}${!ok && detail ? ` (${detail})` : ""}`);
  if (!ok) mislukt += 1;
}

async function wachtOpServer(url: string, server: ChildProcess | null) {
  for (let i = 0; i < 120; i++) {
    if (server && server.exitCode !== null) throw new Error("Server is gestopt.");
    try {
      const r = await fetch(url);
      if (r.status > 0) return;
    } catch {
      // nog niet klaar
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Server startte niet.");
}

const VOLGORDE = [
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

// Typen voor de dev-hook (alleen in `next dev`).
interface Meting {
  binnen: boolean;
  middenBinnen: boolean;
  hoogteFractie: number;
  zichtbaar: boolean;
  midden: [number, number, number];
}
interface Hook {
  store: { getState(): { bezig: boolean; hint: string | null; puzzel: { fase: string } } };
  besturing: {
    scherm: { doel: { x: number; y: number } | null };
    meet(wie: string): Meting | null;
    zetIntroTijd(t: number | null): void;
    status: { camT: number };
    ochtendTijd(): number;
    tikDoel(id: string): boolean;
  };
  beat(): { naam: string; doel: { id: string } | null; figuur: string | null };
}

// Drempels voor de cameracontrole: de figuur die de actie doet staat helemaal in beeld
// (zonder HUD-kolom), is niet verborgen en vult minstens 15% van de beeldhoogte; in de
// intro-close-ups 18%. Andere figuren mogen buiten beeld vallen.
const MIN_FIGUUR = 0.15;
const MIN_CLOSEUP = 0.18;
const MIN_BEAT = MIN_FIGUUR;
declare global {
  interface Window {
    __kerstspel?: Hook;
  }
}

async function openSpel(browser: Browser, pad: string, viewport: { width: number; height: number }, mobiel: boolean) {
  const ctx = await browser.newContext({ viewport, hasTouch: mobiel, isMobile: mobiel, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const fout: string[] = [];
  page.on("pageerror", (e) => fout.push(e.message));
  await page.goto(`${BASE}${pad}/toegang?t=${encodeURIComponent(qrToken)}`);
  await page.waitForSelector("canvas", { timeout: 60_000 });
  return { ctx, page, fout };
}

const meet = (page: Page, wie: string) => page.evaluate((w) => window.__kerstspel?.besturing.meet(w) ?? null, wie);

// Controleert de beatcamera: de figuur die de actie doet en het gloeiende doel staan in beeld.
async function controleerCamera(page: Page, label: string, naam: string, figuur: string | null, doelIds: string[], minFiguur: number | null) {
  if (figuur) {
    const m = await meet(page, figuur);
    const ok = !!m && m.binnen && m.zichtbaar && (minFiguur === null || m.hoogteFractie >= minFiguur);
    console.log(`  [${label}] ${naam}: ${figuur} ${m ? `binnen=${m.binnen} zichtbaar=${m.zichtbaar} hoogte=${Math.round(m.hoogteFractie * 100)}%` : "niet gemeten"}`);
    controle(`[${label}] camera ${naam}: figuur ${figuur} in beeld, zichtbaar${minFiguur ? `, >= ${minFiguur * 100}%` : ""}`, ok);
  }
  for (const id of doelIds) {
    const m = await meet(page, id);
    console.log(`  [${label}] ${naam}: doel ${id} ${m ? `midden=${m.middenBinnen} zichtbaar=${m.zichtbaar}` : "niet gemeten"}`);
    controle(`[${label}] camera ${naam}: doel ${id} in beeld`, !!m && m.middenBinnen);
  }
}

const beatNaam = (page: Page) => page.evaluate(() => window.__kerstspel?.beat().naam ?? "");

async function wachtOpBeat(page: Page, naam: string, timeout = 90_000) {
  await page.waitForFunction((n) => window.__kerstspel?.beat().naam === n, naam, { timeout, polling: 200 });
}

// Speelt van intro tot foto met echte tikken op het gloeiende doel.
async function speelDoor(
  browser: Browser,
  pad: string,
  label: string,
  viewport: { width: number; height: number },
  mobiel: boolean,
) {
  const { ctx, page, fout } = await openSpel(browser, pad, viewport, mobiel);
  const foto = (naam: string) => page.screenshot({ path: path.join(OUT_V2, `${label}_${naam}.png`) });
  // Met --log: elke 4 s de stand van het spel, voor het opsporen van een vastloper.
  const log = args.includes("--log")
    ? setInterval(() => {
        page
          .evaluate(() => {
            const h = window.__kerstspel;
            const s = h?.store.getState() as unknown as { bezig: boolean; actief: string; hint: string | null; puzzel: { posities: Record<string, string> } };
            return h ? `${h.beat().naam} bezig=${s.bezig} actief=${s.actief} hint=${s.hint} pos=${JSON.stringify(s.puzzel.posities)}` : "geen hook";
          })
          .then((t) => console.log(`  [${label}] ${t}`))
          .catch(() => undefined);
      }, 4000)
    : null;
  try {
    await page.waitForFunction(() => !!window.__kerstspel, undefined, { timeout: 60_000 });
    // Laadscherm weg = de intro start.
    await page.waitForSelector('div[aria-hidden="true"] svg[aria-label="laden"]', { state: "attached", timeout: 90_000 });
    // De intro stilzetten per stap, om de close-ups te meten.
    await page.evaluate(() => window.__kerstspel?.besturing.zetIntroTijd(0.3));
    await page.waitForTimeout(1200);
    await foto("01_intro_slapen");
    const INTRO = ["wolleke", "rudy", "maurice", "marcel"];
    for (const [i, f] of INTRO.entries()) {
      await page.evaluate((t) => window.__kerstspel?.besturing.zetIntroTijd(t), 2.0 + 0.7 * i + 0.3);
      await page.waitForTimeout(400);
      await page.waitForFunction(() => (window.__kerstspel?.besturing.status.camT ?? 1) >= 1, undefined, { timeout: 30_000, polling: 100 }).catch(() => undefined);
      await page.waitForTimeout(400);
      await foto(`02_intro_${f}`);
      await controleerCamera(page, label, `intro_${f}`, f, [], MIN_CLOSEUP);
    }
    await page.evaluate(() => window.__kerstspel?.besturing.zetIntroTijd(null));
    await wachtOpBeat(page, "p1_kussen", 30_000);
    controle(`[${label}] intro eindigt in beat p1_kussen`, true);

    let nr = 3;
    const gedaan = new Set<string>();
    for (const naam of VOLGORDE) {
      // Korte beats (de lange route) zijn al gefotografeerd bij de tik ervoor.
      if (gedaan.has(naam)) {
        nr += 1;
        continue;
      }
      await wachtOpBeat(page, naam);
      // Meteen vastleggen: sommige beats lopen vanzelf door.
      const heeftDoel = await page.evaluate(() => !!window.__kerstspel?.beat().doel);
      // Camera-overgang afwachten (in spel-tijd, dus ook bij een trage renderer).
      if (naam === "slot") {
        // De close-ups van het slot (elke figuur ±0,7 s) komen eerst; we wachten op de wijde shot.
        await page.waitForTimeout(300);
        await foto(`${String(nr).padStart(2, "0")}_slot_closeup`);
        nr += 1;
        await page
          .waitForFunction(() => (window.__kerstspel?.besturing.ochtendTijd() ?? 9) >= 3 || window.__kerstspel?.beat().naam === "foto", undefined, { timeout: 60_000, polling: 100 })
          .catch(() => undefined);
      }
      await page.waitForFunction(() => (window.__kerstspel?.besturing.status.camT ?? 1) >= 1, undefined, { timeout: 30_000, polling: 100 }).catch(() => undefined);
      await page.waitForTimeout(naam === "foto" ? 3800 : naam === "p1_tillen" ? 300 : 900);
      await foto(`${String(nr).padStart(2, "0")}_${naam}`);
      nr += 1;
      if (naam === "foto") break;
      if (naam !== "slot") {
        const info = await page.evaluate(() => {
          const b = window.__kerstspel?.beat();
          return { figuur: b?.figuur ?? null, doel: b?.doel?.id ?? null };
        });
        const ids = info.doel ? (info.doel === "maurice_plek" ? ["maurice_plek", "maurice"] : [info.doel]) : [];
        await controleerCamera(page, label, naam, info.figuur, ids, MIN_BEAT);
      }
      if (naam === "p1_kussen") {
        controle(`[${label}] handje bij het eerste doel`, (await page.locator('[class*="handje"]').count()) > 0);
      }
      if (heeftDoel) {
        // Wacht tot niemand meer loopt, dan een echte tik op het doel.
        await page.waitForFunction(() => !window.__kerstspel?.store.getState().bezig, undefined, { timeout: 90_000, polling: 200 });
        const d = await page.evaluate(() => window.__kerstspel?.besturing.scherm.doel ?? null);
        const binnen = !!d && d.x >= 0 && d.y >= 0 && d.x <= viewport.width && d.y <= viewport.height;
        controle(`[${label}] doel van ${naam} staat in beeld`, binnen, JSON.stringify(d));
        if (d && binnen) {
          if (mobiel) await page.touchscreen.tap(d.x, d.y);
          else await page.mouse.click(d.x, d.y);
        } else {
          // Het doel is niet te tikken (de controle hierboven is rood): toch verder spelen voor de rest van de beats.
          await page.evaluate(() => {
            const b = window.__kerstspel;
            const id = b?.beat().doel?.id;
            if (id) b?.besturing.tikDoel(id);
          });
        }
        if (naam === "p2_kast") {
          // Rudy botst en rent de lange weg: de volgcamera.
          await wachtOpBeat(page, "p2_route", 30_000);
          await page.waitForTimeout(500);
          await foto(`${String(nr).padStart(2, "0")}_p2_route`);
          await controleerCamera(page, label, "p2_route", "rudy", [], MIN_FIGUUR);
          gedaan.add("p2_route");
        }
      }
      // Wacht tot de beat wisselt (de tik, of de automatische stap).
      await page.waitForFunction((n) => window.__kerstspel?.beat().naam !== n, naam, { timeout: 120_000, polling: 200 });
    }
    controle(`[${label}] hele reeks tikken tot het fotokader`, (await beatNaam(page)) === "foto");
    controle(`[${label}] geen JS-fouten tijdens het spelen`, fout.length === 0, fout.join(" | "));
  } catch (e) {
    controle(`[${label}] speeldoorloop`, false, `${(e as Error).message.split("\n")[0]} (beat: ${await beatNaam(page).catch(() => "?")})`);
    await foto("fout").catch(() => undefined);
  } finally {
    if (log) clearInterval(log);
    await ctx.close();
  }
}

// Gsm rechtop: een draai-icoon; liggend niet.
async function draaiIcoon(browser: Browser, pad: string) {
  const { ctx, page } = await openSpel(browser, pad, { width: 390, height: 844 }, true);
  try {
    await page.waitForTimeout(2500);
    const zichtbaar = () => page.evaluate(() => {
      const el = document.querySelector('[class*="draai"]');
      return !!el && getComputedStyle(el).display !== "none";
    });
    controle("gsm rechtop toont het draai-icoon", await zichtbaar());
    await page.screenshot({ path: path.join(OUT_V2, "gsm_rechtop_draai_icoon.png") });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(500);
    controle("gsm liggend toont het draai-icoon niet", !(await zichtbaar()));
  } finally {
    await ctx.close();
  }
}



// TIJDELIJK: zoekt cameraposities met de dev-hook (wordt weer verwijderd).
async function lab(browser: Browser, pad: string) {
  const { ctx, page } = await openSpel(browser, pad, { width: 1280, height: 720 }, false);
  await page.waitForFunction(() => !!window.__kerstspel, undefined, { timeout: 60_000 });
  await page.waitForSelector('div[aria-hidden="true"] svg[aria-label="laden"]', { state: "attached", timeout: 90_000 });
  await page.evaluate(() => window.__kerstspel?.besturing.zetIntroTijd(0.3));
  type V3 = [number, number, number];
  type M = { binnen: boolean; middenBinnen: boolean; hoogteFractie: number; zichtbaar: boolean; midden: V3 } | null;
  const probe = (pos: V3, doel: V3, fov: number, ids: string[]) =>
    page.evaluate(
      async ({ pos, doel, fov, ids }) => {
        const b = window.__kerstspel!.besturing as unknown as { zetCamOverride(c: unknown): void; meet(w: string): unknown };
        b.zetCamOverride({ pos, doel, fovH: fov });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
        return ids.map((i) => b.meet(i));
      },
      { pos, doel, fov, ids },
    ) as Promise<M[]>;
  const zet = (f: string, p: V3) =>
    page.evaluate(({ f, p }) => { (window.__kerstspel!.besturing as unknown as { weergave: Record<string, { pos: number[] }> }).weergave[f].pos = p; }, { f, p });

  const specs: { naam: string; fig: string; zet: [string, V3][]; doel: string; fovs: number[]; ds: number[]; els?: number[]; open?: boolean; ts?: number[]; az?: number }[] = [
    { naam: "p1_kruipen", fig: "wolleke", zet: [["wolleke", [1.1, 0, 2.0]]], doel: "sok", fovs: [70, 84], ds: [0.5, 0.7], els: [20, 40, 60], open: true },
    { naam: "p2_naar_rudy", fig: "rudy", zet: [["rudy", [0.2, 0.8, 1.8]]], doel: "rudy", fovs: [58.7, 70], ds: [0.5, 0.7] },
    { naam: "p2_kast", fig: "rudy", zet: [["rudy", [2.5, 0, 2.5]]], doel: "kast", fovs: [70, 84], ds: [0.5, 0.7], els: [8, 25, 45] },
    { naam: "p2_boing", fig: "wolleke", zet: [["wolleke", [0.65, 0, 1.5]], ["maurice", [0.65, 0, 1.5]]], doel: "maurice", fovs: [58.7, 70], ds: [0.5, 0.7] },
    { naam: "p3_guirlande", fig: "wolleke", zet: [["wolleke", [0.2, 0.8, 1.5]]], doel: "guirlande", fovs: [58.7, 70], ds: [0.6, 0.9], els: [15, 35], ts: [0.4], az: 30 },
  ];
  const alleen = args.find((a) => a.startsWith("--lab="))?.slice(6);
  for (const sp of specs) {
    if (alleen && alleen !== sp.naam) continue;
    if (sp.open) {
      // Het kussen staat open, zoals in deze beat.
      await page.evaluate(() => {
        const st = (window.__kerstspel as unknown as { store: { dispatch(e: unknown): void } }).store;
        st.dispatch({ type: "START" });
        st.dispatch({ type: "AANGEKOMEN", figuur: "marcel", punt: "h_chaise" });
        st.dispatch({ type: "ACTIE", figuur: "marcel", doel: "kussen" });
        st.dispatch({ type: "KLAAR", stap: "tillen" });
      });
      await page.waitForTimeout(1500);
    }
    for (const [f, p] of sp.zet) await zet(f, p);
    await page.waitForTimeout(500);
    const [fm, dm] = await probe([0, 1, 5], [0, 0, 0], 60, [sp.fig, sp.doel]);
    const F = fm?.midden;
    const D = dm?.midden;
    if (!F || !D) { console.log(`LAB ${sp.naam} geen meting ${JSON.stringify([fm, dm])}`); continue; }
    const goed: { pos: V3; doel: V3; fov: number; h: number }[] = [];
    for (const fov of sp.fovs)
      for (const d of sp.ds)
        for (let az = 0; az < 360; az += sp.az ?? 20)
          for (const el of sp.els ?? [8, 30])
            for (const t of sp.ts ?? [0.3, 0.6]) {
              const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
              const pos: V3 = [F[0] + d * Math.cos(e) * Math.sin(a), F[1] + d * Math.sin(e), F[2] + d * Math.cos(e) * Math.cos(a)];
              const doel: V3 = [F[0] + t * (D[0] - F[0]), F[1] + t * (D[1] - F[1]), F[2] + t * (D[2] - F[2])];
              const [m, g] = await probe(pos, doel, fov, [sp.fig, sp.doel]);
              if (m && g && m.binnen && m.zichtbaar && m.hoogteFractie >= 0.16 && g.middenBinnen && g.zichtbaar) {
                goed.push({ pos: pos.map((x) => +x.toFixed(3)) as V3, doel: doel.map((x) => +x.toFixed(3)) as V3, fov, h: +m.hoogteFractie.toFixed(2) });
              }
            }
    goed.sort((a, b) => a.fov - b.fov || Math.abs(a.h - 0.2) - Math.abs(b.h - 0.2));
    console.log(`LAB ${sp.naam} F=${JSON.stringify(F.map((x) => +x.toFixed(2)))} D=${JSON.stringify(D.map((x) => +x.toFixed(2)))} n=${goed.length} ${JSON.stringify(goed.slice(0, 5))}`);
  }
  await ctx.close();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  let server: ChildProcess | null = null;
  if (!externeUrl) {
    if (!dev && !existsSync(path.join(".next", "BUILD_ID"))) {
      throw new Error("Geen productiebuild gevonden: draai eerst `npm run build` (of gebruik --dev).");
    }
    server = spawn("npx", ["next", dev ? "dev" : "start", "-p", String(PORT)], {
      env: { ...process.env, ...ENV },
      stdio: "ignore",
    });
  }

  // CHROMIUM_PAD: pad naar een eigen Chromium, als de Playwright-download niet klopt.
  const stopServer = () => server?.kill("SIGTERM");
  process.on("exit", stopServer);
  if (!echt) process.on("exit", () => rmSync(LOKAAL, { recursive: true, force: true }));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PAD || undefined,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  try {
    await wachtOpServer(`${BASE}/robots.txt`, server);
    const pad = `/k/${sleutel}`;

    // 1. Verkeerde sleutel: 404, identiek aan de site-404, zonder iets over het spel.
    const onbekend = await fetch(`${BASE}/dit-bestaat-niet`);
    const verkeerd = await fetch(`${BASE}/k/verkeerde-sleutel`);
    const titel = (html: string) => /<title>(.*?)<\/title>/.exec(html)?.[1];
    const verkeerdHtml = await verkeerd.text();
    controle("verkeerde sleutel geeft 404", verkeerd.status === 404, String(verkeerd.status));
    controle(
      "404 heeft dezelfde titel als de site-404",
      titel(verkeerdHtml) === titel(await onbekend.text()),
      String(titel(verkeerdHtml)),
    );
    // Zichtbare HTML zonder <script>: de RSC-payload noemt altijd de routegroep, en die staat toch in de publieke repo.
    const zichtbaar = verkeerdHtml.replace(/<script[\s\S]*?<\/script>/g, "");
    controle("404 verraadt niets", !/kerst|wachtwoord|canvas/i.test(zichtbaar));

    // 2. Headers op de echte sleutel.
    const kaal = await fetch(`${BASE}${pad}`);
    controle("X-Robots-Tag", /noindex/.test(kaal.headers.get("x-robots-tag") ?? ""));
    controle("Referrer-Policy no-referrer", kaal.headers.get("referrer-policy") === "no-referrer");
    controle("Cache-Control no-store", /no-store/.test(kaal.headers.get("cache-control") ?? ""));
    controle("bestandsroute zonder cookie geeft 404", (await fetch(`${BASE}${pad}/lokaal/wereld.glb`)).status === 404);
    controle("assets zonder cookie geeft 404", (await fetch(`${BASE}${pad}/assets`)).status === 404);
    controle("toegang met fout token geeft 404", (await fetch(`${BASE}${pad}/toegang?t=fout`)).status === 404);

    // 3. Wachtwoordscherm (iPhone-emulatie), fout wachtwoord, juist wachtwoord.
    const iphone = devices["iPhone 13"];
    const ctx1 = await browser.newContext({ ...iphone });
    const p1 = await ctx1.newPage();
    await p1.goto(`${BASE}${pad}`);
    await p1.waitForSelector('input[type="password"]');
    controle("wachtwoordscherm zonder tekst", (await p1.innerText("body")).trim() === "");
    controle("geen canvas zonder toegang", (await p1.locator("canvas").count()) === 0);
    controle("noindex in de pagina", (await p1.locator('meta[name="robots"][content*="noindex"]').count()) > 0);
    await p1.screenshot({ path: path.join(OUT, "wachtwoord.png") });

    await p1.fill('input[type="password"]', "fout-wachtwoord");
    await p1.press('input[type="password"]', "Enter");
    await p1.waitForFunction(() => document.querySelector("form")?.className.includes("schud"));
    controle("fout wachtwoord: schudanimatie, geen toegang", (await p1.locator("canvas").count()) === 0);
    controle("fout wachtwoord: geen cookie", (await ctx1.cookies()).length === 0);

    await p1.fill('input[type="password"]', wachtwoord);
    await p1.press('input[type="password"]', "Enter");
    await p1.waitForSelector("canvas", { timeout: 30_000 });
    controle("juist wachtwoord: canvas zichtbaar", await p1.locator("canvas").isVisible());
    await ctx1.close();

    // 4. QR-token in een verse context: cookie, redirect, canvas.
    const ctx2 = await browser.newContext({ ...iphone });
    const p2 = await ctx2.newPage();
    const fout: string[] = [];
    p2.on("pageerror", (e) => fout.push(e.message));
    await p2.goto(`${BASE}${pad}/toegang?t=${encodeURIComponent(qrToken)}`);
    await p2.waitForSelector("canvas", { timeout: 30_000 });
    controle("QR-token: terug op het spelpad", new URL(p2.url()).pathname === pad, p2.url());
    const cookie = (await ctx2.cookies()).find((c) => c.name === "ks");
    controle("cookie httpOnly, lax, pad", !!cookie && cookie.httpOnly && cookie.sameSite === "Lax" && cookie.path === pad);
    controle("geen wachtwoordveld met cookie", (await p2.locator('input[type="password"]').count()) === 0);
    // Laadscherm weg = shaders gecompileerd en wereld klaar.
    await p2.waitForSelector('div[aria-hidden="true"] svg[aria-label="laden"]', { state: "attached", timeout: 30_000 });
    await p2.waitForTimeout(1000);
    controle("vier knoppen", (await p2.locator("nav button").count()) === 4);
    const assets = await p2.evaluate(async (u) => (await fetch(u)).json(), `${pad}/assets`);
    if (externeUrl || echt) {
      controle("assets-route geeft een object", typeof assets?.bestanden === "object");
    } else {
      const namen = Object.keys(assets.bestanden ?? {}).sort().join(",");
      controle("assets-route geeft URL's voor de allowlist-bestanden", namen === "cameras.json,cameras_v2.json,navgraaf.json,wereld.glb", namen);
      controle("geheim.txt staat niet in de lijst", !("geheim.txt" in assets.bestanden));
      const status = (u: string) => p2.evaluate(async (x) => (await fetch(x)).status, u);
      const tekst = (u: string) => p2.evaluate(async (x) => (await fetch(x)).text(), u);
      controle("bestandsroute met cookie levert het bestand", (await tekst(assets.bestanden["wereld.glb"])) === "dummy");
      controle("naam buiten allowlist geweigerd", (await status(`${pad}/lokaal/geheim.txt`)) === 404);
      controle("pad-traversal geweigerd", (await status(`${pad}/lokaal/..%2fgeheim.txt`)) === 404);
      controle("pad-traversal (dubbel) geweigerd", (await status(`${pad}/lokaal/%2e%2e%2fgeheim.txt`)) === 404);
      controle("figuurnaam zonder bestand geeft 404", (await status(`${pad}/lokaal/rudy.glb`)) === 404);
    }

    // Een tik op het canvas mag niets stukmaken.
    const doos = await p2.locator("canvas").boundingBox();
    if (doos) await p2.touchscreen.tap(doos.x + doos.width / 2, doos.y + doos.height / 2);
    await p2.waitForTimeout(1500);
    await p2.screenshot({ path: path.join(OUT, "spel.png") });
    controle("geen JS-fouten", fout.length === 0, fout.join(" | "));
    await ctx2.close();

    if (args.some((a) => a.startsWith("--lab"))) {
      await lab(browser, pad);
      return;
    }
    // 5. De hele reeks tikken, met screenshots per beat (enkel met de dev-hook).
    if (dev && !externeUrl) {
      mkdirSync(OUT_V2, { recursive: true });
      await speelDoor(browser, pad, "wijd", { width: 1280, height: 720 }, false);
      if (!args.includes("--alleen-wijd")) {
        await speelDoor(browser, pad, "gsm", { width: 844, height: 390 }, true);
        await draaiIcoon(browser, pad);
      }
    } else {
      console.log("(speeldoorloop overgeslagen: draai met --dev)");
    }
  } finally {
    await browser.close();
  }

  console.log(mislukt === 0 ? "\nRooktest geslaagd." : `\nRooktest: ${mislukt} controle(s) mislukt.`);
  process.exit(mislukt === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
