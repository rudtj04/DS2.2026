-- PaperAgent manual review support
-- Adds only the columns used by the manual-edit API.
-- Back up the database before applying schema changes.

ALTER TABLE public.papers
  ADD COLUMN IF NOT EXISTS manual_fields jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.papers
  ADD COLUMN IF NOT EXISTS manual_updated_at timestamptz;
