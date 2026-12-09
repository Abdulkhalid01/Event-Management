import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { generateUniqueSlug } from '../utils/identifiers.js';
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

export async function createEvent(organizationId, payload, files = {}) {
  const slug = await generateUniqueSlug(Event, payload.title);

  const bannerUrl = files.bannerUrl || '';
  const logoUrl = files.logoUrl || '';
  const eventDate = new Date(payload.eventDate);

  const defaultLanding = createDefaultLandingPageConfig({
    ...payload,
    bannerUrl,
  });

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
    logoUrl,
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
  if (query.search) {
    filter.title = { $regex: query.search.trim(), $options: 'i' };
  }

  return Event.find(filter).sort({ createdAt: -1 }).lean();
}

export async function updateEventDetails(eventId, organizationId, payload, files = {}) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);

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
  if (files.bannerUrl) {
    event.bannerUrl = files.bannerUrl;
    if (!event.landingPageConfig.bannerUrl) {
      event.landingPageConfig.bannerUrl = files.bannerUrl;
    }
  }
  if (files.logoUrl) {
    event.logoUrl = files.logoUrl;
  }

  await event.save();
  return event;
}

export async function deleteEvent(eventId, organizationId) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);
  await Promise.all([
    Registration.deleteMany({ eventId: event._id, organizationId }),
    Event.deleteOne({ _id: event._id, organizationId }),
  ]);
  return { deletedId: event._id };
}

export async function updateLandingPage(eventId, organizationId, landingPageConfig) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);
  event.landingPageConfig = landingPageConfig;
  if (landingPageConfig.bannerUrl !== undefined) {
    event.bannerUrl = landingPageConfig.bannerUrl || event.bannerUrl;
  }
  await event.save();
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
