// Rooktest voor de verborgen kerstspel-route (de runner). Draait buiten npm test, tegen een
// lokale server met dummy-env (geen echte sleutels, geen Supabase).
//
//   npm run kerstspel:rooktest                    start zelf `next start` (eerst `npm run build`)
//   npm run kerstspel:rooktest -- --dev           start `next dev`
//   (CHROMIUM_PAD=/pad/naar/chromium als Playwright zijn eigen browser niet vindt)
//   npm run kerstspel:rooktest -- --url http://localhost:3000
//       gebruikt een draaiende server; die moet dezelfde KERSTSPEL_*-env hebben
//       (zet ze dan ook in de omgeving van dit script).
//   npm run kerstspel:rooktest -- --dev --echt
//       met de lokale assets uit .kerstspel/assets (wereld_v05, routes_v01): laadt de wereld,
//       loopt elke etappe even en speelt het slot, met screenshots staand (390x844) en
//       liggend (844x390). Enkel met --dev: de hook window.__kerstspel bestaat niet in een
//       productiebuild. Tegen een draaiende devserver: --url http://localhost:3000 --dev --echt.
//
// Screenshots: .kerstspel/rooktest/ (genegeerd door git).

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, devices, type Browser } from "playwright";

// Lokale assetmodus: tijdelijke map met dummybestanden (geen echte assets) en een bestand
// buiten de allowlist. Het spel valt terug op de demoroutes en de lege vloer.
// Met --echt wijzen we naar de echte lokale assets (die we nooit verwijderen of overschrijven).
const echt = process.argv.includes("--echt");
const LOKAAL = echt ? path.resolve(".kerstspel", "assets") : mkdtempSync(path.join(tmpdir(), "kerstspel-rooktest-"));
if (!echt) {
  for (const naam of ["wereld_v05.glb", "routes_v01.json", "geheim.txt"]) {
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

const args = process.argv.slice(2);
const urlIdx = args.indexOf("--url");
const externeUrl = urlIdx >= 0 ? args[urlIdx + 1] : null;
const dev = args.includes("--dev");
const sleutel = externeUrl ? (process.env.KERSTSPEL_SLEUTEL ?? ENV.KERSTSPEL_SLEUTEL) : ENV.KERSTSPEL_SLEUTEL;
const wachtwoord = externeUrl ? (process.env.KERSTSPEL_WACHTWOORD ?? ENV.KERSTSPEL_WACHTWOORD) : ENV.KERSTSPEL_WACHTWOORD;
const qrToken = externeUrl ? (process.env.KERSTSPEL_QR_TOKEN ?? ENV.KERSTSPEL_QR_TOKEN) : ENV.KERSTSPEL_QR_TOKEN;
const BASE = externeUrl ?? `http://localhost:${PORT}`;

// Het kerstproject weigert alles wat geen gewone browser is (lib/kerstspel/bots.ts): ook Node's
// fetch en headless Chrome. De test doet zich daarom voor als Chrome, en kijkt apart of bots een 404 krijgen.
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const haal = (url: string, ua = BROWSER_UA) => fetch(url, { headers: { "user-agent": ua } });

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

// De dev-hook (alleen in `next dev`).
interface Hook {
  sessie: { getState(): { scherm: string; etappe: number; harten: number; ballen: number } };
}
declare global {
  interface Window {
    __kerstspel?: Hook;
  }
}

const LAADSCHERM_WEG = 'div[aria-hidden="true"] svg[aria-label="laden"]';

// Per etappe: openen met ?etappe=N, Start, Go, even lopen; screenshots van de kaart en het lopen.
// In de laatste etappe wachten tot het slot klaar is (de eindkaart).
async function doorloop(browser: Browser, pad: string, label: string, viewport: { width: number; height: number }, mobiel: boolean) {
  const ctx = await browser.newContext({ viewport, hasTouch: mobiel, isMobile: mobiel, deviceScaleFactor: 1, userAgent: BROWSER_UA });
  const page = await ctx.newPage();
  const fout: string[] = [];
  page.on("pageerror", (e) => fout.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") fout.push(m.text());
  });
  await page.goto(`${BASE}${pad}/toegang?t=${encodeURIComponent(qrToken)}`);
  const scherm = () => page.evaluate(() => window.__kerstspel?.sessie.getState().scherm ?? "");
  const foto = (naam: string) => page.screenshot({ path: path.join(OUT, `${label}_${naam}.png`) });
  try {
    for (let n = 1; n <= 4; n++) {
      await page.goto(`${BASE}${pad}?etappe=${n}`);
      await page.waitForSelector(LAADSCHERM_WEG, { state: "attached", timeout: 90_000 });
      await page.waitForFunction(() => !!window.__kerstspel, undefined, { timeout: 30_000 });
      await page.waitForTimeout(800);
      if (n === 1) await foto("0_titel");
      await page.getByRole("button", { name: "Start ▶" }).click();
      await page.waitForTimeout(400);
      await foto(`${n}a_kaart`);
      controle(`[${label}] etappe ${n}: kaart`, (await scherm()) === "intro");
      await page.getByRole("button", { name: "Go!" }).click();
      await page.waitForTimeout(n === 4 ? 1500 : 2500);
      await foto(`${n}b_lopen`);
      const s = await scherm();
      controle(`[${label}] etappe ${n}: loopt`, s === "lopen" || s === "gebotst" || s === "oei", s);
      if (n === 4) {
        await page.waitForFunction(() => window.__kerstspel?.sessie.getState().scherm === "slot", undefined, { timeout: 30_000 });
        await page.waitForTimeout(3600);
        await foto("4c_slot");
        await page.waitForFunction(() => window.__kerstspel?.sessie.getState().scherm === "einde", undefined, { timeout: 20_000 });
        await page.waitForTimeout(400);
        await foto("4d_einde");
        controle(`[${label}] slot en eindkaart`, true);
      }
    }
  } finally {
    controle(`[${label}] geen JS-fouten`, fout.length === 0, fout.join(" | "));
    await ctx.close();
  }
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
    const onbekend = await haal(`${BASE}/dit-bestaat-niet`);
    const verkeerd = await haal(`${BASE}/k/verkeerde-sleutel`);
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
    const kaal = await haal(`${BASE}${pad}`);
    controle("X-Robots-Tag", /noindex/.test(kaal.headers.get("x-robots-tag") ?? ""));
    controle("Referrer-Policy no-referrer", kaal.headers.get("referrer-policy") === "no-referrer");
    controle("Cache-Control no-store", /no-store/.test(kaal.headers.get("cache-control") ?? ""));
    controle("bestandsroute zonder cookie geeft 404", (await haal(`${BASE}${pad}/lokaal/wereld_v05.glb`)).status === 404);
    controle("assets zonder cookie geeft 404", (await haal(`${BASE}${pad}/assets`)).status === 404);
    controle("toegang met fout token geeft 404", (await haal(`${BASE}${pad}/toegang?t=fout`)).status === 404);
    controle("X-Robots-Tag verbiedt ook AI", /noai/.test(kaal.headers.get("x-robots-tag") ?? ""));
    for (const [wie, ua] of [
      ["GPTBot", "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)"],
      ["WhatsApp", "WhatsApp/2.24.1 A"],
      ["curl", "curl/8.7.1"],
    ]) {
      controle(`${wie} krijgt een 404 op het spel`, (await haal(`${BASE}${pad}`, ua)).status === 404);
    }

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
    controle("titelkaart met startknop", (await p2.getByRole("button", { name: "Start ▶" }).count()) === 1);
    const assets = await p2.evaluate(async (u) => (await fetch(u)).json(), `${pad}/assets`);
    if (externeUrl || echt) {
      controle("assets-route geeft een object", typeof assets?.bestanden === "object");
    } else {
      const namen = Object.keys(assets.bestanden ?? {}).sort().join(",");
      controle("assets-route geeft URL's voor de allowlist-bestanden", namen === "routes_v01.json,wereld_v05.glb", namen);
      controle("geheim.txt staat niet in de lijst", !("geheim.txt" in assets.bestanden));
      const status = (u: string) => p2.evaluate(async (x) => (await fetch(x)).status, u);
      const tekst = (u: string) => p2.evaluate(async (x) => (await fetch(x)).text(), u);
      controle("bestandsroute met cookie levert het bestand", (await tekst(assets.bestanden["wereld_v05.glb"])) === "dummy");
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

    // 5. De runner: elke etappe, staand en liggend (enkel met de dev-hook).
    if (dev) {
      await doorloop(browser, pad, "staand", { width: 390, height: 844 }, true);
      if (!args.includes("--alleen-staand")) await doorloop(browser, pad, "liggend", { width: 844, height: 390 }, true);
    } else {
      console.log("(doorloop overgeslagen: draai met --dev)");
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
