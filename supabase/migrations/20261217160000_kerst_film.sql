BEGIN;

-- Telling van de kerstfilm op de kerstpagina: hoe vaak een toestel de film startte en hoe vaak
-- het hem tot het einde bekeek. Zelfde regels als kerst_bezoeken (migratie kerst_telling):
-- een toestel is een dag-gezouten hash van IP-adres en user-agent, die worden nooit bewaard.
-- Lezen en schrijven gebeurt enkel op de server, met de service role.

-- Eén rij per toestel per dag.
CREATE TABLE public.kerst_filmkijkers (
  dag date NOT NULL,
  toestel text NOT NULL CHECK (toestel ~ '^[0-9a-f]{32}$'),
  gestart integer NOT NULL DEFAULT 0 CHECK (gestart BETWEEN 0 AND 10000),
  uitgekeken integer NOT NULL DEFAULT 0 CHECK (uitgekeken BETWEEN 0 AND 10000),
  eerste timestamptz NOT NULL DEFAULT now(),
  laatste timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dag, toestel)
);

-- p_soort: 'start' (de film begint te spelen) of 'einde' (de film is uitgekeken).
CREATE FUNCTION public.kerst_tel_film(p_dag date, p_toestel text, p_soort text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF p_soort NOT IN ('start', 'einde') THEN
    RAISE EXCEPTION 'onbekende soort';
  END IF;
  INSERT INTO public.kerst_filmkijkers AS f (dag, toestel, gestart, uitgekeken)
  VALUES (
    p_dag, p_toestel,
    CASE WHEN p_soort = 'start' THEN 1 ELSE 0 END,
    CASE WHEN p_soort = 'einde' THEN 1 ELSE 0 END
  )
  ON CONFLICT (dag, toestel) DO UPDATE SET
    gestart = least(f.gestart + CASE WHEN p_soort = 'start' THEN 1 ELSE 0 END, 10000),
    uitgekeken = least(f.uitgekeken + CASE WHEN p_soort = 'einde' THEN 1 ELSE 0 END, 10000),
    laatste = now();
END $$;

ALTER TABLE public.kerst_filmkijkers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerst_filmkijkers FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerst_filmkijkers TO service_role;

-- Supabase geeft nieuwe functies in public standaard uit aan anon en authenticated: hier niet.
REVOKE ALL ON FUNCTION public.kerst_tel_film(date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kerst_tel_film(date, text, text) TO service_role;

COMMENT ON TABLE public.kerst_filmkijkers IS
  'Kijkers kerstfilm: één rij per toestel (dag-gezouten hash, geen IP/UA) per Brusselse dag.';

COMMIT;
