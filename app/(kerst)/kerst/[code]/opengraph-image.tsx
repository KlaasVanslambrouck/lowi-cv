import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { kerstCode } from "@/lib/kerst";
import { KAART_DEELTEKST, kerstKaartVersie, VOORBEELD } from "@/lib/kerstKaart";
import { haalKaartBeeld } from "@/lib/kerstKaartOpslag";

// Het voorbeeldkaartje voor wie de link deelt (WhatsApp, Slack, iMessage), voor de kerstpagina én
// de digitale kaart: de voorkant van de kaart, bijgesneden op de slinger, het huis en het gezin
// (een JPEG van ±130 kB uit de privébucket; WhatsApp wil onder ±600 kB). Linkvoorbeelden mogen
// enkel dit beeld en de lege voorbeeldpagina zien (proxy.ts). Zolang de kaart hier niet ingesteld
// is (KERST_KAART), of het beeld niet te halen valt, blijft de getekende winteravond als terugval.
export const alt = KAART_DEELTEKST.alt;
export const size = { width: 1200, height: 630 };
// De terugval is een PNG; met de kaart is het de JPEG uit de bucket.
export const contentType = kerstKaartVersie() ? "image/jpeg" : "image/png";

const VLOKKEN = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 197) % 1200,
  y: (i * 131) % 630,
  r: 2 + (i % 3) * 2,
}));

export default async function Image({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  // Enkel voor de echte code: een geraden URL krijgt ook hier een 404.
  const { code } = await params;
  if (code !== kerstCode()) notFound();

  const kaart = await haalKaartBeeld(VOORBEELD);
  if (kaart) {
    return new Response(kaart as BodyInit, {
      headers: {
        "Content-Type": "image/jpeg",
        // Sommige voorbeeldmakers geven op zonder lengte (anders stuurt Vercel het in stukken).
        "Content-Length": String(kaart.byteLength),
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #0a1530 0%, #1a2b52 70%, #2b3d66 100%)",
          position: "relative",
        }}
      >
        {VLOKKEN.map((v, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: v.x,
              top: v.y,
              width: v.r * 2,
              height: v.r * 2,
              borderRadius: 999,
              background: "rgba(255,255,255,0.7)",
            }}
          />
        ))}
        <div
          style={{
            width: 150,
            height: 170,
            borderRadius: 14,
            border: "8px solid #3b2a1f",
            background: "radial-gradient(circle at 50% 45%, #ffe3a3 0%, #f7b65a 55%, #c9702c 100%)",
            boxShadow: "0 0 120px 40px rgba(255, 180, 90, 0.35)",
            display: "flex",
            position: "relative",
          }}
        >
          <div style={{ position: "absolute", left: 63, top: 0, width: 8, height: 154, background: "#3b2a1f" }} />
          <div style={{ position: "absolute", left: 0, top: 73, width: 134, height: 8, background: "#3b2a1f" }} />
        </div>
        <div style={{ marginTop: 56, fontSize: 96, color: "#f6efe3", letterSpacing: -2 }}>
          Kerst 2026
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -260,
            left: -100,
            width: 1400,
            height: 360,
            borderRadius: "50%",
            background: "#e9eef7",
          }}
        />
      </div>
    ),
    size,
  );
}
