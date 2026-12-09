import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateOrg } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/authValidators.js';

const router = Router();

router.use(authenticateOrg);

router.get('/profile', authController.getProfile);
router.put(
  '/profile',
  uploadImage.single('logo'),
  validateBody(updateProfileSchema),
  authController.updateProfile
);

export default router;
