import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Organization from '../models/Organization.js';
import { ApiError } from '../utils/ApiError.js';
import { EMAIL_REGEX, PHONE_REGEX, escapeRegex, generateRegistrationCode } from '../utils/identifiers.js';
import { sendRegistrationConfirmationEmail } from './emailService.js';
import { getOwnedEventOrThrow } from './eventService.js';

function validateAndNormalizeDynamicAnswers(formSchema, rawAnswers = {}, fallbackEmail = '') {
  const validationErrors = [];
  const normalizedAnswers = [];

  for (const field of formSchema) {
    const rawVal = rawAnswers[field.id];
    let value = rawVal;

    if (field.type === 'checkbox') {
      // Checkbox can be boolean (single) or array of selected options
      if (field.options && field.options.length > 0) {
        const arr = Array.isArray(rawVal) ? rawVal.map((v) => String(v).trim()).filter(Boolean) : [];
        if (field.required && arr.length === 0) {
          validationErrors.push({ field: field.id, message: `${field.label} is required.` });
          continue;
        }
        const invalidOpt = arr.find((opt) => !field.options.includes(opt));
        if (invalidOpt) {
          validationErrors.push({ field: field.id, message: `Invalid option selected for ${field.label}.` });
          continue;
        }
        value = arr;
      } else {
        const checked = Boolean(rawVal);
        if (field.required && !checked) {
          validationErrors.push({ field: field.id, message: `${field.label} must be checked.` });
          continue;
        }
        value = checked;
      }
    } else {
      const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();

      if (field.required && !strVal) {
        validationErrors.push({ field: field.id, message: `${field.label} is required.` });
        continue;
      }

      if (strVal) {
        if (field.type === 'email' && !EMAIL_REGEX.test(strVal)) {
          validationErrors.push({ field: field.id, message: `Please enter a valid email for ${field.label}.` });
          continue;
        }
        if (field.type === 'phone' && !PHONE_REGEX.test(strVal)) {
          validationErrors.push({ field: field.id, message: `Please enter a valid phone number for ${field.label}.` });
          continue;
        }
        if (field.type === 'number' && Number.isNaN(Number(strVal))) {
          validationErrors.push({ field: field.id, message: `${field.label} must be a valid number.` });
          continue;
        }
        if (field.type === 'date' && Number.isNaN(Date.parse(strVal))) {
          validationErrors.push({ field: field.id, message: `${field.label} must be a valid date.` });
          continue;
        }
        if (
          (field.type === 'dropdown' || field.type === 'radio') &&
          field.options?.length > 0 &&
          !field.options.includes(strVal)
        ) {
          validationErrors.push({ field: field.id, message: `Invalid choice for ${field.label}.` });
          continue;
        }
      }

      value = field.type === 'number' && strVal !== '' ? Number(strVal) : strVal;
    }

    normalizedAnswers.push({
      fieldId: field.id,
      label: field.label,
      type: field.type,
      value,
    });
  }

  // Extract searchable participant identity fields dynamically
  const nameAnswer =
    normalizedAnswers.find((a) => /name/i.test(a.label) && typeof a.value === 'string' && a.value.trim()) ||
    normalizedAnswers.find((a) => a.type === 'short_text' && typeof a.value === 'string' && a.value.trim());

  const emailAnswer = normalizedAnswers.find(
    (a) => a.type === 'email' && typeof a.value === 'string' && a.value.trim()
  );

  const phoneAnswer = normalizedAnswers.find(
    (a) => a.type === 'phone' && typeof a.value === 'string' && a.value.trim()
  );

  const participantEmail = (emailAnswer?.value || fallbackEmail || '').trim().toLowerCase();
  if (!participantEmail || !EMAIL_REGEX.test(participantEmail)) {
    validationErrors.push({
      field: 'contactEmail',
      message: 'A valid email address is required to send registration confirmation.',
    });
  }

  if (validationErrors.length > 0) {
    throw new ApiError(400, validationErrors[0].message, validationErrors);
  }

  return {
    normalizedAnswers,
    participantName: nameAnswer ? String(nameAnswer.value).trim() : 'Attendee',
    participantEmail,
    participantPhone: phoneAnswer ? String(phoneAnswer.value).trim() : '',
  };
}

