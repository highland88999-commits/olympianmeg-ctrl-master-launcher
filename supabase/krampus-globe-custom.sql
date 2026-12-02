-- supabase/krampus-globe-custom.sql — the Greeting Globes
-- customization folded into Krampus (Merlin, Dec 2 ~02:00: "Fold it
-- into this Krampus build"; "Krampus won't be paid" — Krampus globes
-- stay FREE, no charge, no checkout).
--
-- STATUS: WRITTEN Dec 2 ~02:10 — NOT RUN YET. Merlin's green light
-- ("Fold it into this Krampus build", Dec 2 ~02:00) covers writing
-- it; the run goes through the Supabase SQL Editor (project
-- pjslctbyigtapvblbjao) by the parent, same path as the first
-- Krampus SQL and the claim SQL. Do NOT run this from the VM.
--
-- What it does: one ALTER TABLE on the live public.krampus_self_globes
-- (RUN Dec 2 ~00:45). A claimed globe's customization rides on its
-- own row (one globe per user, user_id is the PK), so no second
-- table and no new RLS is needed:
--   - the parchment note: note_text (blank by default — nothing
--     pre-filled), note_align (left/center/right), note_font
--     (krampus/handwritten/serif/sans — 'krampus' is the Krampus
--     lettering style by default), note_size (s/m/l), note_bg
--     (parchment background: a house preset or a free #hex colour),
--     note_bg_image_path + note_bg_image_url (an optional faint
--     image behind the text)
--   - the globe's look: globe_bg (backdrop colour behind the photo
--     disc: a house preset or a free #hex), globe_bg_image_path +
--     globe_bg_image_url (an optional backdrop image)
--   - 1 video per globe (max 8 MB, 30 s, 720x720): video_path +
--     video_url; 1 song per globe (max 5 MB, 3 min, the buyer's own
--     recording): song_path + song_url
-- The note keeps the buyer's exact characters (spelling,
-- punctuation, capitalisation, line breaks) — the Gemini spell-check
-- only ever suggests, never rewrites.
--
-- What it does NOT touch: no RLS/policy change (the 3 table policies
-- from the first SQL cover the new columns), no bucket change (the
-- video, song and backdrop images live in the existing public
-- 'krampus-globes' bucket, namespaced krampus-globes/<user_id>/ with
-- video- / song- / image- prefixes), no existing rows (the table
-- holds 0 rows — the world is not pushed yet). This migration is
-- independent of supabase/krampus-self-globes-claim.sql (the slot
-- column): either may run first, and the API routes fall back
-- gracefully while a column is missing.
--
-- Until it runs, the customize route answers 503 naming this file,
-- the spell-check route still answers (it needs no table), and the
-- world still loads — globes come back with customization null.
--
-- Verify after running (Supabase SQL Editor, project
-- pjslctbyigtapvblbjao):
--   select column_name, data_type from information_schema.columns
--     where table_schema = 'public' and table_name = 'krampus_self_globes'
--     and column_name in ('note_text','note_align','note_font','note_size',
--       'note_bg','note_bg_image_path','note_bg_image_url','globe_bg',
--       'globe_bg_image_path','globe_bg_image_url','video_path','video_url',
--       'song_path','song_url');
--   -- expect 14 rows, all text.
--   select conname from pg_constraint
--     where conname in ('krampus_self_globes_note_align_format',
--       'krampus_self_globes_note_font_format',
--       'krampus_self_globes_note_size_format');
--   -- expect 3 rows (the CHECK constraints below).

alter table public.krampus_self_globes
  add column if not exists note_text text,
  add column if not exists note_align text default 'center',
  add column if not exists note_font text default 'krampus',
  add column if not exists note_size text default 'm',
  add column if not exists note_bg text default 'cream',
  add column if not exists note_bg_image_path text,
  add column if not exists note_bg_image_url text,
  add column if not exists globe_bg text,
  add column if not exists globe_bg_image_path text,
  add column if not exists globe_bg_image_url text,
  add column if not exists video_path text,
  add column if not exists video_url text,
  add column if not exists song_path text,
  add column if not exists song_url text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'krampus_self_globes_note_align_format'
  ) then
    alter table public.krampus_self_globes
      add constraint krampus_self_globes_note_align_format
      check (note_align in ('left', 'center', 'right'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'krampus_self_globes_note_font_format'
  ) then
    alter table public.krampus_self_globes
      add constraint krampus_self_globes_note_font_format
      check (note_font in ('krampus', 'handwritten', 'serif', 'sans'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'krampus_self_globes_note_size_format'
  ) then
    alter table public.krampus_self_globes
      add constraint krampus_self_globes_note_size_format
      check (note_size in ('s', 'm', 'l'));
  end if;
end $$;
