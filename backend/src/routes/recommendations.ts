import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { recommendations } from '../controllers/recommendations';

const router = Router();

router.get('/', authenticate, recommendations);

export default router;
