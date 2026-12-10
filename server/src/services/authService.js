import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { safeDeleteCloudinaryAsset } from './mediaService.js';

export function signOrganizationToken(organizationId) {
  return jwt.sign(
    { id: organizationId.toString(), type: 'organization' },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function registerOrganization(payload, logoMedia = { imageUrl: '', publicId: '' }) {
  const existing = await Organization.findOne({ email: payload.email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An organization with this email is already registered.');
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(payload.password, salt);

  const logoUrl = typeof logoMedia === 'string' ? logoMedia : logoMedia?.imageUrl || '';
  const logoPublicId = typeof logoMedia === 'string' ? '' : logoMedia?.publicId || '';

  const organization = await Organization.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    phone: payload.phone,
    passwordHash,
    logoUrl,
    logoPublicId,
    logo: {
      imageUrl: logoUrl,
      publicId: logoPublicId,
    },
    description: payload.description || '',
  });

  const safeOrg = await Organization.findById(organization._id);
  const token = signOrganizationToken(organization._id);

  return { organization: safeOrg, token };
}

export async function loginOrganization({ email, password }) {
  const org = await Organization.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!org) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await org.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!org.isActive) {
    throw new ApiError(403, 'This organization account has been deactivated.');
  }

  const safeOrg = await Organization.findById(org._id);
  const token = signOrganizationToken(org._id);

  return { organization: safeOrg, token };
}

export async function updateOrganizationProfile(organizationId, updates, newLogoMedia = null) {
  const existingOrg = await Organization.findById(organizationId);
  if (!existingOrg) {
    throw new ApiError(404, 'Organization not found.');
  }

  const oldPublicId = existingOrg.logoPublicId || existingOrg.logo?.publicId || '';
  const shouldRemoveLogo = updates.removeLogo === true || updates.removeLogo === 'true';

  const allowedUpdates = {};
  if (updates.name !== undefined) allowedUpdates.name = updates.name;
  if (updates.phone !== undefined) allowedUpdates.phone = updates.phone;
  if (updates.description !== undefined) allowedUpdates.description = updates.description;

  if (newLogoMedia?.imageUrl) {
    allowedUpdates.logoUrl = newLogoMedia.imageUrl;
    allowedUpdates.logoPublicId = newLogoMedia.publicId || '';
    allowedUpdates.logo = {
      imageUrl: newLogoMedia.imageUrl,
      publicId: newLogoMedia.publicId || '',
    };
  } else if (shouldRemoveLogo) {
    allowedUpdates.logoUrl = '';
    allowedUpdates.logoPublicId = '';
    allowedUpdates.logo = { imageUrl: '', publicId: '' };
  }

  const updated = await Organization.findByIdAndUpdate(
    organizationId,
    { $set: allowedUpdates },
    { new: true, runValidators: true }
  );

  // Delete replaced/removed logo from Cloudinary ONLY after MongoDB update succeeds
  if ((newLogoMedia?.imageUrl || shouldRemoveLogo) && oldPublicId && oldPublicId !== newLogoMedia?.publicId) {
    await safeDeleteCloudinaryAsset(oldPublicId);
  }

  return updated;
}

export async function getOrganizationDashboardStats(organizationId) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [events, recentRegistrations] = await Promise.all([
    Event.find({ organizationId }).sort({ eventDate: 1 }).lean(),
    Registration.find({ organizationId })
      .sort({ registeredAt: -1 })
      .limit(8)
      .populate('eventId', 'title slug eventDate')
      .lean(),
  ]);

  const totalEvents = events.length;
  const activeEvents = events.filter((e) => e.status === 'Published').length;
  const totalRegistrations = events.reduce((acc, e) => acc + (e.totalRegistrations || 0), 0);

  const upcomingEvents = events
    .filter((e) => new Date(e.eventDate) >= startOfToday && e.status !== 'Cancelled')
    .slice(0, 6);

  const pastEvents = events
    .filter((e) => new Date(e.eventDate) < startOfToday)
    .sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate))
    .slice(0, 6);

  return {
    summary: {
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingEventsCount: events.filter(
        (e) => new Date(e.eventDate) >= startOfToday && e.status !== 'Cancelled'
      ).length,
      pastEventsCount: events.filter((e) => new Date(e.eventDate) < startOfToday).length,
    },
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  };
}
