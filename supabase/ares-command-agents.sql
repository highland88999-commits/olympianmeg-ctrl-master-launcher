-- supabase/ares-command-agents.sql — STAGED — NOT RUN.
-- ROUND 5 (Merlin, Nov 30, 2026 ~22:35): "All these agent types minus
-- guardrail" — the command space gains seven directable agents
-- (Orchestrator, Planner, Research, Coder, Computer-Use, Communicator,
-- Critic) alongside the four commanders. The live table
-- public.ares_command_tasks constrains agent_id to
-- ('sentinel','phalanx','dreadnought','hub') (see
-- supabase/ares-command.sql, lines 38-39). A task assigned to one of
-- the seven new agents would violate that check on insert — so this
-- file widens the check to all eleven directable agent ids.
--
-- RUN THIS ONLY ON MERLIN'S GREEN LIGHT, in the Supabase SQL Editor
-- for project pjslctbyigtapvblbjao, signed in as olympiannexus@gmail.com.
-- It changes one check constraint and nothing else: no new table, no
-- column, no row, no policy change. The memory notes reuse the
-- existing table (kind = 'memory-note', status = 'done'); the route
-- counts tasks excluding that kind, so notes never pollute the count.
--
-- The DO block drops whatever agent_id check constraint exists now,
-- by name from the catalog, instead of assuming its name — so it is
-- safe to run once against the live table as it stands.

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.ares_command_tasks'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%agent_id%'
  loop
    execute format('alter table public.ares_command_tasks drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.ares_command_tasks
  add constraint ares_command_tasks_agent_id_check
  check (agent_id in (
    'sentinel', 'phalanx', 'dreadnought', 'hub',
    'orchestrator', 'planner', 'research', 'coder',
    'computer-use', 'communicator', 'critic'
  ));

-- Sanity checks (commented out — run by hand after the alter, do not
-- leave them in an automated run):
-- select conname, pg_get_constraintdef(oid)
--   from pg_constraint
--   where conrelid = 'public.ares_command_tasks'::regclass
--     and contype = 'c';
-- The row above should show ares_command_tasks_agent_id_check with
-- all eleven ids. No Guardrail id exists anywhere in this file.
