import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { getContentDetails } from '../services/tmdb';
import { cacheDel } from '../services/redis';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

// Upsert content from TMDB into local DB, return content UUID
const upsertContent = async (tmdbId: number, mediaType: 'movie' | 'tv'): Promise<string> => {
  const details = await getContentDetails(tmdbId, mediaType);

  const result = await query(
    `INSERT INTO content (tmdb_id, media_type, title, overview, poster_path, backdrop_path, release_date, vote_average, genres)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (tmdb_id) DO UPDATE SET
       title = EXCLUDED.title,
       vote_average = EXCLUDED.vote_average,
       genres = EXCLUDED.genres
     RETURNING id`,
    [
      details.id,
      mediaType,
      details.title || details.name,
      details.overview,
      details.poster_path,
      details.backdrop_path,
      details.release_date || details.first_air_date || null,
      details.vote_average,
      JSON.stringify(details.genres || []),
    ]
  );

  return result.rows[0].id as string;
};

export const getWatchlist = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status } = req.query;

    let sql = `
      SELECT w.id, w.status, w.rating, w.notes, w.added_at, w.updated_at,
             c.tmdb_id, c.media_type, c.title, c.poster_path, c.vote_average, c.genres, c.release_date
      FROM watchlist w
      JOIN content c ON c.id = w.content_id
      WHERE w.user_id = $1
    `;
    const params: unknown[] = [req.userId];

    if (status) {
      sql += ` AND w.status = $2`;
      params.push(status);
    }

    sql += ` ORDER BY w.updated_at DESC`;

    const result = await query(sql, params);
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
};

export const addToWatchlist = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { tmdb_id, media_type, status = 'want_to_watch' } = req.body;

    const contentId = await upsertContent(Number(tmdb_id), media_type);

    const result = await query(
      `INSERT INTO watchlist (user_id, content_id, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, content_id) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
       RETURNING *`,
      [req.userId, contentId, status]
    );

    // Invalidate recommendations cache
    await cacheDel(`recommendations:${req.userId}`);

    res.status(201).json({ item: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const updateWatchlistItem = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, rating, notes } = req.body;

    const result = await query(
      `UPDATE watchlist SET status = COALESCE($1, status), rating = COALESCE($2, rating),
       notes = COALESCE($3, notes), updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [status, rating, notes, id, req.userId]
    );

    if (result.rows.length === 0) throw new AppError(404, 'Watchlist item not found');

    await cacheDel(`recommendations:${req.userId}`);

    res.json({ item: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const removeFromWatchlist = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM watchlist WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );

    if (result.rows.length === 0) throw new AppError(404, 'Watchlist item not found');

    await cacheDel(`recommendations:${req.userId}`);

    res.json({ message: 'Removed from watchlist' });
  } catch (err) {
    next(err);
  }
};
