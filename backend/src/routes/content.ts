import { Router } from 'express';
import { search, trending, details } from '../controllers/content';

const router = Router();

router.get('/search', search);
router.get('/trending', trending);
router.get('/:mediaType/:tmdbId', details);

export default router;
