-- Event writes are validated by the Express admin route and executed using the
-- backend service role. Run the function as its owner so table RLS does not
-- reject the atomic event + lineup write.
ALTER FUNCTION public.save_event_with_performances(
    BIGINT,
    TEXT,
    TEXT,
    TEXT,
    TIMESTAMPTZ,
    VARCHAR,
    TEXT,
    JSONB
) SECURITY DEFINER;

ALTER FUNCTION public.save_event_with_performances(
    BIGINT,
    TEXT,
    TEXT,
    TEXT,
    TIMESTAMPTZ,
    VARCHAR,
    TEXT,
    JSONB
) SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.save_event_with_performances(
    BIGINT,
    TEXT,
    TEXT,
    TEXT,
    TIMESTAMPTZ,
    VARCHAR,
    TEXT,
    JSONB
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.save_event_with_performances(
    BIGINT,
    TEXT,
    TEXT,
    TEXT,
    TIMESTAMPTZ,
    VARCHAR,
    TEXT,
    JSONB
) TO service_role;

NOTIFY pgrst, 'reload schema';
