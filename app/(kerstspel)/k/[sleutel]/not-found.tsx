import type { Metadata } from "next";
import { FONT_CLASS_NAMES } from "@/components/RootDocument";
import SiteNotFound, { NOT_FOUND_TITLE } from "@/components/SiteNotFound";
import "@/app/globals.css";

// Bij een verkeerde sleutel (of ontbrekende env): exact de site-404, zodat de
// route niet te onderscheiden is van een URL die niet bestaat.
export const metadata: Metadata = { title: NOT_FOUND_TITLE };

export default function KerstspelNotFound() {
  return (
    <div className={FONT_CLASS_NAMES}>
      <SiteNotFound />
    </div>
  );
}
