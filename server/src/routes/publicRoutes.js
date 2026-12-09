import { Router } from 'express';
import * as publicController from '../controllers/publicController.js';
import { publicRegistrationRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/events/:slug', publicController.getPublicEvent);
router.post(
  '/events/:slug/register',
  publicRegistrationRateLimiter,
  publicController.registerForEvent
);

export default router;
