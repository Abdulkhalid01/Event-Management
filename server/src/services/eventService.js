import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, generateUniqueSlug } from '../utils/identifiers.js';
import { safeDeleteCloudinaryAsset } from './mediaService.js';
import {
  createDefaultLandingPageConfig,
  createDefaultRegistrationFormSchema,
  createDefaultTicketCategories,
} from '../utils/defaultTemplates.js';

export async function getOwnedEventOrThrow(eventId, organizationId) {
  const event = await Event.findOne({ _id: eventId, organizationId });
  if (!event) {
    throw new ApiError(404, 'Event not found or you do not have permission to access it.');
  }
  return event;
}

export async function createEvent(organizationId, payload, media = {}) {
  const slug = await generateUniqueSlug(Event, payload.title);

  const bannerUrl = media.banner?.imageUrl || media.bannerUrl || '';
  const bannerPublicId = media.banner?.publicId || '';
  const logoUrl = media.logo?.imageUrl || media.logoUrl || '';
  const logoPublicId = media.logo?.publicId || '';
  const images = Array.isArray(media.images) ? media.images : [];
  const eventDate = new Date(payload.eventDate);

  const defaultLanding = createDefaultLandingPageConfig({
    ...payload,
    bannerUrl,
  });
  defaultLanding.bannerPublicId = bannerPublicId;

  const defaultTickets = createDefaultTicketCategories(eventDate);
  const maxRegistrations =
    payload.maxRegistrations || defaultTickets.reduce((sum, t) => sum + t.quantity, 0);

  const event = await Event.create({
    organizationId,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    eventDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
    venue: payload.venue,
    eventType: payload.eventType,
    organizerName: payload.organizerName,
    contactEmail: payload.contactEmail,
    contactPhone: payload.contactPhone,
    bannerUrl,
    bannerPublicId,
    logoUrl,
    logoPublicId,
    images,
    slug,
    status: 'Draft',
    registrationsOpen: true,
    maxRegistrations,
    totalRegistrations: 0,
    landingPageConfig: defaultLanding,
    registrationFormSchema: createDefaultRegistrationFormSchema(),
    ticketCategories: defaultTickets,
  });

  return event;
}

export async function listOrganizationEvents(organizationId, query = {}) {
  const filter = { organizationId };
  if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }
  if (query.search && query.search.trim()) {
    filter.title = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
  }

  return Event.find(filter).sort({ createdAt: -1 }).lean();
}

export async function updateEventDetails(
  eventId,
  organizationId,
  payload,
  media = {},
  options = {}
) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);
  const obsoletePublicIds = [];

  const updatableFields = [
    'title',
    'description',
    'category',
    'startTime',
    'endTime',
    'venue',
    'eventType',
    'organizerName',
    'contactEmail',
    'contactPhone',
  ];

  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      event[field] = payload[field];
    }
  }

  if (payload.eventDate !== undefined) {
    event.eventDate = new Date(payload.eventDate);
  }
  if (payload.maxRegistrations !== undefined) {
    if (payload.maxRegistrations < event.totalRegistrations) {
      throw new ApiError(
        400,
        `Maximum registrations cannot be less than current registrations (${event.totalRegistrations}).`
      );
    }
    event.maxRegistrations = payload.maxRegistrations;
  }

  // Banner replace / remove
  if (media.banner?.imageUrl) {
    if (event.bannerPublicId && event.bannerPublicId !== media.banner.publicId) {
      obsoletePublicIds.push(event.bannerPublicId);
    }
    const hadSyncedLandingBanner =
      !event.landingPageConfig.bannerUrl ||
      event.landingPageConfig.bannerUrl === event.bannerUrl;
    event.bannerUrl = media.banner.imageUrl;
    event.bannerPublicId = media.banner.publicId || '';
    if (hadSyncedLandingBanner) {
      event.landingPageConfig.bannerUrl = media.banner.imageUrl;
      event.landingPageConfig.bannerPublicId = media.banner.publicId || '';
    }
  } else if (options.removeBanner) {
    if (event.bannerPublicId) obsoletePublicIds.push(event.bannerPublicId);
    if (event.landingPageConfig.bannerUrl === event.bannerUrl) {
      event.landingPageConfig.bannerUrl = '';
      event.landingPageConfig.bannerPublicId = '';
    }
    event.bannerUrl = '';
    event.bannerPublicId = '';
  }

  // Logo replace / remove
  if (media.logo?.imageUrl) {
    if (event.logoPublicId && event.logoPublicId !== media.logo.publicId) {
      obsoletePublicIds.push(event.logoPublicId);
    }
    event.logoUrl = media.logo.imageUrl;
    event.logoPublicId = media.logo.publicId || '';
  } else if (options.removeLogo) {
    if (event.logoPublicId) obsoletePublicIds.push(event.logoPublicId);
    event.logoUrl = '';
    event.logoPublicId = '';
  }

  // Event gallery photos update / append
  const existingImages = Array.isArray(event.images) ? event.images : [];
  let nextImages = existingImages;
  if (Array.isArray(options.retainedImages)) {
    const retainedSet = new Set(options.retainedImages.map((img) => img.imageUrl));
    for (const img of existingImages) {
      if (!retainedSet.has(img.imageUrl) && img.publicId) {
        obsoletePublicIds.push(img.publicId);
      }
    }
    nextImages = existingImages.filter((img) => retainedSet.has(img.imageUrl));
  }
  if (Array.isArray(media.images) && media.images.length > 0) {
    nextImages = [...nextImages, ...media.images];
  }
  event.images = nextImages;

  await event.save();

  // Delete obsolete Cloudinary assets ONLY after MongoDB update succeeds
  for (const pid of new Set(obsoletePublicIds)) {
    await safeDeleteCloudinaryAsset(pid);
  }

  return event;
}

