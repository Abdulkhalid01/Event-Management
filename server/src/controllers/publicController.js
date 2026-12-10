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

export const getPublicTicket = asyncHandler(async (req, res) => {
  const ticket = await registrationService.getPublicRegistrationTicket(
    req.params.slug,
    req.params.registrationId
  );
  return sendSuccess(res, 200, 'Ticket details retrieved.', { registration: ticket });
});

export const verifyTicket = asyncHandler(async (req, res) => {
  const result = await registrationService.verifyPublicTicket({
    registrationId: req.params.registrationId || req.body?.registrationId,
    eventSlug: req.query?.event || req.body?.eventSlug,
    qrData: req.body?.qrData,
  });
  return sendSuccess(res, 200, result.reason, result);
});
