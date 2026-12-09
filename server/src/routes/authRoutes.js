import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateOrg } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { loginOrgSchema, registerOrgSchema } from '../validators/authValidators.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  uploadImage.single('logo'),
  validateBody(registerOrgSchema),
  authController.register
);
router.post('/login', authRateLimiter, validateBody(loginOrgSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticateOrg, authController.getMe);

export default router;