export async function deleteEvent(eventId, organizationId) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

  const candidatePublicIds = [
    event.bannerPublicId,
    event.logoPublicId,
    event.landingPageConfig?.bannerPublicId,
    ...(event.landingPageConfig?.sections || []).map((s) => s.publicId),
    ...(event.images || []).map((img) => img.publicId),
  ].filter(Boolean);

  await Promise.all([
    Registration.deleteMany({ eventId: event._id, organizationId }),
    Event.deleteOne({ _id: event._id, organizationId }),
  ]);

  for (const pid of new Set(candidatePublicIds)) {
    await safeDeleteCloudinaryAsset(pid);
  }

  return { deletedId: event._id };
}

export async function updateLandingPage(eventId, organizationId, landingPageConfig) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

  const oldPublicIds = [
    event.landingPageConfig?.bannerPublicId,
    ...(event.landingPageConfig?.sections || []).map((s) => s.publicId),
  ].filter(Boolean);

  const newPublicIds = new Set(
    [
      landingPageConfig.bannerPublicId,
      ...(landingPageConfig.sections || []).map((s) => s.publicId),
    ].filter(Boolean)
  );

  event.landingPageConfig = landingPageConfig;
  if (landingPageConfig.bannerUrl !== undefined) {
    if (landingPageConfig.bannerUrl) {
      event.bannerUrl = landingPageConfig.bannerUrl;
      event.bannerPublicId = landingPageConfig.bannerPublicId || event.bannerPublicId || '';
    }
  }
  await event.save();

  for (const pid of new Set(oldPublicIds)) {
    if (!newPublicIds.has(pid)) {
      await safeDeleteCloudinaryAsset(pid);
    }
  }

  return event;
}

export async function updateRegistrationForm(eventId, organizationId, fields) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);
  event.registrationFormSchema = fields;
  await event.save();
  return event;
}

export async function updateTicketCategories(eventId, organizationId, { maxRegistrations, ticketCategories }) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

  if (maxRegistrations < event.totalRegistrations) {
    throw new ApiError(
      400,
      `Maximum registrations (${maxRegistrations}) cannot be less than confirmed registrations (${event.totalRegistrations}).`
    );
  }

  const existingMap = new Map(
    event.ticketCategories.map((cat) => [cat._id.toString(), cat])
  );

  // Prevent removing a ticket category that already has registrations
  const incomingIds = new Set(ticketCategories.filter((t) => t._id).map((t) => String(t._id)));
  for (const existing of event.ticketCategories) {
    if (existing.soldCount > 0 && !incomingIds.has(existing._id.toString())) {
      throw new ApiError(
        400,
        `Cannot remove "${existing.name}" because it already has ${existing.soldCount} registration(s).`
      );
    }
  }

  const mergedCategories = ticketCategories.map((item) => {
    const existing = item._id ? existingMap.get(String(item._id)) : null;
    const soldCount = existing ? existing.soldCount : 0;

    if (item.quantity < soldCount) {
      throw new ApiError(
        400,
        `Ticket "${item.name}" quantity (${item.quantity}) cannot be less than already sold count (${soldCount}).`
      );
    }

    return {
      ...(existing ? { _id: existing._id } : {}),
      name: item.name,
      description: item.description || '',
      quantity: item.quantity,
      soldCount,
      startDate: new Date(item.startDate),
      endDate: new Date(item.endDate),
    };
  });

  event.maxRegistrations = maxRegistrations;
  event.ticketCategories = mergedCategories;
  await event.save();
  return event;
}

export async function updateEventStatus(eventId, organizationId, action) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

  if (event.takenDownByAdmin && action === 'publish') {
    throw new ApiError(403, 'This event was taken down by an administrator and cannot be published.');
  }

  switch (action) {
    case 'publish': {
      if (!event.ticketCategories || event.ticketCategories.length === 0) {
        throw new ApiError(400, 'Add at least one ticket category before publishing.');
      }
      if (!event.registrationFormSchema || event.registrationFormSchema.length === 0) {
        throw new ApiError(400, 'Add at least one registration form field before publishing.');
      }
      event.status = 'Published';
      break;
    }
    case 'unpublish':
      event.status = 'Unpublished';
      break;
    case 'cancel':
      event.status = 'Cancelled';
      event.registrationsOpen = false;
      break;
    case 'close-registrations':
      event.registrationsOpen = false;
      break;
    case 'reopen-registrations':
      if (event.status === 'Cancelled') {
        throw new ApiError(400, 'Cannot reopen registrations for a cancelled event.');
      }
      if (event.totalRegistrations >= event.maxRegistrations) {
        throw new ApiError(400, 'Event capacity is already full. Increase max registrations first.');
      }
      event.registrationsOpen = true;
      break;
    default:
      throw new ApiError(400, 'Invalid event status action.');
  }

  await event.save();
  return event;
}

export async function getEventStats(eventId, organizationId) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

  const remainingSeats = Math.max(0, event.maxRegistrations - event.totalRegistrations);
  const categoryBreakdown = event.ticketCategories.map((cat) => ({
    _id: cat._id,
    name: cat.name,
    quantity: cat.quantity,
    soldCount: cat.soldCount,
    remaining: Math.max(0, cat.quantity - cat.soldCount),
    startDate: cat.startDate,
    endDate: cat.endDate,
  }));

  return {
    eventId: event._id,
    title: event.title,
    slug: event.slug,
    status: event.status,
    registrationsOpen: event.registrationsOpen,
    maxRegistrations: event.maxRegistrations,
    totalRegistrations: event.totalRegistrations,
    remainingSeats,
    categoryBreakdown,
  };
}
