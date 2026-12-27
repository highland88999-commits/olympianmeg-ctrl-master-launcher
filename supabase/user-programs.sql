-- supabase/user-programs.sql — User Programs (Merlin Dec 26 2026)
-- WRITTEN, NOT RUN. Merlin's SQL gate: run this in the Supabase
-- dashboard SQL editor when he gives the word; the claim gate
-- (app/api/user-programs) is honestly locked until then.
--
-- The four empty god planets — Hades, Mictlan, Naraka, Plutus —
-- carry 14 claimable "Add your link" portals each (56 total).
-- No duplicates, enforced here, not just in the API:
--   * one claim per (god, slot)
--   * one claim per normalized link, across every planet
--   * one portal per person per planet
-- RLS on with no policies: only the service role (the API route)
-- can read or write; anon/authenticated get nothing direct.

create table if not exists public.user_program_portals (
  id uuid primary key default gen_random_uuid(),
  god text not null check (god in ('Hades', 'Mictlan', 'Naraka', 'Plutus')),
  slot integer not null check (slot >= 1 and slot <= 14),
  owner_id uuid not null,
  title text not null check (char_length(title) between 2 and 60),
  url text not null,
  normalized_url text not null,
  media_url text,
  media_kind text check (media_kind in ('video', 'still')),
  created_at timestamptz not null default now(),
  constraint user_program_portals_god_slot_key unique (god, slot),
  constraint user_program_portals_normalized_url_key unique (normalized_url),
  constraint user_program_portals_owner_god_key unique (owner_id, god),
  constraint user_program_portals_media_pair check (
    (media_url is null and media_kind is null)
    or (media_url is not null and media_kind is not null)
  )
);

create index if not exists user_program_portals_god_idx
  on public.user_program_portals (god, slot);

alter table public.user_program_portals enable row level security;
-- No policies on purpose (deny-all for anon/authenticated).
