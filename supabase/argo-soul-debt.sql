-- supabase/argo-soul-debt.sql — Argo soul debt (Merlin, Dec 24 2026:
-- "Lose 10 souls from your wallet/backpack. If you don't have
-- souls, you owe souls to Olympus ... this also introduces
-- negative balances to our eco system in a non costing, funny and
-- friendly way").
--
-- The soul ledger itself never goes negative (soul_apply refuses
-- debits past zero). The shortfall from an Argo fall is recorded
-- here as Olympus debt, so the player's effective balance
-- (souls - debt) can be negative. Debt costs nothing real, ever.
-- Idempotent: safe to re-run. Needs Merlin's SQL green light.

begin;

create table if not exists public.argo_soul_debts (
  user_id uuid primary key,
  debt integer not null default 0 check (debt >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.argo_soul_debt_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  amount integer not null,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

alter table public.argo_soul_debts enable row level security;
alter table public.argo_soul_debt_entries enable row level security;

create or replace function public.argo_soul_debt_add(
  p_user_id uuid,
  p_amount integer,
  p_idempotency_key text
) returns table (debt_after integer, was_duplicate boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted boolean;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'debt amount must be positive';
  end if;
  insert into public.argo_soul_debt_entries (user_id, amount, idempotency_key)
  values (p_user_id, p_amount, p_idempotency_key)
  on conflict (idempotency_key) do nothing;
  v_inserted := found;
  if v_inserted then
    insert into public.argo_soul_debts (user_id, debt)
    values (p_user_id, p_amount)
    on conflict (user_id) do update
      set debt = public.argo_soul_debts.debt + excluded.debt,
          updated_at = now();
  end if;
  return query
    select coalesce((select d.debt from public.argo_soul_debts d
                     where d.user_id = p_user_id), 0),
           not v_inserted;
end;
$$;

commit;

-- Verification: tables, RLS, function.
select relname, relrowsecurity as rls_on from pg_class
where oid in ('public.argo_soul_debts'::regclass,
              'public.argo_soul_debt_entries'::regclass);
select count(*) as debtors from public.argo_soul_debts;
