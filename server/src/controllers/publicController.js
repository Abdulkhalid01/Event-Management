import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as registrationService from '../services/registrationService.js';

export const getPublicEvent = asyncHandler(async (req, res) => {
  const event = await registrationService.getPublicEventBySlug(req.params.slug);
  return sendSuccess(res, 200, 'Public event retrieved.', { event });
});

export const registerForEvent = asyncHandler(async (req, res) => {
  const result = await registrationService.registerParticipantForEvent(req.params.slug, req.body);
  return sendSuccess(res, 201, 'Registration confirmed successfully.', result);
});
