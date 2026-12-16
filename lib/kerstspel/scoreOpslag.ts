import "server-only";

import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { lokaleMap } from "./lokaleAssets";
import { geheugenOpslag, type Inzending, type Score, type ScoreOpslag } from "./scores";

// Waar de scorelijst staat:
// - Supabase (tabel kerstspel_scores, enkel via de service role) als die geconfigureerd is;
// - anders, enkel bij lokaal ontwikkelen (lokale assetmodus), in het geheugen van de server;
// - anders nergens: dan bestaat de lijst niet en verbergt het spel hem.

const TABEL = "kerstspel_scores";

interface Rij {
  id: string;
  bijnaam: string;
  punten: number;
  ballen: number;
  goud: number;
  niveau: number;
  aangemaakt: string;
}

const naarScore = (r: Rij): Score => ({
  id: r.id,
  bijnaam: r.bijnaam,
  punten: r.punten,
  ballen: r.ballen,
  goud: r.goud,
  niveau: r.niveau,
  datum: r.aangemaakt,
});

function supabaseOpslag(): ScoreOpslag {
  const db = createServiceRoleSupabaseClient();
  return {
    async top(aantal) {
      const { data, error } = await db
        .from(TABEL)
        .select("id, bijnaam, punten, ballen, goud, niveau, aangemaakt")
        .order("punten", { ascending: false })
        .order("aangemaakt", { ascending: true })
        .limit(aantal);
      if (error) throw error;
      return (data as Rij[]).map(naarScore);
    },
    async voegToe(inzending: Inzending) {
      const { data, error } = await db
        .from(TABEL)
        .insert(inzending)
        .select("id, bijnaam, punten, ballen, goud, niveau, aangemaakt")
        .single();
      if (error) throw error;
      const score = naarScore(data as Rij);
      const { count, error: telFout } = await db
        .from(TABEL)
        .select("id", { count: "exact", head: true })
        .gt("punten", score.punten);
      if (telFout) throw telFout;
      return { score, plaats: (count ?? 0) + 1 };
    },
  };
}

let geheugen: ScoreOpslag | null = null;

export function scoreOpslag(): ScoreOpslag | null {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseOpslag();
  if (lokaleMap()) return (geheugen ??= geheugenOpslag());
  return null;
}
