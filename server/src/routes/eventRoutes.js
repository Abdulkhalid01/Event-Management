import { Router } from 'express';
import * as eventController from '../controllers/eventController.js';
import * as registrationController from '../controllers/registrationController.js';
import { authenticateOrg } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import {
  createOrUpdateEventSchema,
  landingPageSchema,
  registrationFormSchemaValidator,
  ticketsUpdateSchema,
} from '../validators/eventValidators.js';

const router = Router();

router.use(authenticateOrg);

const eventMediaUpload = uploadImage.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
  { name: 'photos', maxCount: 8 },
]);

router.post('/upload', uploadImage.single('image'), eventController.uploadAsset);
router.delete('/media', eventController.deleteAsset);

router.post('/', eventMediaUpload, validateBody(createOrUpdateEventSchema), eventController.createEvent);
router.get('/', eventController.listEvents);
router.get('/:id', eventController.getEvent);
router.put('/:id', eventMediaUpload, validateBody(createOrUpdateEventSchema), eventController.updateEvent);
router.delete('/:id', eventController.deleteEvent);

router.put('/:id/landing-page', validateBody(landingPageSchema), eventController.updateLandingPage);
router.put(
  '/:id/registration-form',
  validateBody(registrationFormSchemaValidator),
  eventController.updateRegistrationForm
);
router.put('/:id/tickets', validateBody(ticketsUpdateSchema), eventController.updateTickets);

router.post('/:id/publish', eventController.publishEvent);
router.post('/:id/unpublish', eventController.unpublishEvent);
router.post('/:id/cancel', eventController.cancelEvent);
router.post('/:id/close-registrations', eventController.closeRegistrations);
router.post('/:id/reopen-registrations', eventController.reopenRegistrations);

router.get('/:id/stats', eventController.getEventStats);

// Participant management (export must precede :registrationId)
router.get('/:id/registrations/export', registrationController.exportRegistrations);
router.get('/:id/registrations', registrationController.listRegistrations);
router.get('/:id/registrations/:registrationId', registrationController.getRegistration);

export default router;
