ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS setlist JSONB NOT NULL DEFAULT '[]'::JSONB;

NOTIFY pgrst, 'reload schema';
