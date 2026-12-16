BEGIN;

-- Scorelijst van het verborgen kerstspel (/k/<sleutel>). Meedoen is een keuze: enkel een
-- zelfgekozen bijnaam, de score en het tijdstip. Geen IP, geen cookie-ID.
-- Lezen en schrijven gebeurt enkel op de server, met de service role.
CREATE TABLE public.kerstspel_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bijnaam text NOT NULL
    CHECK (char_length(bijnaam) BETWEEN 2 AND 64),
  punten integer NOT NULL CHECK (punten >= 0),
  ballen integer NOT NULL CHECK (ballen >= 0),
  goud integer NOT NULL CHECK (goud >= 0),
  niveau smallint NOT NULL CHECK (niveau BETWEEN 0 AND 4),
  aangemaakt timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX kerstspel_scores_punten_idx
  ON public.kerstspel_scores (punten DESC, aangemaakt ASC);

ALTER TABLE public.kerstspel_scores ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kerstspel_scores
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kerstspel_scores TO service_role;

COMMENT ON TABLE public.kerstspel_scores IS
  'Scorelijst kerstspel. Enkel bijnaam + score; schrijven via de server (service role) na controle van de cookie en de score.';

COMMIT;
