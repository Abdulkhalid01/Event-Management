import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as eventService from '../services/eventService.js';
import {
  organizationOwnsPublicId,
  safeDeleteCloudinaryAsset,
  uploadImageBuffer,
} from '../services/mediaService.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

async function uploadEventMediaFiles(files = {}, organizationId) {
  const folder = `eventhub/org_${organizationId}/events`;
  const uploadedPublicIds = [];
  const media = { banner: null, logo: null, images: [] };

  try {
    if (files?.banner?.[0]) {
      media.banner = await uploadImageBuffer(files.banner[0].buffer, `${folder}/banners`);
      uploadedPublicIds.push(media.banner.publicId);
    }
    if (files?.logo?.[0]) {
      media.logo = await uploadImageBuffer(files.logo[0].buffer, `${folder}/logos`);
      uploadedPublicIds.push(media.logo.publicId);
    }
    if (Array.isArray(files?.photos) && files.photos.length > 0) {
      const photoUploads = await Promise.all(
        files.photos.map((file) => uploadImageBuffer(file.buffer, `${folder}/gallery`))
      );
      media.images = photoUploads;
      uploadedPublicIds.push(...photoUploads.map((p) => p.publicId));
    }
    return { media, uploadedPublicIds };
  } catch (err) {
    await Promise.all(uploadedPublicIds.map((pid) => deleteFromCloudinary(pid)));
    throw err;
  }
}

export const createEvent = asyncHandler(async (req, res) => {
  const { media, uploadedPublicIds } = await uploadEventMediaFiles(req.files, req.organizationId);
  try {
    const event = await eventService.createEvent(req.organizationId, req.validatedBody, media);
    return sendSuccess(res, 201, 'Event created successfully.', { event });
  } catch (err) {
    await Promise.all(uploadedPublicIds.map((pid) => deleteFromCloudinary(pid)));
    throw err;
  }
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
  const { media, uploadedPublicIds } = await uploadEventMediaFiles(req.files, req.organizationId);

  let retainedImages;
  if (req.body.retainedImages !== undefined) {
    try {
      const parsed =
        typeof req.body.retainedImages === 'string'
          ? JSON.parse(req.body.retainedImages)
          : req.body.retainedImages;
      if (Array.isArray(parsed)) retainedImages = parsed;
    } catch {
      await Promise.all(uploadedPublicIds.map((pid) => deleteFromCloudinary(pid)));
      throw new ApiError(400, 'Invalid retainedImages payload.');
    }
  }

  try {
    const event = await eventService.updateEventDetails(
      req.params.id,
      req.organizationId,
      req.validatedBody,
      media,
      {
        removeBanner: req.body.removeBanner === 'true' || req.body.removeBanner === true,
        removeLogo: req.body.removeLogo === 'true' || req.body.removeLogo === true,
        retainedImages,
      }
    );
    return sendSuccess(res, 200, 'Event updated successfully.', { event });
  } catch (err) {
    await Promise.all(uploadedPublicIds.map((pid) => deleteFromCloudinary(pid)));
    throw err;
  }
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventService.deleteEvent(req.params.id, req.organizationId);
  return sendSuccess(res, 200, 'Event deleted successfully.', result);
});

export const uploadAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No image file provided.');
  }
  const folder = `eventhub/org_${req.organizationId}/events`;
  const uploaded = await uploadImageBuffer(req.file.buffer, folder);
  return sendSuccess(res, 201, 'Image uploaded successfully.', {
    url: uploaded.imageUrl,
    imageUrl: uploaded.imageUrl,
    publicId: uploaded.publicId,
  });
});

export const deleteAsset = asyncHandler(async (req, res) => {
  const publicId = String(req.body?.publicId || req.query?.publicId || '').trim();
  if (!publicId) {
    throw new ApiError(400, 'publicId is required.');
  }

  const orgPrefix = `eventhub/org_${req.organizationId}/`;
  const ownsInDb = await organizationOwnsPublicId(req.organizationId, publicId);
  if (!ownsInDb && !publicId.startsWith(orgPrefix)) {
    throw new ApiError(403, 'You are not authorized to delete this image.');
  }

  const result = await safeDeleteCloudinaryAsset(publicId);
  return sendSuccess(res, 200, 'Image deletion processed.', result);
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
