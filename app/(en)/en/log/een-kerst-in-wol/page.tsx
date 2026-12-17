import type { Metadata } from "next";
import LogPostRoute from "@/components/log/LogPostRoute";
import { logPostMetadata } from "@/lib/localizedPages";

export const metadata: Metadata = logPostMetadata("een-kerst-in-wol", "en");

export default function LogPostPage() {
  return <LogPostRoute slug="een-kerst-in-wol" language="en" />;
}
