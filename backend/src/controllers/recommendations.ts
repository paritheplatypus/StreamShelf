import { Response, NextFunction } from 'express';
import { getRecommendations } from '../services/recommendations';
import { AuthRequest } from '../middleware/auth';

export const recommendations = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const recs = await getRecommendations(req.userId!);
    res.json({ recommendations: recs });
  } catch (err) {
    next(err);
  }
};