export async function getPublicEventBySlug(slug) {
  const event = await Event.findOne({ slug: slug.toLowerCase(), status: 'Published', takenDownByAdmin: { $ne: true } })
    .populate('organizationId', 'name logoUrl description isActive')
    .lean();

  if (!event || !event.organizationId || event.organizationId.isActive === false) {
    throw new ApiError(404, 'Event not found or not currently published.');
  }

  const now = new Date();
  const remainingSeats = Math.max(0, event.maxRegistrations - event.totalRegistrations);
  const ticketCategories = event.ticketCategories.map((cat) => {
    const remaining = Math.max(0, cat.quantity - cat.soldCount);
    const start = new Date(cat.startDate);
    const end = new Date(cat.endDate);
    let availabilityStatus = 'available';
    if (!event.registrationsOpen || remainingSeats <= 0) {
      availabilityStatus = 'closed';
    } else if (now < start) {
      availabilityStatus = 'upcoming';
    } else if (now > end) {
      availabilityStatus = 'ended';
    } else if (remaining <= 0) {
      availabilityStatus = 'sold_out';
    }

    return {
      _id: cat._id,
      name: cat.name,
      description: cat.description,
      quantity: cat.quantity,
      soldCount: cat.soldCount,
      remaining,
      startDate: cat.startDate,
      endDate: cat.endDate,
      availabilityStatus,
    };
  });

  const hasAnyAvailableTicket =
    event.registrationsOpen &&
    remainingSeats > 0 &&
    ticketCategories.some((t) => t.availabilityStatus === 'available');

  return {
    _id: event._id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    category: event.category,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    venue: event.venue,
    eventType: event.eventType,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    images: event.images || [],
    status: event.status,
    registrationsOpen: event.registrationsOpen,
    maxRegistrations: event.maxRegistrations,
    totalRegistrations: event.totalRegistrations,
    remainingSeats,
    canRegister: hasAnyAvailableTicket,
    organization: {
      name: event.organizationId.name,
      logoUrl: event.organizationId.logoUrl,
      description: event.organizationId.description,
    },
    landingPageConfig: {
      ...event.landingPageConfig,
      sections: (event.landingPageConfig?.sections || []).filter((s) => s.isVisible !== false),
    },
    registrationFormSchema: event.registrationFormSchema || [],
    ticketCategories,
  };
}

export async function registerParticipantForEvent(slug, payload) {
  const { ticketCategoryId, answers, fallbackEmail } = payload;

  if (!ticketCategoryId || !mongoose.Types.ObjectId.isValid(ticketCategoryId)) {
    throw new ApiError(400, 'Please select a valid ticket category.');
  }

  const event = await Event.findOne({ slug: slug.toLowerCase() });
  if (!event || event.status !== 'Published' || event.takenDownByAdmin) {
    throw new ApiError(404, 'Event is not open for public registration.');
  }

  const org = await Organization.findById(event.organizationId).lean();
  if (!org || !org.isActive) {
    throw new ApiError(403, 'This event organizer is currently inactive.');
  }

  if (!event.registrationsOpen) {
    throw new ApiError(400, 'Registrations are currently closed for this event.');
  }

  const ticketObjId = new mongoose.Types.ObjectId(ticketCategoryId);
  const selectedCategory = event.ticketCategories.find((cat) => cat._id.equals(ticketObjId));
  if (!selectedCategory) {
    throw new ApiError(400, 'Selected ticket category does not exist.');
  }

  const now = new Date();
  if (now < new Date(selectedCategory.startDate)) {
    throw new ApiError(400, `Registration for "${selectedCategory.name}" has not started yet.`);
  }
  if (now > new Date(selectedCategory.endDate)) {
    throw new ApiError(400, `Registration for "${selectedCategory.name}" has ended.`);
  }
  if (event.totalRegistrations >= event.maxRegistrations) {
    throw new ApiError(409, 'Event registration capacity is full.');
  }
  if (selectedCategory.soldCount >= selectedCategory.quantity) {
    throw new ApiError(409, `"${selectedCategory.name}" tickets are sold out.`);
  }

  const {
    normalizedAnswers,
    participantName,
    participantEmail,
    participantPhone,
  } = validateAndNormalizeDynamicAnswers(event.registrationFormSchema || [], answers, fallbackEmail);

  // Atomic seat reservation: checks event & category capacity + date window inside MongoDB write lock
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: 'Published',
      registrationsOpen: true,
      takenDownByAdmin: { $ne: true },
      'ticketCategories._id': ticketObjId,
      $expr: {
        $and: [
          { $lt: ['$totalRegistrations', '$maxRegistrations'] },
          {
            $gt: [
              {
                $size: {
                  $filter: {
                    input: '$ticketCategories',
                    as: 'tc',
                    cond: {
                      $and: [
                        { $eq: ['$$tc._id', ticketObjId] },
                        { $lt: ['$$tc.soldCount', '$$tc.quantity'] },
                        { $lte: ['$$tc.startDate', now] },
                        { $gte: ['$$tc.endDate', now] },
                      ],
                    },
                  },
                },
              },
              0,
            ],
          },
        ],
      },
    },
    {
      $inc: {
        totalRegistrations: 1,
        'ticketCategories.$.soldCount': 1,
      },
    },
    { new: true }
  );

  if (!updatedEvent) {
    throw new ApiError(
      409,
      'Sorry, this ticket category or event just reached full capacity or registration closed.'
    );
  }

  // Auto-close registrations flag if overall max capacity is now exhausted
  if (updatedEvent.totalRegistrations >= updatedEvent.maxRegistrations && updatedEvent.registrationsOpen) {
    await Event.updateOne({ _id: event._id }, { $set: { registrationsOpen: false } });
  }

  const registrationId = generateRegistrationCode();

  let registration;
  try {
    registration = await Registration.create({
      registrationId,
      eventId: event._id,
      organizationId: event.organizationId,
      participantName,
      participantEmail,
      participantPhone,
      ticketCategoryId: ticketObjId,
      ticketCategoryName: selectedCategory.name,
      answers: normalizedAnswers,
      status: 'Confirmed',
      registeredAt: now,
    });
  } catch (err) {
    // Roll back atomic increment if creating the registration document failed
    await Event.updateOne(
      { _id: event._id, 'ticketCategories._id': ticketObjId },
      {
        $inc: {
          totalRegistrations: -1,
          'ticketCategories.$.soldCount': -1,
        },
        $set: { registrationsOpen: true },
      }
    );
    throw err;
  }

  const emailResult = await sendRegistrationConfirmationEmail({
    to: participantEmail,
    participantName,
    registrationId: registration.registrationId,
    eventTitle: event.title,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    venue: event.venue,
    eventType: event.eventType,
    ticketCategoryName: selectedCategory.name,
    organizerName: event.organizerName,
  });

  return {
    registration: {
      registrationId: registration.registrationId,
      eventId: event._id,
      eventTitle: event.title,
      eventSlug: event.slug,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      eventType: event.eventType,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      ticketCategoryName: registration.ticketCategoryName,
      status: registration.status,
      registeredAt: registration.registeredAt,
    },
    emailSent: emailResult.sent,
  };
}

