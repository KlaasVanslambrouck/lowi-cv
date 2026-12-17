BEGIN;

-- Telling van de digitale kerstkaart (/kerst/<code>/kaart): hoe vaak een toestel de kaart bekeek
-- en hoe vaak het op "Open de kaart" tikte. Zelfde regels als kerst_bezoeken (migratie
-- kerst_telling): een toestel is een dag-gezouten hash van IP-adres en user-agent, die worden
-- nooit bewaard. Lezen en schrijven gebeurt enkel op de server, met de service role.

-- Eén rij per toestel per dag.
CREATE TABLE public.kerst_kaartlezers (
  dag date NOT NULL,
  toestel text NOT NULL CHECK (toestel ~ '^[0-9a-f]{32}$'),
  bekeken integer NOT NULL DEFAULT 0 CHECK (bekeken BETWEEN 0 AND 10000),
  geopend integer NOT NULL DEFAULT 0 CHECK (geopend BETWEEN 0 AND 10000),
  eerste timestamptz NOT NULL DEFAULT now(),
  laatste timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dag, toestel)
);

-- p_soort: 'bekeken' (de pagina geladen) of 'geopend' (een tik op "Open de kaart").
CREATE FUNCTION public.kerst_tel_kaart(p_dag date, p_toestel text, p_soort text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF p_soort NOT IN ('bekeken', 'geopend') THEN
    RAISE EXCEPTION 'onbekende soort';
  END IF;
  INSERT INTO public.kerst_kaartlezers AS k (dag, toestel, bekeken, geopend)
  VALUES (
    p_dag, p_toestel,
    CASE WHEN p_soort = 'bekeken' THEN 1 ELSE 0 END,
    CASE WHEN p_soort = 'geopend' THEN 1 ELSE 0 END
  )
  ON CONFLICT (dag, toestel) DO UPDATE SET
    bekeken = least(k.bekeken + CASE WHEN p_soort = 'bekeken' THEN 1 ELSE 0 END, 10000),
    geopend = least(k.geopend + CASE WHEN p_soort = 'geopend' THEN 1 ELSE 0 END, 10000),
    laatste = now();
END $$;

ALTER TABLE public.kerst_kaartlezers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerst_kaartlezers FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerst_kaartlezers TO service_role;

-- Supabase geeft nieuwe functies in public standaard uit aan anon en authenticated: hier niet.
REVOKE ALL ON FUNCTION public.kerst_tel_kaart(date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kerst_tel_kaart(date, text, text) TO service_role;

COMMENT ON TABLE public.kerst_kaartlezers IS
  'Lezers digitale kerstkaart: één rij per toestel (dag-gezouten hash, geen IP/UA) per Brusselse dag.';

COMMIT;
