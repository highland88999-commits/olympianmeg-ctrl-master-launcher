-- supabase/krampus-self-globes.sql
-- STATUS: RUN Dec 2 ~00:45 (Supabase SQL Editor, project
-- pjslctbyigtapvblbjao, olympiannexus@gmail.com). Verified: table
-- exists (0 rows), bucket krampus-globes public, 3 table policies,
-- 3 storage policies. A pasted script runs as ONE transaction: if
--
-- KRAMPUS SELF-GLOBES (Dec 1, 2026) — a user adds themself to a snow
-- globe in the Krampus world. One photo per user, in EITHER hall
-- (friends or haters) — user_id is the primary key, so a second globe
-- is refused. A row in krampus_self_globes plus one photo object in
-- the public 'krampus-globes' bucket. The photo renders in the hall
-- the user chose, with their name on the base, like the others.
--
-- Uploads NEVER go through a client policy: the API route mints a
-- service-role signed upload URL (/api/krampus/self-globe/upload-url)
-- and the phone PUTs the photo straight to Storage. The service role
-- bypasses storage RLS by design; clients get read-only on the bucket.
--
-- Verify after the run (SQL Editor):
--   select * from public.krampus_self_globes limit 1;    -- table exists
--   select id, public from storage.buckets
--     where id = 'krampus-globes';                       -- bucket, public
--   select policyname from pg_policies
--     where tablename = 'krampus_self_globes';            -- 3 table policies
--   select policyname from pg_policies
--     where tablename = 'objects' and policyname like 'krampus%';

create table if not exists public.krampus_self_globes (
  user_id text primary key,
  user_name text not null,
  hall text not null check (hall in ('friends', 'haters')),
  photo_path text not null,
  photo_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists krampus_self_globes_hall_idx
  on public.krampus_self_globes (hall, created_at);

alter table public.krampus_self_globes enable row level security;

-- Anyone in the world can read the globes (they hang in a public hall).
drop policy if exists "krampus_self_globes: public read" on public.krampus_self_globes;
create policy "krampus_self_globes: public read"
  on public.krampus_self_globes
  for select to public
  using (true);

-- A signed-in user inserts only their own row (one globe per user —
-- user_id is the primary key, so the database refuses a second).
drop policy if exists "krampus_self_globes: owner insert" on public.krampus_self_globes;
create policy "krampus_self_globes: owner insert"
  on public.krampus_self_globes
  for insert to authenticated
  with check (user_id = auth.uid()::text);

-- Owners can delete their own globe (to move halls, delete then re-add).
drop policy if exists "krampus_self_globes: owner delete" on public.krampus_self_globes;
create policy "krampus_self_globes: owner delete"
  on public.krampus_self_globes
  for delete to authenticated
  using (user_id = auth.uid()::text);

-- The photo bucket: public, so a globe's photo loads for anyone in the hall.
insert into storage.buckets (id, name, public)
values ('krampus-globes', 'krampus-globes', true)
on conflict (id) do nothing;

-- Public read on the bucket's objects.
drop policy if exists "krampus-globes: public read" on storage.objects;
create policy "krampus-globes: public read"
  on storage.objects
  for select to public
  using (bucket_id = 'krampus-globes');

-- Intent made visible: no client ever writes to this bucket directly.
-- Uploads arrive only through service-role signed URLs (the API route);
-- a permissive policy with USING (false) grants no rows to anyone, and
-- the service role bypasses storage RLS entirely and is unaffected.
drop policy if exists "krampus-globes: no client writes" on storage.objects;
create policy "krampus-globes: no client writes"
  on storage.objects
  for insert to public
  with check (false);
drop policy if exists "krampus-globes: no client deletes" on storage.objects;
create policy "krampus-globes: no client deletes"
  on storage.objects
  for delete to public
  using (false);
