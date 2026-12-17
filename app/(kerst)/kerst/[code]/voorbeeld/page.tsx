import { kerstCode } from "@/lib/kerst";
import { kerstKaartBeschikbaar } from "@/lib/kerstKaart";

// Enkel voor linkvoorbeelden (WhatsApp, Slack, iMessage …): proxy.ts stuurt hun vraag naar de
// kerstpagina of de kaart hierheen (rewrite, de URL blijft dezelfde). Ze zien enkel titel,
// beschrijving en het voorbeeldkaartje: geen namen, geen film, geen spel. Een mens die hier
// rechtstreeks komt, ziet een lege pagina met een link naar de kaart (of de kerstpagina).
export const dynamicParams = false;

export function generateStaticParams() {
  const code = kerstCode();
  return code ? [{ code }] : [];
}

export default function VoorbeeldPage() {
  return (
    <main>
      <p>
        <a href={kerstKaartBeschikbaar() ? "./kaart" : "."} style={{ color: "inherit" }}>
          Open de kerstkaart
        </a>
      </p>
    </main>
  );
}
