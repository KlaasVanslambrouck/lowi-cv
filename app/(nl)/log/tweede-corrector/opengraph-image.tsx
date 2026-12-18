import { OG_CONTENT_TYPE, OG_SIZE, logOgAlt, logOgImage } from "@/lib/og";

export const alt = logOgAlt("tweede-corrector", "nl");
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return logOgImage("tweede-corrector", "nl");
}
