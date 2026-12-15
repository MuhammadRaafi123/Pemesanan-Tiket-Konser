ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS favorite_genre VARCHAR(100);
