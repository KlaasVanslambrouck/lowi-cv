BEGIN;

-- De sitefilm op de home (lib/sitefilm.ts, docs/redesign-3d/DIORAMA.md ronde 7). De mp4's zijn
-- te groot voor de repo en staan daarom in deze openbare bucket; NEXT_PUBLIC_SITEFILM_URL wijst
-- naar https://<project>.supabase.co/storage/v1/object/public/sitefilm.
--
-- Openbaar = elk bestand is leesbaar via zijn URL, zonder sleutel (met range requests, nodig om
-- door te spoelen). Er komen bewust geen policies op storage.objects: anon en authenticated kunnen
-- de bucket dus niet oplijsten, en niet uploaden, overschrijven of wissen. Uploaden gebeurt via het
-- dashboard of met de service role. Enkel mp4, hoogstens 50 MB per bestand (de 1080p-versie is
-- ± 19 MB). Een nieuwe versie krijgt een nieuwe bestandsnaam (sitefilm_v02_...), zodat lange
-- caching geen oude film blijft tonen.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('sitefilm', 'sitefilm', true, 52428800, ARRAY['video/mp4'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;
