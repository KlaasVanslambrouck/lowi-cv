import "server-only";

import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { lokaleMap } from "./lokaleAssets";
import type { KaartSoort } from "@/lib/kerstKaart";
import { type BezoekRij, type FilmRij, type FilmSoort, geheugenTelling, type KaartRij, maakToestelVan, type PotjeRij, type TellingOpslag } from "./telling";

// Waar de telling staat:
// - Supabase (kerst_bezoeken, kerstspel_potjes, kerst_filmkijkers, via de functies uit de
//   migraties kerst_telling en kerst_film, enkel met de service role) als die geconfigureerd is;
// - anders, enkel bij lokaal ontwikkelen (lokale assetmodus), in het geheugen van de server;
// - anders nergens: dan wordt er niet geteld.

const BLOK = 1000;
const POTJE_KOLOMMEN = "id, dag, toestel, bijnaam, niveau, gestart, etappe, oei, uitgespeeld, punten, tellers, verhaal"; // PostgREST geeft hoogstens zoveel rijen per keer.

async function alles<T>(haal: (van: number, tot: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const rijen: T[] = [];
  for (let van = 0; ; van += BLOK) {
    const { data, error } = await haal(van, van + BLOK - 1);
    if (error) throw error;
    const blok = (data ?? []) as T[];
    rijen.push(...blok);
    if (blok.length < BLOK) return rijen;
  }
}

function supabaseTelling(): TellingOpslag {
  const db = createServiceRoleSupabaseClient();
  return {
    async zout(dag) {
      const { data, error } = await db.rpc("kerst_dagzout", { p_dag: dag });
      if (error) throw error;
      return data as string;
    },
    async telBezoek(dag, toestel) {
      const { error } = await db.rpc("kerst_tel_bezoek", { p_dag: dag, p_toestel: toestel });
      if (error) throw error;
    },
    async meld(m, dag, toestel) {
      const { error } = await db.rpc("kerstspel_meld", {
        p_id: m.spel,
        p_dag: dag,
        p_toestel: toestel,
        p_soort: m.soort,
        p_bijnaam: m.bijnaam,
        p_niveau: m.niveau,
        p_etappe: m.gehaald,
        p_punten: m.punten,
        p_tellers: m.tellers,
      });
      if (error) throw error;
    },
    async telFilm(dag, toestel, soort) {
      const { error } = await db.rpc("kerst_tel_film", { p_dag: dag, p_toestel: toestel, p_soort: soort });
      if (error) throw error;
    },
    async telKaart(dag, toestel, soort) {
      const { error } = await db.rpc("kerst_tel_kaart", { p_dag: dag, p_toestel: toestel, p_soort: soort });
      if (error) throw error;
    },
    async lees() {
      const [bezoeken, potjes, film, kaart] = await Promise.all([
        alles<BezoekRij>((van, tot) => db.from("kerst_bezoeken").select("dag, toestel, keren").order("dag").order("toestel").range(van, tot)),
        alles<PotjeRij>((van, tot) =>
          db
            .from("kerstspel_potjes")
            .select(POTJE_KOLOMMEN)
            .order("gestart")
            .order("id")
            .range(van, tot),
        ),
        // Zonder de migratie kerst_film (nog niet uitgevoerd) bestaat de tabel niet: dan geen
        // filmcijfers, maar de rest van de pagina blijft werken.
        alles<FilmRij>((van, tot) =>
          db.from("kerst_filmkijkers").select("dag, toestel, gestart, uitgekeken").order("dag").order("toestel").range(van, tot),
        ).catch(() => []),
        // Idem voor de migratie kerst_kaart.
        alles<KaartRij>((van, tot) =>
          db.from("kerst_kaartlezers").select("dag, toestel, bekeken, geopend").order("dag").order("toestel").range(van, tot),
        ).catch(() => []),
      ]);
      return { bezoeken, potjes, film, kaart };
    },
    async potje(id) {
      const { data, error } = await db.from("kerstspel_potjes").select(POTJE_KOLOMMEN).eq("id", id).maybeSingle();
      if (error) throw error;
      return (data as PotjeRij | null) ?? null;
    },
    async bewaarVerhaal(id, verhaal) {
      const { error } = await db.from("kerstspel_potjes").update({ verhaal }).eq("id", id).is("verhaal", null);
      if (error) throw error;
    },
  };
}

// Op globalThis: de proxy, het eindpunt en de pagina hebben elk hun eigen kopie van deze module,
// maar delen zo lokaal toch één telling.
const g = globalThis as { __kerstTelling?: TellingOpslag };

export function tellingOpslag(): TellingOpslag | null {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseTelling();
  if (lokaleMap()) return (g.__kerstTelling ??= geheugenTelling());
  return null;
}

/** Het toestel van vandaag (dag + hash); het zout wordt per instantie onthouden. */
export const toestelVan = maakToestelVan(() => {
  const opslag = tellingOpslag();
  if (!opslag) throw new Error("Geen telling.");
  return opslag;
});

/** Telt een start of een einde van de kerstfilm. Faalt stil, net als telKerstBezoek. */
export async function telFilm(kenmerkTekst: string, soort: FilmSoort, nu: number = Date.now()): Promise<void> {
  const opslag = tellingOpslag();
  if (!opslag) return;
  try {
    const { dag, toestel } = await toestelVan(nu, kenmerkTekst);
    await opslag.telFilm(dag, toestel, soort);
  } catch {
    console.warn("Kerstteller niet beschikbaar");
  }
}

/** Telt een bezoek aan de digitale kaart of een tik op "Open de kaart". Faalt stil. */
export async function telKaart(kenmerkTekst: string, soort: KaartSoort, nu: number = Date.now()): Promise<void> {
  const opslag = tellingOpslag();
  if (!opslag) return;
  try {
    const { dag, toestel } = await toestelVan(nu, kenmerkTekst);
    await opslag.telKaart(dag, toestel, soort);
  } catch {
    console.warn("Kerstteller niet beschikbaar");
  }
}

/**
 * Telt een bezoek aan de kerstpagina. Faalt stil: de pagina wacht er niet op en mag er nooit
 * door breken. Er wordt niets gelogd over de bezoeker.
 */
export async function telKerstBezoek(kenmerkTekst: string, nu: number = Date.now()): Promise<void> {
  const opslag = tellingOpslag();
  if (!opslag) return;
  try {
    const { dag, toestel } = await toestelVan(nu, kenmerkTekst);
    await opslag.telBezoek(dag, toestel);
  } catch {
    console.warn("Kerstteller niet beschikbaar");
  }
}
