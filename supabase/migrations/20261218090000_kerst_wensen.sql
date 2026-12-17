BEGIN;

-- Kerstwensen op de kerstpagina (/kerst/<code>). Wie de link heeft, laat een wens achter; een
-- keuring beslist of ze meteen op de muur komt ('getoond') of wacht tot Klaas ze vrijgeeft
-- ('wacht'). Op de cijferpagina kan Klaas een wens tonen of verbergen ('verborgen').
-- Het toestel is dezelfde dag-gezouten hash als in kerst_bezoeken (migratie kerst_telling): het
-- IP-adres en de user-agent worden nooit bewaard. Lezen en schrijven enkel met de service role.

CREATE TABLE public.kerst_wensen (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dag date NOT NULL,
  toestel text NOT NULL CHECK (toestel ~ '^[0-9a-f]{32}$'),
  van text CHECK (van IS NULL OR char_length(van) BETWEEN 2 AND 40),
  tekst text NOT NULL CHECK (char_length(tekst) BETWEEN 3 AND 280),
  status text NOT NULL CHECK (status IN ('getoond', 'wacht', 'verborgen')),
  reden text CHECK (reden IS NULL OR char_length(reden) <= 200),  -- korte uitleg van de keuring
  gemaakt timestamptz NOT NULL DEFAULT now()
);

-- De muur: de nieuwste getoonde wensen. De limiet per toestel: de wensen van vandaag.
CREATE INDEX kerst_wensen_muur ON public.kerst_wensen (gemaakt DESC) WHERE status = 'getoond';
CREATE INDEX kerst_wensen_toestel ON public.kerst_wensen (dag, toestel);

-- Bewaart een wens als het toestel vandaag nog geen p_max wensen heeft; geeft dan het id terug,
-- anders NULL. Het slot per toestel maakt tellen en bewaren atomisch.
CREATE FUNCTION public.kerst_wens_bewaar(
  p_dag date, p_toestel text, p_van text, p_tekst text, p_status text, p_reden text, p_max integer
)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  nieuw uuid;
BEGIN
  IF p_status NOT IN ('getoond', 'wacht') THEN
    RAISE EXCEPTION 'onbekende status';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('kerst_wens:' || p_toestel, 0));
  IF (SELECT count(*) FROM public.kerst_wensen w WHERE w.dag = p_dag AND w.toestel = p_toestel) >= p_max THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.kerst_wensen (dag, toestel, van, tekst, status, reden)
  VALUES (p_dag, p_toestel, p_van, p_tekst, p_status, p_reden)
  RETURNING id INTO nieuw;
  RETURN nieuw;
END $$;

ALTER TABLE public.kerst_wensen ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerst_wensen FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerst_wensen TO service_role;

-- Supabase geeft nieuwe functies in public standaard uit aan anon en authenticated: hier niet.
REVOKE ALL ON FUNCTION public.kerst_wens_bewaar(date, text, text, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kerst_wens_bewaar(date, text, text, text, text, text, integer) TO service_role;

COMMENT ON TABLE public.kerst_wensen IS
  'Kerstwensen op de kerstpagina: getoond (op de muur), wacht (na de keuring, Klaas beslist) of verborgen. Toestel = dag-gezouten hash, geen IP/UA.';

COMMIT;
