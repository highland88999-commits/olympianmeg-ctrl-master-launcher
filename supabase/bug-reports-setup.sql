-- supabase/bug-reports-setup.sql
-- STAGED Dec 16 2026 — DO NOT EXECUTE without Merlin's explicit green light.
--
-- Why: /admin/bug-reports showed "something went wrong". Root causes fixed
-- in code (single-account owner gate + apiGuard flattening every error).
-- One thing code cannot prove from here: whether public.bug_reports was
-- ever created in production (supabase/migrations/20261007_bug_reports.sql
-- also carries a do-not-execute header, and supabase/handshake-claims.sql
-- alters the table as if it exists). Until this runs, the API degrades
-- honestly: 503 code 'bug_reports_table_missing', no fake data, no fake
-- save on POST.
--
-- This file is idempotent and self-contained: one green-light run leaves
-- the table correct whether neither, one, or both earlier files ran.
-- It only creates/adds; it never drops data.

create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  page_url text not null default '',
  description text not null default '',
  steps text not null default '',
  user_agent text not null default '',
  viewport text not null default '',
  status text not null default 'open' check (status in ('open', 'in-progress', 'fixed', 'wont-fix')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Handshake claim tracking (from supabase/handshake-claims.sql).
alter table public.bug_reports
  add column if not exists claimed_by text,
  add column if not exists claimed_at timestamptz,
  add column if not exists ack_sent boolean default false;

create index if not exists bug_reports_status_idx on public.bug_reports (status);
create index if not exists bug_reports_created_idx on public.bug_reports (created_at desc);
create index if not exists idx_bug_reports_claimed on public.bug_reports (claimed_by) where claimed_by is null;

-- Keep updated_at honest.
create or replace function public.bug_reports_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists bug_reports_touch_trigger on public.bug_reports;
create trigger bug_reports_touch_trigger
  before update on public.bug_reports
  for each row execute function public.bug_reports_touch();

alter table public.bug_reports enable row level security;

-- Anyone (signed in or not) can file a report. The API route uses the
-- service-role client, so these policies mainly guard direct table access.
drop policy if exists bug_reports_insert_any on public.bug_reports;
create policy bug_reports_insert_any
  on public.bug_reports for insert
  with check (true);

-- Reads and updates stay server-side (service role). No public select/update.
drop policy if exists bug_reports_no_public_read on public.bug_reports;
create policy bug_reports_no_public_read
  on public.bug_reports for select
  using (false);
