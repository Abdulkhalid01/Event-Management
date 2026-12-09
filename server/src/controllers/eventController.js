import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as eventService from '../services/eventService.js';

function extractEventFiles(files = {}) {
  const result = {};
  if (files?.banner?.[0]) {
    result.bannerUrl = `/uploads/${files.banner[0].filename}`;
  }
  if (files?.logo?.[0]) {
    result.logoUrl = `/uploads/${files.logo[0].filename}`;
  }
  return result;
}

export const createEvent = asyncHandler(async (req, res) => {
  const files = extractEventFiles(req.files);
  const event = await eventService.createEvent(req.organizationId, req.validatedBody, files);
  return sendSuccess(res, 201, 'Event created successfully.', { event });
});

export const listEvents = asyncHandler(async (req, res) => {
  const events = await eventService.listOrganizationEvents(req.organizationId, req.query);
  return sendSuccess(res, 200, 'Events retrieved successfully.', { events });
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await eventService.getOwnedEventOrThrow(req.params.id, req.organizationId);
  return sendSuccess(res, 200, 'Event retrieved successfully.', { event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const files = extractEventFiles(req.files);
  const event = await eventService.updateEventDetails(
    req.params.id,
    req.organizationId,
    req.validatedBody,
    files
  );
  return sendSuccess(res, 200, 'Event updated successfully.', { event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventService.deleteEvent(req.params.id, req.organizationId);
  return sendSuccess(res, 200, 'Event deleted successfully.', result);
});

export const uploadAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No image file provided.');
  }
  return sendSuccess(res, 201, 'Image uploaded successfully.', {
    url: `/uploads/${req.file.filename}`,
  });
});

export const updateLandingPage = asyncHandler(async (req, res) => {
  const event = await eventService.updateLandingPage(
    req.params.id,
    req.organizationId,
    req.validatedBody
  );
  return sendSuccess(res, 200, 'Landing page configuration saved.', { event });
});

export const updateRegistrationForm = asyncHandler(async (req, res) => {
  const event = await eventService.updateRegistrationForm(
    req.params.id,
    req.organizationId,
    req.validatedBody.fields
  );
  return sendSuccess(res, 200, 'Registration form schema saved.', { event });
});

export const updateTickets = asyncHandler(async (req, res) => {
  const event = await eventService.updateTicketCategories(
    req.params.id,
    req.organizationId,
    req.validatedBody
  );
  return sendSuccess(res, 200, 'Ticket categories updated.', { event });
});

export const publishEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEventStatus(req.params.id, req.organizationId, 'publish');
  return sendSuccess(res, 200, 'Event published successfully.', { event });
});

export const unpublishEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEventStatus(req.params.id, req.organizationId, 'unpublish');
  return sendSuccess(res, 200, 'Event unpublished.', { event });
});

export const cancelEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEventStatus(req.params.id, req.organizationId, 'cancel');
  return sendSuccess(res, 200, 'Event cancelled.', { event });
});

export const closeRegistrations = asyncHandler(async (req, res) => {
  const event = await eventService.updateEventStatus(
    req.params.id,
    req.organizationId,
    'close-registrations'
  );
  return sendSuccess(res, 200, 'Event registrations closed.', { event });
});

export const reopenRegistrations = asyncHandler(async (req, res) => {
  const event = await eventService.updateEventStatus(
    req.params.id,
    req.organizationId,
    'reopen-registrations'
  );
  return sendSuccess(res, 200, 'Event registrations reopened.', { event });
});

export const getEventStats = asyncHandler(async (req, res) => {
  const stats = await eventService.getEventStats(req.params.id, req.organizationId);
  return sendSuccess(res, 200, 'Event statistics retrieved.', stats);
});