function buildRegistrationFilter(eventId, organizationId, query = {}) {
  const filter = { eventId, organizationId };

  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
      { registrationId: regex },
    ];
  }

  if (query.ticketCategoryId && query.ticketCategoryId !== 'all') {
    if (mongoose.Types.ObjectId.isValid(query.ticketCategoryId)) {
      filter.ticketCategoryId = new mongoose.Types.ObjectId(query.ticketCategoryId);
    }
  }

  if (query.startDate || query.endDate) {
    filter.registeredAt = {};
    if (query.startDate && !Number.isNaN(Date.parse(query.startDate))) {
      filter.registeredAt.$gte = new Date(query.startDate);
    }
    if (query.endDate && !Number.isNaN(Date.parse(query.endDate))) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.registeredAt.$lte = end;
    }
  }

  return filter;
}

export async function listEventRegistrations(eventId, organizationId, query = {}) {
  await getOwnedEventOrThrow(eventId, organizationId);

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 15));
  const skip = (page - 1) * limit;

  const filter = buildRegistrationFilter(eventId, organizationId, query);

  const [items, total] = await Promise.all([
    Registration.find(filter).sort({ registeredAt: -1 }).skip(skip).limit(limit).lean(),
    Registration.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getRegistrationDetails(eventId, registrationIdParam, organizationId) {
  await getOwnedEventOrThrow(eventId, organizationId);

  const query = mongoose.Types.ObjectId.isValid(registrationIdParam)
    ? { _id: registrationIdParam, eventId, organizationId }
    : { registrationId: registrationIdParam, eventId, organizationId };

  const registration = await Registration.findOne(query).lean();
  if (!registration) {
    throw new ApiError(404, 'Participant registration not found.');
  }
  return registration;
}

function escapeCsvCell(val) {
  const str = Array.isArray(val) ? val.join('; ') : val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportEventRegistrationsCsv(eventId, organizationId, query = {}) {
  const event = await getOwnedEventOrThrow(eventId, organizationId);
  const filter = buildRegistrationFilter(eventId, organizationId, query);

  const registrations = await Registration.find(filter).sort({ registeredAt: -1 }).lean();

  // Collect all unique dynamic answer labels across event schema & historical submissions
  const dynamicLabels = [];
  const labelSet = new Set();
  for (const field of event.registrationFormSchema || []) {
    if (!labelSet.has(field.label)) {
      labelSet.add(field.label);
      dynamicLabels.push(field.label);
    }
  }
  for (const reg of registrations) {
    for (const ans of reg.answers || []) {
      if (!labelSet.has(ans.label)) {
        labelSet.add(ans.label);
        dynamicLabels.push(ans.label);
      }
    }
  }

  const headers = [
    'Registration ID',
    'Participant Name',
    'Participant Email',
    'Participant Phone',
    'Ticket Category',
    'Status',
    'Registration Date',
    ...dynamicLabels,
  ];

  const rows = registrations.map((reg) => {
    const answerMap = new Map((reg.answers || []).map((a) => [a.label, a.value]));
    const baseCols = [
      reg.registrationId,
      reg.participantName,
      reg.participantEmail,
      reg.participantPhone,
      reg.ticketCategoryName,
      reg.status,
      new Date(reg.registeredAt).toISOString(),
    ];
    const dynamicCols = dynamicLabels.map((lbl) => answerMap.get(lbl) ?? '');
    return [...baseCols, ...dynamicCols].map(escapeCsvCell).join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  return {
    filename: `${event.slug}-registrations.csv`,
    csvContent,
  };
}

function formatPublicTicketPayload(registration, event) {
  return {
    registrationId: registration.registrationId,
    eventId: event._id,
    eventTitle: event.title,
    eventSlug: event.slug,
    eventDate: event.eventDate,
    startTime: event.startTime || '',
    endTime: event.endTime || '',
    venue: event.venue || '',
    eventType: event.eventType,
    organizerName: event.organizerName || '',
    ticketCategoryName: registration.ticketCategoryName,
    status: registration.status,
    registeredAt: registration.registeredAt,
  };
}

export async function getPublicRegistrationTicket(slug, registrationIdParam) {
  const cleanRegId = String(registrationIdParam || '').trim();
  if (!cleanRegId) {
    throw new ApiError(400, 'Registration ID is required.');
  }

  const event = await Event.findOne({ slug: String(slug || '').toLowerCase() }).lean();
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const registration = await Registration.findOne({
    registrationId: cleanRegId,
    eventId: event._id,
  }).lean();

  if (!registration) {
    throw new ApiError(404, 'Ticket registration not found for this event.');
  }

  return formatPublicTicketPayload(registration, event);
}

function parseScannedQrInput({ registrationId, eventSlug, qrData }) {
  let resolvedId = registrationId ? String(registrationId).trim() : '';
  let resolvedSlug = eventSlug ? String(eventSlug).trim().toLowerCase() : '';

  if (qrData && typeof qrData === 'string') {
    const trimmed = qrData.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.registrationId) resolvedId = String(parsed.registrationId).trim();
        if (parsed.eventSlug) resolvedSlug = String(parsed.eventSlug).trim().toLowerCase();
      } catch {
        // Fallback to string parsing below
      }
    } else if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
      try {
        const parsedUrl = new URL(trimmed, 'http://localhost');
        const match = parsedUrl.pathname.match(/\/tickets\/([^/]+)\/verify/i);
        if (match?.[1]) resolvedId = decodeURIComponent(match[1]).trim();
        const querySlug = parsedUrl.searchParams.get('event');
        if (querySlug) resolvedSlug = querySlug.trim().toLowerCase();
      } catch {
        // Fallback to raw ID
      }
    } else if (!resolvedId) {
      resolvedId = trimmed;
    }
  }

  return { registrationId: resolvedId, eventSlug: resolvedSlug };
}

export async function verifyPublicTicket({ registrationId, eventSlug, qrData }) {
  const parsed = parseScannedQrInput({ registrationId, eventSlug, qrData });
  if (!parsed.registrationId) {
    throw new ApiError(400, 'Valid registration ID or QR code payload is required.');
  }

  const registration = await Registration.findOne({
    registrationId: parsed.registrationId,
  }).lean();

  if (!registration) {
    return {
      valid: false,
      reason: 'Ticket not found.',
      ticket: null,
    };
  }

  const event = await Event.findById(registration.eventId).lean();
  if (!event) {
    return {
      valid: false,
      reason: 'Associated event not found.',
      ticket: null,
    };
  }

  if (parsed.eventSlug && event.slug.toLowerCase() !== parsed.eventSlug) {
    return {
      valid: false,
      reason: 'Ticket does not match the specified event.',
      ticket: null,
    };
  }

  const ticket = formatPublicTicketPayload(registration, event);

  if (event.takenDownByAdmin || event.status === 'Cancelled') {
    return {
      valid: false,
      reason: 'This event has been cancelled or removed.',
      ticket,
    };
  }

  if (registration.status !== 'Confirmed') {
    return {
      valid: false,
      reason: `Ticket status is ${registration.status}.`,
      ticket,
    };
  }

  return {
    valid: true,
    reason: 'Ticket is valid and confirmed.',
    ticket,
  };
}
