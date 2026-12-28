-- supabase/medusa-gaze-uses.sql — Medusa GAZE account limit
-- (Merlin, Dec 28 2026, SQL approved by Merlin; parent runs it).
-- Law: 10 gaze uses per rolling 10 minutes, PER ACCOUNT — not
-- just per device. Firing is a use, hit or miss. Each use frees
-- its slot 10 minutes after it was spent (rolling window, never
-- a fixed clock reset). Numbers mirror lib/combat/medusa-gaze.js
-- (GAZE_MAX_USES = 10, GAZE_WINDOW_MS = 10 min).
--
-- How it is enforced: the client asks POST /api/combat/medusa-gaze
-- with its Supabase bearer token; the route verifies the token
-- (getUserFromRequest) and calls spend_medusa_gaze(user_id)
-- through the service role. That function takes a per-account
-- advisory lock, counts the rolling window, and inserts the use
-- only if a slot is free — so two devices (or two taps racing)
-- can never both take the last slot. Signed out / offline / SQL
-- not run yet: the client falls back to the device-local window
-- and the orb says so honestly ("this device only").
--
-- RLS: a signed-in user may READ only their own rows. There is
-- deliberately NO insert/update/delete policy for anon or
-- authenticated — only the service role (the API route) writes,
-- so a client can never delete its own uses to refill the gaze
-- or mint/backdate rows. Same shape as supabase/medusa.sql.
--
-- Safe to re-run: every statement is idempotent.

create table if not exists public.medusa_gaze_uses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  used_at timestamptz not null default now()
);

-- The rolling-window count reads (user_id, used_at) only.
create index if not exists medusa_gaze_uses_user_used_idx
  on public.medusa_gaze_uses (user_id, used_at desc);

alter table public.medusa_gaze_uses enable row level security;

-- Own rows only, read-only for the account holder.
drop policy if exists "medusa_gaze_uses owner read"
  on public.medusa_gaze_uses;
create policy "medusa_gaze_uses owner read"
  on public.medusa_gaze_uses
  for select
  using (auth.uid() = user_id);

-- No insert / update / delete policies for anon or authenticated:
-- writes are service-role only (POST /api/combat/medusa-gaze via
-- spend_medusa_gaze below). A client cannot refill its own gaze.

-- Atomic spend: lock per account, count the rolling 10-minute
-- window, insert only if under the 10-use cap. Returns one row:
-- ok (a use was spent), used / remaining in the window AFTER the
-- decision, retry_in_ms (0 while a slot is free; at the cap, ms
-- until the oldest use leaves the window), oldest_used_at.
create or replace function public.spend_medusa_gaze(p_user_id uuid)
returns table (
  ok boolean,
  used integer,
  remaining integer,
  retry_in_ms bigint,
  oldest_used_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_window interval := interval '10 minutes';
  v_max integer := 10;
  v_used integer;
  v_oldest timestamptz;
begin
  if p_user_id is null then
    raise exception 'spend_medusa_gaze: user id required';
  end if;

  -- Serialize spends for THIS account only; other accounts and
  -- other features never wait on this lock. Released at commit.
  perform pg_advisory_xact_lock(
    hashtextextended('medusa_gaze:' || p_user_id::text, 0));

  select count(*)::integer, min(u.used_at)
    into v_used, v_oldest
    from public.medusa_gaze_uses u
   where u.user_id = p_user_id
     and u.used_at > v_now - v_window
     and u.used_at <= v_now;

  if v_used >= v_max then
    return query select
      false,
      v_used,
      0,
      greatest(0,
        floor(extract(epoch from (v_oldest + v_window - v_now)) * 1000)::bigint),
      v_oldest;
    return;
  end if;

  insert into public.medusa_gaze_uses (user_id, used_at)
  values (p_user_id, v_now);

  -- Oldest in window after the insert (for an honest retry time
  -- when this spend took the last slot).
  select min(u.used_at) into v_oldest
    from public.medusa_gaze_uses u
   where u.user_id = p_user_id
     and u.used_at > v_now - v_window
     and u.used_at <= v_now;

  return query select
    true,
    v_used + 1,
    v_max - (v_used + 1),
    case
      when v_used + 1 >= v_max
        then greatest(0,
          floor(extract(epoch from (v_oldest + v_window - v_now)) * 1000)::bigint)
      else 0::bigint
    end,
    v_oldest;
end;
$$;

-- Only the service role may spend. The route has already verified
-- the bearer token and passes that verified user id; a signed-in
-- client calling the RPC directly could otherwise spend (or probe)
-- another account's gaze.
revoke all on function public.spend_medusa_gaze(uuid) from public;
revoke all on function public.spend_medusa_gaze(uuid) from anon;
revoke all on function public.spend_medusa_gaze(uuid) from authenticated;
grant execute on function public.spend_medusa_gaze(uuid) to service_role;

-- ============================================================================
-- VERIFY (run after the above; read-only):
--
-- 1) Table + RLS + index + policy:
--   select relname, relrowsecurity from pg_class
--    where relname = 'medusa_gaze_uses';              -- expect t
--   select indexname from pg_indexes
--    where tablename = 'medusa_gaze_uses';
--   select policyname, cmd from pg_policies
--    where tablename = 'medusa_gaze_uses';            -- owner read / SELECT only
--
-- 2) Function exists and only service_role can execute it:
--   select proname, prosecdef from pg_proc
--    where proname = 'spend_medusa_gaze';             -- expect t
--   select has_function_privilege('authenticated',
--     'public.spend_medusa_gaze(uuid)', 'execute');   -- expect f
--   select has_function_privilege('service_role',
--     'public.spend_medusa_gaze(uuid)', 'execute');   -- expect t
--
-- 3) Row count (starts at 0; grows only via the API route):
--   select count(*) from public.medusa_gaze_uses;
-- ============================================================================
