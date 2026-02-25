import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getWatchlist, addToWatchlist, updateWatchlistItem, removeFromWatchlist } from '../controllers/watchlist';

const router = Router();

router.use(authenticate);

router.get('/', getWatchlist);
router.post('/', addToWatchlist);
router.patch('/:id', updateWatchlistItem);
router.delete('/:id', removeFromWatchlist);

export default router;
