import type { Metadata } from "next";
import LogPostRoute from "@/components/log/LogPostRoute";
import { logPostMetadata } from "@/lib/localizedPages";

export const metadata: Metadata = logPostMetadata("tweede-corrector", "nl");

export default function LogPostPage() {
  return <LogPostRoute slug="tweede-corrector" language="nl" />;
}
