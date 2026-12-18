import { OG_CONTENT_TYPE, OG_SIZE, logOgAlt, logOgImage } from "@/lib/og";

export const alt = logOgAlt("agents-in-het-lab", "nl");
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return logOgImage("agents-in-het-lab", "nl");
}
