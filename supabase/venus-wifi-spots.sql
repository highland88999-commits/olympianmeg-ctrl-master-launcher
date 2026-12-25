-- supabase/venus-wifi-spots.sql — Merlin green-lit Dec 24 2026
-- ("Make sure it's hooked up to supabase for logging wifi hotspots
-- and their coordinates").
--
-- Verified live before writing this: the venus_wifi_spots table
-- already exists in project pjslctbyigtapvblbjao and holds real
-- logged spots, so this file is idempotent. It records the schema
-- in the repo, adds the GPS accuracy column the professional
-- logging round writes, and adds the indexes the map reads need.
-- Running it again changes nothing.
--
-- Access law: RLS on, no public policies. Direct access is
-- deny-all; every read and write flows through the Venus Wi-Fi
-- API routes with the service client, and contributor_id is
-- never selected back to the public.

begin;

create table if not exists public.venus_wifi_spots (
  id uuid primary key default gen_random_uuid(),
  ssid text not null,
  open_free boolean not null default true,
  lat double precision not null,
  lng double precision not null,
  note text,
  source text not null default 'manual',
  contributor_id uuid,
  confirmations integer not null default 1,
  first_seen timestamptz not null default now(),
  last_confirmed timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- GPS accuracy in metres at log time. The API writes it when the
-- device shares it and keeps working before this column exists.
alter table public.venus_wifi_spots
  add column if not exists accuracy_m double precision;

alter table public.venus_wifi_spots enable row level security;

create index if not exists venus_wifi_spots_last_confirmed_idx
  on public.venus_wifi_spots (last_confirmed desc);
create index if not exists venus_wifi_spots_lat_lng_idx
  on public.venus_wifi_spots (lat, lng);
create index if not exists venus_wifi_spots_ssid_lower_idx
  on public.venus_wifi_spots (lower(ssid));

commit;

-- Verification: table shape, RLS state, spot count.
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'venus_wifi_spots'
order by ordinal_position;
select relrowsecurity as rls_on from pg_class
where oid = 'public.venus_wifi_spots'::regclass;
select count(*) as spots_logged from public.venus_wifi_spots;
