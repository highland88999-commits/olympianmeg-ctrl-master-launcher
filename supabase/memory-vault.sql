-- supabase/memory-vault.sql — THE MEMORY VAULT (Merlin, Dec 8, 2026).
--
-- GREEN-LIT Dec 8, 2026 ~15:20 (Merlin: "Create the vaults and the
-- orbs, the creation orb stations - that whole system"). Run verbatim,
-- one paste, in the Supabase SQL Editor, project pjslctbyigtapvblbjao
-- (signed in as olympiannexus@gmail.com) — the established route
-- (browser task). Cost: $0 — two small tables + one private bucket,
-- no new service, no new plan.
--
-- What it stores:
--   memory_vault_orbs — one row per memory orb: owner, memory name,
--     creator name, memory type, the file it points to (Storage path),
--     where it sits (cabinet + shelf + indent), public/private, the
--     PIN hash (private orbs only), creation timestamp, upload status.
--   memory_vault_copies — one row per copy taken: which orb, who took
--     it (user id + email address), when. This drives the notification
--     to the uploader ("who took a copy of my memory, by email").
--   memory-vault-files — one private Storage bucket for the memory
--     files themselves. The orb is the address; the bucket holds the
--     bytes. The bucket is PRIVATE: files are reached only through
--     signed URLs the API routes mint (upload + view) — no public
--     reads, no permissive storage policy.
--
-- Copy logic (Merlin, Dec 8): taking an orb takes a COPY, never the
-- whole memory. The original stays in its indent, always. A copy is
-- taken by the owner, or by anyone when the orb is not password
-- protected; a password-protected orb needs the correct PIN (the
-- server verifies the salted hash — the PIN is never stored in plain
-- text). Every copy is recorded here, and the uploader is notified
-- with the taker's email address.
--
-- RLS: same pattern as br_player_state — own rows for writes
-- (auth.uid() = owner_id); orbs are readable by any signed-in user
-- (public orbs are visible to all; private orbs are visible in the
-- cabinet but LOCKED at copy/slot time by the API routes, which
-- verify the PIN hash server-side). Copies are readable by the
-- orb's owner (their notifications) and by the taker. All writes go
-- through the API routes with the service-role key.
--
-- Before this runs: /api/memory-vault/* answers 503 with a
-- plain-English message ("The Vault data layer is not set up yet"),
-- and the Vault panel shows its honest pending state — the 3D room
-- still renders with plain geometry and empty cabinets.
--
-- Idempotent: safe to run twice (create table/bucket if not exists;
-- drop policy if exists before create policy).

create table if not exists public.memory_vault_orbs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  owner_email text not null,
  title text not null check (char_length(title) between 1 and 90),
  creator_name text not null check (char_length(creator_name) between 1 and 60),
  memory_type text not null check (memory_type in ('video', 'photo', 'text', 'audio')),
  storage_path text not null,
  file_name text not null default '',
  file_size bigint not null default 0 check (file_size >= 0),
  cabinet integer not null check (cabinet between 1 and 4),
  shelf integer not null check (shelf between 1 and 2),
  indent integer not null check (indent between 1 and 3),
  is_public boolean not null default true,
  pin_salt text,
  pin_hash text,
  status text not null default 'uploading' check (status in ('uploading', 'ready')),
  created_at timestamptz not null default now(),
  unique (cabinet, shelf, indent)
);

create table if not exists public.memory_vault_copies (
  id uuid primary key default gen_random_uuid(),
  orb_id uuid not null references public.memory_vault_orbs (id) on delete cascade,
  taker_id uuid not null references auth.users (id) on delete cascade,
  taker_email text not null,
  taken_at timestamptz not null default now()
);

create index if not exists memory_vault_orbs_owner_idx
  on public.memory_vault_orbs (owner_id);
create index if not exists memory_vault_copies_orb_idx
  on public.memory_vault_copies (orb_id);
create index if not exists memory_vault_copies_taker_idx
  on public.memory_vault_copies (taker_id);

alter table public.memory_vault_orbs enable row level security;
alter table public.memory_vault_copies enable row level security;

drop policy if exists "vault orbs readable by all signed-in users" on public.memory_vault_orbs;
create policy "vault orbs readable by all signed-in users" on public.memory_vault_orbs
  for select using (auth.role() = 'authenticated');

drop policy if exists "own vault orbs" on public.memory_vault_orbs;
create policy "own vault orbs" on public.memory_vault_orbs
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "vault copies readable by orb owner or taker" on public.memory_vault_copies;
create policy "vault copies readable by orb owner or taker" on public.memory_vault_copies
  for select using (
    auth.uid() = taker_id
    or exists (
      select 1 from public.memory_vault_orbs o
      where o.id = memory_vault_copies.orb_id and o.owner_id = auth.uid()
    )
  );

drop policy if exists "own vault copies" on public.memory_vault_copies;
create policy "own vault copies" on public.memory_vault_copies
  for insert with check (auth.uid() = taker_id);

-- The memory files bucket (private — signed URLs only, minted by the
-- API routes with the service key). No public access, no permissive
-- storage policy: the API is the only way in.
insert into storage.buckets (id, name, public)
values ('memory-vault-files', 'memory-vault-files', false)
on conflict (id) do nothing;

-- Verification (run after, in the same editor):
--   select to_regclass('public.memory_vault_orbs'), to_regclass('public.memory_vault_copies');
--   select id, public from storage.buckets where id = 'memory-vault-files';
--   select policyname, tablename from pg_policies where tablename in ('memory_vault_orbs', 'memory_vault_copies');
-- Expected: both tables exist, the bucket exists and is NOT public,
-- four policies (orbs readable / own orbs / copies readable / own
-- copies), 0 rows each on fresh tables.
