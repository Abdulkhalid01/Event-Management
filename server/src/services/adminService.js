import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import Admin from '../models/Admin.js';
import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';

export function signAdminToken(adminId) {
  return jwt.sign(
    { id: adminId.toString(), type: 'admin', role: 'admin' },
    env.adminJwtSecret,
    { expiresIn: '1d' }
  );
}

export async function ensureSeedAdmin() {
  const existing = await Admin.findOne({ email: env.adminSeed.email.toLowerCase() }).select('+passwordHash');
  if (existing) {
    const matchesSeed = await bcrypt.compare(env.adminSeed.password, existing.passwordHash);
    if (!matchesSeed) {
      existing.passwordHash = await bcrypt.hash(env.adminSeed.password, 10);
      existing.name = env.adminSeed.name;
      await existing.save();
    }
    return existing;
  }

  const passwordHash = await bcrypt.hash(env.adminSeed.password, 10);
  return Admin.create({
    name: env.adminSeed.name,
    email: env.adminSeed.email.toLowerCase(),
    passwordHash,
    role: 'admin',
    isActive: true,
  });
}

export async function loginAdmin({ email, password }) {
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!admin) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }

  const isMatch = await admin.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }

  if (!admin.isActive) {
    throw new ApiError(403, 'Admin account is disabled.');
  }

  const safeAdmin = await Admin.findById(admin._id);
  const token = signAdminToken(admin._id);
  return { admin: safeAdmin, token };
}

export async function getAdminPlatformOverview() {
  const [totalOrganizations, activeOrganizations, totalEvents, publishedEvents, totalRegistrations] =
    await Promise.all([
      Organization.countDocuments(),
      Organization.countDocuments({ isActive: true }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'Published', takenDownByAdmin: { $ne: true } }),
      Registration.countDocuments(),
    ]);

  return {
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    totalRegistrations,
  };
}

export async function listAllOrganizations() {
  const orgs = await Organization.find().sort({ createdAt: -1 }).lean();
  const eventCounts = await Event.aggregate([
    { $group: { _id: '$organizationId', eventCount: { $sum: 1 }, regCount: { $sum: '$totalRegistrations' } } },
  ]);
  const map = new Map(eventCounts.map((c) => [c._id.toString(), c]));
  return orgs.map((org) => {
    const counts = map.get(org._id.toString());
    return {
      ...org,
      eventCount: counts?.eventCount || 0,
      registrationCount: counts?.regCount || 0,
    };
  });
}

export async function toggleOrganizationStatus(organizationId, isActive) {
  const org = await Organization.findByIdAndUpdate(
    organizationId,
    { $set: { isActive: Boolean(isActive) } },
    { new: true }
  );
  if (!org) {
    throw new ApiError(404, 'Organization not found.');
  }
  return org;
}

export async function listAllEventsForAdmin() {
  return Event.find()
    .populate('organizationId', 'name email isActive')
    .sort({ createdAt: -1 })
    .lean();
}

export async function takeDownEvent(eventId, reason = 'Violates platform guidelines') {
  const event = await Event.findByIdAndUpdate(
    eventId,
    {
      $set: {
        takenDownByAdmin: true,
        takedownReason: reason,
        status: 'Unpublished',
        registrationsOpen: false,
      },
    },
    { new: true }
  );
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }
  return event;
}

export async function restoreEvent(eventId) {
  const event = await Event.findByIdAndUpdate(
    eventId,
    {
      $set: {
        takenDownByAdmin: false,
        takedownReason: '',
      },
    },
    { new: true }
  );
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }
  return event;
}
