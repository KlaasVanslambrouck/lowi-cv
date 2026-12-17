// Versleutelt de bron van een gesloten log-post naar de repo.
//
//   npm run log:versleutel -- <pad naar bron.ts> [slug]
//
// De bron staat buiten git (bv. ~/Repo/portfolio-3d-bronnen/log/) en
// exporteert de post als default. De sleutel komt uit .env.local
// (LOG_GESLOTEN_SLEUTEL). Zonder sleutel maakt het script er een en toont
// hem: zet hem dan in .env.local en op Vercel.
// Schrijft content/gesloten/<slugInCamelCase>.versleuteld.ts.

import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GESLOTEN_TEASERS, type GeslotenSlug } from "@/content/gesloten/openbaar";
import { controleerGeslotenPost } from "@/content/gesloten/types";
import { nieuweSleutel, ontsleutel, versleutel } from "@/lib/gesloten/kluis";

const camel = (slug: string) => slug.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
const constante = (slug: string) => slug.replace(/-/g, "_").toUpperCase();

async function main() {
  const [bronArg, slugArg = "proces-in-kaart"] = process.argv.slice(2);
  if (!bronArg) throw new Error("Geef het pad naar de bron mee.");
  const slug = slugArg as GeslotenSlug;
  if (!GESLOTEN_TEASERS.some((teaser) => teaser.slug === slug)) throw new Error(`Onbekende slug: ${slug} (zie content/gesloten/openbaar.ts)`);

  const sleutel = process.env.LOG_GESLOTEN_SLEUTEL;
  if (!sleutel) {
    console.log(`Geen LOG_GESLOTEN_SLEUTEL. Een nieuwe:\n\nLOG_GESLOTEN_SLEUTEL=${nieuweSleutel()}\n\nZet hem in .env.local en op Vercel, en start opnieuw.`);
    process.exit(1);
  }

  const bron = path.resolve(bronArg.replace(/^~(?=\/)/, process.env.HOME ?? "~"));
  const post: unknown = (await import(pathToFileURL(bron).href)).default;
  const fouten = controleerGeslotenPost(post);
  if (fouten.length) throw new Error(`De bron klopt niet:\n- ${fouten.join("\n- ")}`);

  const json = JSON.stringify(post);
  const blob = versleutel(json, sleutel);
  if (ontsleutel(blob, sleutel) !== json) throw new Error("Terug ontsleutelen gaf niet hetzelfde.");

  const doel = path.join(process.cwd(), "content/gesloten", `${camel(slug)}.versleuteld.ts`);
  writeFileSync(
    doel,
    [
      "// Gegenereerd door scripts/log-versleutel.ts. Niet met de hand aanpassen.",
      "// Versleutelde inhoud van een gesloten log-post (AES-256-GCM, lib/gesloten/kluis.ts).",
      "// De leesbare bron staat buiten de repo; de sleutel in LOG_GESLOTEN_SLEUTEL.",
      `export const ${constante(slug)} =`,
      `  "${blob}";`,
      "",
    ].join("\n"),
  );
  console.log(`Klaar: ${path.relative(process.cwd(), doel)} (${json.length} tekens leesbaar, ${blob.length} versleuteld).`);
}

main().catch((fout: unknown) => {
  console.error(fout instanceof Error ? fout.message : fout);
  process.exit(1);
});
