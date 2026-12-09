import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { loginOrgSchema } from '../validators/authValidators.js';

const router = Router();

router.post('/login', authRateLimiter, validateBody(loginOrgSchema), adminController.login);
router.post('/logout', adminController.logout);

router.use(authenticateAdmin);
router.get('/me', adminController.getMe);
router.get('/overview', adminController.getOverview);
router.get('/organizations', adminController.getOrganizations);
router.patch('/organizations/:id/status', adminController.setOrganizationActive);
router.get('/events', adminController.getEvents);
router.post('/events/:id/takedown', adminController.takeDownEvent);
router.post('/events/:id/restore', adminController.restoreEvent);

export default router;
