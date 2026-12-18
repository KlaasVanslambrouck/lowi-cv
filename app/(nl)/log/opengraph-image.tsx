import { OG_CONTENT_TYPE, OG_SIZE, logIndexOgAlt, logIndexOgImage } from "@/lib/og";

export const alt = logIndexOgAlt("nl");
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return logIndexOgImage("nl");
}
