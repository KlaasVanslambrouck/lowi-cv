import type { Metadata } from "next";
import LogIndexRoute from "@/components/log/LogIndexRoute";
import { logIndexMetadata } from "@/lib/localizedPages";

export const metadata: Metadata = logIndexMetadata("en");

export default function LogIndexPage() {
  return <LogIndexRoute language="en" />;
}
