-- supabase/journal-meta-columns.sql — JOURNAL entry metadata columns.
--
-- Merlin green-lit Dec 20: run via the Supabase dashboard SQL editor.
-- Idempotent (add column if not exists) — safe to run more than once.
-- Run after supabase/journal.sql (journal_entries must exist).
--
-- Until this runs, /api/journal retries without these columns and
-- answers metaStored:false; the page keeps mood/weather/tags/photo/
-- stickers on the device as the fallback copy. Nothing is fake-saved.

alter table public.journal_entries
  add column if not exists mood     text,
  add column if not exists weather  text,
  add column if not exists tags     jsonb not null default '[]'::jsonb,
  add column if not exists photo    text,
  add column if not exists stickers jsonb not null default '[]'::jsonb;

comment on column public.journal_entries.mood is
  'Journal entry mood id (short text, sanitised by /api/journal).';
comment on column public.journal_entries.weather is
  'Journal entry weather id (short text, sanitised by /api/journal).';
comment on column public.journal_entries.tags is
  'Journal entry tags: jsonb array of short strings, max 20 (API-enforced).';
comment on column public.journal_entries.photo is
  'Journal entry photo as a data URL, max 2MB (API-enforced), or null.';
comment on column public.journal_entries.stickers is
  'Journal entry sticker ids: jsonb array of short strings, max 20 (API-enforced).';
