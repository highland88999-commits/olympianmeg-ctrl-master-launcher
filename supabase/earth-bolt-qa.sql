-- ============================================================
-- Bolt — Q&A log (Merlin, 2026-11-30)
-- STAGED — NOT RUN. Needs Merlin's green light before executing.
-- Run this in the Supabase SQL editor (pjslctbyigtapvblbjao).
--
-- Why this exists: Bolt (app/earth-bolt) answers questions through
-- Gemini (app/api/earth-bolt/ask/route.js). The route logs each
-- question + answer here, best-effort, through the service-role
-- client — until this runs, the route still answers and reports
-- logged: false instead of failing.
--
-- PRIVACY RULE: rows carry only the signed-in user's id, the
-- question they typed, and Bolt's answer. No IP addresses, raw or
-- hashed, are ever written to this table.
-- ============================================================

create table if not exists public.earth_bolt_qa (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  question text not null,
  answer text,
  created_at timestamptz not null default now()
);
create index if not exists earth_bolt_qa_created_idx
  on public.earth_bolt_qa (created_at desc);
create index if not exists earth_bolt_qa_user_idx
  on public.earth_bolt_qa (user_id);

-- Service-role only, matching the house pattern in
-- supabase/ares-command.sql (RLS on, no direct access): the ask
-- route uses the service-role admin client, and no client ever
-- reads this table directly.
alter table public.earth_bolt_qa enable row level security;

create policy "earth_bolt_qa: no direct access"
  on public.earth_bolt_qa for all
  to authenticated, anon
  using (false)
  with check (false);
