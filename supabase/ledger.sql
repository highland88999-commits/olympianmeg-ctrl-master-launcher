-- supabase/ledger.sql
-- UNIFIED LEDGER — one append-only table for every money movement on
-- Olympus (Merlin, Dec 10, 2026).
--
-- WHY: money currently lives in a dozen per-product rows/tables
-- (wallet_transactions, wallet_credit_transactions, aether_ledger,
-- soul_ledger, gold_ledger, gallery_ledger, art_orders, creator_sales,
-- aff_commissions, store_orders, hermes_links, ...). No single place
-- can answer "did Stripe and Supabase agree?" or "what is Olympus's
-- profit, and what is the 50% user pot?". This table is that place.
-- It does NOT replace the per-product tables — webhooks keep writing
-- those exactly as today, and ALSO append one row here per movement.
-- The coordinator wires the helper (lib/ledger/write.js appendLedger)
-- into each paid webhook path afterwards; this file only creates the
-- table, so it is safe to run before any webhook is wired.
--
-- MONEY RULES (settled Dec 10, 2026 — do not change amounts here):
--   * Platform fee is a FLAT $1.00 PER TRANSACTION (creator $4 /
--     Olympus $1 on a $5 charge). It lands in platform_fee_cents.
--   * Mall: $2/year per store, no store cap (Hermes listing fee).
--   * Profit rule: 50% of company profit -> "user pot", 50% -> "Olympus
--     and its interests" (its own pool, so a salary / real-world
--     establishments can be drawn from it later — NO payroll now).
--   * Stripe-fee treatment is OPEN (awaiting Merlin's word): the code
--     today puts the card fee on the creator's share, so
--     olympus_cost_cents stays 0 until he rules otherwise. Do NOT fill
--     it in from an assumption.
--   * Wallet lock law: this ledger never moves money between accounts.
--     It only RECORDS movements. A row's user_id is the account the
--     movement belongs to; nothing here authorizes a transfer.
--
-- FOOLPROOF (Merlin, Dec 10, 2026): every statement is idempotent and
-- safe to run twice. CREATE TABLE / INDEX IF NOT EXISTS, guarded DO
-- blocks for constraints, ADD COLUMN IF NOT EXISTS. NO DROP TABLE, NO
-- DROP COLUMN, NO destructive ALTER, NO statement that can lose user
-- data. Run in the Supabase dashboard SQL Editor after Merlin's SQL
-- green light; verify the table + unique constraint exist afterwards.
--
-- APPEND-ONLY: there are NO update/delete RLS policies, and a trigger
-- raises on any UPDATE or DELETE. Corrections are NEW rows with
-- kind='refund' and reverses_reference pointing at the original row's
-- processor_reference — never an edit of the original.
--
-- Amounts are whole integer cents, always >= 0 (CHECK constraints).
-- A reversal is a new positive-amount 'refund' row, never a negative.

-- ---------------------------------------------------------------- table
create table if not exists public.unified_ledger (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Account the movement belongs to. NULL for platform-level rows
  -- (e.g. a standalone cost) and guest sales with no user id. No FK:
  -- guest checkouts and platform rows must never fail an insert.
  user_id uuid,
  -- Product/surface: art, store, wallet, hermes, oracle, gallery,
  -- fortress, trifold, persymphony, world-engine, creator,
  -- greeting-globes, luge, olympus, persephone, auction, billboard, ...
  surface text not null default '',
  -- kind: payment (Stripe money in) | credit (wallet credit to a user)
  --   | debit (wallet debit) | payout (money sent out on a rail)
  --   | refund (reversing row) | cost (standalone real cost)
  --   | fee (standalone platform income) | adjustment (manual correction)
  kind text not null
    check (kind in ('payment', 'credit', 'debit', 'payout', 'refund', 'cost', 'fee', 'adjustment')),
  gross_cents int not null default 0 check (gross_cents >= 0),
  stripe_fee_cents int not null default 0 check (stripe_fee_cents >= 0),
  platform_fee_cents int not null default 0 check (platform_fee_cents >= 0),
  seller_net_cents int not null default 0 check (seller_net_cents >= 0),
  printful_cost_cents int not null default 0 check (printful_cost_cents >= 0),
  -- Real costs Olympus itself bears on this movement (0 until Merlin
  -- rules the Stripe-fee treatment; see header). Never an assumption.
  olympus_cost_cents int not null default 0 check (olympus_cost_cents >= 0),
  currency text not null default 'cad',
  processor text not null default 'stripe',
  -- Idempotency key: the processor's reference for this event
  -- (checkout session id, charge id, invoice id, transfer id, ...).
  processor_reference text not null,
  -- For kind='refund': the processor_reference of the row being reversed.
  reverses_reference text,
  status text not null default 'settled'
    check (status in ('pending', 'settled', 'reversed', 'failed')),
  meta jsonb not null default '{}'::jsonb
);

-- Guarded adds: if the table already existed from an earlier partial
-- run without a column, the column lands without touching any rows.
alter table public.unified_ledger add column if not exists olympus_cost_cents int not null default 0 check (olympus_cost_cents >= 0);
alter table public.unified_ledger add column if not exists reverses_reference text;
alter table public.unified_ledger add column if not exists meta jsonb not null default '{}'::jsonb;

-- ------------------------------------------------- idempotency (unique)
-- One row per event per kind, forever. A redelivered webhook that
-- re-inserts the same (processor, processor_reference, kind) conflicts
-- and lands as a duplicate (ON CONFLICT DO NOTHING / 23505), never as
-- a second movement.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.unified_ledger'::regclass
      and conname = 'unified_ledger_processor_ref_kind_key'
  ) then
    alter table public.unified_ledger
      add constraint unified_ledger_processor_ref_kind_key
      unique (processor, processor_reference, kind);
  end if;
