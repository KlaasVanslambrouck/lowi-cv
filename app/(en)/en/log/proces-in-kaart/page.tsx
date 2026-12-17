import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProcesRoute from "@/components/log/proces/ProcesRoute";
import { laadGeslotenPost } from "@/lib/gesloten/laad";
import { geslotenMetadata } from "@/lib/gesloten/metadata";

// Gesloten log-post: per aanvraag ontsleuteld op de server (lib/gesloten).
// Bots komen hier niet (proxy.ts); zonder sleutel geeft de pagina een 404.
export const dynamic = "force-dynamic";

export const metadata: Metadata = geslotenMetadata("proces-in-kaart", "en");

export default function GeslotenLogPage() {
  const post = laadGeslotenPost("proces-in-kaart");
  if (!post) notFound();
  return <ProcesRoute slug="proces-in-kaart" post={post} language="en" />;
}
