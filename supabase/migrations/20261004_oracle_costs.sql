-- supabase/migrations/20261004_oracle_costs.sql
-- ORACLE third-party cost declaration (Merlin, Dec 10, 2026 — PROGRAM COST RULE).
--
-- A paid program whose price doesn't cover its third-party cost of use is
-- denied. The request form collects the declaration; the review queue shows
-- it to Merlin at approve/build time. The columns land with the dashboard
-- SQL run; the request route stores the declaration best-effort, so a
-- request never fails because the columns are not there yet.
--
-- Foolproof: ADD COLUMN IF NOT EXISTS only; no DROP, no destructive ALTER,
-- no data touched. Safe to run twice.
alter table public.oracle_requests
  add column if not exists third_party_costs text not null default '';
alter table public.oracle_requests
  add column if not exists costs_variable boolean not null default false;
alter table public.oracle_requests
  add column if not exists costs_confirmed boolean not null default false;
