import { query } from '../db/pool';
import { cacheGet, cacheSet, CACHE_TTL } from './redis';

interface Recommendation {
  tmdb_id: number;
  media_type: string;
  title: string;
  poster_path: string | null;
  vote_average: number;
  genres: { id: number; name: string }[];
  reason: string;
}

/**
 * Genre-based recommendation engine.
 * Looks at the user's watched content, finds the top genres,
 * then surfaces highly-rated unwatched content from those genres.
 */
export const getRecommendations = async (userId: string): Promise<Recommendation[]> => {
  const cacheKey = `recommendations:${userId}`;
  const cached = await cacheGet<Recommendation[]>(cacheKey);
  if (cached) return cached;

  // Get the user's top genres from watched content
  const topGenresResult = await query(
    `SELECT genre->>'name' as genre_name, COUNT(*) as cnt
     FROM watchlist w
     JOIN content c ON c.id = w.content_id
     CROSS JOIN LATERAL jsonb_array_elements(c.genres) as genre
     WHERE w.user_id = $1 AND w.status = 'watched'
     GROUP BY genre_name
     ORDER BY cnt DESC
     LIMIT 3`,
    [userId]
  );

  if (topGenresResult.rows.length === 0) return [];

  const topGenres = topGenresResult.rows.map((r) => r.genre_name as string);

  // Find highly-rated content in those genres that the user hasn't added
  const recsResult = await query(
    `SELECT c.tmdb_id, c.media_type, c.title, c.poster_path, c.vote_average, c.genres,
            genre->>'name' as matched_genre
     FROM content c
     CROSS JOIN LATERAL jsonb_array_elements(c.genres) as genre
     WHERE genre->>'name' = ANY($1::text[])
       AND c.id NOT IN (
         SELECT content_id FROM watchlist WHERE user_id = $2
       )
       AND c.vote_average >= 7.0
     ORDER BY c.vote_average DESC
     LIMIT 12`,
    [topGenres, userId]
  );

  const seen = new Set<number>();
  const recommendations: Recommendation[] = [];

  for (const row of recsResult.rows) {
    if (!seen.has(row.tmdb_id)) {
      seen.add(row.tmdb_id);
      recommendations.push({
        tmdb_id: row.tmdb_id,
        media_type: row.media_type,
        title: row.title,
        poster_path: row.poster_path,
        vote_average: row.vote_average,
        genres: row.genres,
        reason: `Because you enjoy ${row.matched_genre}`,
      });
    }
  }

  await cacheSet(cacheKey, recommendations, CACHE_TTL.RECOMMENDATIONS);
  return recommendations;
};
