import { Request, Response, NextFunction } from 'express';
import { searchContent, getTrending, getContentDetails } from '../services/tmdb';
import { AppError } from '../middleware/errorHandler';

export const search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const q = req.query.q as string;
    const page = Number(req.query.page) || 1;

    if (!q || q.trim().length === 0) {
      throw new AppError(400, 'Search query is required');
    }

    const results = await searchContent(q.trim(), page);
    res.json(results);
  } catch (err) {
    next(err);
  }
};

export const trending = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const results = await getTrending();
    res.json(results);
  } catch (err) {
    next(err);
  }
};

export const details = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { tmdbId, mediaType } = req.params;
    if (mediaType !== 'movie' && mediaType !== 'tv') {
      throw new AppError(400, 'mediaType must be "movie" or "tv"');
    }
    const data = await getContentDetails(Number(tmdbId), mediaType);
    res.json(data);
  } catch (err) {
    next(err);
  }
};
