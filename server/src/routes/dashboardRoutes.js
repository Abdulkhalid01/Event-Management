import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateOrg } from '../middleware/auth.js';

const router = Router();

router.use(authenticateOrg);
router.get('/stats', authController.getDashboardStats);

export default router;
