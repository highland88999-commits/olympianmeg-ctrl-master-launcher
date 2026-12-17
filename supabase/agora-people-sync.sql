-- supabase/agora-people-sync.sql — STAGED Dec 16 2026, run ONLY on
-- Merlin's green light. Idempotent. A read view syncing the account
-- profile (public.profiles) with the Agora profile for People/View
-- profile. The app already merges client-side; this makes it one
-- query server-side later. No data changes.
create or replace view public.agora_people as
select
  coalesce(a.user_id, p.user_id) as user_id,
  coalesce(nullif(trim(a.display_name), ''), nullif(trim(p.display_name), ''), p.username) as display_name,
  p.username,
  coalesce(nullif(trim(a.bio), ''), p.bio, '') as bio,
  p.avatar_url,
  p.cover_url,
  coalesce(a.updated_at, p.updated_at) as updated_at
from public.profiles p
full outer join public.agora_profiles a on a.user_id = p.user_id
where p.type = 'personal' or p.type is null;
grant select on public.agora_people to anon, authenticated;
