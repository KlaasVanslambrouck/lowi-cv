import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Gesloten log-posts: tekst die niet in de publieke repo mag staan (methodiek
// met intellectuele eigendom). De repo bevat enkel de versleutelde vorm; de
// sleutel staat in een env-variabele (LOG_GESLOTEN_SLEUTEL) en de leesbare
// bron buiten git (scripts/log-versleutel.ts).
//
// AES-256-GCM: geheim én gecontroleerd (wie de blob wijzigt, krijgt een fout,
// geen rommel). Formaat: "v1.<iv>.<tag>.<data>", alles base64url.

const VERSIE = "v1";

function sleutelBytes(sleutel: string): Buffer {
  const bytes = Buffer.from(sleutel, "base64");
  if (bytes.length !== 32) throw new Error("De sleutel moet 32 bytes zijn (base64).");
  return bytes;
}

export function versleutel(tekst: string, sleutel: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sleutelBytes(sleutel), iv);
  const data = Buffer.concat([cipher.update(tekst, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSIE, iv, tag, data].map((deel) => (typeof deel === "string" ? deel : deel.toString("base64url"))).join(".");
}

export function ontsleutel(blob: string, sleutel: string): string {
  const [versie, iv, tag, data] = blob.split(".");
  if (versie !== VERSIE || !iv || !tag || !data) throw new Error("Onbekend formaat van de versleutelde tekst.");
  const decipher = createDecipheriv("aes-256-gcm", sleutelBytes(sleutel), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

/** Een nieuwe sleutel, voor .env.local en Vercel. */
export function nieuweSleutel(): string {
  return randomBytes(32).toString("base64");
}
