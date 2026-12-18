import { OG_CONTENT_TYPE, OG_SIZE, logOgAlt, logOgImage } from "@/lib/og";

export const alt = logOgAlt("een-kerst-in-wol", "en");
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return logOgImage("een-kerst-in-wol", "en");
}
