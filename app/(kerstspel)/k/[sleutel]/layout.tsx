import type { Metadata, Viewport } from "next";
import { sleutelKlopt } from "@/lib/kerstspel/toegang";
import "./kerstspel.css";

// Eigen root layout voor de verborgen kerstspel-route, naast app/(nl) en
// app/(en)/en: geen portfolio-chrome, geen analytics, geen fonts. Alles hier is
// bewust neutraal: de titel en metadata verraden niets over de inhoud.
//
// Bij een verkeerde sleutel doet de layout alsof er niets is: geen eigen
// metadata of themeColor, en de page geeft notFound() (zie not-found.tsx,
// die de site-404 toont). Het controleren gebeurt dus in de page, niet hier,
// want een notFound() in een root layout valt terug op Next's kale foutpagina.
type Params = { params: Promise<{ sleutel: string }> };

export async function generateViewport({ params }: Params): Promise<Viewport> {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel)) return { width: "device-width", initialScale: 1 };
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: "cover",
    themeColor: "#0b0f1a",
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sleutel } = await params;
  if (!sleutelKlopt(sleutel)) return {};
  return { title: "·", robots: { index: false, follow: false } };
}

export default async function KerstspelRootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode } & Params>) {
  const { sleutel } = await params;
  return (
    <html lang="nl">
      <body className={sleutelKlopt(sleutel) ? "ks" : undefined}>{children}</body>
    </html>
  );
}
