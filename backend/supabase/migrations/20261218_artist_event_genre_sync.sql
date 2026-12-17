ALTER TABLE public.artists
    ADD COLUMN IF NOT EXISTS genre VARCHAR(100);

-- Fill event genres from their lineup wherever an artist genre is available.
UPDATE public.events AS event
SET genre = (
    SELECT string_agg(DISTINCT artist.genre, ' / ' ORDER BY artist.genre) AS genre
    FROM (
        SELECT event.artist_id AS artist_id
        UNION
        SELECT performance.artist_id
        FROM public.event_performances AS performance
        WHERE performance.event_id = event.id
    ) AS lineup_artist
    JOIN public.artists AS artist ON artist.id = lineup_artist.artist_id
    WHERE NULLIF(BTRIM(artist.genre), '') IS NOT NULL
)
WHERE event.genre IS NULL
  AND EXISTS (
      SELECT artist.id
      FROM (
          SELECT event.artist_id AS artist_id
          UNION
          SELECT performance.artist_id
          FROM public.event_performances AS performance
          WHERE performance.event_id = event.id
      ) AS lineup_artist
      JOIN public.artists AS artist ON artist.id = lineup_artist.artist_id
      WHERE NULLIF(BTRIM(artist.genre), '') IS NOT NULL
  );

CREATE OR REPLACE FUNCTION public.sync_event_genres_for_artist()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.events AS event
    SET genre = (
        SELECT string_agg(DISTINCT BTRIM(artist.genre), ' / ' ORDER BY BTRIM(artist.genre))
        FROM (
            SELECT event.artist_id AS artist_id
            UNION
            SELECT performance.artist_id
            FROM public.event_performances AS performance
            WHERE performance.event_id = event.id
        ) AS lineup_artist
        JOIN public.artists AS artist ON artist.id = lineup_artist.artist_id
        WHERE NULLIF(BTRIM(artist.genre), '') IS NOT NULL
    )
    WHERE event.artist_id = NEW.id
       OR EXISTS (
            SELECT 1
            FROM public.event_performances AS performance
            WHERE performance.event_id = event.id
              AND performance.artist_id = NEW.id
       );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_event_genres_after_artist_change ON public.artists;
CREATE TRIGGER sync_event_genres_after_artist_change
AFTER INSERT OR UPDATE OF genre ON public.artists
FOR EACH ROW
EXECUTE FUNCTION public.sync_event_genres_for_artist();
