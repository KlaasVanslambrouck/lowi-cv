import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import { verifyAdminAuth } from "@/lib/auth/admin";
import { isPrefetch, requestObservation } from "@/lib/analytics/requestObservation";
import { logRequest } from "@/lib/analytics/logRequest";
import { kerstKaartLogPath, kerstLogPath, kerstPath, linkvoorbeeldDoel, VOORBEELD_SEGMENT } from "@/lib/kerst";
import { GESLOTEN_ROBOTS, isGeslotenPad } from "@/content/gesloten/openbaar";
import { isKerstPad, isLinkvoorbeeld, isMens } from "@/lib/kerstspel/bots";
import { clientIp } from "@/lib/kerstspel/toegang";
import { kenmerk } from "@/lib/kerstspel/telling";
import { telKaart, telKerstBezoek } from "@/lib/kerstspel/tellingOpslag";

function redirectToLogin(request: NextRequest) {
  return NextResponse.redirect(new URL("/beheer", request.url));
}

// Een pad dat niet bestaat: de rewrite toont de gewone 404 van de site, dezelfde als bij een foute code.
const NIET_GEVONDEN = "/kerst";

// Het kerstproject (/kerst/…, /k/…): bots krijgen een 404 (lib/kerstspel/bots.ts), en een bezoek
// aan de kerstpagina of de digitale kaart wordt cookieloos geteld (lib/kerstspel/telling.ts). Er
// gaat niets naar de request-logging van de portfolio.
// Linkvoorbeelden (WhatsApp, Slack, iMessage …) zien enkel de lege voorbeeldpagina en het
// voorbeeldkaartje, nooit de kerstpagina, de kaart, de film of het spel zelf.
// Het voorbeeldkaartje zelf krijgt iedereen die de URL kent, los van de user-agent: apps halen het
// beeld vaak op met een kale of eigen UA (WhatsApp op de Mac toonde anders geen beeld). De URL
// bevat de geheime code, en wie de pagina niet mag zien, krijgt die URL nooit.
function kerstproject(request: NextRequest, event: NextFetchEvent) {
  const userAgent = request.headers.get("user-agent");
  const { pathname } = request.nextUrl;
  const leest = request.method === "GET" || request.method === "HEAD";
  if (leest && linkvoorbeeldDoel(pathname) === "beeld") return NextResponse.next();
  if (!isMens(userAgent)) {
    if (leest && isLinkvoorbeeld(userAgent) && linkvoorbeeldDoel(pathname) === "pagina") {
      return NextResponse.rewrite(new URL(`${kerstPath()}/${VOORBEELD_SEGMENT}`, request.url));
    }
    return NextResponse.rewrite(new URL(NIET_GEVONDEN, request.url));
  }
  if (request.method === "GET" && !isPrefetch(request.headers)) {
    if (kerstLogPath(pathname)) event.waitUntil(telKerstBezoek(kenmerk(clientIp(request.headers), userAgent)));
    else if (kerstKaartLogPath(pathname)) event.waitUntil(telKaart(kenmerk(clientIp(request.headers), userAgent), "bekeken"));
  }
  return NextResponse.next();
}

// Gesloten log-posts (content/gesloten): een methodiek met intellectuele eigendom. Enkel mensen
// lezen ze; elke bot, crawler, AI-fetcher en elk linkvoorbeeld krijgt dezelfde 404 als bij het
// kerstproject. Mensen krijgen de pagina met een strenge X-Robots-Tag en zonder gedeelde cache.
function geslotenPost(response: NextResponse): NextResponse {
  response.headers.set("X-Robots-Tag", GESLOTEN_ROBOTS);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "User-Agent");
  return response;
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  if (isKerstPad(request.nextUrl.pathname)) return kerstproject(request, event);
  const gesloten = isGeslotenPad(request.nextUrl.pathname);
  if (gesloten && !isMens(request.headers.get("user-agent"))) {
    return geslotenPost(NextResponse.rewrite(new URL(NIET_GEVONDEN, request.url)));
  }
  if (!request.nextUrl.pathname.startsWith("/beheer/dashboard")) {
    if (process.env.PORTFOLIO_REQUEST_LOGGING === "true") {
      const observation = requestObservation(request.nextUrl, request.method, request.headers, process.env.VERCEL === "1");
      if (observation) event.waitUntil(logRequest(observation));
    }
    return gesloten ? geslotenPost(NextResponse.next()) : NextResponse.next();
  }
  // De neutrale routenaam is GEEN beveiliging: dit is een public repo en de
  // bestandsstructuur is zichtbaar. Alleen de Supabase-auth-check hieronder telt.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return redirectToLogin(request);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const adminAuth = await verifyAdminAuth(supabase);

  if (!adminAuth.ok) {
    return redirectToLogin(request);
  }

  return response;
}

export const config = {
  matcher: ["/beheer/dashboard/:path*", "/", "/en/:path*", "/nidus", "/lowi", "/lowi/oudenaarde-1550", "/log/:path*", "/projects/:path*", "/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/cv.pdf", "/cv.json", "/kerst", "/kerst/:path*", "/k", "/k/:path*"],
};
