import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import { verifyAdminAuth } from "@/lib/auth/admin";
import { isPrefetch, requestObservation } from "@/lib/analytics/requestObservation";
import { logRequest } from "@/lib/analytics/logRequest";
import { kerstLogPath } from "@/lib/kerst";
import { isKerstPad, isMens } from "@/lib/kerstspel/bots";
import { clientIp } from "@/lib/kerstspel/toegang";
import { kenmerk } from "@/lib/kerstspel/telling";
import { telKerstBezoek } from "@/lib/kerstspel/tellingOpslag";

function redirectToLogin(request: NextRequest) {
  return NextResponse.redirect(new URL("/beheer", request.url));
}

// Een pad dat niet bestaat: de rewrite toont de gewone 404 van de site, dezelfde als bij een foute code.
const NIET_GEVONDEN = "/kerst";

// Het kerstproject (/kerst/…, /k/…): bots krijgen een 404 (lib/kerstspel/bots.ts), en een bezoek
// aan de kerstpagina zelf wordt cookieloos geteld (lib/kerstspel/telling.ts). Er gaat niets naar de
// request-logging van de portfolio.
function kerstproject(request: NextRequest, event: NextFetchEvent) {
  const userAgent = request.headers.get("user-agent");
  if (!isMens(userAgent)) return NextResponse.rewrite(new URL(NIET_GEVONDEN, request.url));
  if (request.method === "GET" && kerstLogPath(request.nextUrl.pathname) && !isPrefetch(request.headers)) {
    event.waitUntil(telKerstBezoek(kenmerk(clientIp(request.headers), userAgent)));
  }
  return NextResponse.next();
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  if (isKerstPad(request.nextUrl.pathname)) return kerstproject(request, event);
  if (!request.nextUrl.pathname.startsWith("/beheer/dashboard")) {
    if (process.env.PORTFOLIO_REQUEST_LOGGING === "true") {
      const observation = requestObservation(request.nextUrl, request.method, request.headers, process.env.VERCEL === "1");
      if (observation) event.waitUntil(logRequest(observation));
    }
    return NextResponse.next();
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
  matcher: ["/beheer/dashboard/:path*", "/", "/en/:path*", "/nidus", "/lowi", "/cases/:path*", "/projects/:path*", "/robots.txt", "/sitemap.xml", "/llms.txt", "/cv.pdf", "/cv.json", "/kerst", "/kerst/:path*", "/k", "/k/:path*"],
};
