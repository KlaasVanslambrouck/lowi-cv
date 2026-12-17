import type { Metadata } from "next";
import LogPostRoute from "@/components/log/LogPostRoute";
import { logPostMetadata } from "@/lib/localizedPages";

export const metadata: Metadata = logPostMetadata("agents-in-het-lab", "nl");

export default function LogPostPage() {
  return <LogPostRoute slug="agents-in-het-lab" language="nl" />;
}
