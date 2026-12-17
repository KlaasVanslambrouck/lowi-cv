BEGIN;

-- Jarvis in het kerstspel, stap 1: het eindverhaaltje.
-- - kerstspel_potjes krijgt de tellers van het einde (ballen, gouden ballen, hartjes, bonken) en
--   het verhaaltje dat Jarvis schreef.
-- - kerst_personen: familiecontext die Klaas zelf invult via het dashboard. Enkel de service role.
--   Zet hier nooit geheimen in: er is geen login, en wat naar het model gaat, kan in een
--   verhaaltje belanden.
-- - kerst_jarvis_budget: een globaal dagbudget voor de aanroepen naar het taalmodel.
-- Alles enkel op de server, met de service role.

-- 1. Het potje
ALTER TABLE public.kerstspel_potjes
  ADD COLUMN tellers jsonb CHECK (
    tellers IS NULL OR (
      jsonb_typeof(tellers) = 'object'
      -- Alle vier verplicht: een ontbrekende sleutel geeft NULL, en NULL laat een CHECK door.
      AND tellers ?& ARRAY['ballen', 'goud', 'harten', 'bonken']
      AND (tellers ->> 'ballen') ~ '^[0-9]{1,5}$'
      AND (tellers ->> 'goud') ~ '^[0-9]{1,5}$'
      AND (tellers ->> 'harten') ~ '^[0-9]{1,2}$'
      AND (tellers ->> 'bonken') ~ '^[0-9]{1,5}$'
    )
  ),
  ADD COLUMN verhaal text CHECK (verhaal IS NULL OR char_length(verhaal) BETWEEN 1 AND 1000);

-- kerstspel_meld krijgt de tellers erbij (enkel gebruikt bij "einde").
DROP FUNCTION public.kerstspel_meld(uuid, date, text, text, text, smallint, smallint, integer);

CREATE FUNCTION public.kerstspel_meld(
  p_id uuid, p_dag date, p_toestel text, p_soort text,
  p_bijnaam text, p_niveau smallint, p_etappe smallint, p_punten integer,
  p_tellers jsonb DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF p_soort NOT IN ('start', 'etappe', 'oei', 'einde') THEN
    RAISE EXCEPTION 'onbekende soort';
  END IF;
  -- Noodrem tegen overspoelen, over alle server-instanties heen.
  IF NOT EXISTS (SELECT 1 FROM public.kerstspel_potjes WHERE id = p_id)
     AND (SELECT count(*) FROM public.kerstspel_potjes WHERE gestart >= now() - interval '1 minute') >= 120 THEN
    RETURN;
  END IF;
  INSERT INTO public.kerstspel_potjes AS p (id, dag, toestel, bijnaam, niveau, etappe, oei, uitgespeeld, punten, tellers)
  VALUES (
    p_id, p_dag, p_toestel, p_bijnaam, p_niveau, p_etappe,
    CASE WHEN p_soort = 'oei' THEN 1 ELSE 0 END,
    CASE WHEN p_soort = 'einde' THEN now() END,
    CASE WHEN p_soort = 'einde' THEN p_punten END,
    CASE WHEN p_soort = 'einde' THEN p_tellers END
  )
  ON CONFLICT (id) DO UPDATE SET
    bijnaam = coalesce(excluded.bijnaam, p.bijnaam),
    etappe = greatest(p.etappe, excluded.etappe),
    oei = least(p.oei + CASE WHEN p_soort = 'oei' THEN 1 ELSE 0 END, 10000),
    uitgespeeld = coalesce(p.uitgespeeld, excluded.uitgespeeld),
    punten = CASE WHEN p_soort = 'einde' THEN excluded.punten ELSE p.punten END,
    tellers = CASE WHEN p_soort = 'einde' THEN excluded.tellers ELSE p.tellers END,
    bijgewerkt = now();
END $$;

-- 2. Familiecontext
CREATE TABLE public.kerst_personen (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  naam text NOT NULL CHECK (char_length(naam) BETWEEN 1 AND 64),
  bijnamen text[] NOT NULL DEFAULT '{}',
  -- Bv. "de oma van de kinderen".
  relatie text CHECK (relatie IS NULL OR char_length(relatie) <= 200),
  -- Weetjes die Jarvis mag gebruiken. Gaat naar het model.
  mag_zeggen text CHECK (mag_zeggen IS NULL OR char_length(mag_zeggen) <= 1000),
  -- Onderwerpen die Jarvis moet vermijden. Gaat ook naar het model: geen geheimen!
  vermijd text CHECK (vermijd IS NULL OR char_length(vermijd) <= 500),
  actief boolean NOT NULL DEFAULT true,
  bijgewerkt timestamptz NOT NULL DEFAULT now()
);

-- 3. Dagbudget
CREATE TABLE public.kerst_jarvis_budget (
  dag date NOT NULL,
  soort text NOT NULL CHECK (soort ~ '^[a-z]{1,20}$'),
  aantal integer NOT NULL DEFAULT 0 CHECK (aantal >= 0),
  PRIMARY KEY (dag, soort)
);

-- Neemt er één van het budget van vandaag; false als het maximum bereikt is. Atomisch.
CREATE FUNCTION public.kerst_jarvis_neem(p_dag date, p_soort text, p_max integer)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  n integer;
BEGIN
  INSERT INTO public.kerst_jarvis_budget AS b (dag, soort, aantal) VALUES (p_dag, p_soort, 1)
  ON CONFLICT (dag, soort) DO UPDATE SET aantal = b.aantal + 1 WHERE b.aantal < p_max
  RETURNING aantal INTO n;
  RETURN n IS NOT NULL AND n <= p_max;
END $$;

ALTER TABLE public.kerst_personen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kerst_jarvis_budget ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerst_personen, public.kerst_jarvis_budget FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerst_personen, public.kerst_jarvis_budget TO service_role;

-- Supabase geeft nieuwe functies in public standaard uit aan anon en authenticated: hier niet.
REVOKE ALL ON FUNCTION public.kerstspel_meld(uuid, date, text, text, text, smallint, smallint, integer, jsonb)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kerst_jarvis_neem(date, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kerstspel_meld(uuid, date, text, text, text, smallint, smallint, integer, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.kerst_jarvis_neem(date, text, integer) TO service_role;

COMMENT ON TABLE public.kerst_personen IS
  'Familiecontext voor Jarvis in het kerstspel. Klaas vult ze zelf in. Geen geheimen: alles kan in een verhaaltje belanden.';
COMMENT ON TABLE public.kerst_jarvis_budget IS
  'Dagbudget voor de aanroepen van Jarvis in het kerstproject, per soort (verhaal, ...).';

COMMIT;
