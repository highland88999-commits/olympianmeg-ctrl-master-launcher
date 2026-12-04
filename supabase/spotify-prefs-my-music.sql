// supabase/spotify-prefs-my-music.sql
-- RADIO SOURCE PREF — add 'my-music' (Merlin, Dec 4, 2026: the radio
-- moved onto the /music system — the second source is the user's own
-- /music library, not a separate Spotify panel). SQL green-lit
-- Dec 4 ~02:54. Run in the Supabase SQL Editor (project
-- pjslctbyigtapvblbjao, olympiannexus@gmail.com). A pasted script runs
-- as ONE transaction: if any statement fails, the whole run rolls back
-- and nothing is half-created.
--
-- The check constraint on radio_source_prefs.source was created inline
-- in supabase/spotify.sql, so Postgres auto-named it
-- radio_source_prefs_source_check. This migration drops it and re-adds
-- it with 'my-music' included. Old stored values are untouched:
-- 'my-spotify' stays valid and the app normalizes it to 'my-music'
-- on read (lib/radio/spotify-auth.js normalizeSource).
--
-- Idempotent: safe to run more than once.
--
-- Verify after the run (SQL Editor):
--   select conname, pg_get_constraintdef(oid) from pg_constraint
--     where conrelid = 'public.radio_source_prefs'::regclass
--     and contype = 'c';
--     -- expect: radio_source_prefs_source_check,
--     --   CHECK ((source = ANY (ARRAY['nexus'::text, 'my-spotify'::text,
--     --   'my-music'::text])))

alter table public.radio_source_prefs
  drop constraint if exists radio_source_prefs_source_check;

alter table public.radio_source_prefs
  add constraint radio_source_prefs_source_check
  check (source in ('nexus', 'my-spotify', 'my-music'));
