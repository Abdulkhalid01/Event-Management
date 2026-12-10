import crypto from 'crypto';

export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
export const PHONE_REGEX = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,16}$/;

export function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function slugifyText(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'event';
}

export async function generateUniqueSlug(EventModel, title, excludeEventId = null) {
  const base = slugifyText(title);
  let candidate = base;
  let attempts = 0;

  while (attempts < 10) {
    const query = { slug: candidate };
    if (excludeEventId) {
      query._id = { $ne: excludeEventId };
    }
    const exists = await EventModel.exists(query);
    if (!exists) {
      return candidate;
    }
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${base}-${suffix}`;
    attempts += 1;
  }

  return `${base}-${Date.now().toString(36)}`;
}

export function generateRegistrationCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REG-${datePart}-${randomPart}`;
}
