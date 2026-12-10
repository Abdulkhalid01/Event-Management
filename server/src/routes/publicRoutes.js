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
router.get('/events/:slug/registrations/:registrationId', publicController.getPublicTicket);
router.get('/tickets/:registrationId/verify', publicController.verifyTicket);
router.post('/tickets/verify', publicController.verifyTicket);

export default router;
