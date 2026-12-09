import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as registrationService from '../services/registrationService.js';

export const listRegistrations = asyncHandler(async (req, res) => {
  const result = await registrationService.listEventRegistrations(
    req.params.id,
    req.organizationId,
    req.query
  );
  return sendSuccess(res, 200, 'Participants retrieved.', result);
});

export const getRegistration = asyncHandler(async (req, res) => {
  const registration = await registrationService.getRegistrationDetails(
    req.params.id,
    req.params.registrationId,
    req.organizationId
  );
  return sendSuccess(res, 200, 'Participant details retrieved.', { registration });
});

export const exportRegistrations = asyncHandler(async (req, res) => {
  const { filename, csvContent } = await registrationService.exportEventRegistrationsCsv(
    req.params.id,
    req.organizationId,
    req.query
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csvContent);
});
