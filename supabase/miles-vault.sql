-- Miles' vault (planet) — Supabase schema.
--
-- Re-homed from supabase/babel.sql (Nov 28, 2026): the vault lives on
-- Miles' planet now, not in the Babel tower. Same table shape, same
-- RLS, same storage bucket — only the table name moved
-- (babel_vault_items -> miles_vault_items).
--
-- The storage bucket stays 'babel-vault': the encrypted photos
-- already live there, and renaming a bucket would strand them.
--
-- Run this in the Supabase SQL editor (it needs Merlin's green light
-- first — the SQL gate). On an existing deployment the DO block below
-- renames the old table/index in place, so no vault item is lost; on
-- a fresh install it is a no-op and the CREATE below builds the new
-- table. The RLS policies are dropped and recreated with the
-- miles_vault names either way.
--
-- Security model (unchanged): RLS ON, owner-only (the keeper gate in
-- app/api/miles-vault/gate/route.js is a second, server-side check,
-- and per-item passphrases are the real encryption). Supabase auth
-- users table must have the owner row. No client ever sees plaintext.

-- Rename the old table/index in place on existing deployments.
-- (Skipped on fresh installs, where the old table does not exist.)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'babel_vault_items'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'miles_vault_items'
  ) THEN
    ALTER TABLE public.babel_vault_items RENAME TO miles_vault_items;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'babel_vault_items_owner_created_idx'
  ) THEN
    ALTER INDEX public.babel_vault_items_owner_created_idx
      RENAME TO miles_vault_items_owner_created_idx;
  END IF;
END $$;

-- The vault table (fresh installs; a no-op after the rename above).
CREATE TABLE IF NOT EXISTS public.miles_vault_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('photo', 'note', 'credential')),
  name text NOT NULL,
  ciphertext text,
  iv text NOT NULL,
  salt text NOT NULL,
  mime_type text,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS: owner-only. The old babel_vault policies are dropped first so a
-- rename does not leave duplicate policies behind.
ALTER TABLE public.miles_vault_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "babel_vault owner select" ON public.miles_vault_items;
DROP POLICY IF EXISTS "babel_vault owner insert" ON public.miles_vault_items;
DROP POLICY IF EXISTS "babel_vault owner update" ON public.miles_vault_items;
DROP POLICY IF EXISTS "babel_vault owner delete" ON public.miles_vault_items;

DROP POLICY IF EXISTS "miles_vault owner select" ON public.miles_vault_items;
DROP POLICY IF EXISTS "miles_vault owner insert" ON public.miles_vault_items;
DROP POLICY IF EXISTS "miles_vault owner update" ON public.miles_vault_items;
DROP POLICY IF EXISTS "miles_vault owner delete" ON public.miles_vault_items;

CREATE POLICY "miles_vault owner select" ON public.miles_vault_items
  FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "miles_vault owner insert" ON public.miles_vault_items
  FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "miles_vault owner update" ON public.miles_vault_items
  FOR UPDATE USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "miles_vault owner delete" ON public.miles_vault_items
  FOR DELETE USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS miles_vault_items_owner_created_idx
  ON public.miles_vault_items (owner_id, created_at DESC);

-- Storage bucket for encrypted photos (kept name 'babel-vault' — see header).
INSERT INTO storage.buckets (id, name, public)
VALUES ('babel-vault', 'babel-vault', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "babel-vault owner read" ON storage.objects;
DROP POLICY IF EXISTS "babel-vault owner write" ON storage.objects;
DROP POLICY IF EXISTS "babel-vault owner delete" ON storage.objects;

CREATE POLICY "babel-vault owner read" ON storage.objects
  FOR SELECT USING (bucket_id = 'babel-vault' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "babel-vault owner write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'babel-vault' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "babel-vault owner delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'babel-vault' AND auth.uid()::text = (storage.foldername(name))[1]);
