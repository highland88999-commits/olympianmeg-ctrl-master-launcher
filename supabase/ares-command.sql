-- ============================================================
-- ARES — command space task store (Merlin, 2026-11-30)
-- STAGED — NOT RUN. Needs Merlin's green light before executing.
-- Run this in the Supabase SQL editor (pjslctbyigtapvblbjao).
--
-- REVISION (round 3, Nov 30 ~19:55): "More if the task requires
-- it." Ten billion is the STANDING FORCE — the floor, not a cap.
-- When a task asks for more agents than its commander has free, the
-- force scales up to meet it. The `fleet_provisioned` column below
-- is the extra grown for the task beyond what was free (0 when the
-- standing pool covered it); `fleet` is what the task asked for.
-- The pool itself is a count, never ten billion rows. A task holds
-- its slice while it runs and releases it when it ends.
--
-- Why this exists: the command space (lib/ares/command.js +
-- app/api/ares/command/route.js + components/ares/CommandPanel.jsx)
-- lets the keeper direct his ARES agents — Sentinel, Phalanx,
-- Dreadnought, Hub — and every task ends done or needs, with a
-- needs-report when an agent lacks what the job requires. Tasks
-- need a durable home:
--
--   * ares_events is the WRONG table: its event_type CHECK allows
--     only 9 evidence values, and task rows are not evidence.
--   * Until this runs, the route answers { provisioned: false } on
--     GET and 503 on POST — honest, never silent, never a 500.
--   * The stored Supabase service key returns 401 live (known open
--     item, dashboard-side). Even after this SQL runs, writes depend
--     on that key working — the route surfaces it as
--     provisioned:false rather than pretending a task was stored.
--
-- PRIVACY RULE: no visitor data lives here. Tasks carry only the
-- keeper's direction, the agent, the kind, and the inputs he typed.
-- No IP addresses, raw or hashed, are ever written to this table.
-- ============================================================

create table if not exists public.ares_command_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_id text not null
    check (agent_id in ('sentinel', 'phalanx', 'dreadnought', 'hub')),
  direction text not null,
  kind text not null,
  inputs jsonb not null default '{}'::jsonb,
  fleet bigint not null default 1000000
    check (fleet >= 1),                 -- agents sent on the task
  fleet_provisioned bigint not null default 0
    check (fleet_provisioned >= 0),     -- extra grown for the task beyond what was free (round 3)
  status text not null default 'assigned'
    check (status in ('assigned', 'working', 'done', 'needs')),
  needs jsonb,                          -- the needs-report, when status = 'needs'
  result jsonb,                         -- the agent's answer, when status = 'done'
  created_by text not null default 'owner',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ares_command_tasks_created_idx
  on public.ares_command_tasks (created_at desc);
create index if not exists ares_command_tasks_status_idx
  on public.ares_command_tasks (status);
create index if not exists ares_command_tasks_agent_status_idx
  on public.ares_command_tasks (agent_id, status);

-- If the round-1 table already exists (created before the fleet
-- revision), this adds the column instead of failing:
alter table public.ares_command_tasks
  add column if not exists fleet bigint not null default 1000000
    check (fleet >= 1);

-- If the round-2 table already exists (created before the scaling
-- revision), this adds the provisioned column instead of failing:
alter table public.ares_command_tasks
  add column if not exists fleet_provisioned bigint not null default 0
    check (fleet_provisioned >= 0);

-- Service-role only, matching the house pattern in
-- supabase/ares.sql (RLS on, no direct access): the command route
-- uses serviceClient(), and no client ever reads this table directly.
alter table public.ares_command_tasks enable row level security;

create policy "ares_command_tasks: no direct access"
  on public.ares_command_tasks for all
  using (false)
  with check (false);

-- Sanity checks after running (expect: one row, no error):
--   select to_regclass('public.ares_command_tasks');
--   insert into public.ares_command_tasks (agent_id, direction, kind, inputs, fleet)
--     values ('sentinel', 'test direction', 'status', '{}'::jsonb, 1000000)
--     returning id, status, fleet;
--   delete from public.ares_command_tasks where direction = 'test direction';
