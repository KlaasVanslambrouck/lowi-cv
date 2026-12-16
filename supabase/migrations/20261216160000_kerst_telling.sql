BEGIN;

-- Telling van het kerstproject: de bezoekers van de kerstpagina en de potjes van het kerstspel.
-- Cookieloos: een toestel is een hash (32 hex) van IP-adres en user-agent met een zout dat elke
-- Brusselse dag wisselt. Het zout van vorige dagen wordt gewist, dus een toestel is de dag nadien
-- niet meer te herkennen. IP-adres en user-agent worden nooit bewaard; de hash gebeurt op de server.
-- Een bijnaam is vrijwillig (die geeft de speler zelf in het spel).
-- Lezen en schrijven gebeurt enkel op de server, met de service role.

CREATE TABLE public.kerst_dagzout (
  dag date PRIMARY KEY,
  zout text NOT NULL CHECK (zout ~ '^[0-9a-f]{32}$')
);

-- Eén rij per toestel per dag; keren = hoe vaak dat toestel de kerstpagina die dag opende.
CREATE TABLE public.kerst_bezoeken (
  dag date NOT NULL,
  toestel text NOT NULL CHECK (toestel ~ '^[0-9a-f]{32}$'),
  keren integer NOT NULL DEFAULT 1 CHECK (keren >= 1),
  eerste timestamptz NOT NULL DEFAULT now(),
  laatste timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dag, toestel)
);

-- Eén rij per potje (een willekeurige spel-ID uit de browser), bijgewerkt bij elke melding.
CREATE TABLE public.kerstspel_potjes (
  id uuid PRIMARY KEY,
  dag date NOT NULL,
  toestel text NOT NULL CHECK (toestel ~ '^[0-9a-f]{32}$'),
  bijnaam text CHECK (bijnaam IS NULL OR char_length(bijnaam) BETWEEN 2 AND 64),
  niveau smallint NOT NULL CHECK (niveau BETWEEN 0 AND 4),
  gestart timestamptz NOT NULL DEFAULT now(),
  -- Hoeveel etappes er gehaald zijn (4 = uitgespeeld).
  etappe smallint NOT NULL DEFAULT 0 CHECK (etappe BETWEEN 0 AND 4),
  -- Hoe vaak "Oei!" (drie bonken) in dit potje.
  oei integer NOT NULL DEFAULT 0 CHECK (oei BETWEEN 0 AND 10000),
  uitgespeeld timestamptz,
  punten integer CHECK (punten IS NULL OR punten >= 0),
  bijgewerkt timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX kerstspel_potjes_gestart_idx ON public.kerstspel_potjes (gestart);

-- Het zout van de dag: maakt het aan als het er nog niet is, en wist dat van vorige dagen.
CREATE FUNCTION public.kerst_dagzout(p_dag date)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  z text;
BEGIN
  DELETE FROM public.kerst_dagzout WHERE dag < p_dag;
  INSERT INTO public.kerst_dagzout (dag, zout)
    VALUES (p_dag, replace(gen_random_uuid()::text, '-', ''))
    ON CONFLICT (dag) DO NOTHING;
  SELECT zout INTO z FROM public.kerst_dagzout WHERE dag = p_dag;
  RETURN z;
END $$;

CREATE FUNCTION public.kerst_tel_bezoek(p_dag date, p_toestel text)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  INSERT INTO public.kerst_bezoeken AS b (dag, toestel) VALUES (p_dag, p_toestel)
  ON CONFLICT (dag, toestel) DO UPDATE SET keren = b.keren + 1, laatste = now();
$$;

-- Eén melding van het spel (start, etappe, oei, einde). Zelfde regels als pasToe() in
-- lib/kerstspel/telling.ts: nooit terug in etappes, de bijnaam blijft als een latere melding er
-- geen heeft, en uitgespeeld wordt maar één keer gezet.
CREATE FUNCTION public.kerstspel_meld(
  p_id uuid, p_dag date, p_toestel text, p_soort text,
  p_bijnaam text, p_niveau smallint, p_etappe smallint, p_punten integer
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
  INSERT INTO public.kerstspel_potjes AS p (id, dag, toestel, bijnaam, niveau, etappe, oei, uitgespeeld, punten)
  VALUES (
    p_id, p_dag, p_toestel, p_bijnaam, p_niveau, p_etappe,
    CASE WHEN p_soort = 'oei' THEN 1 ELSE 0 END,
    CASE WHEN p_soort = 'einde' THEN now() END,
    CASE WHEN p_soort = 'einde' THEN p_punten END
  )
  ON CONFLICT (id) DO UPDATE SET
    bijnaam = coalesce(excluded.bijnaam, p.bijnaam),
    etappe = greatest(p.etappe, excluded.etappe),
    oei = least(p.oei + CASE WHEN p_soort = 'oei' THEN 1 ELSE 0 END, 10000),
    uitgespeeld = coalesce(p.uitgespeeld, excluded.uitgespeeld),
    punten = CASE WHEN p_soort = 'einde' THEN excluded.punten ELSE p.punten END,
    bijgewerkt = now();
END $$;

ALTER TABLE public.kerst_dagzout ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kerst_bezoeken ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kerstspel_potjes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerst_dagzout, public.kerst_bezoeken, public.kerstspel_potjes
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerst_dagzout, public.kerst_bezoeken, public.kerstspel_potjes TO service_role;

-- Supabase geeft nieuwe functies in public standaard uit aan anon en authenticated: hier niet.
REVOKE ALL ON FUNCTION public.kerst_dagzout(date) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kerst_tel_bezoek(date, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kerstspel_meld(uuid, date, text, text, text, smallint, smallint, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kerst_dagzout(date) TO service_role;
GRANT EXECUTE ON FUNCTION public.kerst_tel_bezoek(date, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.kerstspel_meld(uuid, date, text, text, text, smallint, smallint, integer) TO service_role;

COMMENT ON TABLE public.kerst_bezoeken IS
  'Bezoekers kerstpagina: één rij per toestel (dag-gezouten hash, geen IP/UA) per Brusselse dag.';
COMMENT ON TABLE public.kerstspel_potjes IS
  'Potjes kerstspel: één rij per spel-ID; toestel als dag-gezouten hash, bijnaam vrijwillig.';

COMMIT;
