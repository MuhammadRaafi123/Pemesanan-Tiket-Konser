-- Fill only missing event genres from the current artist lineup.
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
WHERE NULLIF(BTRIM(event.genre), '') IS NULL
  AND EXISTS (
      SELECT 1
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