end $$;

-- ---------------------------------------------------------------- indexes
create index if not exists unified_ledger_user_time_idx
  on public.unified_ledger (user_id, created_at desc);
create index if not exists unified_ledger_surface_time_idx
  on public.unified_ledger (surface, created_at desc);
create index if not exists unified_ledger_processor_ref_idx
  on public.unified_ledger (processor, processor_reference);
create index if not exists unified_ledger_kind_time_idx
  on public.unified_ledger (kind, created_at desc);

-- -------------------------------------------------------------------- RLS
-- Same pattern as gold/aether/gallery ledgers: users read ONLY their own
-- rows; NO insert/update/delete policies exist on purpose — all writes
-- go through the service-role key from server API routes / webhooks.
alter table public.unified_ledger enable row level security;

drop policy if exists unified_ledger_owner_read on public.unified_ledger;
create policy unified_ledger_owner_read
  on public.unified_ledger for select
  using (auth.uid() = user_id);

-- ------------------------------------------------------- append-only guard
-- The trigger is the second lock on append-only (the first is the
-- absence of update/delete policies): any UPDATE or DELETE raises
-- instead of rewriting history. Corrections are new 'refund' rows.
create or replace function public.unified_ledger_no_mutate()
returns trigger language plpgsql as $$
begin
  raise exception 'unified_ledger is append-only: corrections are new refund rows, never updates or deletes';
end $$;

drop trigger if exists unified_ledger_no_update on public.unified_ledger;
create trigger unified_ledger_no_update
  before update on public.unified_ledger
  for each row execute function public.unified_ledger_no_mutate();

drop trigger if exists unified_ledger_no_delete on public.unified_ledger;
create trigger unified_ledger_no_delete
  before delete on public.unified_ledger
  for each row execute function public.unified_ledger_no_mutate();

-- ------------------------------------------------------------------- views
-- Profit + pools, computed straight from the rows (no separate balances
-- table to drift). Mirrors lib/ledger/pools.js computePools exactly:
--   revenue = platform fees + standalone 'fee' income - refunded fees
--   costs   = olympus-borne costs + standalone 'cost' rows
--   profit  = revenue - costs
--   user_pot     = floor(profit / 2) when profit > 0, else 0
--   olympus_pool = profit - user_pot (the Olympus half, tracked as its
--     OWN pool so a salary / establishments can draw from it later)
-- A future query reads one row: select * from public.unified_ledger_profit;
create or replace view public.unified_ledger_profit as
select
  coalesce(sum(
    case when kind = 'refund' then -platform_fee_cents
         else platform_fee_cents + (case when kind = 'fee' then gross_cents else 0 end)
    end), 0)::bigint as revenue_cents,
  coalesce(sum(
    olympus_cost_cents + (case when kind = 'cost' then gross_cents else 0 end)
  ), 0)::bigint as costs_cents,
  coalesce(sum(
    case when kind = 'refund' then -platform_fee_cents
         else platform_fee_cents + (case when kind = 'fee' then gross_cents else 0 end)
    end)
    - sum(olympus_cost_cents + (case when kind = 'cost' then gross_cents else 0 end))
  , 0)::bigint as profit_cents,
  greatest(0, floor(coalesce(sum(
    case when kind = 'refund' then -platform_fee_cents
         else platform_fee_cents + (case when kind = 'fee' then gross_cents else 0 end)
    end)
    - sum(olympus_cost_cents + (case when kind = 'cost' then gross_cents else 0 end))
  , 0) / 2))::bigint as user_pot_cents,
  (coalesce(sum(
    case when kind = 'refund' then -platform_fee_cents
         else platform_fee_cents + (case when kind = 'fee' then gross_cents else 0 end)
    end)
    - sum(olympus_cost_cents + (case when kind = 'cost' then gross_cents else 0 end))
  , 0)
  - greatest(0, floor(coalesce(sum(
    case when kind = 'refund' then -platform_fee_cents
         else platform_fee_cents + (case when kind = 'fee' then gross_cents else 0 end)
    end)
    - sum(olympus_cost_cents + (case when kind = 'cost' then gross_cents else 0 end))
  , 0) / 2)))::bigint as olympus_pool_cents
from public.unified_ledger;

-- Per-surface revenue, for the admin view: what each surface earned
-- Olympus in platform fees (refunds already netted out).
create or replace view public.unified_ledger_by_surface as
select
  surface,
  count(*)::bigint as movements,
  coalesce(sum(case when kind = 'refund' then -platform_fee_cents else platform_fee_cents end), 0)::bigint as platform_fee_cents,
  coalesce(sum(gross_cents), 0)::bigint as gross_cents,
  coalesce(sum(stripe_fee_cents), 0)::bigint as stripe_fee_cents,
  coalesce(sum(seller_net_cents), 0)::bigint as seller_net_cents
from public.unified_ledger
group by surface
order by platform_fee_cents desc;
