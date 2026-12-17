import "server-only";

import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { lokaleMap } from "./lokaleAssets";
import { geheugenWensen, type MuurWens, type WensOpslag, type WensRij } from "./wensen";

// Waar de kerstwensen staan: in Supabase (kerst_wensen, migratie kerst_wensen, enkel met de
// service role) als die geconfigureerd is; anders, enkel bij lokaal ontwikkelen, in het geheugen
// van de server; anders nergens: dan staat er geen muur op de kerstpagina.

const ALLE = 1000;

function supabaseWensen(): WensOpslag {
  const db = createServiceRoleSupabaseClient();
  return {
    async muur(aantal) {
      const { data, error } = await db
        .from("kerst_wensen")
        .select("id, van, tekst, gemaakt")
        .eq("status", "getoond")
        .order("gemaakt", { ascending: false })
        .limit(aantal);
      if (error) throw error;
      return (data ?? []) as MuurWens[];
    },
    async alle() {
      const { data, error } = await db
        .from("kerst_wensen")
        .select("id, dag, van, tekst, status, reden, gemaakt")
        .order("gemaakt", { ascending: false })
        .limit(ALLE);
      if (error) throw error;
      return (data ?? []) as WensRij[];
    },
    async aantalVandaag(dag, toestel) {
      const { count, error } = await db.from("kerst_wensen").select("id", { count: "exact", head: true }).eq("dag", dag).eq("toestel", toestel);
      if (error) throw error;
      return count ?? 0;
    },
    async bewaar(dag, toestel, invoer, keuring, max) {
      const { data, error } = await db.rpc("kerst_wens_bewaar", {
        p_dag: dag,
        p_toestel: toestel,
        p_van: invoer.van,
        p_tekst: invoer.tekst,
        p_status: keuring.status,
        p_reden: keuring.reden,
        p_max: max,
      });
      if (error) throw error;
      return typeof data === "string" ? { id: data, van: invoer.van, tekst: invoer.tekst, gemaakt: new Date().toISOString() } : null;
    },
    async zetStatus(id, status) {
      const { error } = await db.from("kerst_wensen").update({ status }).eq("id", id);
      if (error) throw error;
    },
  };
}

// Op globalThis: de route en de cijferpagina delen zo lokaal één lijst.
const g = globalThis as { __kerstWensen?: WensOpslag };

export function wensOpslag(): WensOpslag | null {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseWensen();
  if (lokaleMap()) return (g.__kerstWensen ??= geheugenWensen());
  return null;
}
